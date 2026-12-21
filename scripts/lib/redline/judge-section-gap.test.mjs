/**
 * section-gap: the Sections stacked in a page keep the page's stack gap. The
 * bad case is the Reflections page at 1280: its Past week Section starts at
 * 242, where the Card above it ends.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { el, run, VALUES } from './fixtures.mjs';

const block = (part, top, height, extra = {}) =>
  el({ classes: [part], stackId: 'n1', label: part, box: { left: 264, top, width: 992, height }, ...extra });
const card = (top, height, extra) => block('plus-container-card', top, height, extra);
const section = (top, height, extra) => block('plus-container-section', top, height, extra);

test('section-gap: the floor is the smallest page stack token', () => {
  assert.equal(VALUES.pageStack, 16);
});

test('section-gap: a Section that starts where the Card or Section above it ends is named', () => {
  const found = run([card(164, 78), section(242, 370), section(612, 536)], 'section-gap');
  assert.equal(found.length, 2);
  assert.equal(found[0].measured, 0);
  assert.equal(found[0].offset, -16);
  assert.equal(found[0].severity, 'report');
});

test('section-gap: Sections at the page stack gap, side by side, in different parents or Cards alone are quiet', () => {
  assert.deepEqual(run([card(164, 78), section(258, 370), section(652, 536)], 'section-gap'), []);
  assert.deepEqual(run([section(0, 300), section(0, 300, { box: { left: 1300, top: 0, width: 300, height: 300 } })], 'section-gap'), []);
  assert.deepEqual(run([section(0, 300), section(300, 300, { stackId: 'n2' })], 'section-gap'), []);
  assert.deepEqual(run([card(0, 100), card(100, 100)], 'section-gap'), []);
});
