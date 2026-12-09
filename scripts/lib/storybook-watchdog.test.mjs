/**
 * Tests for the Storybook gate's stall watchdog, with no Vitest run.
 *
 * A story file whose page or worker stops answering never trips a per-test
 * timeout: the timer that would fire lives in the thing that stopped. The
 * watchdog runs in Vitest's own process instead, so it is asserted here two
 * ways: the clock that decides, with a fake `now`, and the reporter itself,
 * driven through the hooks Vitest calls, on fake timers. Two shapes of hang are
 * covered: a file that started and went quiet, and a file the run listed that
 * never sent a start at all (in browser mode the start comes from inside the
 * page, so a page that hangs while loading never sends one).
 *
 * A real Vitest run against a fixture file that hangs is in
 * `__fixtures__/stall-watchdog/run.test.mjs`; it needs Vitest installed, so it
 * runs in the storybook-gate job, not here.
 *
 * Run: npm run test:scripts
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import StallWatchdog, { STALL_EXIT_CODE, STALL_LIMIT_MS, createStallWatch } from './storybook-watchdog.mjs';

const clock = () => {
  let t = 0;
  return { now: () => t, advance: (ms) => { t += ms; } };
};

test('a started file that reports nothing for the limit is stalled, and named', () => {
  const c = clock();
  const watch = createStallWatch({ limitMs: 1000, now: c.now });
  watch.start('/r/A.stories.jsx');
  watch.start('/r/B.stories.jsx');
  c.advance(600);
  watch.touch('/r/A.stories.jsx');
  c.advance(500);
  assert.deepEqual(watch.stalled(), [{ file: '/r/B.stories.jsx', quietMs: 1100, started: true }]);
});

test('progress resets the clock; an ended file is never stalled', () => {
  const c = clock();
  const watch = createStallWatch({ limitMs: 1000, now: c.now });
  watch.start('/r/A.stories.jsx');
  watch.start('/r/B.stories.jsx');
  c.advance(900);
  watch.touch('/r/A.stories.jsx');
  watch.end('/r/B.stories.jsx');
  c.advance(900);
  assert.deepEqual(watch.stalled(), []);
});

test('a listed file that never starts is named once the whole run has gone quiet for the limit', () => {
  const c = clock();
  const watch = createStallWatch({ limitMs: 1000, now: c.now });
  watch.plan(['/r/A.stories.jsx', '/r/B.stories.jsx']);
  watch.start('/r/A.stories.jsx');
  c.advance(800);
  watch.end('/r/A.stories.jsx');
  c.advance(900);
  assert.deepEqual(watch.stalled(), [], 'quiet for 900 ms only');
  c.advance(100);
  assert.deepEqual(watch.stalled(), [{ file: '/r/B.stories.jsx', quietMs: 1000, started: false }]);
});

test('the longest quiet stretch is kept, so the margin under the limit can be read', () => {
  const c = clock();
  const watch = createStallWatch({ limitMs: 1000, now: c.now });
  watch.start('/r/A.stories.jsx');
  c.advance(300);
  watch.touch('/r/A.stories.jsx');
  watch.start('/r/B.stories.jsx');
  c.advance(700);
  watch.end('/r/B.stories.jsx');
  c.advance(100);
  watch.end('/r/A.stories.jsx');
  assert.deepEqual(watch.longest(), { file: '/r/A.stories.jsx', quietMs: 800 });
});

/** A reporter on fake timers, with its exit and its output caught. */
const harness = (t) => {
  t.mock.timers.enable({ apis: ['setInterval', 'Date'], now: 0 });
  const exits = [];
  const out = [];
  const reporter = new StallWatchdog({ exit: (code) => exits.push(code), write: (s) => out.push(s) });
  reporter.onInit({ config: { root: '/r' } });
  const spec = (name) => ({ moduleId: `/r/${name}` });
  const mod = (name) => ({ moduleId: `/r/${name}` });
  const testCase = (name) => ({ module: mod(name) });
  return { reporter, exits, out, spec, mod, testCase, tick: (ms) => t.mock.timers.tick(ms) };
};

test('reporter: a listed file that never sends a start ends the run with exit 3, naming it', (t) => {
  const h = harness(t);
  h.reporter.onTestRunStart([h.spec('A.stories.jsx'), h.spec('B.stories.jsx')]);
  h.reporter.onTestModuleQueued(h.mod('A.stories.jsx'));
  h.reporter.onTestModuleStart(h.mod('A.stories.jsx'));
  h.reporter.onTestCaseResult(h.testCase('A.stories.jsx'));
  h.reporter.onTestModuleEnd(h.mod('A.stories.jsx'));
  h.tick(STALL_LIMIT_MS - 10_000);
  assert.deepEqual(h.exits, [], 'not before the limit');
  h.tick(10_000);
  assert.deepEqual(h.exits, [STALL_EXIT_CODE]);
  const text = h.out.join('');
  assert.match(text, /stopped answering: B\.stories\.jsx/);
  assert.match(text, /never started/);
  assert.doesNotMatch(text, /A\.stories\.jsx/);
});

test('reporter: a started file that goes quiet is named while another keeps reporting', (t) => {
  const h = harness(t);
  h.reporter.onTestRunStart([h.spec('A.stories.jsx'), h.spec('B.stories.jsx')]);
  h.reporter.onTestModuleStart(h.mod('A.stories.jsx'));
  h.reporter.onTestModuleStart(h.mod('B.stories.jsx'));
  for (let i = 0; i < 30; i += 1) {
    h.tick(5_000);
    h.reporter.onTestCaseResult(h.testCase('A.stories.jsx'));
  }
  assert.deepEqual(h.exits, [STALL_EXIT_CODE]);
  const text = h.out.join('');
  assert.match(text, /stopped answering: B\.stories\.jsx/);
  assert.doesNotMatch(text, /stopped answering: A\.stories\.jsx/);
});

test('reporter: a run where every file finishes says nothing and never exits', (t) => {
  const h = harness(t);
  h.reporter.onTestRunStart([h.spec('A.stories.jsx')]);
  h.reporter.onTestModuleStart(h.mod('A.stories.jsx'));
  h.tick(20_000);
  h.reporter.onTestCaseResult(h.testCase('A.stories.jsx'));
  h.reporter.onTestModuleEnd(h.mod('A.stories.jsx'));
  h.reporter.onTestRunEnd();
  h.tick(STALL_LIMIT_MS * 3);
  assert.deepEqual(h.exits, []);
  assert.doesNotMatch(h.out.join(''), /stopped answering/);
  assert.match(h.out.join(''), /longest quiet stretch in one file: 20\.0 s \(A\.stories\.jsx\)/);
});

