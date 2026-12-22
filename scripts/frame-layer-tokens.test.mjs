/**
 * The frame and layer token collections from the Layout Grid Lab, as code
 * reads them after generation: spacing / layout (modes Medium (768px) ·
 * Large (1024px) · X-Large (1440px)) and spacing / components (one mode).
 *
 * Every token is pinned by name and resolved value, per mode where the
 * collection has modes. The retired names these replaced are gone; the
 * ladder files under tokens/ladder/ carry the values now.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { TOKEN_DIR, tokenCorpus } from '../design-system/src/lib/tokens-node.mjs';
import { tokenDeclarationPattern } from '../design-system/src/lib/tokens.mjs';
import { retiredRenames } from './lib/tokens/plan.mjs';
import { exportedValue } from './lib/docs-page.mjs';

/**
 * The derived rows of the Layout collection, computed from the Frame rules
 * rather than typed in.
 *
 * Figma has no expressions, so `Layout/width-content`, `Layout/width-column`,
 * and `Layout/width-column-screen` are plain numbers
 * per mode. They were filled by running this arithmetic at each mode's screen
 * width, and the token test checks the export against it, so a mode value that
 * drifts from the rules is caught instead of shipped.
 *
 * The rules, at a screen `width`:
 * - The Frame has no seams: the Page runs to the window edges. The Sidebar
 *   docks from 1024 and is 240 from the screen edge; below 1024 it is an
 *   overlay and takes no room.
 * - The Page pads 24 at every width.
 * - Content is the Page's inner width, capped at 1232 and never under 720:
 *   the width, less the docked Sidebar, less two Page pads.
 * - The grid is 12 columns with gutter 16.
 * - The screen grid (Modals and the Panel, the Page grid with the Sidebar
 *   closed) has its own pad, 24 · 24 · 32, so it does not move when the Page
 *   pad does. It is 12 columns with gutter 16, centered, and capped at 1232
 *   like content.
 * - A modal spans 6 · 8 · 10 columns of the screen grid plus its own 16 pad
 *   on each side, rounded to a whole pixel.
 *
 * The constants restate rules rather than read tokens on purpose: this is the
 * oracle the exported values are checked against, so it cannot take its
 * inputs from the export.
 */
const { LAYOUT_MODES, deriveLayout } = (() => {
  /** The spacing / layout modes, by their Figma names, and the screen width each is worked at. */
  const LAYOUT_MODES = { 'Medium (768px)': 768, 'Large (1024px)': 1024, 'X-Large (1440px)': 1440 };

  const SIDEBAR = 240;
  const DOCK_FROM = 1024;
  const PAGE_PAD = 24;
  const SCREEN_PAD = 24;
  const WIDE_SCREEN_PAD = 32;
  const WIDE_SCREEN_PAD_FROM = 1440;
  const MAX_CONTENT = 1232;
  const MIN_CONTENT = 720;
  const COLUMNS = 12;
  const GUTTER = 16;

  const clamp = (n) => Math.min(MAX_CONTENT, Math.max(MIN_CONTENT, n));
  const column = (content) => (content - (COLUMNS - 1) * GUTTER) / COLUMNS;

  /**
   * @param {number} width the screen width a mode stands for
   * @returns {{ 'width-screen': number, 'pad-x-screen': number,
   *   'width-content': number, 'width-column': number,
   *   'width-column-screen': number }}
   */
  function deriveLayout(width) {
    const docked = width >= DOCK_FROM;
    const content = clamp(width - (docked ? SIDEBAR : 0) - 2 * PAGE_PAD);
    const padXScreen = width >= WIDE_SCREEN_PAD_FROM ? WIDE_SCREEN_PAD : SCREEN_PAD;
    const screenColumn = column(clamp(width - 2 * padXScreen));
    return {
      'width-screen': width,
      'pad-x-screen': padXScreen,
      'width-content': content,
      'width-column': column(content),
      'width-column-screen': screenColumn,
    };
  }
  return { LAYOUT_MODES, deriveLayout };
})();

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE_DIR = path.join(REPO_ROOT, TOKEN_DIR, 'source');
const STYLESHEETS = ['_frame_layers.scss', ...['semantics', 'components', 'layers'].map((t) => `ladder/_${t}.scss`)].map((f) => path.join(REPO_ROOT, TOKEN_DIR, f));
const corpus = tokenCorpus({ root: REPO_ROOT });
const stylesheet = STYLESHEETS.map((f) => fs.readFileSync(f, 'utf8')).join('\n');

/** Every `@media (min-width: Npx)` block's body across the token stylesheets, joined. */
const blocksAt = (width) =>
  [...stylesheet.matchAll(new RegExp(`@media \\(min-width: ${width}px\\) \\{([\\s\\S]*?)\\n\\}`, 'g'))].map((m) => m[1]).join('\n');

/** A token's resolved value at a mode: `:root` for Medium, the breakpoint block above it otherwise. */
function atMode(name, mode) {
  const base = corpus.get(name);
  assert.ok(base, `${name} is not declared`);
  let value = base.value;
  for (const [key, width] of Object.entries(LAYOUT_MODES)) {
    if (width <= LAYOUT_MODES['Medium (768px)']) continue;
    if (width > LAYOUT_MODES[mode]) break;
    const block = blocksAt(width);
    for (const [, declared, raw] of block.matchAll(tokenDeclarationPattern('--'))) {
      if (declared !== name) continue;
      const alias = raw.trim().match(/^var\((--[a-z0-9-]+)\)$/)?.[1];
      value = alias ? corpus.get(alias)?.value : raw.trim();
      assert.ok(value, `${name} at ${key} points at an undeclared token`);
    }
  }
  return value;
}

/** A token's declared text at a mode, before any alias is followed. */
function rawAtMode(name, mode) {
  let raw = corpus.get(name)?.raw;
  for (const width of Object.values(LAYOUT_MODES)) {
    if (width <= LAYOUT_MODES['Medium (768px)'] || width > LAYOUT_MODES[mode]) continue;
    const block = blocksAt(width);
    for (const [, declared, value] of block.matchAll(tokenDeclarationPattern('--'))) if (declared === name) raw = value.trim();
  }
  return raw;
}

/** A retired `--layout-*` name's replacement on the token ladder. */
const renamed = (old) => retiredRenames().get(old) ?? assert.fail(`${old} has no replacement`);

const px = (n) => `${+n.toFixed(2)}px`;

/* Layout: one value per mode, Medium · Large · X-Large. */
const LAYOUT = {
  '--frame-sidebar-width': ['240px', '240px', '240px'],
  '--grid-gutter': ['16px', '16px', '16px'],
  '--grid-width-column': ['45.33px', '46.67px', '81.33px'],
  '--grid-width-column-screen': ['45.33px', '66.67px', '88px'],
  '--content-max-width': ['1232px', '1232px', '1232px'],
  '--content-max-width-reading': ['864px', '864px', '864px'],
  '--content-min-width': ['720px', '720px', '720px'],
  '--content-width': ['720px', '736px', '1152px'],
  '--modal-width-6-col': ['392px', '520px', '648px'],
  '--modal-width-8-col': ['515px', '685px', '856px'],
  '--modal-width-10-col': ['637px', '851px', '1064px'],
  '--screen-width': ['768px', '1024px', '1440px'],
  '--screen-min-width': ['768px', '1024px', '1440px'],
  '--screen-max-width': ['1023px', '1439px', 'none'],
  '--screen-pad-x': ['24px', '24px', '32px'],
  '--grid-columns': ['12', '12', '12'],
};

/* The Page pad has one value; it is still a mode-aware variable in Figma. */
const PAGE_PAD = ['24px', '24px', '24px'];

/* One-mode collections. */
const FIXED = {
  '--page-stack-sm': '16px',
  '--page-stack-md': '24px',
  '--page-stack-lg': '40px',
  '--panel-min-width': '320px',
  '--panel-width-default': '400px',
  '--panel-max-width': '640px',
  '--section-stack-sm': '8px',
  '--section-stack-md': '16px',
  '--section-stack-lg': '24px',
  '--section-min-width-main': '480px',
  '--section-min-width-side': '224px',
  '--card-stack-sm': '4px',
  '--card-stack-md': '8px',
  '--card-stack-lg': '12px',
  '--card-inline-sm': '4px',
  '--card-inline-md': '8px',
  '--card-inline-lg': '12px',
  '--card-min-width-sm': '224px',
  '--card-min-width-md': '304px',
  '--card-min-width-lg': '480px',
  '--card-radius': '16px',
  '--table-pad-x-cell': '8px',
  '--table-pad-y-cell': '4px',
  '--table-indent': '24px',
  '--table-radius': '12px',
  '--blanket-pad-x': '16px',
  '--blanket-pad-y': '64px',
  '--modal-stack-sm': '8px',
  '--modal-stack-md': '16px',
  '--modal-stack-lg': '24px',
  '--modal-inline-sm': '8px',
  '--modal-inline-md': '16px',
  '--modal-inline-lg': '24px',
  '--modal-radius': '16px',
  '--popup-pad': '16px',
  '--flag-width': '400px',
  '--flag-stack': '16px',
  '--dropdown-menu-pad': '4px',
  '--dropdown-menu-min-width': '160px',
  '--dropdown-menu-max-width': '320px',
  '--dropdown-menu-max-height': '320px',
  '--tooltip-pad-y': '4px',
  '--tooltip-max-width': '240px',
  '--popup-gap-screen': '8px',
  '--popup-offset': '4px',
};

test('every Layout token resolves to its value at Medium, Large and X-Large', () => {
  for (const [name, values] of Object.entries(LAYOUT)) {
    const actual = Object.keys(LAYOUT_MODES).map((mode) => atMode(name, mode));
    assert.deepEqual(actual, values, name);
  }
});

// The modal widths are named for the grid columns they span, in code and in Figma.
const MODAL_COLS = { xs: '4-col', sm: '6-col', md: '8-col', lg: '10-col' };

test('the derived Layout rows are the frame rules worked at each mode width', () => {
  for (const [mode, width] of Object.entries(LAYOUT_MODES)) {
    for (const [leaf, value] of Object.entries(deriveLayout(width))) {
      assert.equal(atMode(renamed(`--layout-${leaf}`), mode), px(value), `${leaf} at ${mode}`);
    }
  }
});

test('the Figma export holds Modal/width-4-col … 10-col at the token values', () => {
  const layout = JSON.parse(fs.readFileSync(path.join(SOURCE_DIR, 'spacing _ layout.json'), 'utf8'));
  for (const size of Object.values(MODAL_COLS)) {
    const variable = layout.variables.find((v) => v.name === `Modal/width-${size}`);
    assert.ok(variable, `Layout has no Modal/width-${size}`);
    assert.equal(variable.codeSyntax.WEB, `var(--modal-width-${size})`);
    assert.deepEqual(Object.values(variable.valuesByMode), Object.keys(LAYOUT_MODES).map((mode) => parseInt(atMode(`--modal-width-${size}`, mode), 10)), size);
  }
});

test('the screen pad aliases the space scale per mode, its own rule apart from the Page pad', () => {
  const RAW = {
      '--screen-pad-x': ['var(--space-150)', 'var(--space-150)', 'var(--space-200)'],
  };
  for (const [name, raws] of Object.entries(RAW)) {
    const actual = Object.keys(LAYOUT_MODES).map((mode) => rawAtMode(name, mode));
    assert.deepEqual(actual, raws, name);
  }
});

test('no modal width is fractional at any mode', () => {
  for (const size of Object.values(MODAL_COLS)) {
    for (const mode of Object.keys(LAYOUT_MODES)) {
      assert.match(atMode(`--modal-width-${size}`, mode), /^\d+px$/, `${size} at ${mode}`);
    }
  }
});

test('Dialog\'s DIALOG_WIDTH_PX, which the Modal docs page shows, equals the --modal-width-* tokens at each mode', () => {
  const px = exportedValue(REPO_ROOT, 'design-system/src/components/messaging/Dialog/Dialog.jsx', 'DIALOG_WIDTH_PX');
  for (const step of Object.values(MODAL_COLS)) {
    const size = step;
    // The last mode's screen is past the grid's cap, so its width is the one MODAL_WIDTH_SCREENS reads at 1280.
    assert.deepEqual(px[step], Object.keys(LAYOUT_MODES).map((mode) => parseInt(atMode(`--modal-width-${size}`, mode), 10)), step);
  }
});

test('each mode\'s screen range starts at its default width and ends a pixel before the next mode; X-Large has no end', () => {
  const widths = Object.values(LAYOUT_MODES);
  Object.keys(LAYOUT_MODES).forEach((mode, i) => {
    assert.equal(atMode('--screen-min-width', mode), atMode('--screen-width', mode), mode);
    const next = widths[i + 1];
    assert.equal(atMode('--screen-max-width', mode), next ? `${next - 1}px` : 'none', mode);
  });
});

test('Figma holds the X-Large maximum as a 10000 stand-in, which code reads as no limit', () => {
  const layout = JSON.parse(fs.readFileSync(path.join(SOURCE_DIR, 'spacing _ layout.json'), 'utf8'));
  const max = layout.variables.find((v) => v.name === 'Screen/max-width-screen');
  assert.deepEqual(Object.values(max.valuesByMode), [1023, 1439, 10000]);
  assert.match(rawAtMode('--screen-max-width', 'X-Large (1440px)'), /^none\b/);
});

test('the column count is a plain number, so a grid can repeat it', () => {
  assert.equal(corpus.get('--grid-columns')?.raw, '12');
});

test('Page/pad is 24 at every width', () => {
  const actual = Object.keys(LAYOUT_MODES).map((mode) => atMode('--page-pad', mode));
  assert.deepEqual(actual, PAGE_PAD);
});

test('the Frame has no seams: no Frame pad, Frame stack or container-left pad is declared', () => {
  for (const name of ['--frame-pad', '--frame-stack', '--grid-pad-left-container']) {
    assert.equal(corpus.get(name), undefined, `${name} is retired`);
  }
});

test('the Panel widths run 320 · 400 · 640 and sit in patterns, in step', () => {
  const [min, def, max] = ['--panel-min-width', '--panel-width-default', '--panel-max-width'].map((n) => parseFloat(corpus.get(n)?.value));
  assert.ok(min < def && def < max, `${min} < ${def} < ${max}`);
});

test('every one-mode frame and layer token resolves to its value', () => {
  for (const [name, value] of Object.entries(FIXED)) {
    assert.equal(corpus.get(name)?.value, value, name);
  }
});

test('a modal is never taller than the screen less the overlay pad above and below', () => {
  assert.equal(corpus.get('--blanket-max-height-modal')?.raw, 'calc(100dvh - 2 * var(--blanket-pad-y))');
});

test('no new token name uses a banned word', () => {
  const names = [...Object.keys(LAYOUT), ...Object.keys(FIXED), '--page-pad'];
  for (const name of names) {
    assert.doesNotMatch(name, /margin|shell|slot|viewport/, name);
  }
});

test('Layout/sidebar-docked is false at Medium and true from Large, in the Figma export', () => {
  const layout = JSON.parse(fs.readFileSync(path.join(SOURCE_DIR, 'spacing _ layout.json'), 'utf8'));
  const docked = layout.variables.find((v) => v.name === 'Sidebar/sidebar-docked');
  assert.ok(docked, 'Layout has no Sidebar/sidebar-docked');
  assert.equal(docked.resolvedType, 'BOOLEAN');
  assert.deepEqual(Object.values(docked.resolvedValuesByMode), [false, true, true]);
  assert.deepEqual(Object.values(layout.modes), ['Medium (768px)', 'Large (1024px)', 'X-Large (1440px)']);
});

test('every exported variable offers itself only where it belongs: explicit scopes, never ALL_SCOPES', () => {
  // Figma has no scope for a layout grid's count, so the column count takes GAP, the scope its gutter and offset take.
  const EXPECTED = { GAP: /pad|stack|inline|gutter|indent|gap-screen|^columns$/, CORNER_RADIUS: /radius/, WIDTH_HEIGHT: /height|width/ };
  for (const file of ['spacing _ layout', 'spacing _ components']) {
    const { variables } = JSON.parse(fs.readFileSync(path.join(SOURCE_DIR, `${file}.json`), 'utf8'));
    for (const v of variables) {
      const label = `${file} > ${v.name}`;
      // Figma takes no scopes on a boolean; it is the template switch, never a picker value.
      if (v.resolvedType === 'BOOLEAN') continue;
      if (v.resolvedType === 'COLOR') {
        assert.deepEqual(v.scopes, ['FRAME_FILL', 'SHAPE_FILL'], label);
        continue;
      }
      assert.equal(v.scopes?.length, 1, `${label} has scopes ${JSON.stringify(v.scopes)}`);
      const leaf = v.name.split('/').pop();
      assert.match(leaf, EXPECTED[v.scopes[0]] ?? /^$/, `${label} is scoped ${v.scopes[0]}`);
    }
  }
});

test('the new names take no family prefix, and never land on an old --size-* name', () => {
  for (const name of [...Object.keys(LAYOUT), ...Object.keys(FIXED), '--page-pad']) {
    assert.doesNotMatch(name, /^--(size|color)-/, name);
  }
  // Specs reference these ahead of time with fallbacks; they stay undefined until the Modal migration.
  assert.equal(corpus.get('--size-modal-pad'), undefined);
  assert.equal(corpus.get('--size-modal-radius'), undefined);
});

test('every alias lands on the scales, never on an old --size-* primitive', () => {
  const ALIASES = {
    '--frame-sidebar-width': 'var(--width-1500)',
    '--grid-gutter': 'var(--space-100)',
    '--content-max-width': 'var(--size-7700)',
    '--page-pad': 'var(--space-150)',
    '--card-min-width-md': 'var(--width-1900)',
    '--screen-pad-x': 'var(--space-150)',
    '--section-min-width-main': 'var(--width-3000)',
    '--modal-radius': 'var(--radius-xxl)',
    '--dropdown-menu-max-height': 'var(--height-2000)',
    '--popup-offset': 'var(--space-025)',
  };
  for (const [name, raw] of Object.entries(ALIASES)) assert.equal(corpus.get(name)?.raw, raw, name);
  for (const name of [...Object.keys(LAYOUT), ...Object.keys(FIXED), '--page-pad']) {
    assert.doesNotMatch(corpus.get(name)?.raw ?? '', /--size-(spacing|border)-/, name);
  }
});

test('the code-only frame tokens resolve, unchanged', () => {
  const OLD = {
    '--listbox-max-width': '320px',
  };
  for (const [name, value] of Object.entries(OLD)) {
    assert.equal(corpus.get(name)?.value, value, name);
  }
});

// `--modal-pad` (ADR-038, tokens/ladder, outside this file's corpus) is
// non-responsive, 20px at every mode. `--popup-pad` is 16.
const MODAL_PAD_PX = 20;

/*
 * The screen grid (`styles/_screen-grid.scss`) is the one rule every
 * floating layer takes its column steps from: Modal, the Blanket templates and
 * Popup. At the three mode widths it has to land on Figma's Modal/width-4-col … 10-col.
 */
const SCREEN_GRID_SCSS = fs.readFileSync(path.join(REPO_ROOT, 'design-system/src/styles/_screen-grid.scss'), 'utf8');

/** The width the screen-grid mixin computes for a span on a screen `width` wide, with the modal pad. */
function screenGridWidth(span, width, mode, padPx = MODAL_PAD_PX) {
  const block = SCREEN_GRID_SCSS.match(/@mixin screen-grid-width\(.*\) \{([\s\S]*?)\n\}/)?.[1];
  assert.ok(block, '_screen-grid.scss has no screen-grid-width mixin');
  const local = Object.fromEntries([...block.matchAll(tokenDeclarationPattern('--plus-overlay-'))].map(([, n, v]) => [n, v.trim()]));
  local['--plus-overlay-span'] = String(span);
  const formula = block.match(/\n\s*width:\s*([^;]+);/)?.[1]?.replace('#{$pad}', String(padPx));
  assert.ok(formula, 'the screen-grid-width mixin declares no width');
  const resolve = (expr, depth = 0) => {
    assert.ok(depth < 10, `${expr} does not resolve`);
    return expr
      .replace(/var\(--plus-overlay-screen,\s*100vw\)/g, String(width))
      .replace(/var\((--[a-z0-9-]+)\)/g, (_, name) => {
        if (name in local) return `(${resolve(local[name], depth + 1)})`;
        return String(parseFloat(atMode(name, mode)));
      });
  };
  const clamp = (lo, value, hi) => Math.max(lo, Math.min(value, hi));
  const calc = (n) => n;
  return new Function('clamp', 'calc', `return ${resolve(formula)};`)(clamp, calc);
}

test('the Overlay screen grid lands on Modal/width-4-col … 10-col at 768, 1024 and 1440', () => {
  const spans = { '4-col': 4, '6-col': 6, '8-col': 8, '10-col': 10 };
  for (const [mode, width] of Object.entries(LAYOUT_MODES)) {
    for (const [size, span] of Object.entries(spans)) {
      const expected = parseFloat(atMode(`--modal-width-${size}`, mode));
      const actual = screenGridWidth(span, width, mode);
      // The column is held to two decimals, so ten columns land within half a pixel of the whole-pixel token.
      assert.ok(Math.abs(actual - expected) < 0.5, `${size} at ${mode}: _screen-grid.scss ${actual}, Figma ${expected}`);
    }
  }
});

test('the Overlay screen grid lands on Popup/width-3-col and -4-col at 768, 1024 and 1440', () => {
  for (const [mode, width] of Object.entries(LAYOUT_MODES)) {
    for (const span of [3, 4]) {
      const expected = parseFloat(atMode(`--popup-width-${span}-col`, mode));
      const actual = screenGridWidth(span, width, mode, 16);
      assert.ok(Math.abs(actual - expected) < 0.5, `${span}-col at ${mode}: _screen-grid.scss ${actual}, Figma ${expected}`);
    }
  }
});

const DIALOG_SCSS = fs.readFileSync(path.join(REPO_ROOT, 'design-system/src/components/messaging/Dialog/Dialog.scss'), 'utf8');
const POPUP_SCSS = fs.readFileSync(path.join(REPO_ROOT, 'design-system/src/components/overlays-and-layering/Popup/Popup.scss'), 'utf8');

test('Dialog takes its 4 · 6 · 8 · 10 column widths from the shared screen grid', () => {
  assert.match(DIALOG_SCSS, /@use '[./]*styles\/screen-grid' as \*;/);
  const block = DIALOG_SCSS.match(/\n\.plus-dialog \{([\s\S]*?)\n\}/)?.[1];
  assert.ok(block, 'Dialog.scss has no .plus-dialog block');
  assert.match(block, /@include screen-grid-width\(var\(--modal-pad\)\);/);
  assert.match(block, /--plus-overlay-span: 6;/);
  assert.match(DIALOG_SCSS, /\.plus-dialog-width-4-col \{\s*--plus-overlay-span: 4;/);
  assert.match(DIALOG_SCSS, /\.plus-dialog-width-8-col \{\s*--plus-overlay-span: 8;/);
  assert.match(DIALOG_SCSS, /\.plus-dialog-width-10-col \{\s*--plus-overlay-span: 10;/);
  assert.doesNotMatch(DIALOG_SCSS, /--plus-dialog-(grid|column|span|screen)/, 'Dialog keeps no column math of its own');
});

test('Popup\'s 3-col and 4-col take the same screen grid, and POPUP_WIDTH_PX is that rule at 768 · 1024 · 1280', () => {
  assert.match(POPUP_SCSS, /@use '[./]*styles\/screen-grid' as \*;/);
  assert.match(POPUP_SCSS, /@include screen-grid-width\(var\(--popup-pad\)\);/);
  assert.match(POPUP_SCSS, /&\.plus-popup--3-col \{\s*--plus-overlay-span: 3;/);
  assert.match(POPUP_SCSS, /&\.plus-popup--4-col \{\s*--plus-overlay-span: 4;/);
  const px = exportedValue(REPO_ROOT, 'design-system/src/components/overlays-and-layering/Popup/Popup.jsx', 'POPUP_WIDTH_PX');
  const screens = exportedValue(REPO_ROOT, 'design-system/src/components/messaging/Dialog/Dialog.jsx', 'DIALOG_WIDTH_SCREENS');
  const mode = Object.keys(LAYOUT_MODES)[0];
  for (const [step, span] of [['3-col', 3], ['4-col', 4]]) {
    assert.deepEqual(px[step], screens.map((screen) => Math.round(screenGridWidth(span, screen, mode, 16))), step);
  }
});

const read = (rel) => fs.readFileSync(path.join(REPO_ROOT, rel), 'utf8');

test('the Frame stacks its layers by name: no arithmetic on --layer-navigation and no bare z-index in Frame.scss', () => {
  const scss = read('design-system/src/components/containers/Frame/Frame.scss');
  assert.doesNotMatch(scss, /calc\(var\(--layer-navigation\)/);
  assert.doesNotMatch(scss, /z-index:\s*-?\d/);
});

test('the Frame layer steps are named and ordered edge < Sidebar < Panel peek', () => {
  const order = ['edge', 'sidebar', 'panel-peek'].map((n) => `--layer-frame-${n}`);
  const values = order.map((n) => {
    const token = corpus.get(n);
    assert.ok(token, `${n} is not declared`);
    return token.raw;
  });
  assert.equal(values[1], 'var(--layer-navigation)');
  const nav = parseFloat(corpus.get('--layer-navigation').value);
  const resolved = values.map((v) => {
    const step = v.match(/^calc\(var\(--layer-navigation\) ([+-]) (\d+)\)$/);
    return step ? nav + (step[1] === '-' ? -1 : 1) * Number(step[2]) : nav;
  });
  assert.deepEqual(resolved, [...resolved].sort((a, b) => a - b));
  assert.equal(new Set(resolved).size, resolved.length);
  assert.ok(corpus.get('--layer-frame-splitter'), 'the splitter layer is named');
});

test('one hairline token across the Frame: the semantic border width, never the primitive', () => {
  assert.doesNotMatch(read('design-system/src/components/containers/Frame/Frame.scss'), /--stroke-1/);
});

test('a Section draws no surface of its own: no radius token, no fill, no pad', () => {
  assert.equal(corpus.get('--section-radius'), undefined);
  assert.doesNotMatch(read('design-system/src/components/containers/Section/Section.scss'), /--section-radius|--section-pad|--card-radius/);
});

test('the Frame names its server-render width instead of writing 1440 bare', () => {
  assert.doesNotMatch(read('design-system/src/components/containers/Frame/useOwnWidth.js'), /fallback = 1440/);
});

test('Popup widths are the column steps, and the old size words read as retired', async () => {
  const { TOKEN_LADDER } = await import('./lib/tokens/plan.mjs');
  const popupWidths = TOKEN_LADDER.filter((r) => /^--popup-width-/.test(r.new)).map((r) => r.new).sort();
  assert.deepEqual(popupWidths, ['--popup-width-3-col', '--popup-width-4-col']);
  const retired = retiredRenames();
  for (const size of ['sm', 'md', 'lg']) assert.ok(retired.has(`--popup-width-${size}`), `--popup-width-${size} is retired`);
  const use = (name) => TOKEN_LADDER.find((r) => r.new === name).use;
  assert.match(use('--popup-width-3-col'), /filter menu/);
  assert.match(use('--popup-width-3-col'), /profile menu/);
  assert.match(use('--popup-width-4-col'), /content/);
  assert.doesNotMatch(use('--popup-width-4-col'), /date picker/);
});

test('Dialog draws on the Modal tokens, and a planted old Dialog name is a finding', async () => {
  const { TOKEN_LADDER } = await import('./lib/tokens/plan.mjs');
  const { measure } = await import('./check-old-system.mjs');
  assert.deepEqual(TOKEN_LADDER.filter((r) => r.new.startsWith('--dialog-')), []);
  const retired = retiredRenames();
  const file = 'design-system/src/components/X/X.scss';
  for (const part of ['pad', 'stack-sm', 'stack-md', 'stack-lg', 'inline-sm', 'inline-md', 'inline-lg', 'radius', 'body-min-height', 'shadow']) {
    assert.equal(retired.get(`--dialog-${part}`), `--modal-${part}`);
    assert.equal(measure([{ path: file, text: `.x { gap: var(--dialog-${part}); }\n` }]).get(`size ${file}`)?.count, 1, `--dialog-${part}`);
  }
});

test('no token, collection or source file sits on the retired templates tier, and a planted one fails', async () => {
  const { TOKEN_LADDER } = await import('./lib/tokens/plan.mjs');
  const { FRAME_LAYER_COLLECTIONS } = await import('./lib/frame-layer-collections.mjs');
  const { findTemplatesTierTokens } = await import('./check-token-naming.mjs');
  assert.deepEqual(findTemplatesTierTokens({ ladder: TOKEN_LADDER, collections: FRAME_LAYER_COLLECTIONS, repoRoot: REPO_ROOT }), []);

  const planted = findTemplatesTierTokens({
    ladder: [...TOKEN_LADDER, { tier: 'templates', group: 'Containers', new: '--card-planted' }],
    collections: [...FRAME_LAYER_COLLECTIONS, { name: 'spacing / templates' }],
  });
  assert.equal(planted.length, 2);
  assert.ok(planted.every((f) => f.kind === 'templates-tier'));
  assert.match(planted[0].message, /--card-planted/);
  assert.match(planted[1].message, /spacing \/ templates/);
});
