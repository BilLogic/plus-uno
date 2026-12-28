import assert from 'node:assert/strict';
import test from 'node:test';

import { skipRehearsals } from './rehearsals.mjs';

const files = (...names) => () => names;

test('a change to the eval runs its rehearsals', () => {
  for (const name of ['scripts/eval-ds-usage.mjs', 'scripts/lib/eval-behavior.mjs', 'docs/evals/ds-usage.md', 'package-lock.json']) {
    assert.equal(skipRehearsals({ env: {}, changed: files('README.md', name) }), false, name);
  }
});

test('a component change skips them and says where they run', () => {
  const reason = skipRehearsals({ env: {}, changed: files('design-system/src/components/buttons/Button/Button.jsx', 'scripts/lib/tokens/motion-registry.mjs') });
  assert.match(reason, /REHEARSALS=always/);
});

test('REHEARSALS=always runs them, and SKIP_BROWSER_TESTS wins over it', () => {
  assert.equal(skipRehearsals({ env: { REHEARSALS: 'always' }, changed: files() }), false);
  assert.match(skipRehearsals({ env: { REHEARSALS: 'always', SKIP_BROWSER_TESTS: '1' }, changed: files() }), /quick/);
});

test('with nothing to compare against, they run', () => {
  assert.equal(skipRehearsals({ env: {}, changed: () => { throw new Error('no origin/main'); } }), false);
});
