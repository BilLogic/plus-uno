// The prop-name rule, mutation-tested: each rule proven by a fixture that breaks it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findingsOf, run } from './check-prop-names.mjs';
import { BARE_BOOLEANS, allowedProps, isName, ruleFor } from './lib/prop-names.mjs';

const facts = (...components) => ({ components });
const comp = (name, ...props) => ({ name, source: `design-system/src/${name}.jsx`, props: props.map(([n, type]) => ({ name: n, type })) });

test('an old is… state prop with no bare alias or exception is a finding that names the bare prop', () => {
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

test('an old is… prop kept beside its bare prop passes as an alias', () => {
  const aliased = comp('Widget', ['disabled', 'bool'], ['isDisabled', 'bool'], ['open', 'bool'], ['isOpen', 'bool']);
  assert.deepEqual(findingsOf(facts(aliased), []), []);
});

test('a bare name that is not a boolean is no alias for the old is… prop', () => {
  assert.equal(findingsOf(facts(comp('Widget', ['open', 'string'], ['isOpen', 'bool'])), []).length, 1);
});

test('loading and selected pass in either spelling until one is picked', () => {
  const both = comp('Widget', ['loading', 'bool'], ['isLoading', 'bool'], ['selected', 'bool'], ['isSelected', 'bool']);
  assert.deepEqual(findingsOf(facts(both), []), []);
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

test('an allowed old is… name passes for its component only', () => {
  const { component, prop } = allowedProps()[0];
  assert.deepEqual(findingsOf(facts(comp(component, [prop, 'bool']))), []);
  assert.equal(findingsOf(facts(comp('Elsewhere', [prop, 'bool']))).length, 1);
});

test('an old is… name of unknown or missing type is judged as a boolean', () => {
  for (const type of [null, undefined, 'unknown']) assert.equal(ruleFor({ name: 'isDisabled', type })?.use, 'disabled', String(type));
  assert.equal(findingsOf(facts(comp('Widget', ['isOpen', null])), []).length, 1);
});

test('ruleFor reads one rule for every caller', () => {
  assert.equal(ruleFor({ name: 'isDisabled', type: 'bool' }).use, 'disabled');
  assert.equal(ruleFor({ name: 'isDisabled', type: 'string' }), null);
  assert.equal(ruleFor({ name: 'disabled', type: 'bool' }), null);
});

test('the tree has no unallowed old is… or variant/tone prop', () => {
  assert.deepEqual(run(), []);
});
