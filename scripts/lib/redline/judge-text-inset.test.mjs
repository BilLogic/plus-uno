/**
 * text-inset: text inside a filled tile keeps the side padding token from its
 * edge, side padding is not smaller than top padding, and sibling tiles share
 * a width and a line count for the same field. The bad case is Home's Next 5
 * days: five widths, 6px 4px padding, text 4px from the edge, and a time that
 * wraps in three tiles of five.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { el, run, VALUES } from './fixtures.mjs';

const tile = (i, width, { padding = [6, 8, 6, 8], inset = { left: 8, right: 8, top: 6, bottom: 6 }, lines = 1, ...extra } = {}) =>
  el({
    display: 'flex',
    direction: 'column',
    filled: true,
    cohort: 'g1:1',
    padding,
    textInset: inset,
    box: { left: 100 + i * 70, top: 0, width, height: 48 },
    items: [{ lines }, { lines: 1 }],
    ...extra,
  });

test('text-inset: the floor is the side padding token, read from the token source', () => {
  assert.equal(VALUES.tileInset, 8);
});

test('text-inset: Next 5 days tiles with 6px 4px padding and text 4px from the edge are named', () => {
  const tight = { padding: [6, 4, 6, 4], inset: { left: 4, right: 4, top: 6, bottom: 6 } };
  const tiles = [0, 1, 2, 3, 4].map((i) => tile(i, 60, tight));
  const found = run(tiles, 'text-inset');
  const inset = found.filter((f) => /edge/.test(f.expected));
  const pad = found.filter((f) => /no smaller/.test(f.expected));
  assert.equal(inset.length, 5);
  assert.equal(inset[0].measured, 4);
  assert.equal(inset[0].offset, -4);
  assert.equal(pad.length, 5);
  assert.equal(pad[0].offset, -2);
  assert.ok(found.every((f) => f.severity === 'report'));
});

test('text-inset: five tile widths 50, 64, 50, 61, 50 name the tiles off the shared width', () => {
  const widths = [50, 64, 50, 61, 50];
  const found = run(widths.map((w, i) => tile(i, w)), 'text-inset');
  assert.equal(found.length, 2);
  assert.deepEqual(found.map((f) => f.measured).sort(), [61, 64]);
  assert.deepEqual(found.map((f) => f.offset).sort(), [11, 14]);
});

test('text-inset: a time that wraps to 2 lines in three tiles and 1 in two names the minority', () => {
  const lines = [2, 1, 2, 1, 2];
  const found = run(lines.map((n, i) => tile(i, 60, { lines: n })), 'text-inset');
  assert.equal(found.length, 2);
  assert.ok(found.every((f) => /line/.test(f.expected)));
  assert.deepEqual(found.map((f) => f.measured), [1, 1]);
});

test('text-inset: even tiles with room (8px padding, text 8 from the edge, one width, one line count) are quiet', () => {
  assert.deepEqual(run([0, 1, 2, 3, 4].map((i) => tile(i, 60)), 'text-inset'), []);
});

test('text-inset: a pair of tiles, a Tag or Count chip, and a control are not judged', () => {
  const tight = { padding: [6, 4, 6, 4], inset: { left: 4, right: 4, top: 6, bottom: 6 } };
  assert.deepEqual(run([tile(0, 60, tight), tile(1, 70, tight)], 'text-inset'), []);
  const chips = [0, 1, 2].map((i) => tile(i, 40 + i * 10, { ...tight, classes: ['plus-tag'] }));
  assert.deepEqual(run(chips, 'text-inset'), []);
  const buttons = [0, 1, 2].map((i) => tile(i, 40 + i * 10, { ...tight, control: 'button' }));
  assert.deepEqual(run(buttons, 'text-inset'), []);
});

test('text-inset: filled boxes that are not siblings in one cohort are never compared by width', () => {
  const mixed = [tile(0, 50, { cohort: 'a:1' }), tile(1, 90, { cohort: 'b:1' }), tile(2, 50, { cohort: 'c:1' })];
  assert.deepEqual(run(mixed, 'text-inset'), []);
});
