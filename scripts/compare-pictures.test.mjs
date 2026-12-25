import assert from 'node:assert/strict';
import test from 'node:test';

import { lookAlike, pageOf, sort } from './compare-pictures.mjs';
import { shardOf } from './lib/redline/runner.mjs';

const still = (text) => ({ png: Buffer.from(text), steady: true });
const moving = (text) => ({ png: Buffer.from(text), steady: false });
const side = (pictures) => new Map(Object.entries(pictures));

test('a story whose pictures differ on every take is changed', async () => {
  const found = await sort(side({ a: [still('1'), still('1')], b: [still('x')] }), side({ a: [still('2'), still('2')], b: [still('x')] }));
  assert.deepEqual(found, { changed: ['a'], unsteady: [], added: [], removed: [], same: 1 });
});

test('one matching pair of takes means the difference was the loading, not the change', async () => {
  const found = await sort(side({ a: [still('half'), still('full')] }), side({ a: [still('full')] }));
  assert.equal(found.same, 1);
});

test('a story that never holds still is not called changed, and not passed over', async () => {
  const found = await sort(side({ a: [moving('1')] }), side({ a: [moving('2')] }));
  assert.deepEqual([found.changed, found.unsteady, found.same], [[], ['a'], 0]);
});

test('a story that comes out differently on any retake is unsteady, not changed', async () => {
  const found = await sort(side({ a: [still('1'), still('2'), still('1'), still('1')] }), side({ a: [still('3'), still('3'), still('3'), still('3')] }));
  assert.deepEqual([found.changed, found.unsteady], [[], ['a']]);
});

test('a pair of pictures is decoded once, and two sizes never', async () => {
  const png = (width, rest) => {
    const bytes = Buffer.alloc(25, rest);
    bytes.writeUInt32BE(width, 16);
    bytes.writeUInt32BE(100, 20);
    return bytes;
  };
  let looks = 0;
  const alike = lookAlike({ evaluate: async () => { looks += 1; return true; } });
  const [a, b, wider] = [png(100, 1), png(100, 2), png(200, 1)];
  assert.deepEqual([await alike(a, b), await alike(a, b), await alike(a, wider)], [true, true, false]);
  assert.equal(looks, 1);
});

test('new and gone stories are listed', async () => {
  const found = await sort(side({ old: [still('1')] }), side({ fresh: [still('1')] }));
  assert.deepEqual([found.added, found.removed], [['fresh'], ['old']]);
});

test('the page names every story it lists, escaped', () => {
  const html = pageOf({ changed: ['a--b'], unsteady: ['c'], added: [], removed: [], same: 3 }, new Map([['a--b', 'A <b>']]));
  assert.match(html, /A &lt;b&gt;/);
  assert.match(html, /a--b-before\.png[\s\S]*a--b-after\.png/);
  assert.match(html, /<li>c<\/li>/);
});

test('every story is in exactly one part, and in fair shares', () => {
  const stories = Array.from({ length: 300 }, (_, i) => ({ id: `components-part-${i}--default` }));
  const parts = ['1/3', '2/3', '3/3'].map((spec) => stories.filter(shardOf(spec)));
  assert.equal(new Set(parts.flat()).size, 300);
  assert.equal(parts.flat().length, 300);
  for (const part of parts) assert.ok(part.length > 60, `${part.length} of 300`);
  assert.throws(() => shardOf('4/3'));
});
