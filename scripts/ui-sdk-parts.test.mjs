import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { plusTwins, shippedComponents } from './lib/plus-twins.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const codes = (cell) => [...cell.matchAll(/`([^`]+)`/g)].map((m) => m[1]);
/** The rows of a page's tables, by their first header cell. */
const table = (page, header) => {
  const lines = page.split('\n');
  const from = lines.findIndex((line) => line.startsWith(`| ${header} |`)) + 2;
  const rows = lines.slice(from, lines.findIndex((line, i) => i >= from && !line.startsWith('|')));
  return rows.map((line) => line.split('|').slice(1, -1).map((cell) => cell.trim()));
};
const map = read('docs/engineering/ui-sdk-parts.md');
const needs = table(map, 'The person needs to');
const untold = table(map, 'ui-sdk component');
const kept = table(map, 'Kept behavior');
const isSdkName = (name) => /^[a-z]+(-[a-z]+)*$/.test(name);

test('every PLUS name in the map is a real component', () => {
  const known = new Set(JSON.parse(read('design-system/agent-views/components.json')).components.map((c) => c.name));
  assert.ok(needs.length > 30);
  assert.ok(untold.length > 5);
  const named = [...needs, ...untold].flatMap((row) => codes(row[1])).filter((name) => /^[A-Z]/.test(name));
  assert.deepEqual(named.filter((name) => !known.has(name)), []);
});

test('every component the installed ui-sdk ships has a twin or a row in the map, and no row names one it lacks', () => {
  const shipped = shippedComponents(ROOT);
  const placed = untold.flatMap((row) => codes(row[0]));
  const twins = new Set(plusTwins(ROOT).map((row) => row.sdk));
  assert.deepEqual(shipped.filter((name) => !twins.has(name) && !placed.includes(name)), [], 'place these in docs/engineering/ui-sdk-parts.md');
  const isExport = (name) => /^[A-Z]/.test(name);
  const types = shipped.map((name) => read(`node_modules/@ui-sdk/react/dist/${name}.d.ts`)).join('\n');
  assert.deepEqual(placed.filter(isExport).filter((name) => !new RegExp(`\\b${name}\\b`).test(types)), []);
  const named = [...placed.filter((name) => !isExport(name)), ...needs.flatMap((row) => codes(row[1])).filter(isSdkName)];
  assert.deepEqual(named.filter((name) => !shipped.includes(name)), []);
});

test('every piece PLUS keeps says where it is and why, and that place is still there', () => {
  assert.ok(kept.length > 20);
  const components = new Set(JSON.parse(read('design-system/agent-views/components.json')).components.map((c) => c.name));
  const isThere = (place) => (place.startsWith('@/')
    ? ['.js', '.jsx'].some((ext) => fs.existsSync(path.join(ROOT, 'design-system/src', `${place.slice(2)}${ext}`)))
    : components.has(place));
  for (const [behavior, where, why] of kept) {
    assert.ok(behavior, `a row with no behavior: ${where} | ${why}`);
    // A reason is a sentence about ui-sdk, the browser or a PLUS rule, or the page that gives it.
    assert.ok(why.split(/\s+/).length >= 5 && /ui-sdk|browser|PLUS|\.md`/.test(why), `${behavior}: "${why}" is no reason`);
    assert.ok(codes(where).length, `${behavior}: names no place`);
    assert.deepEqual(codes(where).filter((place) => !isThere(place)), [], `${behavior}: these are gone, so change or drop the row`);
  }
});

test('every core behavior the map names is one the installed ui-sdk exports', () => {
  const core = read('node_modules/@ui-sdk/core/docs/core.md');
  const named = needs.flatMap((row) => codes(row[1])).filter((name) => /^(create|bind)[A-Z]/.test(name));
  assert.ok(named.length);
  assert.deepEqual(named.filter((name) => !core.includes(`\n# ${name}\n`)), []);
});
