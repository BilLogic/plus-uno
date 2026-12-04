/**
 * The scale tokens the layout, token and type system adds beside the old
 * `--size-*` ones, as code reads them after generation from the BS4
 * Foundation export: the spacing / primitives and spacing / foundations
 * collections (Foundations holds the Size and Border folders; the Pad, Stack,
 * Inline and Radius steps are the semantics tier of the token ladder).
 *
 * - Primitives are named by rem × 100 (`--space-025` is 4) and the radius,
 *   stroke and small size steps point at Space.
 * - Category tokens point at the common scales: `--control-md` is a var()
 *   of `--height-200`, not a second 32.
 * - There is no 40 Item, and a collection that holds one property skips the
 *   word (`--border-width-default`, `--icon-md`, `--image-sm`).
 * - The retired size names are gone; the `--size-spacing-*` primitives they read still resolve.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { tokenCorpus } from '../design-system/src/lib/tokens-node.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const corpus = tokenCorpus();

/** name -> [px, the token it points at, or null for a value of its own] */
const PRIMITIVES = {
  '--space-0': [0, null],
  '--space-00625': [1, null],
  '--space-0125': [2, null],
  '--space-025': [4, null],
  '--space-0375': [6, null],
  '--space-050': [8, null],
  '--space-0625': [10, null],
  '--space-075': [12, null],
  '--space-100': [16, null],
  '--space-125': [20, null],
  '--space-150': [24, null],
  '--space-200': [32, null],
  '--space-250': [40, null],
  '--space-300': [48, null],
  '--space-400': [64, null],
  '--space-500': [80, null],
  '--radius-full': [9999, null],
  '--stroke-1': [1, '--space-00625'],
  '--stroke-2': [2, '--space-0125'],
  '--size-075': [12, '--space-075'],
  '--size-100': [16, '--space-100'],
  '--size-125': [20, '--space-125'],
  '--size-150': [24, '--space-150'],
  '--size-200': [32, '--space-200'],
  '--size-250': [40, '--space-250'],
  '--size-300': [48, '--space-300'],
  '--size-500': [80, '--space-500'],
  '--size-750': [120, null],
  '--size-1000': [160, null],
  '--size-1400': [224, null],
  '--size-1500': [240, null],
  '--size-1900': [304, null],
  '--size-2000': [320, null],
  '--size-2500': [400, null],
  '--size-3000': [480, null],
  '--size-4000': [640, null],
  '--size-4500': [720, null],
  '--size-5400': [864, null],
  '--size-7700': [1232, null],
};

const SEMANTICS = {
  '--pad-x-xs': [4, '--space-025'],
  '--pad-x-sm': [8, '--space-050'],
  '--pad-x-md': [12, '--space-075'],
  '--pad-y-sm': [2, '--space-0125'],
  '--pad-y-md': [6, '--space-0375'],
  '--stack-sm': [4, '--space-025'],
  '--stack-md': [8, '--space-050'],
  '--stack-lg': [12, '--space-075'],
  '--stack-xl': [16, '--space-100'],
  '--stack-2xl': [24, '--space-150'],
  '--stack-3xl': [32, '--space-200'],
  '--inline-sm': [4, '--space-025'],
  '--inline-md': [8, '--space-050'],
  '--inline-lg': [12, '--space-075'],
  '--inline-xl': [16, '--space-100'],
  '--inline-2xl': [24, '--space-150'],
  '--inline-3xl': [32, '--space-200'],
  '--radius-sm': [2, '--space-0125'],
  '--radius-md': [4, '--space-025'],
  '--radius-lg': [8, '--space-050'],
};

const SIZE = {
  '--height-100': [16, '--size-100'],
  '--height-125': [20, '--size-125'],
  '--height-150': [24, '--size-150'],
  '--height-200': [32, '--size-200'],
  '--height-250': [40, '--size-250'],
  '--height-300': [48, '--size-300'],
  '--height-500': [80, '--size-500'],
  '--height-750': [120, '--size-750'],
  '--height-2000': [320, '--size-2000'],
  '--width-500': [80, '--size-500'],
  '--width-1000': [160, '--size-1000'],
  '--width-1400': [224, '--size-1400'],
  '--width-1500': [240, '--size-1500'],
  '--width-1900': [304, '--size-1900'],
  '--width-2000': [320, '--size-2000'],
  '--width-2500': [400, '--size-2500'],
  '--width-3000': [480, '--size-3000'],
  '--control-sm': [24, '--size-150'],
  '--control-md': [32, '--size-200'],
  '--row-height-sm': [32, '--height-200'],
  '--row-height-md': [40, '--height-250'],
  '--row-height-lg': [48, '--height-300'],
  '--label-height-sm': [16, '--height-100'],
  '--label-height-md': [20, '--height-125'],
  '--label-max-width': [160, '--width-1000'],
  '--field-width-xs': [80, '--width-500'],
  '--field-width-sm': [160, '--width-1000'],
  '--field-width-md': [240, '--width-1500'],
  '--field-width-lg': [320, '--width-2000'],
  '--field-width-xl': [480, '--width-3000'],
  '--field-min-height-sm': [80, '--height-500'],
  '--field-min-height-lg': [120, '--height-750'],
  '--icon-sm': [12, '--size-075'],
  '--icon-md': [16, '--size-100'],
  '--icon-lg': [24, '--size-150'],
  '--image-xxs': [16, '--size-100'],
  '--image-xs': [20, '--size-125'],
  '--image-sm': [24, '--size-150'],
  '--image-md': [32, '--size-200'],
  '--image-lg': [40, '--size-250'],
  '--image-xl': [48, '--size-300'],
};

const BORDER = {
  '--border-width-default': [1, '--stroke-1'],
  '--border-width-selected': [2, '--stroke-2'],
  '--border-width-focused': [2, '--stroke-2'],
};

for (const [group, tokens] of Object.entries({ PRIMITIVES, SEMANTICS, SIZE, BORDER })) {
  for (const [name, [px, target]] of Object.entries(tokens)) {
    test(`${group}: ${name} resolves to ${px}px${target ? ` through ${target}` : ''}`, () => {
      const entry = corpus.get(name);
      assert.ok(entry, `${name} is not declared`);
      assert.equal(entry.value, `${px}px`);
      if (target) assert.equal(entry.raw, `var(${target})`);
      else assert.doesNotMatch(entry.raw, /var\(/, `${name} should hold its own value`);
    });
  }
}

test('there is no 40 Item, and no Width/250', () => {
  for (const name of ['--item-height-lg', '--width-250']) assert.equal(corpus.has(name), false, name);
});

test('one-property collections skip the property word', () => {
  for (const name of ['--border-default', '--icon-size-md', '--image-size-sm']) {
    assert.equal(corpus.has(name), false, name);
  }
});

/*
 * The Figma side, as the exports record it: what each variable is offered for
 * in the picker, and whether its collection reaches the published library.
 * `check:figma-scopes` reads color scopes only, so these are pinned here.
 */
const SOURCE = path.join(REPO_ROOT, 'design-system/src/tokens/source');
const exported = (file) => JSON.parse(fs.readFileSync(path.join(SOURCE, file), 'utf8'));

const PRIMITIVES_FILE = 'spacing _ primitives.json';
const FOUNDATIONS_FILE = 'spacing _ foundations.json';

test('Primitives are hidden; Foundations is published', () => {
  assert.equal(exported(PRIMITIVES_FILE).hiddenFromPublishing, true);
  assert.equal(exported(FOUNDATIONS_FILE).hiddenFromPublishing, false);
});

test('Foundations holds exactly the Size, Element and Border folders', () => {
  const folders = new Set(exported(FOUNDATIONS_FILE).variables.map((v) => v.name.split('/')[0]));
  assert.deepEqual([...folders].sort(), ['Border', 'Element', 'Size']);
});

test('every scale variable has explicit scopes for its property', () => {
  const foundations = (name) => {
    if (name.startsWith('Size/')) return ['WIDTH_HEIGHT'];
    if (name.startsWith('Border/')) return ['STROKE_FLOAT'];
    return name.startsWith('Element/radius') ? ['CORNER_RADIUS'] : ['GAP'];
  };
  const expected = { [PRIMITIVES_FILE]: () => [], [FOUNDATIONS_FILE]: foundations };
  for (const [file, scopes] of Object.entries(expected)) {
    for (const v of exported(file).variables) {
      assert.deepEqual(v.scopes, scopes(v.name), `${file} ${v.name}`);
    }
  }
});

test('the retired size names are gone', () => {
  for (const name of ['--size-element-pad-x-xs', '--size-element-pad-y-sm', '--size-element-radius-sm', '--size-element-border', '--element-pad-x-xs']) {
    assert.equal(corpus.get(name), undefined, `${name} is retired`);
  }
});

test('the unused spacing tokens removed in #2719 are gone', () => {
  for (const name of [
    '--space-0875',
    '--space-03125',
    '--modal-pad-x-compact',
    '--menu-group-item-pad-y',
    '--modal-pad-y-compact',
    '--modal-pad-y-default',
    '--modal-pad-y-spacious',
    '--menu-group-pad-x',
    '--menu-group-gap',
  ]) {
    assert.equal(corpus.get(name), undefined, `${name} was removed`);
  }
  assert.ok(corpus.get('--type-size-0875'), '--type-size-0875 stays');
});

test('--modal-pad-x-spacious is gone: --modal-pad already holds every side', () => {
  assert.equal(corpus.get('--modal-pad-x-spacious'), undefined);
  assert.ok(corpus.get('--modal-pad'), '--modal-pad stays');
});

test("--table-stack is back: Core's Table/stack names it", () => {
  assert.ok(corpus.get('--table-stack'), '--table-stack is back');
});
