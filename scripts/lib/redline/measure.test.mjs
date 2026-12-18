import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { drawOverlay } from './draw-overlay.mjs';
import { judge } from './judge.mjs';
import { measure } from './measure.mjs';
import { overlayOf } from './overlay.mjs';
import { LAYER_LADDER, MEASURE_PARTS } from './parts.mjs';
import { controlHeights, cornerRadii, layerSteps, modalFit, popupPlacement, spacingSteps } from './tokens.mjs';

/** Why the page cannot be rendered here, or null: playwright will not load, or its Chromium is missing. */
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
// `npm run test:redline-measure` sets this in the storybook-gate job, whose container ships Chromium:
// there a missing browser is a failure, not a skip. `test:scripts` runs without one and skips.
const required = process.env.REDLINE_REQUIRE_BROWSER === '1';

// The one browser test: a tiny form, measured for real, holds what the judge reads.
test('measure: returns the boxes, gaps, insets, rows and controls the judge needs', { skip: noBrowser && !required ? `needs a browser: ${noBrowser}` : false }, async () => {
  assert.equal(noBrowser, null, 'the browser this run requires is missing');
  const { chromium } = await import('playwright');
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
    await page.setContent(`<!doctype html><html><head><style>
      * { box-sizing: border-box; }
      body { margin: 0; font: 14px sans-serif; }
      .form { display: flex; flex-direction: column; gap: 12px; padding: 24px; }
      .question { display: flex; flex-direction: column; gap: 12px; }
      .frame { border: 1px solid #888; padding: 0 11px; height: 38px; display: flex; align-items: center; }
      .frame input { border: 0; outline: 0; background: transparent; }
      .row { display: flex; gap: 8px; }
      button { height: 30px; border: 1px solid transparent; padding: 0 12px; }
      .over { position: absolute; }
      .divided { display: flex; border-top: 1px solid #888; padding-top: 8px; }
    </style></head><body>
      <div class="form" data-redline="form">
        <div class="question"><label>Name</label><div class="frame"><input placeholder="Your name"></div></div>
        <div class="question"><label>Notes</label><label>Optional</label></div>
        <div class="row"><span class="wrap"><button class="plus-btn">Save</button></span><button class="plus-btn">Send</button><button class="plus-btn over" aria-label="Close">x</button></div>
        <div class="divided">Account</div>
        <textarea>not a single-line field</textarea>
      </div>
    </body></html>`);
    const elements = await page.evaluate(measure);
    const find = (pred) => elements.find(pred);

    const form = find((e) => e.hook === 'data-redline=form');
    assert.ok(form, 'the form is measured and carries its hook');
    assert.equal(form.direction, 'column');
    assert.equal(form.rowGap, 12);
    assert.equal(form.children, 5);
    assert.deepEqual(form.inset, [24, 24, 24, 24]);
    assert.equal(form.parent, null);

    const question = find((e) => e.selector.endsWith('div.question') && elements.some((c) => c.parent === e.id));
    assert.equal(question.parent, form.id);
    assert.equal(question.direct, true);

    const field = find((e) => e.control === 'field');
    assert.equal(field.label, 'Your name');
    assert.equal(field.box.height, 38, 'the field is its painted frame, not the bare input');
    assert.deepEqual(field.inset.slice(1, 2), [12], 'a visible border counts toward the inset');
    assert.equal(field.parent, question.id);

    const buttons = elements.filter((e) => e.control === 'button');
    assert.deepEqual(buttons.map((b) => b.label), ['Save', 'Send', 'Close']);
    assert.equal(buttons[0].box.height, 30);
    assert.equal(buttons[0].direct, false, 'reached through an unmeasured wrapper');
    assert.equal(buttons[0].inset[3], 12, 'a clear border is not counted');
    assert.equal(buttons[2].positioned, true);
    assert.equal(find((e) => e.selector.endsWith('div.divided')).inset[0], 8, 'a one-side divider is not counted');
    assert.equal(elements.filter((e) => e.tag === 'textarea').length, 0, 'a text area is not a single-line field');

    // And the judge reads it: equal gaps and off-scale heights come out.
    const values = { steps: spacingSteps(), heights: controlHeights(), layers: layerSteps(LAYER_LADDER), popup: popupPlacement(), modal: modalFit(), radii: cornerRadii() };
    const rules = new Set(judge({ width: 800, height: 600, elements }, values).map((f) => f.rule));
    assert.deepEqual([...rules].sort(), ['control-height', 'corner-radius', 'group-gap', 'pointer-target', 'type-weight']);

    // A second page: navigation, a Section's table, a raised Card, an open menu and the docs chrome.
    await page.setContent(`<!doctype html><html><head><style>
      * { box-sizing: border-box; }
      body { margin: 0; font: 14px/20px sans-serif; }
      ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 2px; }
      nav { width: 240px; padding: 12px; }
      .group { display: flex; flex-direction: column; gap: 2px; }
      .title, .row { display: flex; align-items: center; gap: 4px; height: 32px; padding: 0 8px; border: 0; background: none; font: inherit; width: 100%; }
      .slot { display: inline-block; width: 24px; height: 24px; }
      .plus-template-section { margin: 0 24px; }
      table { border-collapse: collapse; width: 100%; }
      .plus-template-card { width: 200px; box-shadow: 0 8px 16px rgba(0, 0, 0, 0.1); }
      .plus-template-card-inner { display: flex; padding: 16px; }
      .pos { position: absolute; z-index: 400; left: 300px; top: 340px; }
      .plus-dropdown-menu { width: 180px; height: 80px; }
      #trigger { position: absolute; left: 300px; top: 304px; width: 100px; height: 32px; }
      #plus-docs-fab-root button { position: fixed; right: 0; bottom: 0; }
    </style></head><body>
      <nav aria-label="Main">
        <div class="group" role="group" aria-labelledby="t1">
          <div class="title"><span id="t1">Training</span></div>
          <ul><li><a class="row" href="#a" aria-current="page"><span class="slot"></span><span>Lessons</span></a></li><li><button class="row"><span>Onboarding</span></button></li></ul>
        </div>
      </nav>
      <div class="plus-template-section"><div class="plus-template-section-content"><table class="plus-table"><tr><td>Name</td><td>Grade</td></tr></table></div></div>
      <div class="plus-template-card plus-template-card--surface-raised"><div class="plus-template-card-inner">Today</div></div>
      <button id="trigger" aria-controls="m1" aria-expanded="true">Actions</button>
      <div class="pos plus-dropdown-menu-positioner" data-side="bottom" data-align="start"><div class="plus-dropdown-menu" role="menu" id="m1">Edit</div></div>
      <div id="plus-docs-fab-root"><button class="plus-btn plus-btn--primary">Docs</button></div>
    </body></html>`);
    // The layout rules never see an element measured only for its text.
    const parts = (await page.evaluate(measure, MEASURE_PARTS)).filter((e) => !e.textOnly);
    const one = (pred, what) => {
      const found = parts.filter(pred);
      assert.equal(found.length, 1, `one ${what}`);
      return found[0];
    };

    const nav = one((e) => e.tag === 'nav', 'nav region');
    const title = one((e) => e.nav?.part === 'title', 'list heading');
    assert.deepEqual(title.nav, { region: nav.id, depth: 1, part: 'title' });
    assert.equal(title.lead, 20, "the heading's text starts inside its 8 pad");
    const rows = parts.filter((e) => e.nav?.part === 'row');
    assert.deepEqual(rows.map((r) => [r.label, r.nav.depth, r.lead, r.box.left]), [['Lessons', 1, 20, 12], ['Onboarding', 1, 20, 12]], 'a row leads with its icon slot or its text; its box is its highlight');
    assert.equal(rows[0].selected, true, 'aria-current marks the selected row');
    assert.equal(rows[1].selected, false);
    const list = one((e) => e.heading, 'labelled list');
    assert.equal(list.heading.label, 'Training');
    assert.equal(list.heading.top + list.heading.height, 44);
    assert.deepEqual(list.items.map((i) => i.top), [46, 80], 'the list lists its items');
    assert.equal(list.items[0].lines, 1);

    const table = one((e) => e.tag === 'table', 'table');
    assert.deepEqual(table.table.cells, { left: 24, right: 776 });
    assert.deepEqual(table.table.edge, { left: 24, right: 776 }, 'the Section column it spans');
    assert.equal(table.table.overflows, false);
    assert.ok(table.classes.includes('plus-table'));

    const card = one((e) => e.classes.includes('plus-template-card'), 'card');
    assert.ok(card.classes.includes('plus-template-card--surface-raised'));
    assert.match(card.shadow, /16px/);
    assert.equal(card.floats, false, 'a card in the page flow does not float');
    assert.equal(one((e) => e.parent === card.id, 'card inner').inset[3], 16);

    const positioner = one((e) => e.classes.includes('plus-dropdown-menu-positioner'), 'positioner');
    assert.equal(positioner.zIndex, 400);
    assert.equal(positioner.floats, true);
    const menu = one((e) => e.popup, 'popup surface');
    assert.deepEqual(menu.popup, { side: 'bottom', align: 'start', trigger: { left: 300, top: 304, width: 100, height: 32 } });
    assert.equal(menu.role, 'menu');

    assert.equal(parts.filter((e) => e.label === 'Docs').length, 0, 'the docs chrome is not the page');
    const found = new Set(judge({ width: 800, height: 600, elements: parts }, values).map((f) => f.rule));
    assert.ok(!found.has('heading-gap'), 'a heading that is a full row, at the row gap, reads as a row of its list');
    assert.ok(!found.has('left-edge'), 'heading and rows share the text edge');
    assert.ok(!found.has('one-selected') && !found.has('table-flush') && !found.has('z-order') && !found.has('one-primary'));

    // Measure also captures table-row context, outlines, nested parent radius/padding and file head/tail parts.
    await page.setContent(`<!doctype html><html><head><style>
      .outer { border-radius: 16px; padding: 8px; }
      .inner { display: flex; border-radius: 8px; width: 40px; height: 24px; }
      button.ring { outline: 2px solid #00f; outline-offset: 2px; height: 32px; }
      .plus-file-item__name { display: flex; width: 140px; }
      [data-file-item-part="name-head"] { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      [data-file-item-part="name-tail"] { flex-shrink: 0; white-space: nowrap; }
    </style></head><body>
      <div class="outer"><div class="inner">inner</div></div>
      <table><tr><td><button class="ring">Row Action</button></td></tr></table>
      <span class="plus-file-item__name"><span data-file-item-part="name-head">very_long_file</span><span data-file-item-part="name-tail">.mp4</span></span>
    </body></html>`);
    const extra = await page.evaluate(measure, MEASURE_PARTS);
    const inner = extra.find((e) => !e.textOnly && e.selector.endsWith('div.inner'));
    assert.ok(inner, 'inner box is measured');
    assert.equal(inner.parentRadius, 16);
    assert.equal(inner.parentPadding, 8);
    const ringBtn = extra.find((e) => e.control === 'button');
    assert.equal(ringBtn.inTableRow, true);
    assert.deepEqual(ringBtn.outline, { width: 2, offset: 2, style: 'solid' });
    const fileName = extra.find((e) => !e.textOnly && e.classes?.includes('plus-file-item__name'));
    assert.equal(fileName.fileParts.head, 'very_long_file');
    assert.equal(fileName.fileParts.tail, '.mp4');
    assert.equal(fileName.fileParts.headTruncates, true);
    assert.equal(fileName.fileParts.tailWraps, false);

    // Measure picks inline/block elements with `data-redline` as full layout elements and prefers `data-redline` over `data-testid`.
    await page.setContent(`<!doctype html><html><head><style>
      body { margin: 0; font: 14px/20px sans-serif; }
      .wrap { padding: 12px; width: 240px; box-sizing: border-box; }
      .lbl { display: inline-block; margin-left: 36px; }
    </style></head><body>
      <div class="wrap" data-testid="outer-id" data-redline="sidebar">
        <span class="lbl" data-testid="lbl-id" data-redline="sidebar.label">Home</span>
      </div>
    </body></html>`);
    const hooked = await page.evaluate(measure, MEASURE_PARTS);
    const sb = hooked.find((e) => !e.textOnly && e.hook === 'data-redline=sidebar');
    const lbl = hooked.find((e) => !e.textOnly && e.hook === 'data-redline=sidebar.label');
    assert.ok(sb, 'root with data-redline is measured and data-redline wins over data-testid');
    assert.ok(lbl, 'inline-block span with data-redline is measured as a layout element (not textOnly)');
    assert.equal(lbl.parent, sb.id);
    assert.equal(lbl.box.left - sb.box.left, 48);
  } finally {
    await browser.close();
  }
});

/**
 * The known-bad fixture, rendered by Storybook: the reflection form before
 * its redesign must report exactly its two filled buttons at every width.
 * `REDLINE_STORYBOOK_URL` points it at a running Storybook; without one it
 * starts its own, so it runs only where a browser is required (or a URL is
 * given) and `test:scripts` skips it.
 */
const FIXTURE = 'get-started-redline-fixtures--reflection-before-redesign';
const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const storybookUrl = process.env.REDLINE_STORYBOOK_URL ?? null;

async function startStorybook() {
  if (storybookUrl) return { base: storybookUrl.replace(/\/$/, ''), stop: () => {} };
  const port = 4300 + (process.pid % 200);
  const server = spawn('npm', ['run', 'storybook:preview'], { cwd: REPO_ROOT, env: { ...process.env, PORT: String(port) }, stdio: ['ignore', 'pipe', 'pipe'], detached: true });
  let log = '';
  server.stdout.on('data', (d) => (log += d));
  server.stderr.on('data', (d) => (log += d));
  // npm starts Storybook as its own child: end the whole group, or the server outlives the test.
  const stop = () => {
    try {
      process.kill(-server.pid, 'SIGTERM');
    } catch {
      // already gone
    }
  };
  const base = `http://localhost:${port}`;
  const deadline = Date.now() + 180_000;
  while (Date.now() < deadline) {
    try {
      if ((await fetch(`${base}/index.json`)).ok) return { base, stop };
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  stop();
  throw new Error(`no Storybook answered at ${base} within 180s:\n${log.slice(-2000)}`);
}

const fixtureSkip = !required && !storybookUrl ? 'needs a Storybook: set REDLINE_REQUIRE_BROWSER=1 or REDLINE_STORYBOOK_URL' : noBrowser && !required ? `needs a browser: ${noBrowser}` : false;

test('fixture: the reflection form before its redesign reports exactly its two filled buttons', { skip: fixtureSkip, timeout: 300_000 }, async () => {
  assert.equal(noBrowser, null, 'the browser this run requires is missing');
  const { chromium } = await import('playwright');
  const { base, stop } = await startStorybook();
  const browser = await chromium.launch();
  const values = { steps: spacingSteps(), heights: controlHeights(), layers: layerSteps(LAYER_LADDER), popup: popupPlacement(), modal: modalFit(), radii: cornerRadii() };
  try {
    for (const width of [1440, 1280, 1024, 768]) {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      await page.goto(`${base}/iframe.html?id=${FIXTURE}&viewMode=story`, { waitUntil: 'load' });
      await page.waitForSelector('.redline-fixture-reflection .plus-btn', { timeout: 60_000 });
      await page.evaluate(() => document.fonts.ready);
      const elements = await page.evaluate(measure, MEASURE_PARTS);
      const filled = judge({ width, height: 900, elements }, values).filter((f) => f.rule === 'one-primary');
      assert.deepEqual(filled.map((f) => f.label), ['Save draft', 'Submit reflection'], `at ${width}`);
      await page.close();
    }
  } finally {
    await browser.close();
    stop();
  }
});

/**
 * The repeated-facts fixture: a tab counting its absences in a Count tag and
 * a toolbar saying the same count in a sentence report exactly one repeat at
 * every width; the same screen with the count in one home reports none.
 */
test('fixture: a Count tag and a toolbar count report exactly one repeated fact', { skip: fixtureSkip, timeout: 300_000 }, async () => {
  assert.equal(noBrowser, null, 'the browser this run requires is missing');
  const { chromium } = await import('playwright');
  const { base, stop } = await startStorybook();
  const browser = await chromium.launch();
  const values = { steps: spacingSteps(), heights: controlHeights(), layers: layerSteps(LAYER_LADDER), popup: popupPlacement(), modal: modalFit(), radii: cornerRadii() };
  try {
    for (const width of [1440, 1280, 1024, 768]) {
      for (const [story, expected] of [['get-started-redline-fixtures--count-repeated-in-toolbar', 1], ['get-started-redline-fixtures--count-once', 0]]) {
        const page = await browser.newPage({ viewport: { width, height: 900 } });
        await page.goto(`${base}/iframe.html?id=${story}&viewMode=story`, { waitUntil: 'load' });
        await page.waitForSelector('.redline-fixture-repeat .plus-btn', { timeout: 60_000 });
        await page.evaluate(() => document.fonts.ready);
        const elements = await page.evaluate(measure, MEASURE_PARTS);
        const repeats = judge({ width, height: 900, elements }, values).filter((f) => f.rule === 'repeated-facts');
        assert.equal(repeats.length, expected, `${story} at ${width}: ${JSON.stringify(repeats)}`);
        await page.close();
      }
    }
  } finally {
    await browser.close();
    stop();
  }
});

/**
 * `placeOf` against real DOM: what each exemption of the repeated-facts rule
 * reads (rows, the page title, disclosure, separate selects and forms).
 */
test('measure: where text sits: title, row, selected tab, disclosure, form and select', { skip: noBrowser && !required ? `needs a browser: ${noBrowser}` : false }, async () => {
  assert.equal(noBrowser, null, 'the browser this run requires is missing');
  const { chromium } = await import('playwright');
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1000, height: 800 } });
    await page.setContent(`<body>
      <h1>Page title</h1><h2>Section title</h2>
      <div role="tablist"><button role="tab" aria-selected="true">Tab one</button><button role="tab">Tab two</button></div>
      <ul><li>Row text</li></ul>
      <button aria-expanded="false" aria-controls="panel-a">Open</button><div id="panel-a">Panel text</div>
      <p>Open text</p>
      <form><button type="button">Cancel form one</button></form><form><button type="button">Cancel form two</button></form>
      <div role="combobox">Select one</div><div role="combobox">Select two</div>
    </body>`);
    const elements = await page.evaluate(measure, MEASURE_PARTS);
    const placeOf = (text) => elements.find((e) => e.text === text)?.place;
    assert.equal(placeOf('Page title').title, true);
    assert.equal(placeOf('Section title').title, false);
    assert.deepEqual([placeOf('Tab one').nav, placeOf('Tab one').selectedNav, placeOf('Tab two').selectedNav], [true, true, false]);
    assert.equal(placeOf('Row text').rows, true);
    assert.equal(placeOf('Open text').rows, false);
    assert.notEqual(placeOf('Panel text').disclosure, null);
    assert.equal(placeOf('Open text').disclosure, null);
    assert.notEqual(placeOf('Cancel form one').objects[0], placeOf('Cancel form two').objects[0]);
    assert.notEqual(placeOf('Select one').objects[0], placeOf('Select two').objects[0]);
  } finally {
    await browser.close();
  }
});

test('drawOverlay: draws outline boxes and tags matching marks and element bounds', { skip: noBrowser && !required ? `needs a browser: ${noBrowser}` : false }, async () => {
  assert.equal(noBrowser, null, 'the browser this run requires is missing');
  const { chromium } = await import('playwright');
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
    await page.setContent(`<!doctype html><html><head><style>
      * { box-sizing: border-box; }
      body { margin: 0; padding: 20px; font: 14px sans-serif; }
      .row { display: flex; gap: 8px; }
      .btn1 { height: 32px; width: 80px; border: 0; padding: 0; }
      .btn2 { height: 40px; width: 80px; border: 0; padding: 0; }
    </style></head><body>
      <div class="row">
        <button class="btn1">First</button>
        <button class="btn2">Second</button>
      </div>
    </body></html>`);
    const elements = await page.evaluate(measure, MEASURE_PARTS);
    const values = {
      steps: spacingSteps(),
      heights: controlHeights(),
      layers: layerSteps(LAYER_LADDER),
      popup: popupPlacement(),
      modal: modalFit(),
      radii: cornerRadii(),
    };
    const findings = judge({ width: 800, height: 600, elements }, values);
    assert.ok(findings.length >= 1, 'different control heights produce findings');
    const marks = overlayOf(findings, { width: 800, height: 600, elements });
    await page.evaluate(drawOverlay, marks);

    const containerExists = await page.evaluate(() => Boolean(document.querySelector('#redline-overlay-root')));
    assert.equal(containerExists, true, 'overlay container exists');

    const tags = await page.evaluate(() =>
      [...document.querySelectorAll('.redline-tag')].map((el) => el.textContent.trim())
    );
    assert.equal(tags.length, marks.length, 'has one tag per mark');
    for (let i = 0; i < marks.length; i += 1) {
      assert.equal(tags[i], marks[i].text, 'each tag text matches its mark');
    }

    const boxes = await page.evaluate(() => {
      const root = document.querySelector('#redline-overlay-root');
      return [...root.querySelectorAll('.redline-box')].map((b) => {
        const r = b.getBoundingClientRect();
        return { left: r.left, top: r.top, width: r.width, height: r.height };
      });
    });

    const marksWithBoxes = marks.filter((m) => m.box);
    assert.equal(boxes.length, marksWithBoxes.length, 'each mark with a box has an outline box');
    for (let i = 0; i < marksWithBoxes.length; i += 1) {
      const mb = marksWithBoxes[i].box;
      const b = boxes[i];
      assert.ok(Math.abs(b.left - mb.left) <= 0.5, `box left ${b.left} matches ${mb.left} within 0.5px`);
      assert.ok(Math.abs(b.top - mb.top) <= 0.5, `box top ${b.top} matches ${mb.top} within 0.5px`);
      assert.ok(Math.abs(b.width - mb.width) <= 0.5, `box width ${b.width} matches ${mb.width} within 0.5px`);
      assert.ok(Math.abs(b.height - mb.height) <= 0.5, `box height ${b.height} matches ${mb.height} within 0.5px`);
    }

    // Pair each finding with its own mark and look elements up by at
    const elementById = new Map(elements.map((e) => [e.id, e]));
    for (let i = 0; i < findings.length; i += 1) {
      const f = findings[i];
      const m = marks[i];
      if (typeof f.at === 'string') {
        const el = elementById.get(f.at);
        assert.ok(el, `element for finding at "${f.at}" exists`);
        assert.ok(m.box !== null, `mark for finding at "${f.at}" has a box`);
        assert.ok(Math.abs(m.box.left - el.box.left) <= 0.5, `mark matches element left within 0.5px`);
        assert.ok(Math.abs(m.box.top - el.box.top) <= 0.5, `mark matches element top within 0.5px`);
        assert.ok(Math.abs(m.box.width - el.box.width) <= 0.5, `mark matches element width within 0.5px`);
        assert.ok(Math.abs(m.box.height - el.box.height) <= 0.5, `mark matches element height within 0.5px`);
      }
    }
  } finally {
    await browser.close();
  }
});
