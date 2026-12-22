/**
 * The `design-system` job answers for the parts of the unit suite. GitHub reads a
 * skipped job as a pass, so a lost `!cancelled()`, `needs` or result test would turn a
 * red part green; this holds the wiring, and runs the job's own script.
 */

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import test from 'node:test';

const workflow = fs.readFileSync(
  new URL('../.github/workflows/storybook-gate.yml', import.meta.url),
  'utf8',
);

/** One job's text: from its key to the next line at the same depth. */
const jobIn = (text, name) =>
  text.match(new RegExp(`^  ${name}:\\n((?:(?: {4}.*)?\\n)*)`, 'm'))?.[1] ?? '';

test('design-system waits for the parts, runs unless the run is canceled, and reads their result', () => {
  const job = jobIn(workflow, 'design-system');
  assert.match(job, /^ {4}needs: design-system-part$/m);
  assert.match(job, /^ {4}if: \$\{\{ !cancelled\(\) \}\}$/m);
  assert.match(job, /^ {10}RESULT: \$\{\{ needs\.design-system-part\.result \}\}$/m);
  assert.doesNotMatch(job, /continue-on-error/);
});

test('design-system passes on success alone', () => {
  const script = jobIn(workflow, 'design-system').match(/run: \|\n((?: {10}.*\n)+)/)[1];
  const status = (RESULT) =>
    spawnSync('bash', ['-e', '-c', script], { env: { ...process.env, RESULT } }).status;
  assert.equal(status('success'), 0);
  for (const result of ['failure', 'cancelled', 'skipped', '']) {
    assert.notEqual(status(result), 0, `'${result}' must fail the job`);
  }
});

test('the parts cover the whole suite', () => {
  const job = jobIn(workflow, 'design-system-part');
  const parts = JSON.parse(job.match(/^ {8}part: (\[.*\])$/m)[1]);
  assert.deepEqual(parts, parts.map((_, i) => i + 1), 'parts count up from 1');
  assert.ok(job.includes('-- --shard=${{ matrix.part }}/${{ strategy.job-total }}\n'));
  assert.match(job, /^ {6}fail-fast: false$/m);
  assert.doesNotMatch(job, /continue-on-error/);
});
