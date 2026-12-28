import assert from 'node:assert/strict';
import test from 'node:test';

import { plan } from './test-related.mjs';

const SRC = 'design-system/src/';
const READER = `${SRC}styles/cascade-layers.test.js`;
const NEW_TEST = `${SRC}components/forms-and-inputs/Week/Week.test.jsx`;
const TESTS = [READER, NEW_TEST, `${SRC}components/buttons/Button/Button.test.jsx`];
const M = (file) => ({ status: 'M', file });
const A = (file) => ({ status: 'A', file });
const run = (...changed) => plan(changed, TESTS, [READER]);

test('an edit runs what imports it and every test that reads source', () => {
  assert.deepEqual(run(M(`${SRC}styles/main.scss`)), { files: [`${SRC}styles/main.scss`, READER] });
});

test('a new component runs its own folder, and generated files do not pull in the rest', () => {
  assert.deepEqual(
    run(A(`${SRC}components/forms-and-inputs/Week/Week.jsx`), A(NEW_TEST), M(`${SRC}components/index.js`), M('design-system/agent-views/components.json')),
    { files: [NEW_TEST, READER] },
  );
});

test('a deleted source file or a changed setup runs everything', () => {
  assert.ok(run({ status: 'D', file: `${SRC}lib/x.js` }).all);
  for (const file of ['design-system/vite.config.js', 'package-lock.json']) assert.ok(run(M(file)).all, file);
});

test('a change no test can see runs nothing', () => {
  assert.deepEqual(run(M('scripts/check-harness.mjs')), { files: [] });
});
