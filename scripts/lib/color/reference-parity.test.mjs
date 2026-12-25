// Parity with the reference Python generator, token for token.
//
// The reference outputs live outside the repo (Bill's color-system folder), so
// this suite runs where that folder exists and skips elsewhere, CI included.
// Point COLOR_REFERENCE_DIR at the folder that holds `generator/` and `out/` to
// run it from another checkout.
//
// Eleven departures from the reference are deliberate, and the comparison is
// shaped around them:
// - PLUS adds tokens the reference never had: `opacity.chart.*`, `color.background.smart.<subject>.subtle`,
//   the mid-strength SMART fill for illustration bodies, `color.text.chart.*`, the inks of a
//   name on a chart mark. They are dropped from
//   our side before comparing, so every reference token still matches.
// - Descriptions (`use`, `deviation`, Figma `description`) say the rule rather
//   than the proposal's decision numbers, so names, references and hex are
//   compared, and description prose is not.
// - `_elevation.scss` adds the color-auto and contrast-auto blocks the
//   reference omits, so every reference block must appear verbatim in ours,
//   and ours may hold more. The reference's Bootstrap bridge has no
//   counterpart: PLUS ships no Bootstrap.
// - The chart series moved after the reference was cut: the categorical order
//   and steps, the SMART chart series, and the gray chart mark in dark
//   increased contrast (`semantics.mjs` § charts). Those tokens are left out
//   of every comparison; `check:color-system` holds them instead.
// - Elevation 2.0 moved after the reference was cut: light `shadow.raised` gained a key
//   layer, `shadow.blocking` is new, and the plan names its layers edge/key/ambient
//   (arrays in the reference). Both shadows are left out of every comparison, and the
//   plans' overlay is compared in the reference's array form; `emit.test.mjs` holds them.
// - Lagoon was retuned toward Notion's teal after the reference was cut (plan-a.json
//   `accents`). The reference's Lagoon hexes are swapped for ours, step for step,
//   before any comparison, so every other value is still held to the reference.
// - `color.text.code.gutter` is one neutral step darker in light (`semantics.mjs`) so line
//   numbers clear 4.5:1 on the code gutter. It is left out of every comparison.
// - Dark `color.background.disabled` takes the neutral fill (`semantics.mjs`), so a disabled control
//   is never the brightest. It is left out of every comparison; `semantics.test.mjs` holds it.
// - Surface elevation moved after the reference was cut: `elevation.surface.container*`
//   was retired, and dark `elevation.surface.raised` moved to the page tone
//   (`darkNeutral.100`), held by `semantics.test.mjs` and `check:color-system`.
// - Chart colors are published in Figma; the reference hides them. `figma.test.mjs` holds
//   which variables are hidden, so the flag is dropped from chart variables here.
// - Dark blocks are for screens alone, so print takes the light values. The `screen` query is
//   dropped before comparing; `emit.test.mjs` holds it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

import { buildPlan, renderPlan } from './build.mjs';
import { figmaSpec } from './figma.mjs';

const REF = process.env.COLOR_REFERENCE_DIR ?? join(homedir(), 'Documents/Claude/Projects/PLUS/color-system');
const skip = existsSync(join(REF, 'generator')) ? false : `reference folder not found at ${REF}`;
const json = (rel) => JSON.parse(readFileSync(join(REF, rel), 'utf8'));
const currentNames = (text) =>
  text
    .replace(/--ds-(chart-|skeleton-)/g, '--$1')
    .replace(/(color[./](?:background|text|icon|border)[./])smart([./])/g, '$1competency$2')
    .replace(/(--ds-(?:background|text|icon|border)-)smart-/g, '$1competency-');
const body = (text) => currentNames(text.slice(text.indexOf('\n') + 1));
const VALUE_KEYS = ['name', 'light_ref', 'light', 'dark_ref', 'dark', 'light_ic_ref', 'light_ic', 'dark_ic_ref', 'dark_ic'];
const values = (rows) => rows.map((r) => Object.fromEntries(VALUE_KEYS.map((k) => [k, k === 'name' ? currentNames(r[k]) : r[k]])));
const withoutProse = (value) =>
  JSON.parse(currentNames(JSON.stringify(value, (k, v) => (k === 'description' || k === 'use' || k === 'deviation' ? undefined : v))));
/** Tokens PLUS added after the reference was cut. */
const PLUS_ONLY_TOKEN = /^color[./]background[./]competency[./][a-z-]+[./]subtle$|^color[./]ai[./]background[./]bold|^color[./]logo[./]|^opacity[./]chart[./]|^color[./]border[./]material$|^color[./]text[./]chart[./]|^elevation[./]surface[./]material[./]|^color[./]background[./][a-z]+[./]material[./]bold$|^(?:white|overlay)Alpha[./]\d+$|^[a-z]+[./]\d+a9[25]$/;
const PLUS_ONLY_SCSS_DECL = /^ +--(?:palette-(?:white|overlay)-alpha-\d+|palette-[a-z]+-\d+-a9[25]|ds-(?:background-competency-[a-z-]+-subtle|ai-background-bold[a-z-]*|logo-[a-z0-9-]+|opacity-chart-[a-z]+|surface-material-[a-z]+|background-[a-z]+-material-bold|border-material|text-chart-(?:light|dark))): [^\n]*\n/gm;
/** The material's reduced-transparency and forced-colors blocks, which the reference has no counterpart for. */
const MATERIAL_FALLBACKS = /\n?@media \((?:prefers-reduced-transparency: reduce|forced-colors: active)\) \{[\s\S]*?\n\}\n/g;
const withoutScreen = (css) => css.replace(/@media screen \{\n([\s\S]*?\n\}\n)\}\n/g, '$1').replaceAll('@media screen and ', '@media ');
const withoutPlusOnly = (spec) => ({
  ...spec,
  collections: spec.collections.map((c) => ({ ...c, variables: c.variables.filter((v) => !PLUS_ONLY_TOKEN.test(v.name)) })),
});
/** Top-level blocks of a stylesheet body (each ends with a `}` in column 0). */
const CHART_DEPARTURE = /^color\.chart\.(categorical|smart)\.|^color\.chart\.(neutral|gray\.bold)$/;
const SURFACE_DEPARTURE = /^elevation\.surface\.(container(\.|$)|raised$)/;
const CONTRAST_DEPARTURE = /^color\.text\.code\.gutter$/;
const DISABLED_DEPARTURE = /^color\.background\.disabled$/;
const isDeparture = (name) => CHART_DEPARTURE.test(name) || SURFACE_DEPARTURE.test(name) || CONTRAST_DEPARTURE.test(name) || DISABLED_DEPARTURE.test(name);
const keptRows = (rows) => rows.filter((r) => !isDeparture(r.name));
/** A Figma spec without the departed variables (`color/chart/neutral/default` is `color.chart.neutral`). */
const keptSpec = (spec) => ({
  ...spec,
  collections: spec.collections.map((c) => ({
    ...c,
    variables: c.variables
      .filter((v) => !isDeparture(v.name.replace(/\/default$/, '').replaceAll('/', '.')))
      .map((v) => (v.name.startsWith('color/chart/') ? { ...v, hiddenFromPublishing: undefined } : v)),
  })),
});
/** Elevation 2.0 shadows, held by `emit.test.mjs` instead. */
const ELEVATION_2 = /shadow[./-](raised|blocking)\b/;
const slotsToArray = (spec) => (Array.isArray(spec) ? spec : [spec.edge, spec.key, spec.ambient]);
/** Our palette with the plan's named shadow slots in the reference's array form, and the departed shadows dropped. */
const refShape = ({ whiteAlpha, overlayAlpha, ...palette }) => ({
  ...Object.fromEntries(Object.entries(palette).map(([fam, steps]) => [fam, fam === 'shadow' ? steps : Object.fromEntries(Object.entries(steps).filter(([k]) => !/^\d+a9[25]$/.test(k)))])),
  shadow: { overlay: slotsToArray(palette.shadow.overlay) },
});
const withoutElevation2 = (rows) => rows.filter((r) => !ELEVATION_2.test(r.name));
const withoutElevation2Lines = (css) => css.split('\n').filter((l) => !ELEVATION_2.test(l)).join('\n');
/** A stylesheet without the departed declarations. */
const keptCss = (css) =>
  css
    .split('\n')
    .filter((l) => !/--chart-(categorical|smart)-|--chart-(neutral|gray-bold):|--ds-surface-(container(-hovered|-pressed)?|raised):|--ds-text-code-gutter:|--ds-background-disabled:/.test(l))
    .join('\n');
/** Rewrites the reference's Lagoon values (hex, bare hex and rgb triplets) to ours, for the plan's retuned steps. */
function lagoonSwap(key) {
  const ours = buildPlan(key).semantics.palette.lagoon;
  const ref = json(`generator/palette_${key}.json`).palette.lagoon;
  const triplet = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const swaps = Object.keys(ref).filter((step) => ref[step].hex !== ours[step].hex).map((step) => {
    const [from, to] = [ref[step].hex.toLowerCase(), ours[step].hex.toLowerCase()];
    return [new RegExp(from.slice(1), 'gi'), to.slice(1), new RegExp(`\\b${triplet(from).join('[ ,]+')}\\b`, 'g'), triplet(to).join(', ')];
  });
  const swapText = (text) => swaps.reduce((t, [hexRe, hex, rgbRe, rgb]) => t.replace(hexRe, hex).replace(rgbRe, rgb), text);
  // The Figma spec carries colors as 0-1 floats, rounded to four places.
  const floats = (hex) => triplet(hex).map((v) => Math.round((v / 255) * 1e4) / 1e4);
  const colorSwaps = Object.keys(ref).filter((step) => ref[step].hex !== ours[step].hex).map((step) => [floats(ref[step].hex), floats(ours[step].hex)]);
  swapText.value = (value) =>
    JSON.parse(swapText(JSON.stringify(value)), (k, v) => {
      if (v && typeof v === 'object' && typeof v.r === 'number' && typeof v.b === 'number') {
        const hit = colorSwaps.find(([[r, g, b]]) => v.r === r && v.g === g && v.b === b);
        if (hit) return { ...v, r: hit[1][0], g: hit[1][1], b: hit[1][2] };
      }
      return v;
    });
  return swapText;
}
const swapJson = (swap, value) => swap.value(value);
const blocks = (css) => css.split(/(?<=^\}\n)/m).map((b) => b.trim()).filter(Boolean);

for (const key of ['A', 'B']) {
  test(`Plan ${key}: every primitive matches the reference palette`, { skip }, () => {
    const { semantics } = buildPlan(key);
    const ref = json(`generator/palette_${key}.json`).palette;
    ref.lagoon = Object.fromEntries(Object.entries(semantics.palette.lagoon).filter(([k]) => !/^\d+a9[25]$/.test(k))); // retuned on purpose, see the header
    delete ref.shadow.raised; // Elevation 2.0, see the header
    const ours = refShape(semantics.palette);
    assert.deepEqual(ours, ref);
    assert.deepEqual(Object.keys(ours), Object.keys(ref));
  });

  test(`Plan ${key}: every reference token but the chart departures matches, names, refs and hex, in every mode`, { skip }, () => {
    const { semantics } = buildPlan(key);
    const ref = swapJson(lagoonSwap(key), json(`generator/semantics_${key}.json`));
    const rows = semantics.rows.filter((r) => !PLUS_ONLY_TOKEN.test(r.name));
    assert.equal(ref.rows.length, 518);
    assert.deepEqual(values(keptRows(rows)), values(keptRows(ref.rows)));
    assert.deepEqual(withoutProse(withoutElevation2(semantics.shadows)), withoutProse(withoutElevation2(ref.shadows)));
    assert.deepEqual(withoutProse(semantics.opacity.filter((o) => !PLUS_ONLY_TOKEN.test(o.name))), withoutProse(ref.opacity));
  });

  test(`Plan ${key}: the Figma spec matches the reference, descriptions aside`, { skip }, () => {
    const { semantics } = buildPlan(key);
    const noElevation2 = (spec) => ({
      ...spec,
      effectStyles: spec.effectStyles.filter((e) => !ELEVATION_2.test(e.name)),
      collections: spec.collections.map((c) => ({ ...c, variables: c.variables.filter((v) => !ELEVATION_2.test(v.name)) })),
    });
    assert.deepEqual(withoutProse(noElevation2(keptSpec(withoutPlusOnly(figmaSpec(key, semantics))))), withoutProse(noElevation2(keptSpec(swapJson(lagoonSwap(key), json(`out/${key}/figma-spec.json`))))));
  });

  test(`Plan ${key}: palette and semantic SCSS match byte for byte below the header`, { skip }, () => {
    const files = renderPlan(key, 'scripts/generate-color-tokens.mjs');
    for (const file of ['_palette.scss', '_semantic.scss']) {
      assert.equal(keptCss(withoutScreen(body(files[file])).replace(MATERIAL_FALLBACKS, '').replace(PLUS_ONLY_SCSS_DECL, '')), keptCss(body(lagoonSwap(key)(readFileSync(join(REF, `out/${key}/${file}`), 'utf8')))), file);
    }
  });

  test(`Plan ${key}: elevation SCSS keeps every reference block`, { skip }, () => {
    const files = renderPlan(key, 'scripts/generate-color-tokens.mjs');
    const ours = blocks(withoutElevation2Lines(withoutScreen(body(files['_elevation.scss'])).replace(PLUS_ONLY_SCSS_DECL, '')));
    for (const b of blocks(withoutElevation2Lines(body(readFileSync(join(REF, `out/${key}/_elevation.scss`), 'utf8'))))) assert.ok(ours.includes(b), `_elevation.scss: ${b.split('\n')[0]}`);
  });
}
