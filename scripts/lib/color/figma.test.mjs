import { test } from 'node:test';
import assert from 'node:assert/strict';

import { buildPlan } from './build.mjs';
import { figmaSpec } from './figma.mjs';

const { collections } = figmaSpec('A', buildPlan('A').semantics);
const [primitives, foundations] = collections;
const named = (part) => foundations.variables.filter((v) => v.name.split('/').includes(part));

test('designers can pick every chart color', () => {
  assert.ok(named('chart').length > 0);
  assert.deepEqual(named('chart').filter((v) => v.hiddenFromPublishing), []);
});

test('a chart color is offered on fills and strokes, never on text', () => {
  for (const v of named('chart')) assert.deepEqual(v.scopes, ['FRAME_FILL', 'SHAPE_FILL', 'STROKE_COLOR'], v.name);
});

test('primitives, code colors and shadow layers stay hidden', () => {
  assert.ok(primitives.variables.every((v) => v.hiddenFromPublishing));
  assert.ok(named('code').length > 0 && named('code').every((v) => v.hiddenFromPublishing));
  const layers = foundations.variables.filter((v) => /\/layer-\d+/.test(v.name));
  assert.ok(layers.length > 0 && layers.every((v) => v.hiddenFromPublishing));
});
