// The wide icon list: its rules, and what its check catches without a browser.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { OUT, PIN, assertListed, parse, pinned, render, rulesFor, run } from './generate-icon-widths.mjs';

const link = (version) => `<link href="https://cdn.example/fontawesome-free@${version}/css/all.min.css" />`;
const GLYPHS = [
  { names: ['robot'], widths: { solid: 640 } },
  { names: ['user-group', 'user-friends'], widths: { solid: 576 } },
  { names: ['user'], widths: { solid: 448, regular: 448 } },
  { names: ['circle'], widths: { solid: 512, regular: 512 } },
  { names: ['handshake'], widths: { solid: 576, regular: 640 } },
  { names: ['laugh'], widths: { solid: 576, regular: 512 } },
];

test('every name of a wide glyph gets a rule, and a glyph that fits gets none', () => {
  const at = Object.fromEntries(rulesFor(GLYPHS).map((r) => [r.selector, r.width]));
  assert.deepEqual(at, {
    '.fa-robot': 640,
    '.fa-user-group': 576,
    '.fa-user-friends': 576,
    '.fa-handshake': 576,
    '.fa-regular.fa-handshake': 640,
    '.fa-laugh': 576,
    '.fa-regular.fa-laugh': 512,
  });
});

test('the file reads back as the rules it was written from', () => {
  const text = render({ version: '7.2.0', rules: rulesFor(GLYPHS) });
  assert.equal(render(parse(text)), text);
  assert.match(text, /\.fa-robot \{\n {4}--plus-icon-fit: calc\(512 \/ 640\);/);
});

test('the pinned link gives the version, and a page without one is an error', () => {
  assert.equal(pinned(link('7.2.0')).version, '7.2.0');
  assert.throws(() => pinned('<link href="/other.css" />'), /no pinned/);
});

test('an icon the font has and the lists lack stops the run', () => {
  assert.doesNotThrow(() => assertListed(GLYPHS));
  assert.throws(() => assertListed([...GLYPHS, { names: ['new-wide'], widths: {} }]), /no icon list: 1 .*new-wide.*FA_ICONS_JSON/);
});

test('the check passes on the generated file and names a hand edit, another version and a missing file', () => {
  const root = mkdtempSync(join(tmpdir(), 'icon-widths-'));
  const write = (file, text) => {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), text);
  };
  const good = render({ version: '7.2.0', rules: rulesFor(GLYPHS) });
  try {
    write(PIN, link('7.2.0'));
    assert.match(run({ repoRoot: root })[0].message, /missing/);
    write(OUT, good);
    assert.deepEqual(run({ repoRoot: root }), []);
    write(OUT, good.replace('.fa-robot {', '.fa-robot, .fa-zebra {'));
    assert.match(run({ repoRoot: root })[0].message, /hand edit/);
    write(OUT, good);
    write(PIN, link('7.3.0'));
    assert.match(run({ repoRoot: root })[0].message, /7\.2\.0.*7\.3\.0/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
