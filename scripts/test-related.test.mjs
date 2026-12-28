import assert from 'node:assert/strict';
import test from 'node:test';

import { leftToCi, plan } from './test-related.mjs';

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

const SCREEN_TEST = `${SRC}flows/home/Home.test.jsx`;
const SCREEN_READER = `${SRC}flows/shared/flowTimes.test.js`;
const skips = (...changed) => leftToCi(changed, [...TESTS, SCREEN_TEST, SCREEN_READER], [READER, SCREEN_READER]);

test('an edit to shared parts leaves the screen tests to CI, keeping one that reads source', () => {
  assert.deepEqual(skips(M(`${SRC}components/buttons/Button/Button.jsx`), M(`${SRC}lib/onePress.js`)), [SCREEN_TEST]);
  assert.deepEqual(skips(M(`${SRC}components/buttons/Button/Button.jsx`), M(`${SRC}components/index.js`)), [SCREEN_TEST]);
});

test('an edit to a screen, or anywhere else in the source, runs the screen tests', () => {
  const button = M(`${SRC}components/buttons/Button/Button.jsx`);
  for (const file of [`${SRC}flows/home/HomePage.jsx`, `${SRC}screens/home/x.jsx`, `${SRC}storybook-docs/lib/focused.js`]) {
    assert.deepEqual(skips(button, M(file)), [], file);
  }
  assert.deepEqual(skips(M('scripts/check-harness.mjs')), []);
});
