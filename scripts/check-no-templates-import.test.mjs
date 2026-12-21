import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { HISTORICAL_EXEMPTIONS, REPO_ROOT, run } from './check-no-templates-import.mjs';

const RETIRED = `@/${'templates'}`;

function makeTree(files) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'no-templates-import-'));
  for (const [rel, text] of Object.entries(files)) {
    const abs = path.join(root, rel);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, text, 'utf8');
  }
  return root;
}

test('passes on a clean tree and skips only the exact exempted historical paths', () => {
  const files = {
    'design-system/src/flows/Home.jsx': "import { Frame, Button } from '@/components';\nexport default () => <Frame><Button text='Hi' /></Frame>;\n",
  };
  for (const rel of Object.keys(HISTORICAL_EXEMPTIONS)) {
    files[rel] = `historical note mentioning \`${RETIRED}\`\n`;
  }
  const root = makeTree(files);
  try {
    assert.deepEqual(run({ repoRoot: root }), []);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('fails on a planted @/templates import in code or docs', () => {
  const root = makeTree({
    'prototypes/demo/App.jsx': `import { Button } from '@/components';\nimport { Card } from '${RETIRED}';\nexport default () => <Card><Button text="Go" /></Card>;\n`,
    'design-system/src/components/ai/Foo.jsx': `import Card from '${RETIRED}/Card';\nexport default Card;\n`,
  });
  try {
    const findings = run({ repoRoot: root });
    assert.equal(findings.length, 2);
    assert.equal(findings[0].file, 'design-system/src/components/ai/Foo.jsx');
    assert.equal(findings[0].line, 1);
    assert.equal(findings[1].file, 'prototypes/demo/App.jsx');
    assert.equal(findings[1].line, 2);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('does not skip non-exempted ADRs, eval files, or changelogs', () => {
  const root = makeTree({
    'docs/adr/099-other.md': `Use \`${RETIRED}\`.\n`,
    'docs/evals/scenarios/ds-usage/sample/expected.json': `{"import": "from '${RETIRED}'"}\n`,
  });
  try {
    const findings = run({ repoRoot: root });
    assert.equal(findings.length, 2);
    assert.deepEqual(
      findings.map((f) => f.file),
      ['docs/adr/099-other.md', 'docs/evals/scenarios/ds-usage/sample/expected.json'],
    );
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('every historical exemption points at a real file with a written reason', () => {
  for (const [rel, reason] of Object.entries(HISTORICAL_EXEMPTIONS)) {
    assert.ok(typeof reason === 'string' && reason.trim().length > 10, `${rel} needs a clear reason`);
    assert.ok(fs.existsSync(path.join(REPO_ROOT, rel)), `${rel} exists in the repo`);
  }
});
