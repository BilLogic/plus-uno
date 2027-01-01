import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { artifacts, run } from './export-kit-art.mjs';

test('the exported kit SVGs contain resolved light/dark colors', () => {
  const exported = artifacts();
  assert.equal(exported.length, 6);

  const bySuffix = (suffix) => exported.find((entry) => entry.path.endsWith(suffix));
  const summaryLight = bySuffix('session-summary-light.svg');
  const summaryDark = bySuffix('session-summary-dark.svg');
  const partnerLight = bySuffix('partner-mark-light.svg');
  const partnerDark = bySuffix('partner-mark-dark.svg');

  assert.ok(summaryLight && summaryDark && partnerLight && partnerDark);
  assert.notEqual(summaryLight.content, summaryDark.content);
  assert.notEqual(partnerLight.content, partnerDark.content);
  assert.notEqual(bySuffix('card-art-light.svg').content, bySuffix('card-art-dark.svg').content);
  for (const entry of exported) {
    assert.doesNotMatch(entry.content, /var\(--/);
  }
  assert.match(summaryLight.content, /viewBox="0 0 160 90"/);
  assert.match(summaryDark.content, /viewBox="0 0 160 90"/);
  assert.match(partnerLight.content, /viewBox="0 0 64 64"/);
  assert.match(partnerDark.content, /viewBox="0 0 64 64"/);
});

test('run() passes on a fresh export and fails when one SVG drifts from it', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kit-art-check-'));
  try {
    fs.cpSync(path.resolve('design-system/src/tokens'), path.join(tmp, 'design-system/src/tokens'), { recursive: true });
    for (const { path: rel, content } of artifacts()) {
      const abs = path.join(tmp, rel);
      fs.mkdirSync(path.dirname(abs), { recursive: true });
      fs.writeFileSync(abs, content);
    }
    assert.deepEqual(run({ repoRoot: tmp }), []);
    const drifted = artifacts().find((entry) => entry.path.endsWith('session-summary-dark.svg'));
    fs.appendFileSync(path.join(tmp, drifted.path), `<!-- drifted -->${String.fromCharCode(10)}`);
    const findings = run({ repoRoot: tmp });
    assert.equal(findings.length, 1);
    assert.match(findings[0].file, /session-summary-dark\.svg/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
