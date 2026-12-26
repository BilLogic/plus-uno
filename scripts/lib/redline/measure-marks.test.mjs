/**
 * Proves in a real browser that a lone icon is measured by where its button draws
 * it, and a × by where a press reaches it. Skips when no browser runs here.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { judge } from './judge.mjs';
import { measure } from './measure.mjs';
import { MEASURE_PARTS } from './parts.mjs';
import closePress from './rules/close-press.mjs';
import iconBesideText from './rules/icon-beside-text.mjs';
import iconInButton from './rules/icon-in-button.mjs';

const chromium = await (async () => {
  try {
    const { chromium } = await import('playwright');
    await (await chromium.launch()).close();
    return chromium;
  } catch {
    return null;
  }
})();
// The stylesheet Storybook loads (.storybook/preview-head.html). The icon font comes from
// another site: without it there is no glyph to draw.
const ICONS = 'https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@7.2.0/css/all.min.css';
const skip = chromium
  ? await fetch(ICONS).then((r) => (r.ok ? false : 'the icon font did not load'), () => 'the icon font did not load')
  : 'no browser runs here';

async function judged(body, rule) {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const css = 'body{padding:40px}button{display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;padding:0;border:0;position:relative}i{font-size:16px;line-height:1}';
    await page.setContent(`<!doctype html><link rel="stylesheet" href="${ICONS}" crossorigin="anonymous"><style>${css}</style>${body}`, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.load('900 16px "Font Awesome 7 Free"').catch(() => []));
    const elements = await page.evaluate(measure, MEASURE_PARTS);
    return judge({ width: 1440, height: 900, elements }, { rules: [rule] });
  } finally {
    await browser.close();
  }
}

const button = (style, inside = '') => `<button aria-label="Probe"><i class="fa-solid fa-square" style="position:relative;${style}"></i>${inside}</button>`;

test('icon-in-button: a level icon passes, and one nudged 2px is named, across or down', { skip }, async () => {
  assert.deepEqual(await judged(button(''), iconInButton), []);
  const [down] = await judged(button('top:2px'), iconInButton);
  assert.ok(down && down.offset > 1.4, `offset ${down?.offset}`);
  const [across] = await judged(button('left:-2px'), iconInButton);
  assert.ok(across && across.offset < -1.4, `offset ${across?.offset}`);
});

test('icon-in-button: a button with a count, or a turned glyph, is left alone', { skip }, async () => {
  assert.deepEqual(await judged(button('top:2px', '<span>3</span>'), iconInButton), []);
  assert.deepEqual(await judged(button('top:2px;display:inline-block;rotate:90deg'), iconInButton), []);
});

test('close-press: a 16px × is named, and one that reaches 24 passes', { skip }, async () => {
  const close = (extra) => `<style>.x{width:16px;height:16px}${extra}</style><button class="x" aria-label="Remove"><i class="fa-solid fa-xmark"></i></button>`;
  const [finding] = await judged(close(''), closePress);
  assert.equal(finding?.measured, '0 of 4 sides');
  assert.deepEqual(await judged(close('.x::after{content:"";position:absolute;inset:-4px}'), closePress), []);
});

test('close-press: a neighbor that covers one side of the reach is counted', { skip }, async () => {
  const body = '<style>.x::after{content:"";position:absolute;inset:-4px}</style><div style="display:flex;flex-direction:column;width:32px"><button class="x plus-close-btn" style="width:16px;height:16px" aria-label="Close"><i class="fa-solid fa-xmark"></i></button><div style="position:relative;height:20px;background:#ccc"></div></div>';
  const [finding] = await judged(body, closePress);
  assert.equal(finding?.measured, '3 of 4 sides');
});

const row = (mark, words) => `<div style="display:flex;align-items:center;gap:8px;font:14px/20px sans-serif">${mark}${words}</div>`;
const square = (style = '') => `<i class="fa-solid fa-square" style="${style}"></i>`;

test('icon-beside-text: an icon centered on two lines is left alone, also with something beside them', { skip }, async () => {
  const words = '<span style="display:flex;align-items:center;gap:8px"><span style="width:130px">Ask what they already got right</span><small>3 of 8</small></span>';
  assert.deepEqual(await judged(row(square(), words), iconBesideText), []);
});

test('icon-beside-text: a turned icon, and words scrolled out of sight, are not compared', { skip }, async () => {
  const low = 'position:relative;top:4px';
  assert.equal((await judged(row(square(low), '<span>Lessons</span>'), iconBesideText)).length, 1);
  assert.deepEqual(await judged(row(square(`${low};display:inline-block;transform:rotate(180deg)`), '<span>Lessons</span>'), iconBesideText), []);
  const hidden = '<div style="height:8px;overflow:hidden"><div style="height:20px">Lessons</div></div>';
  assert.deepEqual(await judged(row(square(low), hidden), iconBesideText), []);
});
