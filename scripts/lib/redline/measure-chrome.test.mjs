import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';

import { measure } from './measure.mjs';
import { MEASURE_PARTS } from './parts.mjs';

async function browserMissing() {
  try {
    const { chromium } = await import('playwright');
    const exe = chromium.executablePath?.();
    return exe && !fs.existsSync(exe) ? `no Chromium for playwright at ${exe}` : null;
  } catch (error) {
    return `playwright did not load (${String(error?.message ?? error).slice(0, 120)})`;
  }
}
const noBrowser = await browserMissing();
const required = process.env.REDLINE_REQUIRE_BROWSER === '1';
const skip = noBrowser && !required ? `needs a browser: ${noBrowser}` : false;

const PAGE = `<!doctype html><html><head><style>
  * { box-sizing: border-box; }
  body { margin: 0; font: 14px sans-serif; }
  .flex { display: flex; gap: 6px; }
</style></head><body>
  <div class="sb-wrapper flex" id="wrapper">
    <div class="plus-browser-frame__chrome flex" id="chrome"><span class="flex" id="tab">Tab</span><button id="chrome-btn">x</button></div>
    <div class="plus-page-view__bar flex" id="bar"><button id="bar-btn">100%</button><button>Fit</button></div>
    <div class="plus-anatomy-legend flex" id="legend"><span>1</span><span>2</span></div>
    <div class="sb-ds-dodont-card flex" id="dodont"><button id="dodont-btn">Do</button><button>Don't</button></div>
    <p class="sb-ds-demo-label" id="demo-label"><em id="demo-label-text">Default</em></p>
    <figcaption class="sb-ds-dodont-caption" id="caption"><em id="caption-text">Do keep it short</em></figcaption>
    <span data-anatomy-marker="1" id="marker" style="display:grid"><i id="marker-num">1</i></span>
    <span data-anatomy-leader="1" id="leader" style="display:flex"></span>
    <article class="sb-ds-component-docs"><header class="flex" id="docs-header"><span>Flow</span><h1>Overview</h1></header><section class="flex" id="docs-section"><ul><li>Related</li></ul></section></article>
    <div class="product flex" id="product"><button id="save">Save</button><button>Cancel</button></div>
  </div>
</body></html>`;

test('measure: docs chrome is not measured; the product beside it is', { skip }, async () => {
  assert.equal(noBrowser, null, 'the browser this run requires is missing');
  const { chromium } = await import('playwright');
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
    await page.setContent(PAGE);
    const elements = await page.evaluate(measure, MEASURE_PARTS);
    const has = (selector) => elements.some((e) => e.selector.includes(selector));
    for (const skipped of ['plus-browser-frame__chrome', 'plus-page-view__bar', 'plus-anatomy-legend', 'sb-ds-dodont-card', '#docs-header', '#docs-section', 'Overview', 'sb-ds-demo-label', 'demo-label-text', 'caption-text', '#marker', '#leader']) {
      assert.equal(has(skipped), false, `${skipped} is docs chrome and is not measured`);
    }
    assert.equal(elements.some((e) => e.label === 'x' || e.label === '100%' || e.label === 'Do'), false, 'controls inside docs chrome are not measured');
    assert.ok(elements.some((e) => e.label === 'Save'), 'the product button is measured');
    assert.ok(elements.some((e) => e.selector.includes('product')), 'the product row is measured');
    // The Storybook wrapper lays the story out; its own gap is not the product's.
    assert.equal(elements.some((e) => e.selector.endsWith('div.sb-wrapper.flex')), false, 'a Storybook wrapper is not measured itself');
    const save = elements.find((e) => e.label === 'Save');
    assert.ok(save, 'Save is measured through the wrapper');
  } finally {
    await browser.close();
  }
});
