/**
 * SCSS emission for one plan (port of the reference generator's `emit.py`):
 *
 *   _palette.scss          --palette-* primitives on :root
 *   _semantic.scss         --ds-* color tokens: light, dark, auto, and increased contrast as override-only blocks
 *   _elevation.scss        --ds-shadow-* and --ds-opacity-* per mode
 *
 * Mode selectors: `data-color-mode` is light, dark or auto (no attribute means light);
 * `data-contrast-mode` is more or auto. Dark is for screens: paper is white, so print takes the
 * light values in every mode. Alphas are written `rgb(r g b / a)`, which the
 * repo's token parser reads; 8-digit hex does not parse there.
 */

import { parseHex, pyRound } from './oklch.mjs';

/** Python's `str(float)`: a whole number keeps its `.0`. */
const pyFloat = (n) => (Number.isInteger(n) ? `${n}.0` : String(n));

function rgb(hex) {
  const { r, g, b, a } = parseHex(hex);
  if (a !== null) return `rgb(${r} ${g} ${b} / ${pyFloat(pyRound(a / 255, 3))})`;
  return hex;
}

/** `red.500a8` -> `--palette-red-500-a8`; `darkNeutralAlpha.300` -> `--palette-dark-neutral-alpha-300`. */
export function paletteProp(ref) {
  const [fam, step] = ref.split('.');
  const kebab = fam.replace(/(?<!^)([A-Z])/g, '-$1').toLowerCase();
  return `--palette-${kebab}-${step.replace('a', '-a')}`;
}

/** The value a semantic token takes: `var(--palette-…)`, or `transparent`. */
export const paletteVar = (ref) => (ref === 'transparent' ? 'transparent' : `var(${paletteProp(ref)})`);

/** `color.background.brand.bold` -> `--ds-background-brand-bold`. */
export const dsName = (name) => {
  const family = name.replace(/^(color|elevation)[.]/, '').replaceAll('.', '-');
  return `--${/^(chart|skeleton)-/.test(family) ? '' : 'ds-'}${family}`;
};

const shadowCss = (v) => v.replace(/#[0-9a-fA-F]{6,8}/g, (m) => rgb(m));

const block = (sel, lines) => `${sel} {\n${lines.map((l) => `  ${l}\n`).join('')}}\n`;

const LIGHT = ':root,\n[data-color-mode="light"]';
const LIGHT_OR_UNSET = ':is([data-color-mode="light"], :not([data-color-mode]))';
const DARK = '[data-color-mode="dark"]';
const AUTO = '[data-color-mode="auto"]';

/** Dark never reaches paper: its blocks apply on screens alone. */
const onScreen = (css) => `@media screen {\n${css}}\n`;

/**
 * Dark under `data-color-mode="auto"` when the OS prefers dark. `_semantic.scss` indents the
 * declarations inside the query and the other files do not, as the reference generator writes them.
 */
const autoDark = (lines, { indent = false } = {}) => {
  const inner = block(`  ${AUTO}`, lines);
  return `@media screen and (prefers-color-scheme: dark) {\n${indent ? inner.replaceAll('\n  ', '\n    ').replaceAll('\n}', '\n  }') : inner}}\n`;
};

/**
 * Increased-contrast overrides for one scheme, in all four combinations: the explicit color mode
 * (light also covers no attribute) with contrast `more`, or with contrast `auto` under
 * `prefers-contrast: more`; color `auto` with `more` under `prefers-color-scheme`; both `auto`
 * under both queries.
 */
function contrastBlocks(lines, scheme) {
  if (!lines.length) return '';
  const isDark = scheme === 'dark';
  const explicit = isDark ? DARK : LIGHT_OR_UNSET;
  const more = block(`${explicit}[data-contrast-mode="more"]`, lines);
  const screen = isDark ? 'screen and ' : '';
  return (
    `\n${isDark ? onScreen(more) : more}` +
    `@media ${screen}(prefers-contrast: more) {\n${block(`  ${explicit}[data-contrast-mode="auto"]`, lines)}}\n` +
    `@media ${screen}(prefers-color-scheme: ${scheme}) {\n${block(`  ${AUTO}[data-contrast-mode="more"]`, lines)}}\n` +
    `@media ${screen}(prefers-color-scheme: ${scheme}) and (prefers-contrast: more) {\n${block(`  ${AUTO}[data-contrast-mode="auto"]`, lines)}}\n`
  );
}

// Three attribute-or-pseudo steps, so these outrank every increased-contrast block (two): a forced-colors
// person with increased contrast on still gets the system colors.
const RAISED = ':root:root:root,\n[data-color-mode][data-color-mode][data-color-mode]';

/**
 * The floating material's solid fallbacks. Reduced transparency swaps each translucent surface
 * for the solid overlay surface; forced colors swap them for the system canvas and keep the
 * border as a system-colored line. Increased contrast is already a row override.
 */
function materialFallbacks(rows) {
  const surfaces = rows.filter((r) => /^elevation[.]surface[.]material[.]/.test(r.name)).map((r) => dsName(r.name));
  const border = rows.filter((r) => r.name === 'color.border.material').map((r) => dsName(r.name));
  if (!surfaces.length) return '';
  // Colored material: reduced transparency falls back to the role's solid bold fill.
  const colored = rows.filter((r) => /^color[.]background[.][a-z]+[.]material[.]bold$/.test(r.name))
    .map((r) => `${dsName(r.name)}: var(${dsName(r.name.replace('.material.bold', '.bold'))});`);
  const solid = [...surfaces.map((n) => `${n}: var(--ds-surface-overlay);`), ...colored];
  const forced = [...surfaces.map((n) => `${n}: Canvas;`), ...border.map((n) => `${n}: CanvasText;`)];
  const inMedia = (query, lines) => `@media ${query} {\n${block(`${RAISED}`, lines).replace(/^/gm, '  ').replace(/^ {2}$/gm, '')}}\n`;
  return `\n${inMedia('(prefers-reduced-transparency: reduce)', solid)}${inMedia('(forced-colors: active)', forced)}`;
}

/**
 * @param {{rows: object[], shadows: object[], opacity: object[], palette: object}} semantics
 * @param {string} header  first line of every file, ending in "\n"
 * @returns {Record<string, string>} file name -> contents
 */
export function emitScss({ rows, shadows, opacity, palette }, header) {
  const files = {};

  const prim = [];
  for (const [fam, steps] of Object.entries(palette)) {
    if (fam === 'shadow') continue;
    for (const [step, v] of Object.entries(steps)) prim.push(`${paletteProp(`${fam}.${step}`)}: ${rgb(v.hex)};`);
  }
  files['_palette.scss'] = header + block(':root', prim);

  const decl = (mode) => (r) => `${dsName(r.name)}: ${paletteVar(r[`${mode}_ref`])};`;
  const dark = rows.map(decl('dark'));
  const lic = rows.filter((r) => r.light_ic_ref !== r.light_ref).map(decl('light_ic'));
  const dic = rows.filter((r) => r.dark_ic_ref !== r.dark_ref).map(decl('dark_ic'));
  files['_semantic.scss'] =
    `${header}${block(LIGHT, rows.map(decl('light')))}\n${onScreen(block(DARK, ['color-scheme: dark;', ...dark]))}` +
    `\n${autoDark(['color-scheme: dark;', ...dark], { indent: true })}` +
    contrastBlocks(lic, 'light') +
    contrastBlocks(dic, 'dark') +
    materialFallbacks(rows);

  // Shadows and opacity follow the same switches as the semantic colors.
  const elevationLines = (k) => [
    ...shadows.map((s) => `${dsName(s.name)}: ${shadowCss(s[k])};`),
    ...opacity.map((o) => `--ds-${o.name.replaceAll('.', '-')}: ${o[k]};`),
  ];
  const changedShadows = (k, base) => shadows.filter((s) => s[k] !== s[base]).map((s) => `${dsName(s.name)}: ${shadowCss(s[k])};`);
  files['_elevation.scss'] =
    header +
    [block(LIGHT, elevationLines('light')), onScreen(block(DARK, elevationLines('dark'))), autoDark(elevationLines('dark'))].join('\n') +
    contrastBlocks(changedShadows('light_ic', 'light'), 'light') +
    contrastBlocks(changedShadows('dark_ic', 'dark'), 'dark');

  return files;
}
