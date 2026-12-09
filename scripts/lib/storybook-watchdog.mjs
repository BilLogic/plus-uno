/**
 * The Storybook gate's stall watchdog: a Vitest reporter that ends the run when
 * a test file stops answering, and names it.
 *
 * WHY A REPORTER. A per-test timeout is a timer inside the page or worker that
 * runs the file. When that page or worker stops answering, the timer goes with
 * it, so nothing fails and the job sits at its own time limit with no file
 * named. A reporter runs in Vitest's own process, which keeps answering.
 *
 * TWO CLOCKS, because a file can hang in two places.
 *   - A file that has started and then reports nothing (no test started or
 *     finished, no hook) for `limitMs` has stopped answering.
 *   - A file can also hang before it ever says it started: in browser mode the
 *     start comes from inside the page, so a page that hangs while loading
 *     sends nothing. `onTestRunStart` lists every file up front, so when the
 *     whole run has been quiet for `limitMs`, every listed file that has not
 *     finished is named, the never-started ones included.
 * Either way the run ends with `STALL_EXIT_CODE`. Progress is timed, not a
 * file's total time, so a long file that keeps finishing tests runs to its end.
 *
 * THE LIMIT. Two minutes. The browser per-test timeout is Vitest's default
 * 15 s, and no story waits longer than 15 s, so a test that times out the
 * ordinary way always reports well inside it. The quiet clock also counts a
 * file's cold first import: across three local full runs the longest quiet
 * stretch in any file was 15.7 to 19.9 s, a margin of about six times, and CI
 * runs slower than that machine. A healthy run prints its longest quiet stretch
 * so the margin is read off every log.
 *
 * Wired in by `scripts/check-storybook.mjs` (`--reporter`). Unit tests drive
 * the hooks on fake timers in `storybook-watchdog.test.mjs`; a real run against
 * a fixture file that hangs is `__fixtures__/stall-watchdog/run.test.mjs`.
 */

import path from 'node:path';

export const STALL_LIMIT_MS = 120_000;
export const STALL_EXIT_CODE = 3;
const CHECK_EVERY_MS = 5_000;

/**
 * The watchdog's clocks, with no timers of its own: which files the run listed,
 * which have started, when each running file last reported, when anything last
 * happened, and the longest quiet stretch seen inside one file.
 */
export function createStallWatch({ limitMs = STALL_LIMIT_MS, now = () => Date.now() } = {}) {
  const planned = new Set();
  const running = new Map();
  const ended = new Set();
  let lastAny = now();
  let longest = null;
  const note = (file, quietMs) => {
    if (!longest || quietMs > longest.quietMs) longest = { file, quietMs };
  };
  const touch = (file) => {
    const t = now();
    lastAny = t;
    if (!running.has(file)) return;
    note(file, t - running.get(file));
    running.set(file, t);
  };
  return {
    plan(files) {
      for (const file of files) planned.add(file);
      lastAny = now();
    },
    start(file) {
      lastAny = now();
      if (!running.has(file) && !ended.has(file)) running.set(file, lastAny);
    },
    touch,
    end(file) {
      touch(file);
      running.delete(file);
      ended.add(file);
    },
    stalled() {
      const t = now();
      const quietFiles = [...running]
        .map(([file, last]) => ({ file, quietMs: t - last, started: true }))
        .filter((s) => s.quietMs >= limitMs);
      if (quietFiles.length || t - lastAny < limitMs) return quietFiles;
      // The whole run is quiet: everything listed and unfinished is named.
      const unfinished = [...planned].filter((file) => !ended.has(file));
      return unfinished.map((file) => (running.has(file)
        ? { file, quietMs: t - running.get(file), started: true }
        : { file, quietMs: t - lastAny, started: false }));
    },
    longest: () => longest,
  };
}

const seconds = (ms) => `${Math.round(ms / 1000)} s`;

/** The Vitest reporter. Options: `limitMs`, `intervalMs`; `exit` and `write` for tests. */
export default class StallWatchdog {
  constructor({
    limitMs = STALL_LIMIT_MS,
    intervalMs = CHECK_EVERY_MS,
    exit = (code) => process.exit(code),
    write = (text) => process.stderr.write(text),
  } = {}) {
    this.limitMs = limitMs;
    this.intervalMs = intervalMs;
    this.exit = exit;
    this.write = write;
    this.watch = createStallWatch({ limitMs });
    this.root = process.cwd();
    this.timer = null;
  }

  onInit(vitest) {
    this.root = vitest?.config?.root ?? this.root;
    this.timer = setInterval(() => this.check(), this.intervalMs);
    // The interval must not keep a finished run alive; a hung one has other handles.
    this.timer.unref?.();
  }

  check() {
    const stalled = this.watch.stalled();
    if (!stalled.length) return;
    clearInterval(this.timer);
    for (const { file, quietMs, started } of stalled) {
      const rel = path.relative(this.root, file);
      this.write(
        `\n[storybook] stopped answering: ${rel}\n` +
          (started
            ? `  It started and then reported nothing for ${seconds(quietMs)} (limit ${seconds(this.limitMs)}): ` +
              'no test finished, none started, no hook ran.\n'
            : `  It never started, and the whole run has been quiet for ${seconds(quietMs)} ` +
              `(limit ${seconds(this.limitMs)}): its page or worker hung while loading.\n`) +
          '  Its page or worker stopped, so no per-test timeout could fire. The run ends here\n' +
          '  so the job fails on this file rather than at its own time limit.\n' +
          `  -> Triage it alone: npx vitest run --project=storybook ${rel}\n`,
      );
    }
    this.exit(STALL_EXIT_CODE);
  }

  onTestRunStart(specifications) { this.watch.plan(specifications.map((s) => s.moduleId)); }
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
      this.write(
        `[storybook] longest quiet stretch in one file: ${(longest.quietMs / 1000).toFixed(1)} s ` +
          `(${path.relative(this.root, longest.file)}); the stall limit is ${seconds(this.limitMs)}.\n`,
      );
    }
  }
}
