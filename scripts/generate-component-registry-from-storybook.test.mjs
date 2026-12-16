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
