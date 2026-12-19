/**
 * center-line across a header: a Card header whose title block and action are
 * not one flex row (the title is a heading in one block, the action sits in
 * another) still shares one center. The bad case is Home's Next session
 * header: title center 239, Open session center 245.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { el, run } from './fixtures.mjs';

const heading = (centerY, action) =>
  el({
    tag: 'h2',
    box: { left: 300, top: centerY - 12, width: 160, height: 24 },
    headerAction: action,
  });
const action = (centerY, label = 'Open session') => ({ left: 800, top: centerY - 16, width: 120, height: 32, label });

test('center-line: a header action 6 below its title line is named with the offset', () => {
  const found = run([heading(239, action(245))], 'center-line');
  assert.equal(found.length, 1);
  assert.equal(found[0].offset, 6);
  assert.equal(found[0].label, 'Open session');
  assert.equal(found[0].severity, 'report');
  assert.equal(found[0].guide.axis, 'y');
  assert.equal(found[0].guide.at, 239);
});

test('center-line: a header whose action shares the title center is quiet and draws a guide', () => {
  assert.deepEqual(run([heading(239, action(239))], 'center-line'), []);
  assert.deepEqual(run([heading(239, action(239.4))], 'center-line'), []);
});

test('center-line: a heading with no header action is not judged', () => {
  assert.deepEqual(run([heading(239, null)], 'center-line'), []);
  assert.deepEqual(run([el({ tag: 'h2' })], 'center-line'), []);
});
