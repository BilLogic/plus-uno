import assert from 'node:assert/strict';
import test from 'node:test';

import { plan } from './test-related.mjs';

const READER = 'design-system/src/styles/cascade-layers.test.js';
const M = (file) => ({ status: 'M', file });

test('a source change runs what imports it and every test that reads source', () => {
  assert.deepEqual(plan([M('design-system/src/styles/main.scss')], [READER]), {
    files: ['design-system/src/styles/main.scss', READER],
  });
});

test('a deleted source file or a changed setup runs everything', () => {
  assert.ok(plan([{ status: 'D', file: 'design-system/src/lib/x.js' }], [READER]).all);
  for (const file of ['design-system/vite.config.js', 'package-lock.json']) assert.ok(plan([M(file)], [READER]).all, file);
});

test('a change no test can see runs nothing', () => {
  assert.deepEqual(plan([M('scripts/check-harness.mjs')], [READER]), { files: [] });
});
