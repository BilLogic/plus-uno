import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { CSS_FILE, REFERENCE_FILE, artifacts, indexedComponents, run, unstyledClasses } from './generate-ds-stylesheet.mjs';

const byFile = () => Object.fromEntries(artifacts().map((a) => [a.file, a.content]));

test('the stylesheet is self-contained: tokens, no imports, no remote urls', () => {
  const css = byFile()[CSS_FILE];
  assert.match(css, /--ds-text\s*:/);
  assert.match(css, /\.plus-status\b/);
  assert.match(css, /\.plus-tag\b/);
  assert.doesNotMatch(css, /@import/);
  assert.doesNotMatch(css, /url\(\s*['"]?https?:/);
});

test('the stylesheet carries the shared styles components import from design-system/src/lib', () => {
  const css = byFile()[CSS_FILE];
  assert.match(css, /\.plus-field-label--hidden\b/);
});

test('every class a source stylesheet styles is in the compiled stylesheet', () => {
  assert.deepEqual(unstyledClasses(byFile()[CSS_FILE]), []);
});

test('unstyledClasses names a class the compiled stylesheet dropped, and its file', () => {
  const css = byFile()[CSS_FILE].replace(/\.plus-field-label--hidden\b/g, '.dropped-for-test');
  const missing = unstyledClasses(css);
  assert.ok(
    missing.some((m) => m.cls === 'plus-field-label--hidden' && m.file.endsWith('FieldFrame.scss')),
    JSON.stringify(missing),
  );
});

test('the class reference names every component of the agent-views index', () => {
  const ref = byFile()[REFERENCE_FILE];
  const names = indexedComponents();
  assert.ok(names.length > 100, `index parsed to ${names.length} names`);
  for (const name of ['Tag', 'StatusTag', 'Button', 'SectionMessage', 'Card']) {
    assert.ok(names.includes(name), `${name} missing from the index parse`);
  }
  const missing = names.filter((n) => !new RegExp(`^\\| \`${n}\` \\|`, 'm').test(ref));
  assert.deepEqual(missing, []);
});

test('the class reference gives StatusTag its root class and modifiers', () => {
  const ref = byFile()[REFERENCE_FILE];
  const row = ref.split('\n').find((l) => l.startsWith('| `StatusTag` |'));
  assert.match(row, /`\.plus-status`/);
  assert.match(row, /--spacious/);
});

test('run() flags a missing and a stale file, and passes a fresh one', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-css-'));
  try {
    assert.ok(run({ repoRoot: root, build: () => [{ file: CSS_FILE, content: 'a' }] }).length > 0);
    fs.mkdirSync(path.dirname(path.join(root, CSS_FILE)), { recursive: true });
    fs.writeFileSync(path.join(root, CSS_FILE), 'old');
    const stale = run({ repoRoot: root, build: () => [{ file: CSS_FILE, content: 'new' }] });
    assert.match(stale[0].message, /stale/);
    fs.writeFileSync(path.join(root, CSS_FILE), 'new');
    assert.deepEqual(run({ repoRoot: root, build: () => [{ file: CSS_FILE, content: 'new' }] }), []);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
