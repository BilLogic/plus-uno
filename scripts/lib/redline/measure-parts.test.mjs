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

const STYLE = `<style>
  * { box-sizing: border-box; }
  body { margin: 0; font: 14px/20px sans-serif; }
  .plus-field { border: 1px solid #888; padding: 0 11px; height: 32px; display: flex; align-items: center; width: 240px; margin: 40px 20px; }
  .plus-field input { border: 0; outline: 0; background: #fff; height: 24px; width: 100%; }
  .plus-popup { position: absolute; left: 20px; top: 112px; width: 240px; height: 80px; border: 1px solid #888; background: #fff; }
  .hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
  ul { margin: 0; padding: 0; list-style: none; }
  table { border-spacing: 0; }
  td { padding: 0; }
</style>`;

const measured = async (body) => {
  const { chromium } = await import('playwright');
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
    await page.setContent(`<!doctype html><html><head>${STYLE}</head><body>${body}</body></html>`);
    return await page.evaluate(measure, MEASURE_PARTS);
  } finally {
    await browser.close();
  }
};

test('measure: a popup is hung from the field the trigger sits in, not its inner input', { skip }, async () => {
  assert.equal(noBrowser, null, 'the browser this run requires is missing');
  const elements = await measured(`
    <div class="plus-field" id="frame"><input id="trigger" role="combobox" aria-expanded="true" aria-controls="pop" placeholder="Pick"></div>
    <div class="plus-popup" id="pop" data-side="bottom"></div>`);
  const popup = elements.find((e) => e.popup);
  assert.ok(popup, 'the popup is measured');
  // The field's drawn box: its border box, 20 across and 40 down, 240 by 32.
  assert.deepEqual(popup.popup.trigger, { left: 20, top: 40, width: 240, height: 32 });
});

test('measure: a visually hidden input is not a field, and a raw input in a FieldBox is measured as the FieldBox', { skip }, async () => {
  const elements = await measured(`
    <div class="plus-field"><input aria-label="Name"></div>
    <input class="hidden" type="text" aria-label="Honeypot">`);
  const fields = elements.filter((e) => e.control === 'field');
  assert.equal(fields.length, 1, 'only the FieldBox is a field');
  assert.equal(fields[0].box.height, 32, 'the box is the field the reader sees');
  assert.equal(elements.some((e) => e.label === 'Honeypot'), false, 'the hidden input is skipped');
});

test('measure: an inline link is measured by its 20 line box, not the 18 its font draws', { skip }, async () => {
  const elements = await measured(`<ul><li><a href="#" id="link" style="font: 14px/20px sans-serif">Read the guide</a></li></ul>`);
  const link = elements.find((e) => e.tag === 'a');
  assert.ok(link, 'the link row is measured');
  assert.equal(link.box.height, 20);
});

test('measure: a table beside a filter column is flush with its own column; one that spans the Section keeps the Section edge', { skip }, async () => {
  const section = (inner) => `<section class="plus-container-section"><div class="plus-container-section-content" style="width:600px;margin-left:16px">${inner}</div></section>`;
  const table = '<div class="plus-dynamic-table"><table class="plus-table"><tbody><tr><td>One</td><td>Two</td></tr></tbody></table></div>';
  const beside = await measured(section(`<div style="display:flex"><aside style="width:200px">Filters</aside>${table}</div>`));
  const tableBeside = beside.find((e) => e.table);
  assert.equal(tableBeside.table.edge.left, 216, 'the column the table sits in starts after the filters');
  assert.equal(tableBeside.table.cells.left, 216);
  const alone = await measured(section(table));
  const tableAlone = alone.find((e) => e.table);
  assert.equal(tableAlone.table.edge.left, 16, 'a table that fills the Section keeps the Section edge');
});
