/** corner-radius judges only framed boxes and leaves components with their own radius token alone. */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { PART_CLASSES } from './parts.mjs';
import { el, run } from './fixtures.mjs';

test('corner-radius: an unframed Table takes no radius; a framed one still does', () => {
  const table = (framed) => el({ classes: [PART_CLASSES.table], radius: 0, framed });
  assert.deepEqual(run([table(false)], 'corner-radius'), []);
  const bad = run([table(true)], 'corner-radius');
  assert.equal(bad.length, 1);
  assert.match(bad[0].expected, /Table radius/);
});

test('corner-radius: the Flag positioner is not a framed Flag and takes no radius', () => {
  assert.deepEqual(run([el({ classes: [PART_CLASSES.flagContainer], radius: 0, framed: false })], 'corner-radius'), []);
  assert.deepEqual(run([el({ classes: [PART_CLASSES.flagContainer], radius: 0 })], 'corner-radius'), []);
});

test('corner-radius: nested radius is judged on a framed box without its own radius token', () => {
  const nested = (props) => el({ parentRadius: 16, parentPadding: 8, radius: 10, framed: true, ...props });
  assert.equal(run([nested()], 'corner-radius').length, 1);
  assert.deepEqual(run([nested({ framed: false })], 'corner-radius'), []);
  // A Tile, a Checkbox or a Date tag sets its own radius from its own token.
  assert.deepEqual(run([nested({ ownRadius: true })], 'corner-radius'), []);
});

test('corner-radius: a row inside a scrolling Popup or list draws its focus ring 2 inside; elsewhere inside is still off', () => {
  const ring = { style: 'solid', width: 2, offset: -2 };
  const popup = el({ id: 'pop', classes: [PART_CLASSES.popup], radius: 12 });
  const row = el({ parent: 'pop', role: 'option', radius: 8, outline: ring });
  assert.deepEqual(run([popup, row], 'corner-radius'), []);
  const menuRow = el({ role: 'menuitem', radius: 8, outline: ring });
  assert.deepEqual(run([menuRow], 'corner-radius'), []);
  // A ring inside on a plain box outside a list is still off.
  assert.equal(run([el({ radius: 8, outline: ring })], 'corner-radius').length, 1);
  // A row's ring drawn some other distance is still off.
  assert.equal(run([popup, el({ parent: 'pop', role: 'option', radius: 8, outline: { style: 'solid', width: 2, offset: 5 } })], 'corner-radius').length, 1);
});

test('corner-radius: a Button in the Sidebar takes the Sidebar row radius (8); one outside it still takes its own', () => {
  const sized = { box: { width: 200, height: 32 } };
  assert.deepEqual(run([el({ ...sized, control: 'button', classes: ['plus-btn'], radius: 8, inSidebar: true })], 'corner-radius'), []);
  // At 24 a Sidebar Button is still 8, not the compact 4.
  assert.deepEqual(run([el({ box: { width: 200, height: 24 }, control: 'button', classes: ['plus-btn'], radius: 8, inSidebar: true })], 'corner-radius'), []);
  assert.equal(run([el({ ...sized, control: 'button', classes: ['plus-btn'], radius: 12, inSidebar: true })], 'corner-radius').length, 1);
  assert.equal(run([el({ ...sized, control: 'button', classes: ['plus-btn'], radius: 12 })], 'corner-radius').length, 1);
});

test('corner-radius: a Suggestion takes the Tag radius (4) at its height; another radius still reports', () => {
  const chip = (radius) => el({ box: { width: 120, height: 20 }, classes: ['plus-suggestion'], radius });
  assert.deepEqual(run([chip(4)], 'corner-radius'), []);
  assert.equal(run([chip(5)], 'corner-radius').length, 1);
});

test('corner-radius: the joined corner of a split button is 0; a lone Button at 0 still reports', () => {
  const half = (props) => el({ box: { width: 32, height: 32 }, control: 'button', classes: ['plus-btn'], radius: 0, ...props });
  assert.deepEqual(run([half({ splitJoined: true })], 'corner-radius'), []);
  assert.equal(run([half({})], 'corner-radius').length, 1);
});

test('corner-radius: a Sidebar row draws its focus ring 2 inside; a plain box outside the Sidebar still does not', () => {
  const ring = { style: 'solid', width: 2, offset: -2 };
  assert.deepEqual(run([el({ box: { width: 200, height: 32 }, control: 'button', classes: ['plus-btn'], radius: 8, inSidebar: true, outline: ring })], 'corner-radius'), []);
  assert.equal(run([el({ radius: 8, outline: ring })], 'corner-radius').length, 1);
});

test('corner-radius: a part flush inside a clipping track or head row draws its focus ring 2 inside; a plain box still does not', () => {
  const ring = { style: 'solid', width: 2, offset: -2 };
  assert.deepEqual(run([el({ radius: 8, outline: ring, inClipTrack: true })], 'corner-radius'), []);
  assert.equal(run([el({ radius: 8, outline: ring })], 'corner-radius').length, 1);
  assert.equal(run([el({ radius: 8, outline: { style: 'solid', width: 2, offset: 5 }, inClipTrack: true })], 'corner-radius').length, 1);
});
