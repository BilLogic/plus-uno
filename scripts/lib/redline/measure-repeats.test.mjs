/**
 * What the repeat rules read off a real page: an avatar with initials is the
 * row's mark, text that ends a row is told from a control, text cut by its box
 * is measured where a reader sees it end, and stacked Sections share a stack.
 */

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

const student = (id, initials) =>
  `<div id="${id}" style="display:flex;gap:8px"><span class="plus-avatar" style="display:inline-flex;justify-content:center;width:24px;height:24px"><span>${initials}</span></span><span style="flex:1 1 auto">A name</span></div>`;
const PAGE = `<!doctype html><html><head><style>* { box-sizing: border-box; } body { margin: 0; font: 400 14px/20px sans-serif; }</style></head><body>
  <div>${student('s1', 'II')}${student('s2', 'WM')}${student('s3', 'RO')}</div>
  <ul style="list-style:none;margin:0;padding:0">
    <li id="t1" style="display:flex;gap:8px"><span>Nov 5</span><span>Asked to redo it.</span></li>
    <li id="t2" style="display:flex;gap:8px"><span>Nov 12</span><button>Open</button></li>
    <li id="t3" style="display:flex;gap:8px"><span>Nov 19</span><span class="plus-ai-trail__text">Left early.</span></li>
  </ul>
  <div style="display:grid;grid-template-columns:repeat(3,120px)">
    <div id="cut" style="display:flex;background:#eee;padding:8px"><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">A school name far too long for its tile</span></div>
    <div style="display:flex;background:#eee;padding:8px">Short</div>
    <div style="display:flex;background:#eee;padding:8px">Short</div>
  </div>
  <main class="plus-container-page"><section id="one" class="plus-container-section" style="display:flex">One</section><section id="two" class="plus-container-section" style="display:flex">Two</section></main>
</body></html>`;

test('measure: avatar marks, trailing text, cut text and stacked Sections', { skip }, async () => {
  assert.equal(noBrowser, null, 'the browser this run requires is missing');
  const { chromium } = await import('playwright');
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
    await page.setContent(PAGE);
    const elements = await page.evaluate(measure, MEASURE_PARTS);
    const byId = (id) => elements.find((e) => e.selector.endsWith(`#${id}`) || e.selector === `#${id}`);

    for (const id of ['s1', 's2', 's3']) {
      assert.equal(byId(id).axes.kind, 'avatar', `${id} leads with its avatar`);
      assert.equal(byId(id).axes.mark, 12, `${id} mark is the avatar's center`);
      assert.equal(byId(id).axes.title, 32, `${id} title is the name, not the initials`);
    }
    assert.equal(byId('t1').axes.trailText, true);
    assert.equal(byId('t3').axes.trailText, true, 'a class of its own does not make words a control');
    assert.equal(byId('t2').axes.trailText, false);
    assert.equal(byId('cut').textInset.right, 8, 'the cut text ends at its own box');
    assert.ok(byId('one').stackId);
    assert.equal(byId('one').stackId, byId('two').stackId);
  } finally {
    await browser.close();
  }
});
