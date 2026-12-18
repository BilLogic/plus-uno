// The llms.txt generator and check against the real repo: it passes as the repo stands,
// writes the files the deploy serves, and fails on a removed twin.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { REPO_ROOT } from './lib/corpus.mjs';
import { run, write } from './generate-llms-txt.mjs';

const out = () => fs.mkdtempSync(path.join(os.tmpdir(), 'llms-'));

test('the repo as it stands passes', () => {
  assert.deepEqual(run({ repoRoot: REPO_ROOT }), []);
});

test('write puts the index at the root and beside the Storybook, twins under the Storybook', () => {
  const dist = out();
  write(REPO_ROOT, dist);
  assert.ok(fs.existsSync(path.join(dist, 'llms.txt')));
  assert.ok(fs.existsSync(path.join(dist, 'storybook/llms.txt')));
  assert.ok(fs.existsSync(path.join(dist, 'storybook/llms/components/Button.md')));
  assert.deepEqual(run({ repoRoot: REPO_ROOT, dir: path.join(dist, 'storybook') }), []);
});

test('a removed twin in the written output fails the check by name', () => {
  const dist = out();
  write(REPO_ROOT, dist);
  fs.rmSync(path.join(dist, 'storybook/llms/components/Button.md'));
  const findings = run({ repoRoot: REPO_ROOT, dir: path.join(dist, 'storybook') });
  assert.equal(findings.length, 1);
  assert.match(findings[0].message, /Button has no twin/);
});

test('a missing index in the written output fails', () => {
  const dist = out();
  write(REPO_ROOT, dist);
  fs.rmSync(path.join(dist, 'storybook/llms.txt'));
  assert.match(run({ repoRoot: REPO_ROOT, dir: path.join(dist, 'storybook') }).map((f) => f.message).join('\n'), /llms\.txt is missing/);
});
