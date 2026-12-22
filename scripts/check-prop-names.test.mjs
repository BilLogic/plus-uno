// The prop-name rule, mutation-tested: each rule proven by a fixture that breaks it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findingsOf, run } from './check-prop-names.mjs';
import { BARE_BOOLEANS, isName, ruleFor } from './lib/prop-names.mjs';
import { messagesOf, policyTree } from './lib/policy-tree.mjs';

const facts = (...components) => ({ components });
const comp = (name, ...props) => ({ name, source: `design-system/src/${name}.jsx`, props: props.map(([n, type]) => ({ name: n, type })) });

test('an old is… state prop with no bare alias is a finding that names the bare prop', () => {
  for (const bare of BARE_BOOLEANS) {
    const old = isName(bare);
    const found = findingsOf(facts(comp('Widget', [old, 'bool'])));
    assert.equal(found.length, 1, old);
    assert.match(found[0].message, new RegExp(`name it \`${bare}\``));
  }
});

test('the is… name is the bare name with a capital', () => {
  assert.equal(isName('readOnly'), 'isReadOnly');
  assert.equal(isName('open'), 'isOpen');
  assert.equal(isName('checked'), 'isChecked');
});

test('an old is… prop is a finding even beside its bare prop', () => {
  const aliased = comp('Widget', ['disabled', 'bool'], ['isDisabled', 'bool'], ['open', 'bool'], ['isOpen', 'bool']);
  assert.deepEqual(
    findingsOf(facts(aliased)).map((f) => f.message),
    ['Widget `isDisabled`: name it `disabled`', 'Widget `isOpen`: name it `open`'],
  );
});

test('a bare name that is not a boolean is no alias for the old is… prop', () => {
  assert.equal(findingsOf(facts(comp('Widget', ['open', 'string'], ['isOpen', 'bool']))).length, 1);
});

test('loading and selected pass in either spelling until one is picked', () => {
  const both = comp('Widget', ['loading', 'bool'], ['isLoading', 'bool'], ['selected', 'bool'], ['isSelected', 'bool']);
  assert.deepEqual(findingsOf(facts(both)), []);
});

test('variant and tone stay forbidden whatever their type and even beside appearance', () => {
  const found = findingsOf(facts(comp('Widget', ['appearance', 'oneOf'], ['variant', 'oneOf'], ['tone', 'string'])));
  assert.deepEqual(found.map((f) => f.message), ['Widget `variant`: name it `appearance`', 'Widget `tone`: name it `appearance or type`']);
});

test('bare props, handlers, and is… props ui-sdk lacks (isLoading, isSelected) are not findings', () => {
  const clean = comp(
    'Widget',
    ['disabled', 'bool'],
    ['readOnly', 'bool'],
    ['required', 'bool'],
    ['open', 'bool'],
    ['checked', 'bool'],
    ['invalid', 'bool'],
    ['isLoading', 'bool'],
    ['isSelected', 'bool'],
    ['defaultOpen', 'bool'],
    ['onOpenChange', 'func'],
    ['selected', 'string or instanceOf'],
    ['appearance', 'oneOf'],
  );
  assert.deepEqual(findingsOf(facts(clean)), []);
});

test('an old is… name of unknown or missing type is judged as a boolean', () => {
  for (const type of [null, undefined, 'unknown']) assert.equal(ruleFor({ name: 'isDisabled', type })?.use, 'disabled', String(type));
  assert.equal(findingsOf(facts(comp('Widget', ['isOpen', null]))).length, 1);
});

test('ruleFor reads one rule for every caller', () => {
  assert.equal(ruleFor({ name: 'isDisabled', type: 'bool' }).use, 'disabled');
  assert.equal(ruleFor({ name: 'isDisabled', type: 'string' }), null);
  assert.equal(ruleFor({ name: 'disabled', type: 'bool' }), null);
});

test('sub-component props are checked and reported with their parent name', () => {
  const pagination = {
    ...comp('Pagination', ['currentPage', 'number']),
    subComponents: [{ name: 'Navigator', props: [{ name: 'isDisabled', type: 'bool' }] }],
  };
  assert.deepEqual(
    findingsOf(facts(pagination)).map((f) => f.message),
    ['Pagination.Navigator `isDisabled`: name it `disabled`'],
  );
});

test('isInboxOpen is flagged and points to inboxOpen', () => {
  const found = findingsOf(facts(comp('Sidebar', ['isInboxOpen', 'bool'])));
  assert.deepEqual(found.map((f) => f.message), ['Sidebar `isInboxOpen`: name it `inboxOpen`']);
});

test('run reads the facts file of the tree it is given: bare props pass, an old name is named', () => {
  const verdict = (component) => {
    const { root, done } = policyTree({ 'design-system/agent-views/components.json': JSON.stringify(facts(component)) });
    try {
      return messagesOf(run, root);
    } finally {
      done();
    }
  };
  assert.deepEqual(verdict(comp('Widget', ['disabled', 'bool'])), []);
  assert.deepEqual(verdict(comp('Widget', ['isDisabled', 'bool'])), ['Widget `isDisabled`: name it `disabled`']);
});
