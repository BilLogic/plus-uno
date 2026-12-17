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

test('write() writes valid JSON matching FLOW_PARTS_FILE with Login Part keys', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'flow-parts-'));
  try {
    const loginSrc = path.join(process.cwd(), 'design-system/src/flows/login');
    const loginDest = path.join(root, 'design-system/src/flows/login');
    fs.mkdirSync(loginDest, { recursive: true });
    for (const f of fs.readdirSync(loginSrc)) {
      fs.copyFileSync(path.join(loginSrc, f), path.join(loginDest, f));
    }
    const screensLoginSrc = path.join(process.cwd(), 'design-system/src/screens/login');
    const screensLoginDest = path.join(root, 'design-system/src/screens/login');
    fs.cpSync(screensLoginSrc, screensLoginDest, { recursive: true });
    write(root);
    const target = path.join(root, FLOW_PARTS_FILE);
    assert.ok(fs.existsSync(target));
    const content = JSON.parse(fs.readFileSync(target, 'utf8'));
    assert.ok(typeof content === 'object');
    assert.ok(content.Login, 'has Login flow');
    assert.ok(content.Login.LoginCard, 'has LoginCard part key');
    assert.ok(content.Login.LoginPage, 'has LoginPage part key');
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
