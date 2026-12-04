// The legacy-file ban, through its interface: given these files, it fails or passes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { CORE_KEY, LEGACY_KEY, run, sourcesOf } from './check-legacy-figma-file.mjs';

const src = (path, text) => ({ path, text });
const findings = (...sources) => run({ sources });

test('a link to the legacy file fails, pointing at its first line', () => {
  const mdx = [
    'intro',
    `figmaLink="https://www.figma.com/design/${LEGACY_KEY}/x?node-id=1-2"`,
    `fileKey: '${LEGACY_KEY}'`,
  ].join('\n');
  const found = findings(src('design-system/src/components/A/A.mdx', mdx));
  assert.equal(found.length, 1, 'one finding per file');
  assert.equal(found[0].file, 'design-system/src/components/A/A.mdx');
  assert.equal(found[0].line, 2);
  assert.match(found[0].message, /2 line\(s\)/);
});

test('the key fails anywhere: config, tests and generated files get no exemption', () => {
  assert.equal(findings(src('agents/uno-bot/wrangler.toml', `FIGMA_FILE_KEY = "${LEGACY_KEY}"`)).length, 1);
  assert.equal(findings(src('agents/uno-bot/tests/x.test.ts', `const KEY = "${LEGACY_KEY}";`)).length, 1);
  assert.equal(findings(src('design-system/figma/component-registry.json', `"fileKey": "${LEGACY_KEY}"`)).length, 1);
});

test('Core links and other Figma files pass', () => {
  const text = [
    `https://www.figma.com/design/${CORE_KEY}/PLUS-Design-System---Core?node-id=1-2`,
    'https://www.figma.com/design/W0qzhXWxFsMwSJzkdV2yal/Web-App-Specs',
    'the BS4 Foundation library, named in prose',
  ].join('\n');
  assert.deepEqual(findings(src('docs/a.md', text)), []);
});

test('a nested checkout in the working copy is skipped, not read as a file', () => {
  // CI checks plus-uno-blueprint out under .sibling-repos/; git lists an
  // untracked nested repository as its directory, which is no file to read.
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'legacy-figma-'));
  try {
    execFileSync('git', ['init', '-q'], { cwd: root });
    fs.writeFileSync(path.join(root, 'a.md'), 'plain\n');
    const nested = path.join(root, '.sibling-repos', 'other');
    fs.mkdirSync(nested, { recursive: true });
    execFileSync('git', ['init', '-q'], { cwd: nested });
    fs.writeFileSync(path.join(nested, 'b.md'), 'plain\n');
    assert.deepEqual(sourcesOf(root).map((s) => s.path), ['a.md']);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
