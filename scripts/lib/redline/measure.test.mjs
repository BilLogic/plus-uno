import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';

import { judge } from './judge.mjs';
import { measure } from './measure.mjs';
import { controlHeights, spacingSteps } from './tokens.mjs';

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
        <div class="row"><span class="wrap"><button>Save</button></span><button>Send</button><button class="over" aria-label="Close">x</button></div>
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
    const rules = new Set(judge({ width: 800, elements }, { steps: spacingSteps(), heights: controlHeights() }).map((f) => f.rule));
    assert.deepEqual([...rules].sort(), ['control-height', 'group-gap']);
  } finally {
    await browser.close();
  }
});
