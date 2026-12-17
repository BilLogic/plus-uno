/** Shadow, layer, avatar and tag rules read what their source names. */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { PART_CLASSES } from './parts.mjs';
import { el, run } from './fixtures.mjs';

const SHADOW = '0px 4px 12px 0px rgba(0, 0, 0, 0.2)';

test('shadow-floats: the Range thumb, the current Carousel slide and a Dialog surface may lift; a box in the flow may not', () => {
  assert.deepEqual(run([el({ classes: ['plus-form-range-thumb'], shadow: SHADOW, floats: false })], 'shadow-floats'), []);
  assert.deepEqual(run([el({ classes: ['plus-carousel-slide', 'plus-carousel-slide--active'], shadow: SHADOW, floats: false })], 'shadow-floats'), []);
  assert.deepEqual(run([el({ classes: [PART_CLASSES.dialog], shadow: SHADOW, floats: false })], 'shadow-floats'), []);
  // Known bad: an away slide keeps the lift, and a plain box lifts.
  assert.equal(run([el({ classes: ['plus-carousel-slide', 'plus-carousel-slide--away'], shadow: SHADOW, floats: false })], 'shadow-floats').length, 1);
  assert.equal(run([el({ shadow: SHADOW, floats: false })], 'shadow-floats').length, 1);
});

const LAYERS = [
  { step: 'menu', token: '--layer-popup', value: 400, carriers: ['popupPositioner', 'menuPositioner', 'listbox'] },
  { step: 'Blanket', token: '--layer-blanket', value: 500, carriers: ['blanket'] },
  { step: 'Modal', token: '--layer-modal', value: 510, carriers: ['modal'] },
];

test('z-order: a Popup inside a Modal rides the Modal step; one outside any Modal stays on the menu step', () => {
  const blanket = el({ id: 'b', classes: [PART_CLASSES.blanket], zIndex: 500 });
  const inModal = el({ parent: 'b', classes: [PART_CLASSES.popupPositioner], zIndex: 510 });
  assert.deepEqual(run([blanket, inModal], 'z-order', { layers: LAYERS }), []);
  const outside = el({ classes: [PART_CLASSES.popupPositioner], zIndex: 510 });
  assert.equal(run([outside], 'z-order', { layers: LAYERS }).length, 1);
  const wrong = el({ parent: 'b', classes: [PART_CLASSES.popupPositioner], zIndex: 450 });
  assert.equal(run([blanket, wrong], 'z-order', { layers: LAYERS }).length, 1);
});

test('avatar-size: the Avatar.mdx sizes are 16, 24, 32, 40, 96 and 128', () => {
  for (const size of [16, 24, 32, 40, 96, 128]) {
    assert.deepEqual(run([el({ classes: [PART_CLASSES.avatar], box: { width: size, height: size } })], 'avatar-size'), [], `${size} is an Avatar size`);
  }
  for (const size of [20, 48, 64]) {
    assert.equal(run([el({ classes: [PART_CLASSES.avatar], box: { width: size, height: size } })], 'avatar-size').length, 1, `${size} is not`);
  }
});

test('tag-size: a Tag is 20 with pad 4, or spacious 32 with pad 12; anything between is off', () => {
  const tag = (height, padX, extra = {}) => el({ classes: [PART_CLASSES.tag], box: { width: 80, height }, padX, ...extra });
  assert.deepEqual(run([tag(20, 4)], 'tag-size'), []);
  assert.equal(run([tag(32, 12)], 'tag-size').length, 2, 'a 32 tag that is not the spacious tag is a wrong size');
  assert.deepEqual(run([tag(32, 12, { classes: [PART_CLASSES.tag, 'plus-tag--spacious'] })], 'tag-size'), []);
  // Known bad: 24 tall is neither; a 20 tag with pad 12 is off its pad.
  assert.equal(run([tag(24, 4)], 'tag-size').length, 1);
  assert.equal(run([tag(20, 12)], 'tag-size').length, 1);
  assert.equal(run([tag(32, 4)], 'tag-size').length, 1);
});

test('text-contrast: text of a disabled control, its label or a disabled item is exempt; ordinary text at the same contrast reports', () => {
  const low = { color: 'rgb(200, 200, 200)', background: 'rgb(255, 255, 255)', textOnly: true, text: 'Label' };
  assert.deepEqual(run([el({ ...low, disabledText: true })], 'text-contrast'), []);
  const plain = run([el(low)], 'text-contrast');
  assert.equal(plain.length, 1);
  assert.equal(plain[0].expected, 'contrast at least 4.5:1');
});

test('shadow-floats: an elevated Tag and a Flag may lift, a Carousel card that is not the current slide may not; a plain Tag in the flow may not', () => {
  for (const cls of ['plus-tag--elevated', 'plus-flag']) {
    assert.deepEqual(run([el({ classes: [cls], shadow: SHADOW, floats: false })], 'shadow-floats'), [], cls);
  }
  assert.equal(run([el({ classes: ['plus-tag'], shadow: SHADOW, floats: false })], 'shadow-floats').length, 1);
  assert.equal(run([el({ classes: ['plus-carousel-card'], shadow: SHADOW, floats: false })], 'shadow-floats').length, 1);
});
