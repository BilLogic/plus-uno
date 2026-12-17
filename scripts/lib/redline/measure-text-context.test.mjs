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

// The type tokens a story page carries: `.heading-xs`, `.heading-xxs` and `.label-eyebrow` set a bound style.
const PAGE = `<!doctype html><html><head><style>
  * { box-sizing: border-box; }
  body { margin: 0; font: 400 14px/20px sans-serif; }
  .heading-xs { font: 500 14px / 1.25 sans-serif; letter-spacing: 0; }
  .heading-xxs { font: 500 12px / 1.25 sans-serif; letter-spacing: 0; }
  .label-eyebrow { font: 500 12px / 1 sans-serif; letter-spacing: 0.04em; text-transform: uppercase; }
  .bound { font: 500 14px / 1.25 sans-serif; letter-spacing: 0; }
  .loose { font: 500 15px / 22px sans-serif; }
</style></head><body>
  <p><span id="bound" class="bound">Month</span></p>
  <p><span id="loose" class="loose">Month</span></p>
  <div class="highcharts-container"><span id="axis">Axis</span></div>
  <fieldset><legend class="plus-fieldset-legend"><span id="legend">Legend</span></legend></fieldset>
  <div class="plus-datetime-section-label"><span id="dt">Time</span></div>
  <div class="plus-option-row--group"><span id="group">Group</span></div>
  <div class="plus-setting-row__label"><span id="setting">Setting</span></div>
  <div class="plus-section-message-action"><span id="smact">Undo</span></div>
  <table><tbody><tr><td><a href="#x" class="plus-btn plus-btn--link"><span id="tlink">Open</span></a></td></tr></tbody></table>
  <div class="plus-template-sidebar"><button id="sb-btn" class="plus-btn">Row</button></div>
  <div class="plus-split-btn" style="display:inline-flex"><button class="plus-btn">Go</button><button id="split-menu" class="plus-btn">v</button></div>
</body></html>`;

test('measure: textContext records a bound type style, chart text, label wrappers and a table link', { skip }, async () => {
  assert.equal(noBrowser, null, 'the browser this run requires is missing');
  const { chromium } = await import('playwright');
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
    await page.setContent(PAGE);
    const elements = await page.evaluate(measure, MEASURE_PARTS);
    const ctx = (label) => elements.find((e) => e.label === label && e.textContext)?.textContext;
    assert.equal(ctx('Month')?.boundStyle, true, 'text in a bound style');
    const months = elements.filter((e) => e.label === 'Month');
    assert.equal(months.some((e) => e.textContext?.boundStyle === false), true, 'unbound size and line height stay unbound');
    assert.equal(ctx('Axis')?.inChart, true);
    for (const label of ['Legend', 'Time', 'Group', 'Setting', 'Undo']) assert.equal(ctx(label)?.inLabel, true, `${label} counts as a label`);
    assert.equal(ctx('Open')?.tableLink, true);
    assert.equal(ctx('Axis')?.tableLink, false);
  } finally {
    await browser.close();
  }
});

test('measure: a Sidebar Button and the joined half of a split button are marked', { skip }, async () => {
  assert.equal(noBrowser, null, 'the browser this run requires is missing');
  const { chromium } = await import('playwright');
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
    await page.setContent(PAGE);
    const elements = await page.evaluate(measure, MEASURE_PARTS);
    const row = elements.find((e) => e.label === 'Row' && e.control);
    assert.equal(row?.inSidebar, true);
    assert.equal(elements.find((e) => e.label === 'Go' && e.control)?.splitJoined, false);
    assert.equal(elements.find((e) => e.label === 'v' && e.control)?.splitJoined, true);
    assert.equal(elements.find((e) => e.label === 'Go' && e.control)?.inSidebar, false);
  } finally {
    await browser.close();
  }
});
