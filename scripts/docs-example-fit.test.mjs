import assert from 'node:assert/strict';
import test from 'node:test';

import { cutShadow, exampleFitFailures, offCenter, overCanvas, shadowInk, spills } from './docs-example-fit.mjs';

const box = (left, top, right, bottom) => ({ left, top, right, bottom });
// The Modal's own shadow: a hairline ring and two soft layers.
const MODAL = 'rgba(29, 27, 22, 0.07) 0px 0px 0px 1px, rgba(29, 27, 22, 0.07) 0px 8px 16px 0px, rgba(29, 27, 22, 0.16) 0px 24px 56px 0px';

test('a lone Dialog against one side is off center', () => {
  assert.deepEqual(offCenter({ box: box(0, 0, 392, 200), canvas: box(0, 0, 422, 200) }), { left: 0, right: 30 });
  assert.equal(offCenter({ box: box(15, 0, 407, 200), canvas: box(0, 0, 422, 200) }), null);
});

test('a Dialog wider than its canvas is cut off', () => {
  assert.deepEqual(overCanvas({ box: box(20, 0, 412, 200), canvas: box(0, 0, 340, 200) }), { right: 72 });
  assert.deepEqual(overCanvas({ box: box(20, 0, 320, 200), canvas: box(0, 0, 340, 200) }), {});
});

test('a shadow ended while still dark is cut; one ended in its faint tail is not', () => {
  const shadowed = box(100, 100, 500, 300);
  const at = (bottom) => Object.keys(cutShadow({ boxShadow: MODAL, box: shadowed, clip: { bottom } }));
  assert.deepEqual(at(300), ['bottom']);
  assert.deepEqual(at(380), []);
  assert.deepEqual(at(349), []);
});

test('the clip is measured in the shadow\'s own px when a stage scales it', () => {
  const clip = { bottom: 320 };
  const shadowed = box(100, 100, 500, 300);
  assert.deepEqual(Object.keys(cutShadow({ boxShadow: MODAL, box: shadowed, clip })), ['bottom']);
  assert.deepEqual(cutShadow({ boxShadow: MODAL, scale: 0.25, box: shadowed, clip }), {});
});

test('a side whose box is already hidden is not a cut shadow', () => {
  assert.deepEqual(cutShadow({ boxShadow: MODAL, box: box(0, 0, 500, 100), clip: { right: 300 } }), {});
});

test('inset and clear layers paint nothing outside the box', () => {
  assert.equal(shadowInk('rgb(0, 0, 0) 0px 0px 0px 4px inset', 'bottom', 0), 0);
  assert.equal(shadowInk('rgba(0, 0, 0, 0) 0px 4px 8px 0px', 'bottom', 0), 0);
  assert.equal(shadowInk('none', 'bottom', 0), 0);
});

test('one line per example, naming every width it fails at', () => {
  const stage = { label: 'example one Dialog', box: box(0, 0, 392, 200), canvas: box(0, 0, 422, 200) };
  const page = (width) => ({ page: 'a--docs', width, stages: [stage], dialogs: [], shadows: [] });
  assert.deepEqual(exampleFitFailures([page(1440), page(1024)]), ['a--docs: example one Dialog sits off center @1024,1440 (0px left, 30px right)']);
});

test('an open layer past any side of its picture spills, and one inside does not', () => {
  const canvas = { left: 0, top: 0, right: 100, bottom: 100 };
  assert.deepEqual(spills({ canvas, box: { left: 10, top: 10, right: 90, bottom: 101 } }), {});
  assert.deepEqual(spills({ canvas, box: { left: -5, top: 10, right: 140, bottom: 90 } }), { left: 5, right: 40 });
});
