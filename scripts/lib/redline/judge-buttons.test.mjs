/**
 * Button rules read `.plus-btn` only; another `<button>` answers to the rule
 * its own spec names. And the spacing step passes on the padding or the
 * padding plus its border.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { bare, btn, el, run } from './fixtures.mjs';

test('control-height: a bare button (tab, row, day) is not held to the Button heights; a PLUS Button is', () => {
  assert.deepEqual(run([bare({ box: { width: 80, height: 28 } })], 'control-height'), []);
  const found = run([btn({ box: { width: 80, height: 28 } })], 'control-height');
  assert.equal(found.length, 1);
  assert.match(found[0].expected, /button height/);
});

test('corner-radius: a bare 32-high button keeps its own radius; a PLUS Button at 32 must be 6', () => {
  assert.deepEqual(run([bare({ box: { width: 80, height: 32 }, radius: 8 })], 'corner-radius'), []);
  assert.equal(run([btn({ box: { width: 80, height: 32 }, radius: 8 })], 'corner-radius').length, 1);
});

test('pointer-target: a bare button is judged by its own spec, not the Button target', () => {
  assert.deepEqual(run([bare({ box: { width: 20, height: 20 } })], 'pointer-target'), []);
  assert.equal(run([btn({ box: { width: 20, height: 20 } })], 'pointer-target').length, 1);
});

test('control-padding: a bare button is skipped; a Button that sets its height and pad-block 0 is skipped; a padded Button off the formula still reports', () => {
  assert.deepEqual(run([bare({ box: { width: 80, height: 32 }, inset: [3, 12, 3, 12] })], 'control-padding'), []);
  // Button.scss sets `height` and padding-block 0; the 1 on top is its transparent border.
  assert.deepEqual(run([btn({ box: { width: 80, height: 32 }, inset: [1, 13, 1, 13], padBlock: 0 })], 'control-padding'), []);
  // Known bad: padding-block 3 on a 32 control is off (32 - 20) / 2.
  const bad = run([btn({ box: { width: 80, height: 32 }, inset: [3, 12, 3, 12], padBlock: 3 })], 'control-padding');
  assert.equal(bad.length, 1);
  assert.match(bad[0].expected, /pad-y/);
});

test('type-weight: a bare button label is not a Button label; a PLUS Button label at 400 still reports', () => {
  const label = (parent, props) => el({ parent, textOnly: true, text: 'Sessions', fontSize: 14, fontWeight: '400', ...props });
  const row = bare({ id: 'row', text: null, children: 1 });
  assert.deepEqual(run([row, label('row')], 'type-weight'), []);
  const real = btn({ id: 'real', text: null, children: 1 });
  const found = run([real, label('real')], 'type-weight');
  assert.equal(found.length, 1);
  assert.equal(found[0].expected, 'control label weight 500');
});

test('token-step: an inset passes when the padding or the padding plus its border is on a step', () => {
  const tag = (inset, padding) => el({ display: 'flex', direction: 'row', control: 'button', classes: ['plus-btn'], inset, padding });
  // A Tag keeps padding 4 inside a 1 border: drawn inset 5, padding 4.
  assert.deepEqual(run([tag([5, 5, 5, 5], [4, 4, 4, 4])], 'token-step'), []);
  // A Field pads 11 inside a 1 border: drawn inset 12.
  assert.deepEqual(run([tag([12, 12, 12, 12], [11, 11, 11, 11])], 'token-step'), []);
  // Known bad: neither 5 nor 5 is on a step.
  assert.equal(run([tag([5, 5, 5, 5], [5, 5, 5, 5])], 'token-step').length, 4);
  // Without the raw padding only the drawn inset is judged, as before.
  assert.equal(run([tag([5, 5, 5, 5], undefined)], 'token-step').length, 4);
});
