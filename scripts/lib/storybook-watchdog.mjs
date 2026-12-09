/**
 * The Storybook gate's stall watchdog: a Vitest reporter that ends the run when
 * one test file stops answering, and names it.
 *
 * WHY A REPORTER. A per-test timeout is a timer inside the page or worker that
 * runs the file. When that page or worker stops answering, the timer goes with
 * it, so nothing fails: the job sat at its 20-minute limit with every other file
 * reported and the one that hung never named. A reporter runs in Vitest's own
 * process, which keeps answering, and it sees every file start, every test
 * finish and every file end.
 *
 * THE RULE. A file that has started and reported nothing (no test collected,
 * started or finished, no hook) for `limitMs` has stopped answering. The run
 * ends there with `STALL_EXIT_CODE`, naming the file and how long it was quiet.
 * Progress, not the file's total time, is what is timed, so a long file that
 * keeps finishing tests is never cut off.
 *
 * THE LIMIT. Two minutes: four times the longest per-test timeout a story sets
 * (30 s), so a test that times out the ordinary way always reports first. At the
 * end of a healthy run the reporter prints the longest quiet stretch it saw, so
 * the margin under the limit is read off every CI log rather than assumed.
 *
 * Wired in by `scripts/check-storybook.mjs` (`--reporter`); tested against a
 * fixture file that never answers in `storybook-watchdog.test.mjs`.
 */

import path from 'node:path';

export const STALL_LIMIT_MS = 120_000;
export const STALL_EXIT_CODE = 3;
const CHECK_EVERY_MS = 5_000;

/**
 * The watchdog's clock, with no timers of its own: what has started, when each
 * running file last reported, and the longest quiet stretch seen.
 */
export function createStallWatch({ limitMs = STALL_LIMIT_MS, now = Date.now } = {}) {
  const running = new Map();
  let longest = null;
  const note = (file, quietMs) => {
    if (!longest || quietMs > longest.quietMs) longest = { file, quietMs };
  };
  const touch = (file) => {
    if (!running.has(file)) return;
    const t = now();
    note(file, t - running.get(file));
    running.set(file, t);
  };
  return {
    start(file) {
      if (!running.has(file)) running.set(file, now());
    },
    touch,
    end(file) {
      touch(file);
      running.delete(file);
    },
    stalled() {
      const t = now();
      return [...running]
        .map(([file, last]) => ({ file, quietMs: t - last }))
        .filter((s) => s.quietMs >= limitMs);
    },
    longest: () => longest,
  };
}

const seconds = (ms) => `${Math.round(ms / 1000)} s`;

/** The Vitest reporter. Options: `limitMs`, `intervalMs`, and `exit` (tests only). */
export default class StallWatchdog {
  constructor({ limitMs = STALL_LIMIT_MS, intervalMs = CHECK_EVERY_MS, exit = (code) => process.exit(code) } = {}) {
    this.limitMs = limitMs;
    this.intervalMs = intervalMs;
    this.exit = exit;
    this.watch = createStallWatch({ limitMs });
    this.root = process.cwd();
    this.timer = null;
  }

  onInit(vitest) {
    this.root = vitest.config?.root ?? this.root;
    this.timer = setInterval(() => this.check(), this.intervalMs);
    // The interval must not keep a finished run alive; a hung one has other handles.
    this.timer.unref?.();
  }

  check() {
    const stalled = this.watch.stalled();
    if (!stalled.length) return;
    clearInterval(this.timer);
    for (const { file, quietMs } of stalled) {
      process.stderr.write(
        `\n[storybook] stopped answering: ${path.relative(this.root, file)}\n` +
          `  It reported nothing for ${seconds(quietMs)} (limit ${seconds(this.limitMs)}): no test finished, ` +
          'none started, no hook ran. Its page or worker stopped, so no per-test timeout could fire.\n' +
          '  The run ends here so the job fails on this file rather than at its own time limit.\n' +
          `  -> Triage it alone: npx vitest run --project=storybook ${path.relative(this.root, file)}\n`,
      );
    }
    this.exit(STALL_EXIT_CODE);
  }

  onTestModuleQueued(module) { this.watch.start(module.moduleId); }
  onTestModuleStart(module) { this.watch.start(module.moduleId); this.watch.touch(module.moduleId); }
  onTestModuleCollected(module) { this.watch.touch(module.moduleId); }
  onTestCaseReady(testCase) { this.watch.touch(testCase.module.moduleId); }
  onTestCaseResult(testCase) { this.watch.touch(testCase.module.moduleId); }
  onHookStart(hook) { this.touchHook(hook); }
  onHookEnd(hook) { this.touchHook(hook); }
  onTestModuleEnd(module) { this.watch.end(module.moduleId); }

  touchHook(hook) {
    const entity = hook?.entity;
    const file = entity?.type === 'module' ? entity.moduleId : entity?.module?.moduleId;
    if (file) this.watch.touch(file);
  }

  onTestRunEnd() {
    clearInterval(this.timer);
    const longest = this.watch.longest();
    if (longest) {
      process.stdout.write(
        `[storybook] longest quiet stretch in one file: ${(longest.quietMs / 1000).toFixed(1)} s ` +
          `(${path.relative(this.root, longest.file)}); the stall limit is ${seconds(this.limitMs)}.\n`,
      );
    }
  }
}
