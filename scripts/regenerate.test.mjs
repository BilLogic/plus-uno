import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

test('regenerate runs flow parts before flow views and ds-index', () => {
  const file = fs.readFileSync(path.join(process.cwd(), 'scripts/regenerate.mjs'), 'utf8');
  const partsAt = file.indexOf("'node scripts/generate-flow-parts.mjs'");
  const viewsAt = file.indexOf("'node scripts/generate-flow-views.mjs'");
  const indexAt = file.indexOf("'node scripts/generate-ds-index.mjs'");

  assert.ok(partsAt >= 0, 'generate-flow-parts step is present');
  assert.ok(viewsAt >= 0, 'generate-flow-views step is present');
  assert.ok(indexAt >= 0, 'generate-ds-index step is present');
  assert.ok(partsAt < viewsAt, 'flow-parts must run before flow-views');
  assert.ok(viewsAt < indexAt, 'flow-views must run before ds-index');
});

test('regenerate runs every generator a check reads, each after the inputs it builds from', () => {
  const file = fs.readFileSync(path.join(process.cwd(), 'scripts/regenerate.mjs'), 'utf8');
  const at = (step) => file.indexOf(`'${step}'`);
  const order = [
    'npm run generate:tokens',
    'node scripts/export-kit-art.mjs',
    'npm run generate:ds-stylesheet',
    'npm run generate:agent-views',
    'npm run generate:docs-agent-files',
    'npm run generate:index',
    'node scripts/generate-ds-index.mjs',
    'npm run generate:check-registry',
  ];
  for (const step of order) assert.ok(at(step) >= 0, `${step} is a step`);
  for (let i = 1; i < order.length; i++) assert.ok(at(order[i - 1]) < at(order[i]), `${order[i - 1]} runs before ${order[i]}`);
  for (const tokens of ['generate:color-tokens', 'generate:design-tokens', 'generate:tokens', 'generate:token-registry']) {
    assert.ok(at(`npm run ${tokens}`) < at('node scripts/export-kit-art.mjs'), `${tokens} runs before the kit art that reads its output`);
  }
});
