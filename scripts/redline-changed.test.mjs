import assert from 'node:assert/strict';
import { test } from 'node:test';

import { added, chosen, confirmed, report } from './redline-changed.mjs';

const finding = (over = {}) => ({ rule: 'center-line', selector: 'div > span', width: 1440, measured: '3', ...over });
const story = (...findings) => [{ id: 'a--b', findings }];

test('a finding that was already there is not new, even when its pixels moved', () => {
  assert.deepEqual(added(story(finding()), story(finding({ measured: '5' }))), []);
});

test('one more of the same finding is new', () => {
  assert.equal(added(story(finding()), story(finding(), finding())).length, 1);
});

test('a new element, rule or width is new', () => {
  const after = story(finding({ selector: 'p' }), finding({ rule: 'left-edge' }), finding({ width: 768 }));
  assert.equal(added(story(finding()), after).length, 3);
});

test('an accepted finding is not reported', () => {
  assert.deepEqual(added(story(), story(finding({ accepted: true }))), []);
});

test('an id made up at build time does not make a finding new', () => {
  assert.deepEqual(added(story(finding({ selector: '#plus-12 > i' })), story(finding({ selector: '#plus-40 > i' }))), []);
});

test('widths of one finding share a line', () => {
  const lines = report(added(story(), story(finding(), finding({ width: 768 }))));
  assert.equal(lines.length, 1);
  assert.match(lines[0], /at 1440, 768$/);
});

test('the stories measured are those of the files beside the change', () => {
  const index = {
    entries: {
      'a--b': { type: 'story', id: 'a--b', title: 'A', importPath: './design-system/src/a.stories.jsx' },
      'c--d': { type: 'story', id: 'c--d', title: 'C', importPath: './design-system/src/c.stories.jsx' },
    },
  };
  assert.deepEqual(chosen(index, { files: ['design-system/src/a.stories.jsx'] }), ['a--b']);
  assert.deepEqual(chosen(index, { files: [], filter: 'c' }), ['c--d']);
});

test('only what shows on a second look is kept', () => {
  const once = added(story(), story(finding(), finding({ rule: 'left-edge' })));
  const twice = added(story(), story(finding()));
  assert.deepEqual(confirmed(once, twice).map((f) => f.rule), ['center-line']);
});
