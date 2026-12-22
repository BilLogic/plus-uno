import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { artifacts, run } from './generate-uno-skill-surfaces.mjs';

const SKILL = '---\nname: ui-sdk\ndescription: Builds interfaces.\n---\n\n# Build\n';

/** A repo with one uno skill and an installed `@ui-sdk/core`, its surfaces written. */
function fixture(extra = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'skill-surfaces-'));
  const write = (rel, text) => {
    const abs = path.join(root, rel);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, text);
  };
  const files = {
    'skills/uno-a/SKILL.md': '---\nname: uno-a\ndescription: Does a.\n---\n\n# A\n',
    'node_modules/@ui-sdk/core/package.json': '{"name":"@ui-sdk/core","version":"1.2.3"}',
    'node_modules/@ui-sdk/core/LICENSE': 'Apache License\n',
    'node_modules/@ui-sdk/core/skills/ui-sdk/SKILL.md': SKILL,
    'node_modules/@ui-sdk/core/skills/ui-sdk/references/testing.md': '# Test it\n',
    ...extra,
  };
  for (const [rel, text] of Object.entries(files)) if (text !== null) write(rel, text);
  return { root, write };
}

const publish = ({ root, write }) => artifacts({ repoRoot: root }).forEach(({ path: rel, content }) => write(rel, content));

test('the ui-sdk skill is copied whole and unedited, with the version it came from', () => {
  const { root } = fixture();
  const byPath = Object.fromEntries(artifacts({ repoRoot: root }).map((a) => [a.path, a.content]));
  assert.equal(byPath['.claude/skills/ui-sdk/SKILL.md'], SKILL);
  assert.equal(byPath['.claude/skills/ui-sdk/references/testing.md'], '# Test it\n');
  assert.equal(byPath['.claude/skills/ui-sdk/.source'], '@ui-sdk/core@1.2.3:skills/ui-sdk\n');
  assert.equal(byPath['.claude/skills/ui-sdk/LICENSE'], 'Apache License\n');
  assert.ok(byPath['.claude/skills/uno-a/SKILL.md']);
});

test('a published copy passes; an edited, outdated or leftover file fails by name', () => {
  const repo = fixture();
  publish(repo);
  assert.deepEqual(run({ repoRoot: repo.root }), []);

  repo.write('.claude/skills/ui-sdk/SKILL.md', `${SKILL}edited\n`);
  repo.write('.claude/skills/ui-sdk/references/gone.md', 'old\n');
  repo.write('node_modules/@ui-sdk/core/package.json', '{"name":"@ui-sdk/core","version":"1.2.4"}');
  assert.deepEqual(
    run({ repoRoot: repo.root }).map((f) => f.file).sort(),
    ['.claude/skills/ui-sdk/.source', '.claude/skills/ui-sdk/SKILL.md', '.claude/skills/ui-sdk/references/gone.md'],
  );
});

test('a package that is not installed asks for npm ci', () => {
  const { root } = fixture({ 'node_modules/@ui-sdk/core/skills/ui-sdk/SKILL.md': null });
  assert.match(run({ repoRoot: root })[0].message, /npm ci/);
});
