/**
 * Proves in a real browser that a mark beside words is measured by what it
 * draws, and that the false alarms the calibration found stay quiet. Skips when
 * no browser runs here.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { judge } from './judge.mjs';
import { measure } from './measure.mjs';
import { MEASURE_PARTS } from './parts.mjs';
import centerLine from './rules/center-line.mjs';
import fourGrid from './rules/four-grid.mjs';
import iconBesideText from './rules/icon-beside-text.mjs';
import leftEdge from './rules/left-edge.mjs';

const chromium = await (async () => {
  try {
    const { chromium } = await import('playwright');
    await (await chromium.launch()).close();
    return chromium;
  } catch {
    return null;
  }
})();
const skip = chromium ? false : 'no browser runs here';
// The stylesheet Storybook loads (.storybook/preview-head.html).
const ICONS = 'https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@7.2.0/css/all.min.css';

async function judged(body, rule) {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await page.setContent(`<!doctype html><link rel="stylesheet" href="${ICONS}" crossorigin="anonymous"><style>body{font:16px/24px sans-serif}.row{display:flex;align-items:center;gap:4px}i{font-size:16px;width:16px;line-height:1}</style>${body}`, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.load('900 16px "Font Awesome 7 Free"').catch(() => []));
    const elements = await page.evaluate(measure, MEASURE_PARTS);
    return judge({ width: 1440, height: 900, elements }, { rules: [rule] });
  } finally {
    await browser.close();
  }
}

// The icon font comes from another site: without it there is no glyph to draw.
const fontSkip = skip || (await fetch(ICONS).then((r) => (r.ok ? false : 'the icon font did not load'), () => 'the icon font did not load'));

test('icon-beside-text: an icon on the capitals passes, and one nudged 2px off is named', { skip: fontSkip }, async () => {
  const row = (nudge) => `<div class="row"><i class="fa-solid fa-square" style="position:relative;top:${nudge}px"></i><span>Sessions</span></div>`;
  // The capitals of this font sit 0.85 above the middle of its line, so the icon sits on them 1px up.
  assert.deepEqual(await judged(row(-1), iconBesideText), []);
  const [finding] = await judged(row(2), iconBesideText);
  assert.ok(finding && finding.offset > 1.4, `offset ${finding?.offset}`);
});

test('icon-beside-text: a row too narrow for a second glyph is still read where it is drawn', { skip: fontSkip }, async () => {
  const row = '<div style="display:inline-flex;align-items:center;gap:4px;width:max-content;width:62px;line-height:16px"><i class="fa-solid fa-square" style="position:relative;top:-1px;width:auto;display:flex;align-items:center"></i>3 left</div>';
  assert.deepEqual(await judged(row, iconBesideText), []);
});

test('icon-beside-text: an icon centered on two lines is left alone, and a checkbox there is not', { skip: fontSkip }, async () => {
  const two = (mark) => `<div class="row">${mark}<div><div>Reflection</div><div>Westview K-8</div></div></div>`;
  assert.deepEqual(await judged(two('<i class="fa-solid fa-square"></i>'), iconBesideText), []);
  assert.equal((await judged(two('<input type="checkbox">'), iconBesideText)).length, 1);
});

test('icon-beside-text: one icon out of its column is named, and a column that agrees is not', { skip: fontSkip }, async () => {
  const list = (nudge) => `<ul style="list-style:none;padding:0">${[0, nudge, 0, 0].map((x) => `<li class="row"><i class="fa-solid fa-square" style="position:relative;top:-1px;left:${x}px"></i><span>Sessions</span></li>`).join('')}</ul>`;
  assert.deepEqual(await judged(list(0), iconBesideText), []);
  const findings = await judged(list(-3), iconBesideText);
  assert.equal(findings.length, 1);
  assert.equal(findings[0].offset, -3);
  // A menu split into short lists is still one column.
  assert.equal((await judged(`<nav>${list(-3).replace('</li><li class="row"><i class="fa-solid fa-square" style="position:relative;top:-1px;left:0px">', '</li></ul><ul style="list-style:none;padding:0"><li class="row"><i class="fa-solid fa-square" style="position:relative;top:-1px;left:0px">')}</nav>`, iconBesideText)).length, 1);
});

test('center-line: an icon is left to icon-beside-text, whatever its box says', { skip }, async () => {
  assert.deepEqual(await judged('<div class="row"><span>Date</span><i class="fa-solid fa-caret-up" style="position:relative;top:3px"></i></div>', centerLine), []);
});

test('four-grid: a divider adds no row height, and an item holding a list is no row', { skip }, async () => {
  const rows = '<ul><li style="height:56px;border-bottom:1px solid #000">One</li><li style="height:56px">Two</li></ul>';
  assert.deepEqual(await judged(rows, fourGrid), []);
  const group = '<ul style="margin:0;padding:0"><li style="height:66px"><ul><li style="height:32px">Inner</li></ul></li></ul>';
  assert.deepEqual(await judged(group, fourGrid), []);
});

test('left-edge: a group of rows is not set against its own rows', { skip }, async () => {
  const nav = '<nav><ul style="padding:0;list-style:none"><li><a href="#" style="display:block;padding-left:8px">Home</a></li><li><ul style="padding:0 0 0 8px;list-style:none"><li><a href="#">Inner</a></li></ul></li></ul></nav>';
  assert.deepEqual(await judged(nav, leftEdge), []);
});
