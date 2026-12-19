/**
 * list-axes and row-pitch: the rows of one repeated list share an icon axis,
 * a title axis, a trailing axis and one pitch. The bad case is the Home To do
 * list as measured at 1280: the Certified row's 36 leading box puts its ring
 * 2 off the icon column and its title 4 off the text column, and its taller
 * box shifts the pitch.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { el, run } from './fixtures.mjs';
import { judgeWithPasses } from './judge.mjs';
import { RULES } from './rules/index.mjs';
import { VALUES } from './fixtures.mjs';

const row = (listId, top, axes, extra = {}) =>
  el({
    display: 'flex',
    direction: 'row',
    listId,
    axes,
    box: { left: 276, top, width: 630, height: 41, ...(extra.box ?? {}) },
    items: [{ lines: 0 }, { lines: 1 }, { lines: 0 }],
    ...extra,
    ...(extra.box ? { box: { left: 276, top, width: 630, height: 41, ...extra.box } } : {}),
  });

const GOOD = { mark: 292, title: 316, trail: 905 };
const todo = (certified) => [
  row('l1', 100, GOOD),
  row('l1', 157, GOOD),
  row('l1', 214, GOOD),
  row('l1', 271, certified ?? GOOD, certified ? { box: { height: 45 } } : {}),
];

test('list-axes: the To do list with its Certified row off by 2 and 4 names the row on each axis', () => {
  const found = run(todo({ mark: 294, title: 320, trail: 905 }), 'list-axes');
  assert.equal(found.length, 2);
  const mark = found.find((f) => /icon/.test(f.expected));
  const title = found.find((f) => /title/.test(f.expected));
  assert.equal(mark.offset, 2);
  assert.equal(mark.measured, 294);
  assert.equal(title.offset, 4);
  assert.equal(title.measured, 320);
  assert.equal(mark.severity, 'report');
});

test('list-axes: rows on one icon axis, one title axis and one trailing end are quiet and each draws a guide', () => {
  const { findings, passes } = judgeWithPasses(
    { width: 1280, height: 900, elements: todo() },
    { ...VALUES, rules: RULES.filter((r) => r.id === 'list-axes') },
  );
  assert.deepEqual(findings, []);
  assert.ok(passes.some((p) => p.guide?.axis === 'x' && p.guide.at === 292));
  assert.ok(passes.some((p) => p.guide?.axis === 'x' && p.guide.at === 316));
});

test('list-axes: a trailing control that ends 6 short is named; a row with no trailing control is left out of that axis', () => {
  const rows = todo();
  rows[1].axes = { mark: 292, title: 316, trail: 899 };
  rows[2].axes = { mark: 292, title: 316, trail: null };
  const found = run(rows, 'list-axes');
  assert.equal(found.length, 1);
  assert.equal(found[0].offset, -6);
});

test('list-axes: rows without a mark are not held to the title axis of rows with one (a menu with some icons)', () => {
  const rows = [
    row('m', 0, { mark: 20, title: 44, trail: null }),
    row('m', 32, { mark: 20, title: 44, trail: null }),
    row('m', 64, { mark: null, title: 20, trail: null }),
    row('m', 96, { mark: null, title: 20, trail: null }),
    row('m', 128, { mark: 20, title: 44, trail: null }),
  ];
  assert.deepEqual(run(rows, 'list-axes'), []);
});

test('list-axes: the Sidebar (icon centers on one axis, labels on one axis) stays quiet; two rows and rows in other lists are not compared', () => {
  const side = [20, 20, 20, 20].map((mark, i) => row('nav', 100 + i * 32, { mark, title: 44, trail: i === 1 ? 240 : null }));
  assert.deepEqual(run(side, 'list-axes'), []);
  assert.deepEqual(run([row('a', 0, GOOD), row('a', 40, { ...GOOD, mark: 300 })], 'list-axes'), []);
  assert.deepEqual(run([row('a', 0, GOOD), row('b', 40, { ...GOOD, mark: 300 }), row('c', 80, GOOD)], 'list-axes'), []);
});

test('list-axes: rows side by side (not a column) share no axis', () => {
  const side = [0, 1, 2].map((i) => row('t', 0, { mark: 10 + i * 5, title: 30, trail: null }, { box: { left: i * 100 } }));
  assert.deepEqual(run(side, 'list-axes'), []);
});

test('row-pitch: a taller Certified row breaks the pitch and is named; equal rows are quiet', () => {
  const bad = run(
    [row('l', 0, GOOD), row('l', 57, GOOD), row('l', 114, GOOD), row('l', 175, GOOD)],
    'row-pitch',
  );
  assert.equal(bad.length, 1);
  assert.equal(bad[0].measured, 61);
  assert.equal(bad[0].offset, 4);
  assert.equal(bad[0].severity, 'report');
  assert.deepEqual(run([row('l', 0, GOOD), row('l', 57, GOOD), row('l', 114, GOOD), row('l', 171, GOOD)], 'row-pitch'), []);
});

test('row-pitch: the last row is judged by its height plus the list gap', () => {
  const rows = [row('l', 0, GOOD), row('l', 57, GOOD), row('l', 114, GOOD), row('l', 171, GOOD, { box: { height: 45 } })];
  const found = run(rows, 'row-pitch');
  assert.equal(found.length, 1);
  assert.equal(found[0].offset, 4);
});

test('row-pitch: rows that wrap to a second line, two rows alone and a within-tolerance pitch are quiet', () => {
  const wrapped = [row('w', 0, GOOD), row('w', 57, GOOD, { items: [{ lines: 2 }] }), row('w', 130, GOOD)];
  assert.deepEqual(run(wrapped, 'row-pitch'), []);
  assert.deepEqual(run([row('p', 0, GOOD), row('p', 57, GOOD)], 'row-pitch'), []);
  assert.deepEqual(run([row('q', 0, GOOD), row('q', 57, GOOD), row('q', 114.6, GOOD), row('q', 171, GOOD)], 'row-pitch'), []);
});

test('list-axes and row-pitch: code lines (wrapped, with a gutter) are not read', () => {
  const lines = [0, 1, 2, 3].map((i) => row('c1', 100 + i * 40, { mark: 300 + (i % 2) * 6, title: 320 + (i % 2) * 8, trail: null, inCode: true }, { box: { height: i === 1 ? 40 : 20 } }));
  assert.deepEqual(run(lines, 'list-axes'), []);
  assert.deepEqual(run(lines, 'row-pitch'), []);
});

test('list-axes and row-pitch: rows that show three control sizes on purpose are not read', () => {
  const heights = [32, 40, 48];
  const demo = [0, 1, 2].map((i) => row('s1', 100 + i * 70, { mark: null, title: 300, trail: 600 - i * 10, controls: [heights[i]] }, { box: { height: heights[i] + 8 } }));
  assert.deepEqual(run(demo, 'list-axes'), []);
  assert.deepEqual(run(demo, 'row-pitch'), []);
  // The same rows with equal controls are still read.
  const same = [0, 1, 2].map((i) => row('s2', 100 + i * 70, { mark: null, title: 300, trail: 600 - i * 10, controls: [32] }));
  assert.equal(run(same, 'list-axes').length > 0, true);
});

test('list-axes: icon rows and avatar rows in one list are each held to their own kind', () => {
  const icon = (top) => row('k1', top, { mark: 292, title: 316, trail: 905, kind: 'icon' });
  const avatar = (top) => row('k1', top, { mark: 296, title: 324, trail: 905, kind: 'avatar' });
  const mixed = [icon(100), icon(150), icon(200), avatar(250), avatar(300), avatar(350)];
  assert.deepEqual(run(mixed, 'list-axes'), []);
  // An icon row off its own kind's axis is still named.
  const off = [icon(100), icon(150), icon(200), row('k1', 250, { mark: 294, title: 316, trail: 905, kind: 'icon' }), avatar(300)];
  assert.equal(run(off, 'list-axes').some((f) => /icon center/.test(f.expected) && f.offset === 2), true);
});

test('list-axes: ragged text ends are not a trailing axis; a control off its column still is', () => {
  const ends = [548, 598, 608, 539];
  const ragged = ends.map((trail, i) => row('r1', 100 + i * 57, { mark: 292, title: 316, trail, trailText: true }));
  assert.deepEqual(run(ragged, 'list-axes'), []);
  const controls = ends.map((trail, i) => row('r2', 100 + i * 57, { mark: 292, title: 316, trail }));
  assert.equal(run(controls, 'list-axes').length, 1);
  // Text pinned to a column (most rows end on one line) is still held to it.
  const pinned = [905, 905, 905, 897].map((trail, i) => row('r3', 100 + i * 57, { mark: 292, title: 316, trail, trailText: true }));
  assert.equal(run(pinned, 'list-axes').length, 1);
});

test('row-pitch: a shorter last row moves nothing below it and is quiet; a shorter row inside the list is named', () => {
  const steps = [row('s', 0, GOOD), row('s', 57, GOOD), row('s', 114, GOOD), row('s', 171, GOOD, { box: { height: 33 } })];
  assert.deepEqual(run(steps, 'row-pitch'), []);
  const inside = [row('s', 0, GOOD), row('s', 57, GOOD), row('s', 106, GOOD), row('s', 163, GOOD)];
  assert.equal(run(inside, 'row-pitch').length, 1);
});
