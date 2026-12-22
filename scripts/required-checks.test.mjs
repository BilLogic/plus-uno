/**
 * The merge rule waits for eight checks by name, on every pull request. A renamed
 * job, a path filter or a branch filter leaves one that never reports, and an `if`
 * that skips a job reads as a pass. This holds the three workflows to that.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const REQUIRED = {
  'check-harness.yml': ['harness'],
  'storybook-gate.yml': ['storybook', 'docs-chrome', 'docs-fit-links', 'design-system'],
  'uno-bot-checks.yml': ['typecheck', 'tests', 'conformance'],
};

for (const [file, jobs] of Object.entries(REQUIRED)) {
  const text = fs.readFileSync(new URL(`../.github/workflows/${file}`, import.meta.url), 'utf8');

  test(`${file} runs on every pull request, with no filter`, () => {
    assert.match(text, /^on:\n {2}pull_request:\n {2}workflow_dispatch: \{\}\n/m);
  });

  for (const job of jobs) {
    test(`${file} reports a check named ${job}`, () => {
      const body = text.match(new RegExp(`^  ${job}:\\n((?:(?: {4}.*)?\\n)*)`, 'm'))?.[1];
      assert.ok(body, `no job '${job}'`);
      assert.doesNotMatch(body, /^ {4}name:/m, 'a `name:` would rename the check');
      assert.doesNotMatch(body, /continue-on-error/);
      // `design-system` answers for its parts; storybook-gate.test.mjs holds its `if`.
      if (job !== 'design-system') assert.doesNotMatch(body, /^ {4}(if|needs):/m);
    });
  }
}

test('redline-stories.yml skips a draft, and runs once it is marked ready', () => {
  const text = fs.readFileSync(new URL('../.github/workflows/redline-stories.yml', import.meta.url), 'utf8');
  assert.match(text, /^ {4}if: github\.event_name != 'pull_request' \|\| !github\.event\.pull_request\.draft$/m);
  assert.match(text, /^ {4}types: \[opened, synchronize, reopened, ready_for_review\]$/m, 'without `ready_for_review`, a pull request opened as a draft would merge unchecked');
});
