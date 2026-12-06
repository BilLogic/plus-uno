import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { FLOW_PARTS_FILE, run, summary, write } from './generate-flow-parts.mjs';

test('run() returns drift findings when generated flow-parts file is missing or stale', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'flow-parts-'));
  try {
    const findings = run({ repoRoot: root });
    assert.ok(findings.length > 0);
    assert.match(findings[0].message, /flow-parts/i);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('write() writes valid JSON matching FLOW_PARTS_FILE', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'flow-parts-'));
  try {
    write(root);
    const target = path.join(root, FLOW_PARTS_FILE);
    assert.ok(fs.existsSync(target));
    const content = JSON.parse(fs.readFileSync(target, 'utf8'));
    assert.ok(typeof content === 'object');
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
