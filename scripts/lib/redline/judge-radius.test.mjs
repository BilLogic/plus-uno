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
