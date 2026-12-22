import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { artifacts, run } from './generate-uno-skill-surfaces.mjs';

const LINK = '.claude/skills/ui-sdk';
const TARGET = '../../node_modules/@ui-sdk/core/skills/ui-sdk';

/** The PLUS page, reviewed at a version, with the steps a new version asks for. */
const page = (version) => `# Page

1. A list from another section.

## Updating ui-sdk

Reviewed against ui-sdk \`${version}\`.

1. Read the changes: diff <old> <new>,
   both packages.
2. Run the test.

After the list.
`;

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
  write('node_modules/@ui-sdk/react/package.json', '{"name":"@ui-sdk/react","version":"1.2.3"}');
  write('node_modules/@ui-sdk/core/skills/ui-sdk/SKILL.md', '# Build\n');
  write('docs/engineering/ui-sdk.md', page('1.2.3'));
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
  write('node_modules/@ui-sdk/react/package.json', '{"name":"@ui-sdk/react","version":"1.2.4"}');
  assert.deepEqual(files(), ['docs/engineering/ui-sdk.md']);
  assert.match(run({ repoRoot: root })[0].message, /1\.2\.3, and 1\.2\.4 is installed/);

  write('docs/engineering/ui-sdk.md', page('1.2.4'));
  assert.deepEqual(files(), []);
});

test("the failure lists the page's own steps, with both versions filled in", () => {
  const { root, write } = fixture();
  write('node_modules/@ui-sdk/core/package.json', '{"name":"@ui-sdk/core","version":"1.2.4"}');
  write('node_modules/@ui-sdk/react/package.json', '{"name":"@ui-sdk/react","version":"1.2.4"}');
  const [{ message }] = run({ repoRoot: root });
  assert.deepEqual(message.split('\n').slice(1).map((line) => line.trim()), ['1. Read the changes: diff 1.2.3 1.2.4, both packages.', '2. Run the test.']);
});

test('ui-sdk packages at two versions fail once, naming both', () => {
  const { root, write, files } = fixture();
  write('node_modules/@ui-sdk/react/package.json', '{"name":"@ui-sdk/react","version":"1.2.4"}');
  assert.deepEqual(files(), ['docs/engineering/ui-sdk.md']);
  assert.match(run({ repoRoot: root })[0].message, /@ui-sdk\/core 1\.2\.3 and @ui-sdk\/react 1\.2\.4/);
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
