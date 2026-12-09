// The prototype scaffold, run for real inside a throwaway tree. The script
// takes its repo root from its own location, so each case runs a copy of it
// under a temporary root and never writes into the real prototypes/ folder.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SCRIPT = 'skills/uno-prototype/scripts/scaffold-prototype.sh';

/** A temp repo holding a copy of the script and an empty prototypes/ folder. */
function fixture() {
  const root = mkdtempSync(path.join(tmpdir(), 'scaffold-'));
  mkdirSync(path.join(root, path.dirname(SCRIPT)), { recursive: true });
  copyFileSync(path.join(REPO_ROOT, SCRIPT), path.join(root, SCRIPT));
  mkdirSync(path.join(root, 'prototypes'));
  writeFileSync(path.join(root, 'prototypes/README.md'), '# Prototypes\n');
  return root;
}

const scaffold = (root, slug) =>
  spawnSync('bash', [path.join(root, SCRIPT), slug], { encoding: 'utf8' });

test('an empty prototypes folder scaffolds on the default first port', () => {
  const root = fixture();
  try {
    const r = scaffold(root, 'first-one');
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /dev port 3001/);
    assert.match(readFileSync(path.join(root, 'prototypes/first-one/vite.config.js'), 'utf8'), /port: 3001/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('a folder that already holds a prototype gets the next port', () => {
  const root = fixture();
  try {
    assert.equal(scaffold(root, 'first-one').status, 0);
    const r = scaffold(root, 'second-one');
    assert.equal(r.status, 0, r.stderr);
    assert.match(readFileSync(path.join(root, 'prototypes/second-one/vite.config.js'), 'utf8'), /port: 3002/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('the scaffolded page is an area page: no breadcrumb', () => {
  const root = fixture();
  try {
    assert.equal(scaffold(root, 'area-page').status, 0);
    const app = readFileSync(path.join(root, 'prototypes/area-page/src/App.jsx'), 'utf8');
    assert.doesNotMatch(app, /Breadcrumb/);
    assert.match(app, /<PageHeader title="Area page"/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('the spec validator finishes its checks on a spec that declares nothing', () => {
  const root = mkdtempSync(path.join(tmpdir(), 'spec-'));
  try {
    const spec = path.join(root, 'spec.md');
    writeFileSync(spec, 'plain text\nno heading here\n');
    const out = spawnSync('bash', [path.join(REPO_ROOT, 'skills/uno-prototype/scripts/validate-spec.sh'), spec], { encoding: 'utf8' });
    assert.equal(out.status, 1);
    assert.match(out.stderr, /\[fail\] spec incomplete/, 'the summary line is reached, so no check was skipped');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
