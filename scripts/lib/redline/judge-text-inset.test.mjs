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
    cohortGrid: true,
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

const ROW_TIGHT = { padding: [6, 4, 6, 4], inset: { left: 4, right: 4, top: 6, bottom: 6 } };

test('text-inset: content-sized siblings (link buttons, header cells, demo frames) are not held to one width', () => {
  const sized = (extra) => [76.5, 80.5, 80.5, 80.5].map((w, i) => tile(i, w, { cohortGrid: false, ...extra }));
  assert.deepEqual(run(sized({ classes: ['plus-btn', 'plus-btn--link'] }), 'text-inset'), []);
  assert.deepEqual(run(sized({ tag: 'th' }), 'text-inset'), []);
  assert.deepEqual(run(sized({}), 'text-inset'), []);
});

test('text-inset: tiles that are grid cells but stack in a column are not held to one width or line count', () => {
  const stacked = [0, 1, 2, 3].map((i) => tile(i, 40 + i * 20, { lines: i % 2 + 1, box: { left: 100, top: i * 60, width: 40 + i * 20, height: 48 } }));
  assert.deepEqual(run(stacked, 'text-inset'), []);
});

test('text-inset: pills, tags and calendar cells keep their own padding', () => {
  const pills = [0, 1, 2].map((i) => tile(i, 40, { ...ROW_TIGHT, radius: 12, box: { left: 100 + i * 70, top: 0, width: 40, height: 24 } }));
  assert.deepEqual(run(pills, 'text-inset'), []);
  const tags = [0, 1, 2].map((i) => tile(i, 40, { ...ROW_TIGHT, radius: 999 }));
  assert.deepEqual(run(tags, 'text-inset'), []);
  const days = [0, 1, 2].map((i) => tile(i, 40, { ...ROW_TIGHT, role: 'gridcell' }));
  assert.deepEqual(run(days, 'text-inset'), []);
  // A square-cornered tile with the same padding is still named.
  assert.equal(run([0, 1, 2].map((i) => tile(i, 40, { ...ROW_TIGHT, radius: 4 })), 'text-inset').length > 0, true);
});

test('text-inset: a line count that varies by content in stacked rows (Option row, Section message) is quiet', () => {
  const rows = [2, 1, 2, 1, 2].map((n, i) => tile(i, 300, { lines: n, cohortGrid: false, box: { left: 100, top: i * 60, width: 300, height: 48 } }));
  assert.deepEqual(run(rows, 'text-inset'), []);
});

test("text-inset: a chip's own parts (a tag's avatar, a change tag's inner tag) keep the chip's padding", () => {
  const avatars = [0, 1, 2].map((i) => tile(i, 40, { ...ROW_TIGHT, radius: 4, classes: ['plus-tag__avatar', 'plus-tag__avatar--agent'] }));
  assert.deepEqual(run(avatars, 'text-inset'), []);
  const changes = [0, 1, 2].map((i) => tile(i, 40, { ...ROW_TIGHT, radius: 4, classes: ['plus-change-tag__tag'] }));
  assert.deepEqual(run(changes, 'text-inset'), []);
  // A tile whose class only shares the word is still named.
  assert.equal(run([0, 1, 2].map((i) => tile(i, 40, { ...ROW_TIGHT, radius: 4, classes: ['plus-tagline'] })), 'text-inset').length > 0, true);
});

test('text-inset: Cards in a row hold different content, so their line counts are not compared; their text still keeps its inset', () => {
  const card = (i, lines, extra = {}) => tile(i, 320, { lines, classes: ['plus-container-card'], ...extra });
  assert.deepEqual(run([card(0, 10), card(1, 7), card(2, 4)], 'text-inset'), []);
  const tight = run([card(0, 1), card(1, 1), card(2, 1, { inset: { left: 24, right: 2, top: 6, bottom: 6 } })], 'text-inset');
  assert.equal(tight.length, 1);
  assert.equal(tight[0].measured, 2);
});
