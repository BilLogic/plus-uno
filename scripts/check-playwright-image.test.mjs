import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { images, lockedVersion, run } from './check-playwright-image.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function tree({ locked, workflow }) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'playwright-image-'));
  if (locked !== undefined) {
    fs.writeFileSync(path.join(root, 'package-lock.json'), JSON.stringify({ packages: locked ? { 'node_modules/playwright': { version: locked } } : {} }));
  }
  if (workflow !== undefined) {
    fs.mkdirSync(path.join(root, '.github/workflows'), { recursive: true });
    fs.writeFileSync(path.join(root, '.github/workflows/gate.yml'), workflow);
  }
  return root;
}

const job = (tag) => `jobs:\n  storybook:\n    container:\n      image: mcr.microsoft.com/playwright:${tag}\n`;

test('the repo passes: its workflow image names the locked Playwright version', () => {
  assert.deepEqual(run({ repoRoot: REPO_ROOT }), []);
  assert.ok(images(REPO_ROOT).length >= 1);
  assert.match(lockedVersion(REPO_ROOT), /^\d+\.\d+\.\d+$/);
});

test('a matching tag passes and a stale tag fails at its line', () => {
  assert.deepEqual(run({ repoRoot: tree({ locked: '1.65.1', workflow: job('v1.65.1-noble') }) }), []);
  const [finding, ...rest] = run({ repoRoot: tree({ locked: '1.66.0', workflow: job('v1.65.1-noble') }) });
  assert.deepEqual(rest, []);
  assert.equal(finding.file, '.github/workflows/gate.yml');
  assert.equal(finding.line, 4);
  assert.match(finding.message, /v1\.65\.1.*1\.66\.0/);
});

test('nothing to compare is a finding, not a pass', () => {
  assert.match(run({ repoRoot: tree({ locked: '1.65.1', workflow: 'jobs: {}\n' }) })[0].message, /no workflow/);
  assert.match(run({ repoRoot: tree({ locked: '1.65.1' }) })[0].message, /no workflow/);
  assert.match(run({ repoRoot: tree({ locked: null, workflow: job('v1.65.1-noble') }) })[0].message, /resolves no `playwright`/);
});

test('an image named only in a comment does not count', () => {
  const root = tree({ locked: '1.65.1', workflow: '# runs in mcr.microsoft.com/playwright:v1.0.0-noble\njobs: {}\n' });
  assert.deepEqual(images(root), []);
});
