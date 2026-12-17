/**
 * type-weight follows Typography.mdx and the component docs: medium is right
 * for the xsmall headings (table heads, titles), text beside an icon, choice
 * and field labels and an unread title; the initials clause is gone.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { el, run } from './fixtures.mjs';

const text = (props) => el({ textOnly: true, text: 'Label', fontSize: 14, fontWeight: '400', ...props });

test('type-weight: medium beside an icon, in a field or choice label, in a table head and in an unread title is right', () => {
  const medium = { fontWeight: '500' };
  assert.deepEqual(run([text({ ...medium, textContext: { besideIcon: true } })], 'type-weight'), []);
  assert.deepEqual(run([text({ ...medium, textContext: { inLabel: true } })], 'type-weight'), []);
  assert.deepEqual(run([text({ ...medium, textContext: { inHead: true } })], 'type-weight'), []);
  assert.deepEqual(run([text({ ...medium, textContext: { unread: true } })], 'type-weight'), []);
  assert.deepEqual(run([text({ ...medium, textContext: { titled: true } })], 'type-weight'), []);
});

test('type-weight: medium body text with no source for it still reports; 600 still reports even beside an icon', () => {
  const plain = run([text({ fontWeight: '500', textContext: {} })], 'type-weight');
  assert.equal(plain.length, 1);
  assert.equal(plain[0].expected, 'body weight 400');
  const heavy = run([text({ fontWeight: '600', textContext: { besideIcon: true } })], 'type-weight');
  assert.equal(heavy.length, 1);
  assert.match(heavy[0].expected, /600/);
});

test('type-weight: initials have no weight clause; 600 on them still reports', () => {
  const init = (weight) => text({ classes: ['plus-avatar__initials'], text: 'MK', fontSize: 12, fontWeight: weight });
  assert.deepEqual(run([init('400')], 'type-weight'), []);
  assert.deepEqual(run([init('500')], 'type-weight'), []);
  assert.equal(run([init('600')], 'type-weight').length, 1);
});

test('type-weight: a button, tab, menu or segmented label and a pagination page are medium (Typography § Labels); plain body at 500 still reports', () => {
  const button = el({ id: 'b1', control: 'button', tag: 'button', classes: ['plus-btn'], text: null, children: 1 });
  assert.deepEqual(run([button, text({ parent: 'b1', fontWeight: '500', textContext: { inControl: true } })], 'type-weight'), []);
  const page = el({ id: 'pg', nav: { region: 'pgnav', depth: 1, part: 'row' }, text: null, children: 1 });
  const nav = el({ id: 'pgnav', tag: 'nav' });
  const label = text({ parent: 'pg', fontWeight: '500', textContext: { inControl: true, pagination: true } });
  assert.deepEqual(run([nav, page, label], 'type-weight'), []);
  assert.equal(run([text({ fontWeight: '500', textContext: {} })], 'type-weight').length, 1);
});

test('type-weight: text set in a bound medium style (heading xs / xxs, eyebrow) and chart text are medium; unbound medium body still reports', () => {
  assert.deepEqual(run([text({ fontWeight: '500', textContext: { boundStyle: true } })], 'type-weight'), []);
  assert.deepEqual(run([text({ fontWeight: '500', textContext: { inChart: true } })], 'type-weight'), []);
  assert.equal(run([text({ fontWeight: '500', textContext: { boundStyle: false, inChart: false } })], 'type-weight').length, 1);
});

test('type-weight: a link button in a table row is a control label (medium), not a navigation row; a real nav row at 500 unselected still reports', () => {
  const nav = el({ id: 'tnav', tag: 'nav' });
  const row = el({ id: 'trow', nav: { region: 'tnav', depth: 1, part: 'row' }, text: null, children: 1 });
  const link = (textContext) => text({ parent: 'trow', fontWeight: '500', classes: ['plus-btn', 'plus-btn--link'], textContext });
  assert.deepEqual(run([nav, row, link({ inControl: true, linkButton: true })], 'type-weight'), []);
  assert.equal(run([nav, row, link({ inControl: true })], 'type-weight').length, 1);
});

test('type-weight: one medium name line per item in a list, tile or comment passes; a second medium line in the same item still reports', () => {
  const line = (id, item, weight = '500') => text({ id, fontWeight: weight, textContext: { itemName: item } });
  assert.deepEqual(run([line('a', 'row1'), line('b', 'row2'), line('c', 'row1', '400')], 'type-weight'), []);
  const found = run([line('a', 'row1'), line('b', 'row1')], 'type-weight');
  assert.equal(found.length, 1);
  assert.equal(found[0].at, 'b');
  // Medium with no item behind it still reports.
  assert.equal(run([text({ fontWeight: '500', textContext: {} })], 'type-weight').length, 1);
});

test('type-weight: a menu row label at 400 passes; a button label at 400 still reports', () => {
  assert.deepEqual(run([text({ controlLabel: true, fontWeight: '400', textContext: { inControl: true, inMenu: true } })], 'type-weight'), []);
  assert.equal(run([text({ controlLabel: true, fontWeight: '400', textContext: { inControl: true } })], 'type-weight').length, 1);
});
