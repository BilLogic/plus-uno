/**
 * Tests for the Storybook gate's stall watchdog.
 *
 * A story file whose page or worker stops answering never trips a per-test
 * timeout: the timer that would fire lives in the thing that stopped. The job
 * then sat at its own limit with no file named. The watchdog runs in Vitest's
 * main process instead, so it is asserted two ways: the clock that decides,
 * with a fake `now`, and a real Vitest run of a fixture file that never answers,
 * which must end fast, non-zero, naming that file and only that file. The same
 * run without the hanging file must say nothing and pass.
 *
 * Run: npm run test:scripts
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { STALL_EXIT_CODE, createStallWatch } from './storybook-watchdog.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(here, '../..');
const FIXTURE_CONFIG = path.join(here, '__fixtures__/stall-watchdog/vitest.config.mjs');

const clock = () => {
  let t = 0;
  return { now: () => t, advance: (ms) => { t += ms; } };
};

test('a file that reports nothing for the limit is stalled, and named', () => {
  const c = clock();
  const watch = createStallWatch({ limitMs: 1000, now: c.now });
  watch.start('/r/A.stories.jsx');
  watch.start('/r/B.stories.jsx');
  c.advance(600);
  watch.touch('/r/A.stories.jsx');
  c.advance(500);
  assert.deepEqual(watch.stalled(), [{ file: '/r/B.stories.jsx', quietMs: 1100 }]);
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

const runFixture = (filter) => {
  const started = Date.now();
  const run = spawnSync(
    'npx',
    ['vitest', 'run', '--config', FIXTURE_CONFIG, ...(filter ? [filter] : [])],
    { cwd: REPO_ROOT, encoding: 'utf8', timeout: 60_000, env: { ...process.env, CI: '1', NO_COLOR: '1' } },
  );
  return { ...run, output: `${run.stdout}\n${run.stderr}`, seconds: (Date.now() - started) / 1000 };
};

test('a real run with a file that never answers ends fast, failing, naming that file', () => {
  const run = runFixture();
  assert.equal(run.signal, null, `the run was killed from outside, not ended by the watchdog:\n${run.output}`);
  assert.equal(run.status, STALL_EXIT_CODE, run.output);
  assert.match(run.output, /stopped answering: hang\.fixture\.mjs/);
  assert.doesNotMatch(run.output, /stopped answering: quick\.fixture\.mjs/);
  assert.ok(run.seconds < 30, `took ${run.seconds}s`);
});

test('a real run where every file answers says nothing and passes', () => {
  const run = runFixture('quick');
  assert.equal(run.status, 0, run.output);
  assert.doesNotMatch(run.output, /stopped answering/);
});
