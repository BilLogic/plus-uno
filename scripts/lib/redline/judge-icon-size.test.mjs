/** icon-size follows Icons.mdx § Sizes. */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { btn, el, run } from './fixtures.mjs';

const icon = (props) => el({ tag: 'i', classes: ['plus-icon', 'fa-solid', 'fa-circle'], fontSize: 16, box: { width: 16, height: 16 }, ...props });

test('icon-size: the angle match is the angle or chevron glyph, not a triangle', () => {
  // fa-triangle-exclamation is an alert mark: a plain 16, not an angle that must be 12.
  assert.deepEqual(run([icon({ classes: ['plus-icon', 'fa-solid', 'fa-triangle-exclamation'] })], 'icon-size'), []);
  // A real angle drawn 16 still reports.
  const bad = run([icon({ classes: ['plus-icon', 'fa-solid', 'fa-angle-down'] })], 'icon-size');
  assert.equal(bad.length, 1);
  assert.equal(bad[0].expected, 'angle or chevron icon is 12');
  assert.equal(run([icon({ classes: ['plus-icon', 'fa-solid', 'fa-chevron-right'] })], 'icon-size').length, 1);
  assert.deepEqual(run([icon({ classes: ['plus-icon', 'fa-solid', 'fa-angles-right'], fontSize: 12, box: { width: 12, height: 12 } })], 'icon-size'), []);
});

test('icon-size: 12 is right in compact controls, tags, statuses and table heads; plain controls take 16', () => {
  const small = { fontSize: 12, box: { width: 12, height: 12 } };
  const compact = btn({ id: 'c', box: { width: 60, height: 24 } });
  assert.deepEqual(run([compact, icon({ parent: 'c', ...small })], 'icon-size'), []);
  const tag = el({ id: 't', classes: ['plus-tag'] });
  assert.deepEqual(run([tag, icon({ parent: 't', ...small })], 'icon-size'), []);
  const status = el({ id: 's', classes: ['plus-status'] });
  assert.deepEqual(run([status, icon({ parent: 's', ...small })], 'icon-size'), []);
  assert.deepEqual(run([icon({ ...small, inTableHead: true })], 'icon-size'), []);
  // A default 32 Button with a 12 glyph is off: 16 is the default beside 14 text.
  const normal = btn({ id: 'n', box: { width: 80, height: 32 } });
  const found = run([normal, icon({ parent: 'n', ...small })], 'icon-size');
  assert.equal(found.length, 1);
  assert.equal(found[0].expected, 'icon inside a control is 16');
});

test('icon-size: 24 is the glyph an Avatar or Tile draws, never a plain icon', () => {
  const big = { fontSize: 24, box: { width: 24, height: 24 } };
  const avatar = el({ id: 'a', classes: ['plus-avatar'] });
  assert.deepEqual(run([avatar, icon({ parent: 'a', ...big })], 'icon-size'), []);
  const tile = el({ id: 'tl', classes: ['plus-tile'] });
  assert.deepEqual(run([tile, icon({ parent: 'tl', ...big })], 'icon-size'), []);
  assert.equal(run([icon(big)], 'icon-size').length, 1);
});
