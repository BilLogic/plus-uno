import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { checkRoster, barrelContainers, glossaryContainers, titleNames, visibleChildren, stageContainers, tileTexts, readRoster } from './container-roster.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const EIGHT = ['Frame', 'Page', 'Section', 'Card', 'Table', 'Modal', 'Panel', 'Popup'];
const agreeing = () => ({ roster: EIGHT, layers: { glossary: EIGHT, overview: EIGHT, 'agent-view list': EIGHT, 'components index': EIGHT, 'Storybook titles': EIGHT, 'guidelines stages': EIGHT }, children: [], purposes: {}, uses: {}, tiles: {} });

test('layers that name the same eight containers pass', () => {
  assert.deepEqual(checkRoster(agreeing()), []);
});

test('a layer that drops a container fails and names the layer', () => {
  const m = agreeing();
  m.layers.glossary = EIGHT.filter((n) => n !== 'Card');
  assert.deepEqual(checkRoster(m), ['glossary is missing the Card container']);
});

test('a layer that adds a container the barrel does not export fails', () => {
  const m = agreeing();
  m.layers.overview = [...EIGHT, 'Form'];
  assert.deepEqual(checkRoster(m), ['overview names Form, which the @/components barrel does not export']);
});

test('a renamed container fails as one drop and one add', () => {
  const m = agreeing();
  m.layers['components index'] = EIGHT.map((n) => (n === 'Modal' ? 'Dialog' : n));
  assert.equal(checkRoster(m).length, 2);
});

test('a container whose title has a visible child fails', () => {
  const m = agreeing();
  m.children = [{ title: 'Components/Containers/Page/Reference screens', file: 'p/R.stories.jsx' }];
  assert.deepEqual(checkRoster(m), ['Components/Containers/Page/Reference screens (p/R.stories.jsx) shows Page as a folder in Storybook; tag the stories !dev']);
});

test('a container with two agent files, or none, or one in the wrong place fails', () => {
  const m = agreeing();
  m.agentFiles = {
    Panel: ['design-system/src/components/containers/Panel/index.md', 'design-system/agent-views/containers/Panel.md'],
    Popup: [],
    Card: ['design-system/src/components/containers/Card/index.md'],
    Section: ['design-system/agent-views/containers/Section.md'],
  };
  assert.deepEqual(checkRoster(m), [
    'Panel has 2 generated agent files (design-system/src/components/containers/Panel/index.md, design-system/agent-views/containers/Panel.md); a container has exactly one',
    'Popup has 0 generated agent files (none); a container has exactly one',
    "Section's agent file is design-system/agent-views/containers/Section.md; it belongs at design-system/src/components/containers/Section/index.md",
  ]);
});

test('a row or a tile that differs from its page purpose fails', () => {
  const m = agreeing();
  m.purposes = { Card: 'A container for one object.', Frame: 'The app frame.' };
  m.uses = { Card: 'A raised container.', Frame: 'The app frame.' };
  m.tiles = { Frame: 'The app frame, retyped.' };
  assert.deepEqual(checkRoster(m), [
    'the agent-view list row for Card differs from its page purpose',
    'the overview tile for Frame differs from its page purpose',
  ]);
  assert.deepEqual(checkRoster({ ...agreeing(), purposes: { Card: undefined }, uses: { Card: 'x' } }), ['Card\'s page states no purpose="…" for its row to repeat']);
});

test('the guidelines stages are read up to what the stage goes on to settle', () => {
  const text = '| **1. Container** | The shell and overlays (`Frame`, `Page`) and what fills each slot, such as the `Sidebar` | x |\n| **2. Blocks** | The `Section` and `Card` shells on the grid, and which pattern governs | y |';
  assert.deepEqual(stageContainers(text), ['Frame', 'Page', 'Section', 'Card']);
});

test('hand-typed overview tiles are read by name and text', () => {
  assert.deepEqual(tileTexts('<ThumbTile hero="components-containers-card" title="Card">A container.</ThumbTile>'), { Card: 'A container.' });
});

test('the barrel names a container once its folder exists and it is exported; ListPage is a starter', () => {
  const src = "export { default as Frame } from './Frame';\nexport { Popup } from '@/components';\nexport { default as Panel, PanelBody } from './Panel';\n// ListPage stays out";
  assert.deepEqual(barrelContainers(src, ['Frame', 'Panel', 'Popup', 'ListPage']), ['Frame', 'Popup', 'Panel']);
});

test('the glossary entry is read from the Container term', () => {
  const text = '**Container**:\nAn arrangement of things: **Frame**, **Page** and Popup. There is no Form container: x.\n\n**Frame**:\nx';
  assert.deepEqual(glossaryContainers(text), ['Frame', 'Page', 'Popup']);
});

test('titles name the container by their second segment, and only a visible nested title is a child', () => {
  const files = [
    { file: 'a.stories.jsx', text: "export default {\n    title: 'Components/Containers/Page',\n    tags: ['!dev', '!autodocs'],\n};" },
    { file: 'b.stories.jsx', text: "export default {\n    title: 'Components/Containers/Page/Reference screens',\n    tags: ['!dev'],\n};" },
    { file: 'c.stories.jsx', text: "export default {\n    title: 'Components/Containers/Card/Examples',\n};" },
    { file: 'd.mdx', text: '<Meta title="Components/Containers/Popup" tags={[\'manifest\']} />' },
  ];
  assert.deepEqual(titleNames(files), ['Card', 'Page', 'Popup']);
  assert.deepEqual(visibleChildren(files), [{ title: 'Components/Containers/Card/Examples', file: 'c.stories.jsx' }]);
});

test('readRoster reads the barrel and every layer of this repo, so agreement is never two empty lists', () => {
  const { roster, layers } = readRoster(REPO_ROOT);
  assert.ok(roster.length > 0, 'the barrel read found no container');
  assert.deepEqual(Object.keys(layers), Object.keys(agreeing().layers));
  for (const [layer, names] of Object.entries(layers)) assert.ok(names.length > 0, `${layer} read as empty`);
});
