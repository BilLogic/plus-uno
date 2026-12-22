import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const rows = read('docs/engineering/ui-sdk-parts.md')
  .split('\n')
  .filter((line) => /^\| (?!The person|-)/.test(line))
  .map((line) => line.split('|').slice(1, -1).map((cell) => cell.trim()));
const codes = (cell) => [...cell.matchAll(/`([^`]+)`/g)].map((m) => m[1]);

test('every PLUS name in the map is a real component', () => {
  const known = new Set(JSON.parse(read('design-system/agent-views/components.json')).components.map((c) => c.name));
  assert.ok(rows.length > 30);
  assert.deepEqual(rows.flatMap((row) => codes(row[1])).filter((name) => !known.has(name)), []);
});

test('every part the installed ui-sdk ships has a row, and no row names a part it lacks', () => {
  const shipped = fs
    .readdirSync(path.join(ROOT, 'node_modules/@ui-sdk/react/docs/components'))
    .filter((file) => file.endsWith('.md'))
    .map((file) => file.slice(0, -3))
    .sort();
  const mapped = new Set(rows.flatMap((row) => codes(row[2])).filter((name) => /^[a-z]+(-[a-z]+)*$/.test(name)));
  assert.deepEqual([...mapped].sort(), shipped);
});

test('every core behavior the map names is one the installed ui-sdk exports', () => {
  const core = read('node_modules/@ui-sdk/core/docs/core.md');
  const named = rows.flatMap((row) => codes(row[2])).filter((name) => /^(create|bind)[A-Z]/.test(name));
  assert.deepEqual(named.filter((name) => !core.includes(`\n# ${name}\n`)), []);
});
