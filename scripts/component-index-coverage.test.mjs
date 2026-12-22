/**
 * The components existence index (AGENTS.md hard rule 1: "a component absent
 * from the index does not exist") has to list every component the
 * `@/components` barrel exports. `check:agent` holds the real index to the real
 * barrel; this proves the comparison it makes, in both directions.
 *
 * Run: npm run test:scripts
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import { absentFromIndex, exportedComponents } from './generate-knowledge-components.js';

const BARREL = `
export { default as Button } from './buttons/Button';
export { default as Scale } from './forms/RadioGroup';
export { default as Card } from './containers/Card';
export { default as Table } from './text-and-data-display/Table';
export { helper } from './helper';
// export { default as Retired } from './retired/Retired';
`;
const INDEX = [
  '| Blocks | [`Card`](../../src/Card.mdx) | x | y |',
  '[`Table`](../../src/Table.mdx) (`import`) is a Data display component.',
  '- [Button](../../src/Button/index.md)',
  '- Scale — exported here, implemented outside `src/components/`; read the source',
  '',
];

test('an index that lists every exported component, in any of its forms, leaves nothing out', () => {
  assert.deepEqual(absentFromIndex(BARREL, INDEX.join('\n')), []);
});

test('a component the index drops is named, whichever form its line took', () => {
  for (const [line, name] of [[0, 'Card'], [1, 'Table'], [2, 'Button'], [3, 'Scale']]) {
    assert.deepEqual(absentFromIndex(BARREL, INDEX.filter((_, i) => i !== line).join('\n')), [name]);
  }
});

test('the reading reaches the real barrel, so leaving nothing out is never an empty list', () => {
  const barrel = fs.readFileSync(new URL('../design-system/src/components/index.js', import.meta.url), 'utf8');
  assert.ok(exportedComponents(barrel).length > 40);
});

test('a mention in prose does not count as a listing', () => {
  assert.deepEqual(absentFromIndex("export { default as Tag } from './Tag';", 'Use Tag for a label.\n'), ['Tag']);
});
