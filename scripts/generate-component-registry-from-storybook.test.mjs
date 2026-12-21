// `figmaMeta.deliberate` is a record the weekly DS precedence check obeys by
// staying silent, so a malformed one must fail the generator rather than
// mute the check by accident.
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { deliberateOf } from './generate-component-registry-from-storybook.js';

const PROPS = { size: { type: 'enum', values: ['small', 'large'] } };

test('a record of declared props, each with a one-line reason, passes through as written', () => {
  const record = { size: 'Code sizes the textarea; the library sizes it by its frame.' };
  assert.deepEqual(deliberateOf(record, 'Textarea', PROPS), record);
});

test('a record that is not an object of prop → reason fails', () => {
  for (const bad of [null, 'size', ['size'], 3]) {
    assert.throws(() => deliberateOf(bad, 'Textarea', PROPS), /must be an object/, JSON.stringify(bad));
  }
});

test('an empty, blank, multi-line or non-string reason fails', () => {
  for (const reason of ['', '   ', 'one\ntwo', 3]) {
    assert.throws(() => deliberateOf({ size: reason }, 'Textarea', PROPS), /one-line reason/, JSON.stringify(reason));
  }
});

test('a prop figmaMeta.props does not declare fails', () => {
  assert.throws(() => deliberateOf({ sise: 'typo' }, 'Textarea', PROPS), /names no prop/);
});

// A set's published key is what an agent imports by; a set without one sends
// the agent back to library search, so the registry may not carry one.
import { keyProblems } from './generate-component-registry-from-storybook.js';

const KEY = '9148f7dd1a54116f4d159d84ebc48a2b6932622d';
const registryWith = (set, pattern) => ({
  components: { Accordion: { figma: { sets: [set] } } },
  patterns: { 'Template/Frame': pattern },
});
const GOOD_SET = { name: 'Accordion', componentSetNodeId: '1:1', key: KEY, keyType: 'COMPONENT_SET' };
const GOOD_PATTERN = { componentSetNodeId: '2:2', key: KEY, keyType: 'COMPONENT_SET' };

test('every set and pattern with a 40-hex key and a node type has no key problem', () => {
  assert.deepEqual(keyProblems(registryWith(GOOD_SET, GOOD_PATTERN)), []);
});

test('a component set without a key is named', () => {
  const { key, ...bare } = GOOD_SET;
  assert.deepEqual(keyProblems(registryWith(bare, GOOD_PATTERN)), [
    'Accordion / Accordion (1:1): no published key',
  ]);
});

test('a template without a key is named', () => {
  const { key, ...bare } = GOOD_PATTERN;
  assert.deepEqual(keyProblems(registryWith(GOOD_SET, bare)), [
    'Template/Frame (2:2): no published key',
  ]);
});

test('a malformed key or an unknown key type fails', () => {
  assert.equal(keyProblems(registryWith({ ...GOOD_SET, key: 'nope' }, GOOD_PATTERN)).length, 1);
  assert.equal(keyProblems(registryWith(GOOD_SET, { ...GOOD_PATTERN, keyType: 'FRAME' })).length, 1);
});

// A component whose docs page folded into another page keeps its registry entry,
// declared by that page, and points at it.
import { foldedEntriesOf } from './generate-component-registry-from-storybook.js';

const FOLDED_PAGE = 'design-system/src/templates/Page/Page.mdx';
const foldedSource = (record) => `export const foldedFigmaMeta = ${JSON.stringify(record)};\n\n<Meta of={PageStories} />\n`;

test('each key of foldedFigmaMeta is an entry of its own, with the Storybook id of the page that documents it', () => {
  const entries = foldedEntriesOf(`${process.cwd()}/${FOLDED_PAGE}`, foldedSource({
    PageHeader: { source: 'design-system/src/components/layout-and-structure/PageHeader/PageHeader.jsx', figma: { fileKey: 'F', sets: [{ name: 'Page header', componentSetNodeId: '1:2' }] } },
  }));
  assert.equal(entries.length, 1);
  assert.equal(entries[0].name, 'PageHeader');
  assert.equal(entries[0].entry.code.mdxPath, undefined, 'no mdxPath unless the record names one');
  assert.equal(entries[0].entry.code.storybookId, 'components-containers-page--docs');
  assert.equal(entries[0].entry.code.source, 'design-system/src/components/layout-and-structure/PageHeader/PageHeader.jsx');
  assert.deepEqual(entries[0].entry.figma.sets, [{ name: 'Page header', componentSetNodeId: '1:2' }]);
});

test('a page with no foldedFigmaMeta adds no entry, and a record without a source or sets fails', () => {
  assert.deepEqual(foldedEntriesOf(`${process.cwd()}/${FOLDED_PAGE}`, '<Meta of={PageStories} />\n'), []);
  assert.throws(() => foldedEntriesOf(`${process.cwd()}/${FOLDED_PAGE}`, foldedSource({ PageHeader: { figma: { sets: [] } } })), /needs a source and figma\.sets/);
});

test('a record that names an mdxPath makes that page the component\'s own doc', () => {
  const entries = foldedEntriesOf(`${process.cwd()}/${FOLDED_PAGE}`, foldedSource({
    Dialog: { source: 'design-system/src/components/messaging/Dialog/Dialog.jsx', mdxPath: 'design-system/src/templates/Modal/Modal.mdx', figma: { sets: [] } },
  }));
  assert.equal(entries[0].entry.code.mdxPath, 'design-system/src/templates/Modal/Modal.mdx');
});
