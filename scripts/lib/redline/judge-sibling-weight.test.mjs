/**
 * sibling-weight: the line that names each repeated item has one weight
 * across its siblings. The bad case is the To do list's Certified title at
 * 400 beside three titles at 500.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { el, run } from './fixtures.mjs';

const title = (group, item, top, weight, extra = {}) =>
  el({
    textOnly: true,
    text: `Item ${item}`,
    fontSize: 14,
    fontWeight: String(weight),
    box: { left: 316, top, width: 120, height: 20 },
    textContext: { itemName: item, itemGroup: group },
    place: {},
    ...extra,
  });
// The line above each title is a subtitle in the same item: never the naming line.
const sub = (group, item, top, weight) => title(group, item, top + 24, weight, { text: 'Detail' });

test('sibling-weight: a title at 400 among titles at 500 is named with its offset', () => {
  const rows = [
    title('g', 'a', 0, 500),
    title('g', 'b', 60, 500),
    title('g', 'c', 120, 500),
    title('g', 'd', 180, 400),
  ];
  const found = run(rows, 'sibling-weight');
  assert.equal(found.length, 1);
  assert.equal(found[0].measured, 400);
  assert.equal(found[0].offset, -100);
  assert.equal(found[0].severity, 'report');
});

test('sibling-weight: equal weights are quiet, whichever weight; a second line below the title is not the naming line', () => {
  const same = (w) => [0, 60, 120].map((top, i) => title('g', `i${i}`, top, w));
  assert.deepEqual(run(same(500), 'sibling-weight'), []);
  assert.deepEqual(run(same(400), 'sibling-weight'), []);
  const withSub = [0, 60, 120].flatMap((top, i) => [title('g', `i${i}`, top, 500), sub('g', `i${i}`, top, 400)]);
  assert.deepEqual(run(withSub, 'sibling-weight'), []);
});

test('sibling-weight: two items alone, items of different lists and a navigation (selected 500 at rest 400) are not compared', () => {
  assert.deepEqual(run([title('g', 'a', 0, 500), title('g', 'b', 60, 400)], 'sibling-weight'), []);
  assert.deepEqual(run([title('g', 'a', 0, 500), title('h', 'b', 60, 400), title('i', 'c', 120, 500)], 'sibling-weight'), []);
  const nav = [500, 400, 400, 400].map((w, i) => title('n', `n${i}`, i * 32, w, { place: { nav: true } }));
  assert.deepEqual(run(nav, 'sibling-weight'), []);
});

test('sibling-weight: an unread item is medium by design and an item whose naming text is a control label is left out', () => {
  const rows = [
    title('g', 'a', 0, 400),
    title('g', 'b', 60, 400),
    title('g', 'c', 120, 400),
    title('g', 'd', 180, 500, { textContext: { itemName: 'd', itemGroup: 'g', unread: true } }),
    title('g', 'e', 240, 500, { textContext: { itemName: 'e', itemGroup: 'g', inControl: true } }),
  ];
  assert.deepEqual(run(rows, 'sibling-weight'), []);
});

test('sibling-weight: a tag that opens an item and a heading among plain lines are not compared', () => {
  const titles = [title('g', 'a', 0, 500), title('g', 'b', 60, 500), title('g', 'c', 120, 500)];
  const tag = title('g', 'd', 180, 400, { place: { part: true } });
  assert.deepEqual(run([...titles, tag], 'sibling-weight'), []);
  const heading = title('g', 'd', 180, 400, { place: { heading: true } });
  assert.deepEqual(run([...titles, heading], 'sibling-weight'), []);
  // Headings are still held to the other headings.
  const headings = ['a', 'b', 'c'].map((k, i) => title('h', k, i * 60, 500, { place: { heading: true } }));
  assert.equal(run([...headings, title('h', 'd', 180, 400, { place: { heading: true } })], 'sibling-weight').length, 1);
});
