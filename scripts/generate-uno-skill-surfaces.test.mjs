import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { artifacts, run } from './generate-uno-skill-surfaces.mjs';

const LINK = '.claude/skills/ui-sdk';
const TARGET = '../../node_modules/@ui-sdk/core/skills/ui-sdk';

/** A repo with one uno skill and an installed `@ui-sdk/core`, its surfaces written and its skill linked. */
function fixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'skill-surfaces-'));
  const write = (rel, text) => {
    const abs = path.join(root, rel);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, text);
  };
  write('skills/uno-a/SKILL.md', '---\nname: uno-a\ndescription: Does a.\n---\n\n# A\n');
  write('node_modules/@ui-sdk/core/package.json', '{"name":"@ui-sdk/core","version":"1.2.3"}');
  write('node_modules/@ui-sdk/core/skills/ui-sdk/SKILL.md', '# Build\n');
  write('docs/engineering/ui-sdk.md', 'Reviewed against ui-sdk `1.2.3`.\n');
  for (const { path: rel, content } of artifacts({ repoRoot: root })) write(rel, content);
  fs.symlinkSync(TARGET, path.join(root, LINK), 'junction');
  const files = () => run({ repoRoot: root }).map(({ file }) => file);
  return { root, write, files };
}

test('a link to the installed skill, reviewed at its version, passes', () => {
  assert.deepEqual(fixture().files(), []);
});

test('a copy in place of the link fails, and so does a link to somewhere else', () => {
  const { root, write, files } = fixture();
  fs.rmSync(path.join(root, LINK));
  write(`${LINK}/SKILL.md`, '# Build\n');
  assert.deepEqual(files(), [LINK]);

  fs.rmSync(path.join(root, LINK), { recursive: true });
  fs.symlinkSync('../../skills/uno-a', path.join(root, LINK), 'junction');
  assert.deepEqual(files(), [LINK]);
});

test('a new version fails until the PLUS page is reviewed against it', () => {
  const { root, write, files } = fixture();
  write('node_modules/@ui-sdk/core/package.json', '{"name":"@ui-sdk/core","version":"1.2.4"}');
  assert.deepEqual(files(), ['docs/engineering/ui-sdk.md']);
  assert.match(run({ repoRoot: root })[0].message, /1\.2\.3, and 1\.2\.4 is installed/);

  write('docs/engineering/ui-sdk.md', 'Reviewed against ui-sdk `1.2.4`.\n');
  assert.deepEqual(files(), []);
});

test('an outdated uno stub fails by name', () => {
  const { write, files } = fixture();
  write('.claude/skills/uno-a/SKILL.md', 'old\n');
  assert.deepEqual(files(), ['.claude/skills/uno-a/SKILL.md']);
});

test('a package that is not installed asks for npm ci', () => {
  const { root } = fixture();
  fs.rmSync(path.join(root, 'node_modules'), { recursive: true });
  assert.match(run({ repoRoot: root })[0].message, /npm ci/);
});
