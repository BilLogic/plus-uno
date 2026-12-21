import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';

import { judge } from './judge.mjs';
import { measure } from './measure.mjs';
import { MEASURE_PARTS } from './parts.mjs';
import { VALUES } from './fixtures.mjs';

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
  <div class="plus-container-sidebar"><div class="plus-container-sidebar__logo-row"><button id="sb-toggle" class="plus-btn">Toggle</button></div><button id="sb-btn" class="plus-btn plus-container-sidebar__row">Row</button></div>
  <p><a href="#y" class="plus-btn plus-btn--link"><span>Plain link</span></a></p>
  <div class="plus-section-message-text"><a href="#z"><span>Contact</span></a></div>
  <div role="list"><div id="home-row"><span id="home-a">Name</span><span id="home-b">Detail</span></div></div>
  <article class="plus-container-card"><span id="card-a">Title</span><p id="card-b">Body</p></article>
  <div class="plus-popup"><button id="pop-btn" class="plus-btn">In popup</button></div>
  <div class="plus-dropdown-menu"><button id="menu-btn" class="plus-btn">In menu</button></div>
  <div id="read" style="display:flex;padding:11px;border:1px solid transparent"><span>Read</span><span>View</span></div>
  <div id="tile" class="plus-choice-tile" style="display:flex;padding:15px;border:2px solid rgb(0, 80, 200)"><span>Tile</span><span>Choice</span></div>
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
    assert.equal(ctx('Open')?.linkButton, true);
    assert.equal(ctx('Plain link')?.linkButton, true, 'a link Button outside a table cell is a control label too');
    assert.equal(ctx('Contact')?.inLabel, true, 'a link in a Section message text is a label');
    assert.equal(ctx('Axis')?.linkButton, false);
    // One name line per item: a plain div row of a role=list and a Card are items, and two lines of one row share a key.
    assert.ok(ctx('Name')?.itemName, 'a direct child of a role=list is an item');
    assert.equal(ctx('Name')?.itemName, ctx('Detail')?.itemName);
    assert.ok(ctx('Title')?.itemName, 'a Card is an item');
    assert.notEqual(ctx('Title')?.itemName, ctx('Name')?.itemName);
    assert.equal(ctx('Axis')?.itemName, null);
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
    assert.equal(elements.find((e) => e.label === 'Toggle' && e.control)?.inSidebar, false, 'the logo toggle is not a Sidebar row');
    assert.equal(elements.find((e) => e.label === 'Toggle' && e.control)?.inSidebarArea, true);
    assert.equal(elements.find((e) => e.label === 'In popup' && e.control)?.inPopup, true, 'an inline Popup keeps compact 24');
    assert.equal(elements.find((e) => e.label === 'In menu' && e.control)?.inPopup, false, 'a dropdown menu does not');
    assert.equal(elements.find((e) => e.label === 'Go' && e.control)?.splitJoined, false);
    assert.equal(elements.find((e) => e.label === 'v' && e.control)?.splitJoined, true);
    assert.equal(elements.find((e) => e.label === 'Go' && e.control)?.inSidebar, false);
  } finally {
    await browser.close();
  }
});

test('measure: a clear border and a choice tile\'s border width are read beside the inset', { skip }, async () => {
  assert.equal(noBrowser, null, 'the browser this run requires is missing');
  const { chromium } = await import('playwright');
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
    await page.setContent(PAGE);
    const elements = await page.evaluate(measure, MEASURE_PARTS);
    const read = elements.find((e) => e.selector.endsWith('#read'));
    assert.deepEqual(read?.inset, [11, 11, 11, 11], 'a clear border is slack in the inset');
    assert.deepEqual(read?.clearBorder, [1, 1, 1, 1]);
    const tile = elements.find((e) => e.selector.endsWith('#tile'));
    assert.deepEqual(tile?.inset, [17, 17, 17, 17]);
    assert.deepEqual(tile?.borderWidth, [2, 2, 2, 2]);
    assert.deepEqual(tile?.clearBorder, [0, 0, 0, 0]);
  } finally {
    await browser.close();
  }
});

test('measure: a count in a tab and the same count in a sentence is one repeated fact; the Button beside them is not', { skip }, async () => {
  assert.equal(noBrowser, null, 'the browser this run requires is missing');
  const { chromium } = await import('playwright');
  const browser = await chromium.launch();
  const html = (sentence) => `<!doctype html><body style="font:14px sans-serif">
    <div role="tablist"><button role="tab" aria-selected="true">Unexcused <span class="plus-count">12</span></button></div>
    <div>${sentence}<button class="plus-btn">Export</button><button class="plus-btn">Export</button></div></body>`;
  try {
    const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
    const repeats = async (sentence) => {
      await page.setContent(html(sentence));
      const elements = await page.evaluate(measure, MEASURE_PARTS);
      return judge({ width: 800, height: 600, elements }, VALUES).filter((f) => f.rule === 'repeated-facts');
    };
    assert.equal((await repeats('<p>12 unexcused absences</p>')).length, 1);
    assert.equal((await repeats('')).length, 0);
  } finally {
    await browser.close();
  }
});
