/**
 * The stall watchdog in a real Vitest run: a fixture file whose test spins
 * forever, so its per-test timeout can never fire, must end the run fast,
 * exit 3, naming that file and only that file; the same run without it must
 * pass and say nothing.
 *
 * It spawns the Vitest the root lockfile installs, so it runs where that
 * install is: the storybook-gate job (`npm run test:storybook-watchdog`), not
 * `test:scripts`, whose job installs no Vitest. The hook-level unit tests, which
 * need nothing installed, are `scripts/lib/storybook-watchdog.test.mjs`.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { STALL_EXIT_CODE } from '../../storybook-watchdog.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(here, '../../../..');
const CONFIG = path.join(here, 'vitest.config.mjs');
// The installed Vitest's own CLI, beside the entry an import resolves to: nothing is fetched.
const VITEST = path.join(path.dirname(fileURLToPath(import.meta.resolve('vitest'))), '..', 'vitest.mjs');

const run = (filter) => {
  const started = Date.now();
  const r = spawnSync(process.execPath, [VITEST, 'run', '--config', CONFIG, ...(filter ? [filter] : [])], {
    cwd: REPO_ROOT,
    encoding: 'utf8',
    timeout: 60_000,
    env: { ...process.env, CI: '1', NO_COLOR: '1' },
  });
  return { ...r, output: `${r.stdout}\n${r.stderr}`, seconds: (Date.now() - started) / 1000 };
};

test('a file that never answers ends the run fast, exit 3, naming that file only', () => {
  const r = run();
  assert.equal(r.signal, null, `killed from outside, not ended by the watchdog:\n${r.output}`);
  assert.equal(r.status, STALL_EXIT_CODE, r.output);
  assert.match(r.output, /stopped answering: hang\.fixture\.mjs/);
  assert.doesNotMatch(r.output, /stopped answering: quick\.fixture\.mjs/);
  assert.ok(r.seconds < 30, `took ${r.seconds}s`);
});

test('a run where every file answers passes and says nothing', () => {
  const r = run('quick');
  assert.equal(r.status, 0, r.output);
  assert.doesNotMatch(r.output, /stopped answering/);
});
