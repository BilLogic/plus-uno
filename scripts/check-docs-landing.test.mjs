/**
 * Every assertion in `check:docs-landing`, watched failing.
 *
 * Each red case hands the check a deliberately broken page or registry and
 * asserts the specific complaint; each has a green twin, so a check that simply
 * always failed would not pass this file. The real tree is the check's own to
 * report; what it covers is counted here.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { PAGES, REGISTRY, checkPage, checkRegistry, heroIds, run } from './check-docs-landing.mjs';
import { policyTree } from './lib/policy-tree.mjs';

const COLOR = 'design-system/src/styles/Colors.mdx';
const landing = (id = 'foundations-visual-color') =>
  `<Meta of={S} />\n\n<DocsLanding\n    page="${id}"\n    eyebrow="Foundation"\n    title="Color"\n    purpose="One line."\n/>\n`;

test('a page with a landing whose id has a hero is silent: the green twin', () => {
  assert.deepEqual(checkPage({ file: COLOR, source: landing(), id: 'foundations-visual-color', heroes: ['foundations-visual-color'] }), []);
});

test('a page with no landing fails', () => {
  const found = checkPage({
    file: COLOR,
    source: '<Meta of={S} />\n\n<FoundationHero title="Color" summary="x" />\n',
    id: 'foundations-visual-color',
    heroes: ['foundations-visual-color'],
  });
  assert.ok(found.some((m) => /has no <DocsLanding>/.test(m)), found.join('\n'));
});

test('a landing naming a different page than the file is caught', () => {
  const found = checkPage({ file: COLOR, source: landing('foundations-visual-border'), id: 'foundations-visual-color', heroes: ['foundations-visual-color', 'foundations-visual-border'] });
  assert.ok(found.some((m) => /page="foundations-visual-border".*foundations-visual-color/.test(m)), found.join('\n'));
});

test('a page whose id has no hero in the registry fails', () => {
  const found = checkPage({ file: COLOR, source: landing(), id: 'foundations-visual-color', heroes: [] });
  assert.ok(found.some((m) => /no hero in the registry/.test(m)), found.join('\n'));
});

test('the old opener left beside the landing is caught', () => {
  const found = checkPage({ file: COLOR, source: `${landing()}\n<FoundationHero title="Color" summary="x" />\n`, id: 'foundations-visual-color', heroes: ['foundations-visual-color'] });
  assert.ok(found.some((m) => /FoundationHero/.test(m)), found.join('\n'));
});

test('a registry naming a page the check does not cover fails', () => {
  const found = checkRegistry({ heroes: ['foundations-visual-color', 'foundations-ghost'], pages: [{ id: 'foundations-visual-color' }] });
  assert.ok(found.some((m) => /foundations-ghost/.test(m)), found.join('\n'));
  assert.deepEqual(checkRegistry({ heroes: ['foundations-visual-color'], pages: [{ id: 'foundations-visual-color' }] }), []);
});

test('heroIds reads the registry keys and nothing else', () => {
  const src = "export const HEROES = {\n  'foundations-visual-color': { Hero: A, description: 'x' },\n  'foundations-visual-border': { Hero: B, description: 'y' },\n};\nconst other = { 'not-a-hero': 1 };\n";
  assert.deepEqual(heroIds(src), ['foundations-visual-color', 'foundations-visual-border']);
});

test('a hero with no description fails', () => {
  const src = "export const HEROES = {\n  'foundations-visual-color': { Hero: A },\n};\n";
  const found = checkRegistry({ heroes: heroIds(src), pages: [{ id: 'foundations-visual-color' }], source: src });
  assert.ok(found.some((m) => /no description/.test(m)), found.join('\n'));
});

test('coverage of the real tree: Color, the 21 other Foundations pages, the 6 Motion pages, the 5 Sound pages, all 14 Patterns pages and all 8 Containers pages and Table', () => {
  const ids = PAGES.map((p) => p.id);
  assert.equal(ids.filter((id) => id.startsWith('patterns-')).length, 14);
  assert.equal(ids.filter((id) => id.startsWith('components-containers-')).length, 8);
  assert.ok(ids.includes('components-text-and-data-display-table'));
  assert.equal(ids.filter((id) => id.startsWith('foundations-')).length, 39);
  assert.equal(ids.filter((id) => id.startsWith('foundations-expression-motion-')).length, 6);
  assert.equal(ids.filter((id) => id.startsWith('foundations-expression-sound-')).length, 5);
  assert.ok(ids.includes('foundations-visual-color'));
  assert.ok(REGISTRY.endsWith('hero-registry.jsx'));
});

test('run passes a tree whose page opens with its landing, and names the page that does not', () => {
  const page = 'design-system/src/storybook-docs/patterns/New.mdx';
  const verdict = (opener) => {
    const { root, done } = policyTree({
      'storybook.taxonomy.json': JSON.stringify({ rootSources: { Patterns: ['design-system/src/storybook-docs/patterns/'] } }),
      [REGISTRY]: "export const HEROES = {\n  'patterns-new': {\n    Hero: A,\n    description: 'x',\n  },\n};\n",
      [page]: `<Meta title="Patterns/New" />\n\n${opener}\n`,
    });
    try {
      return run({ repoRoot: root });
    } finally {
      done();
    }
  };
  assert.deepEqual(verdict('<DocsLanding page="patterns-new" />'), []);
  const found = verdict('# New');
  assert.equal(found.length, 1);
  assert.equal(found[0].file, page);
  assert.match(found[0].message, /has no <DocsLanding>/);
});

test('a Patterns page still opening with <Title> fails', () => {
  const source = "<DocsLanding page=\"patterns-states-empty\" />\n<Title>Empty</Title>\n";
  const found = checkPage({ file: 'Empty.mdx', source, id: 'patterns-states-empty', heroes: ['patterns-states-empty'] });
  assert.ok(found.some((m) => /<Title>/.test(m)), found.join('\n'));
});

test('a landing page with a body Contents block fails; without one it is silent', () => {
  const heroes = ['foundations-visual-color'];
  for (const block of ['<FoundationContents />', '<Contents />', '<nav aria-label="Contents">x</nav>', '## Contents']) {
    const found = checkPage({ file: COLOR, source: `${landing()}\n${block}\n`, id: 'foundations-visual-color', heroes });
    assert.ok(found.some((m) => /body Contents block/.test(m)), `${block}: ${found.join('\n')}`);
  }
  assert.deepEqual(checkPage({ file: COLOR, source: `${landing()}\nThe right rail lists the contents.\n`, id: 'foundations-visual-color', heroes }), []);
});

test('an overview card naming a hero the registry lacks fails', () => {
  const source = `${landing('components-containers-overview')}\n<TypeCard hero="templates-ghost" title="Ghost" />\n<TypeCard hero="components-containers-overview" title="Real" />\n`;
  const found = checkPage({ file: 'Overview.mdx', source, id: 'components-containers-overview', heroes: ['components-containers-overview'] });
  assert.equal(found.length, 1, found.join('\n'));
  assert.match(found[0], /hero="templates-ghost"/);
});

test('an overview thumbnail naming a hero the registry lacks fails', () => {
  const source = `${landing('patterns-overview')}\n<ThumbTile hero="patterns-ghost" title="Ghost" span="wide" />\n<ThumbTile hero="patterns-overview" title="Real" />\n`;
  const found = checkPage({ file: 'Overview.mdx', source, id: 'patterns-overview', heroes: ['patterns-overview'] });
  assert.equal(found.length, 1, found.join('\n'));
  assert.match(found[0], /hero="patterns-ghost"/);
});

test('coverage follows fixture titles and taxonomy sources, including attached pages, and leaves Flows and Screens out', async (t) => {
  const fs = await import('node:fs');
  const os = await import('node:os');
  const path = await import('node:path');
  const { coveredPages } = await import('./check-docs-landing.mjs');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'landing-pages-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const files = {
    'storybook.taxonomy.json': JSON.stringify({ rootSources: { Containers: ['design-system/src/components/containers/'], Patterns: ['design-system/src/storybook-docs/patterns/'], Flows: ['design-system/src/flows/'], Screens: ['design-system/src/screens/'] } }),
    'design-system/src/components/containers/New.mdx': 'import * as S from "./New.stories.js";\n<Meta of={S} name="Usage guide" />',
    'design-system/src/components/containers/New.stories.js': 'export default { title: "Components/Containers/New page" };',
    'design-system/src/styles/New.mdx': '<Meta title="Foundations/New foundation" />',
    'design-system/src/storybook-docs/patterns/New.mdx': '<Meta title="Patterns/New pattern" />',
    'design-system/src/Other.mdx': '<Meta title="Components/Other" />',
    'design-system/src/flows/Overview.mdx': '<Meta title="Flows/Overview" />',
    'design-system/src/screens/Overview.mdx': '<Meta title="Screens/Overview" />',
  };
  for (const [file, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    fs.writeFileSync(path.join(root, file), text);
  }
  assert.deepEqual(coveredPages(root), [
    { file: 'design-system/src/components/containers/New.mdx', id: 'components-containers-new-page' },
    { file: 'design-system/src/storybook-docs/patterns/New.mdx', id: 'patterns-new-pattern' },
    { file: 'design-system/src/styles/New.mdx', id: 'foundations-new-foundation' },
  ]);
});
