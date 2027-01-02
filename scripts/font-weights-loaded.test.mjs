/**
 * Every entry page loads the fonts the type tokens name, and every Google Fonts
 * link that loads Google Sans Flex loads weight 500.
 *
 * A button or tab label is `--body-default` at `--type-weight-medium` (500),
 * and the body family is Google Sans Flex. A weight the stylesheet never
 * fetched is synthesized from the nearest one the browser has, so a link that
 * stops at 400 · 600 draws every button label at 400 or 600 and
 * nothing reports it. The links are hand-written in each HTML entry point and
 * in the design system's setup snippet, so this reads all of them.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { documents } from './lib/corpus.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** Where an entry point or a setup snippet writes a Google Fonts link. */
const ROOTS = ['.storybook', 'prototypes', 'design-system/README.md', 'skills/uno-prototype/scripts/scaffold-prototype.sh'];

/**
 * The weights a family loads, from a `css2` URL: `Google+Sans+Flex:wght@300;400` → [300, 400].
 * Several axes are read too: `Google+Sans+Flex:opsz,wght,ROND@6..144,400..700,100` → 400 to 700.
 */
export function weights(url, family) {
  const match = url.match(new RegExp(`family=${family}:([\\w,]+)@([\\d;.,]+)`));
  if (!match) return null;
  const at = match[1].split(',').indexOf('wght');
  if (at < 0) return null;
  return match[2].split(';').flatMap((tuple) => {
    const [from, to = from] = tuple.split(',')[at].split('..').map(Number);
    return [from, ...[100, 200, 300, 400, 500, 600, 700, 800, 900].filter((w) => w > from && w <= to)];
  });
}

function links(root) {
  const files = ROOTS.flatMap((entry) => {
    if (fs.statSync(path.join(root, entry)).isFile()) return [entry];
    return documents(entry, { root, ext: ['.html'], skipDotDirs: false });
  });
  return files.flatMap((file) => {
    const text = fs.readFileSync(path.join(root, file), 'utf8');
    return [...text.matchAll(/https:\/\/fonts\.googleapis\.com\/css2\?[^"'\s)]+/g)].map((m) => ({ file, url: m[0] }));
  });
}

test('weights reads a family out of a css2 URL', () => {
  const url = 'https://fonts.googleapis.com/css2?family=Google+Sans+Code:wght@400..500&family=Google+Sans+Flex:opsz,wght,ROND@6..144,400..600,100&display=swap';
  assert.deepEqual(weights(url, 'Google\\+Sans\\+Flex'), [400, 500, 600]);
  assert.equal(weights(url, 'Open\\+Sans'), null);
});

/** The web font each `--type-family-*` token names first: what a page has to fetch. */
export function tokenFamilies(scss) {
  return [...new Set([...scss.matchAll(/--type-family-[a-z]+:\s*"([^"]+)"/g)].map((m) => m[1]))];
}

/** The token families none of these stylesheet URLs asks Google Fonts for. */
export function unloaded(urls, families) {
  return families.filter((family) => !urls.some((url) => new RegExp(`family=${family.replaceAll(' ', '\\+')}(?=[:&]|$)`).test(url)));
}

test('unloaded names a token family no link asks for', () => {
  const old = 'https://fonts.googleapis.com/css2?family=Lato:wght@400&family=Merriweather+Sans:wght@400&display=swap';
  assert.deepEqual(unloaded([old], ['Google Sans Flex']), ['Google Sans Flex']);
  assert.deepEqual(unloaded(['https://fonts.googleapis.com/css2?family=Google+Sans+Flex:wght@400'], ['Google Sans Flex']), []);
});

// A page that asks for none of them falls back to system fonts and nothing
// fails, so this starts from the pages rather than from the links.
test('every entry page, the preview, the scaffold and the setup snippet load the token fonts', () => {
  const families = tokenFamilies(fs.readFileSync(path.join(REPO_ROOT, 'design-system/src/tokens/_type.scss'), 'utf8'));
  assert.ok(families.length >= 2, `only ${families.length} token families found`);
  const entries = [
    ...documents('prototypes', { root: REPO_ROOT, ext: ['.html'], skipDotDirs: false }).filter((file) => path.basename(file) === 'index.html'),
    '.storybook/preview-head.html',
    'design-system/README.md',
    'skills/uno-prototype/scripts/scaffold-prototype.sh',
  ];
  const found = links(REPO_ROOT);
  const failing = entries.flatMap((file) => {
    const missing = unloaded(found.filter((link) => link.file === file).map(({ url }) => url), families);
    return missing.length ? [`${file} does not load ${missing.join(', ')}`] : [];
  });
  assert.deepEqual(failing, []);
});

test('every link that loads Google Sans Flex loads 500, the medium weight', () => {
  const found = links(REPO_ROOT).filter(({ url }) => weights(url, 'Google\\+Sans\\+Flex'));
  // The Storybook preview, the README snippet, the prototypes and the scaffold.
  assert.ok(found.length >= 4, `only ${found.length} Google Sans Flex links found`);
  const missing = found.filter(({ url }) => !weights(url, 'Google\\+Sans\\+Flex').includes(500));
  assert.deepEqual(missing.map(({ file }) => file), []);
});
