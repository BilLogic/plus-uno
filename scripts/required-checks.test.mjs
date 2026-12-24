/**
 * The merge rule waits for eight checks by name. Five report on every pull request:
 * a renamed job or a filter leaves one that never reports. Three report on a batch
 * branch alone, so a single pull request shows them waiting and can only land in a
 * batch. A job skipped by an `if` reads as a pass, so none of the eight may have one
 * that could skip it. This holds the four workflows to that.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const EVERY_PULL_REQUEST = /^on:\n {2}pull_request:\n {2}workflow_dispatch: \{\}\n/m;
const EVERY_BATCH = /^on:\n {2}push:\n {4}branches: \['ci\/\*\*'\]\n {2}workflow_dispatch: \{\}\n/m;

const REQUIRED = {
  'check-harness.yml': { on: EVERY_PULL_REQUEST, jobs: ['harness'] },
  'design-system-tests.yml': { on: EVERY_PULL_REQUEST, jobs: ['design-system'] },
  'uno-bot-checks.yml': { on: EVERY_PULL_REQUEST, jobs: ['typecheck', 'tests', 'conformance'] },
  'storybook-gate.yml': { on: EVERY_BATCH, jobs: ['storybook', 'docs-chrome', 'docs-fit-links'] },
};

/** These answer for their parts; storybook-gate.test.mjs holds their `if`. */
const SUMMARIES = ['design-system', 'storybook'];

const read = (file) => fs.readFileSync(new URL(`../.github/workflows/${file}`, import.meta.url), 'utf8');

for (const [file, { on, jobs }] of Object.entries(REQUIRED)) {
  const text = read(file);

  test(`${file} runs ${on === EVERY_BATCH ? 'on every batch branch' : 'on every pull request'}, with no other filter`, () => {
    assert.match(text, on);
  });

  for (const job of jobs) {
    test(`${file} reports a check named ${job}`, () => {
      const body = text.match(new RegExp(`^  ${job}:\\n((?:(?: {4}.*)?\\n)*)`, 'm'))?.[1];
      assert.ok(body, `no job '${job}'`);
      assert.doesNotMatch(body, /^ {4}name:/m, 'a `name:` would rename the check');
      assert.doesNotMatch(body, /continue-on-error/);
      if (!SUMMARIES.includes(job)) assert.doesNotMatch(body, /^ {4}(if|needs):/m);
    });
  }
}

test('no pull-request workflow has a job named like a check only a batch may report', () => {
  for (const file of fs.readdirSync(new URL('../.github/workflows/', import.meta.url))) {
    const text = read(file);
    if (!/^ {2}pull_request:/m.test(text)) continue;
    for (const job of REQUIRED['storybook-gate.yml'].jobs) {
      assert.doesNotMatch(text, new RegExp(`^  ${job}:$`, 'm'), `${file} would report ${job} on a pull request`);
    }
  }
});

test('the full-checks label starts the gate on the pull request\'s own branch', () => {
  const text = read('full-checks.yml');
  assert.match(text, /^ {4}types: \[opened, reopened, synchronize, labeled\]$/m);
  assert.match(text, /contains\(github\.event\.pull_request\.labels\.\*\.name, 'full-checks'\)/);
  assert.match(text, /BRANCH: \$\{\{ github\.head_ref \}\}\n {8}run: gh workflow run storybook-gate\.yml .*--ref "\$BRANCH"/);
});
