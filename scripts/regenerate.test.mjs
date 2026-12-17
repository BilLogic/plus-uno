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
