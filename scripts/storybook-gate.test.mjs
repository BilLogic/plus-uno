/**
 * `design-system` and `storybook` each answer for the parts of a split suite. GitHub
 * reads a skipped job as a pass, so a lost `!cancelled()`, `needs` or result test would
 * turn a red part green; this holds the wiring, and runs the jobs' own script.
 */

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import test from 'node:test';

const read = (file) => fs.readFileSync(new URL(`../.github/workflows/${file}`, import.meta.url), 'utf8');

/** One job's text: from its key to the next line at the same depth. */
const jobIn = (text, name) =>
  text.match(new RegExp(`^  ${name}:\\n((?:(?: {4}.*)?\\n)*)`, 'm'))?.[1] ?? '';

const SUITES = [
  { summary: 'design-system', parts: 'design-system-part', workflow: read('design-system-tests.yml') },
  { summary: 'storybook', parts: 'storybook-part', needs: '[storybook-part, docs-examples]', workflow: read('storybook-gate.yml') },
];

for (const { summary, parts, needs = parts, workflow } of SUITES) {
  test(`${summary} waits for the parts, runs unless the run is canceled, and reads their result`, () => {
    const job = jobIn(workflow, summary);
    assert.ok(job.includes(`    needs: ${needs}\n`));
    assert.match(job, /^ {4}if: \$\{\{ !cancelled\(\) \}\}$/m);
    assert.ok(job.includes(`          RESULT: \${{ needs.${parts}.result }}\n`));
    assert.doesNotMatch(job, /continue-on-error/);
  });

  test(`${summary} passes on success alone`, () => {
    const script = jobIn(workflow, summary).match(/run: \|\n((?: {10}.*\n)+)/)[1];
    const status = (RESULT) =>
      spawnSync('bash', ['-e', '-c', script], { env: { ...process.env, RESULT } }).status;
    assert.equal(status('success'), 0);
    for (const result of ['failure', 'cancelled', 'skipped', '']) {
      assert.notEqual(status(result), 0, `'${result}' must fail the job`);
    }
  });

  test(`${parts} covers the whole suite`, () => {
    const job = jobIn(workflow, parts);
    const listed = JSON.parse(job.match(/^ {8}part: (\[.*\])$/m)[1]);
    assert.deepEqual(listed, listed.map((_, i) => i + 1), 'parts count up from 1');
    assert.match(job, /-- --shard=\$\{\{ matrix\.part \}\}\/\$\{\{ strategy\.job-total \}\}/);
    assert.match(job, /^ {6}fail-fast: false$/m);
    assert.doesNotMatch(job, /continue-on-error/);
  });
}

test('storybook measures the parts together against the size floor', () => {
  const { workflow } = SUITES[1];
  assert.match(jobIn(workflow, 'storybook'), /check-storybook\.mjs --json reports\/\*\/storybook-report\.json/);
  assert.match(jobIn(workflow, 'storybook-part'), /if-no-files-found: error/);
});

test('storybook answers for the docs example parts too, on success alone', () => {
  const { workflow } = SUITES[1];
  const job = jobIn(workflow, 'storybook');
  assert.ok(job.includes('          EXAMPLES: ${{ needs.docs-examples.result }}\n'));
  const step = job.slice(job.indexOf('- name: Every docs-examples part passed'));
  assert.match(step, /^ {8}if: \$\{\{ !cancelled\(\) \}\}$/m);
  const script = step.match(/run: \|\n((?: {10}.*\n)+)/)[1];
  const status = (EXAMPLES) => spawnSync('bash', ['-e', '-c', script], { env: { ...process.env, EXAMPLES } }).status;
  assert.equal(status('success'), 0);
  for (const result of ['failure', 'cancelled', 'skipped', '']) assert.notEqual(status(result), 0, `'${result}' must fail the job`);
  const parts = jobIn(workflow, 'docs-examples');
  assert.deepEqual(JSON.parse(parts.match(/^ {8}part: (\[.*\])$/m)[1]), [1, 2, 3]);
  assert.match(parts, /-- --shard=\$\{\{ matrix\.part \}\}\/\$\{\{ strategy\.job-total \}\}/);
  assert.match(parts, /^ {6}fail-fast: false$/m);
  assert.doesNotMatch(parts, /continue-on-error/);
});

test('a started run repeats each result as a status, and only success is green', () => {
  const job = jobIn(SUITES[1].workflow, 'report-started-run');
  assert.match(job, /^ {4}needs: \[storybook, docs-chrome, docs-fit-links\]$/m);
  assert.match(job, /^ {4}if: \$\{\{ !cancelled\(\) && github\.event_name == 'workflow_dispatch' \}\}$/m);
  const script = job.match(/run: \|\n((?: {10}.*\n|\n)+)/)[1];
  const { stdout, status } = spawnSync('bash', ['-e', '-c', `gh() { echo "$@"; }\n${script}`], {
    encoding: 'utf8',
    env: { ...process.env, RESULTS: 'storybook=success docs-chrome=failure docs-fit-links=skipped', GITHUB_SHA: 'abc' },
  });
  assert.equal(status, 0);
  const said = stdout.trim().split('\n').map((line) => line.match(/state=(\w+) -f context=(\S+)/).slice(1).join(' '));
  assert.deepEqual(said, ['success storybook', 'failure docs-chrome', 'failure docs-fit-links']);
});
