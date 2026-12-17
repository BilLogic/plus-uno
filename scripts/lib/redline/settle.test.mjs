import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';

import { REAL_SCALE_CSS, errorPageOf, readStoryError, settle } from './settle.mjs';

/** Why the page cannot be rendered here, or null. */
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

/** Runs `fn` with stubbed browser globals, restoring them after. */
async function withGlobals(globals, fn) {
  const saved = {};
  for (const key of Object.keys(globals)) saved[key] = Object.getOwnPropertyDescriptor(globalThis, key);
  for (const [key, value] of Object.entries(globals)) Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  try {
    return await fn();
  } finally {
    for (const [key, descriptor] of Object.entries(saved)) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
}

const animation = (endTime, playState = 'running') => ({
  playState,
  effect: { getComputedTiming: () => ({ endTime }) },
  finished: false,
  finish() {
    this.playState = 'finished';
    this.finished = true;
  },
  cancel() {
    this.playState = 'idle';
  },
});

test('settle: finishes every finite animation and waits until none is left', async () => {
  const slide = animation(300);
  const fade = animation(150);
  let started = false;
  const live = [slide, fade];
  const document = {
    getAnimations: () => live.filter((a) => a.playState === 'running'),
  };
  const requestAnimationFrame = (cb) => {
    // The first animation to end starts a follow-up, as a transition can.
    if (slide.finished && !started) {
      started = true;
      live.push(animation(200));
    }
    cb();
  };
  await withGlobals({ document, requestAnimationFrame }, async () => {
    const rounds = await settle();
    assert.ok(rounds >= 2, `it looped for the follow-up animation (${rounds} rounds)`);
  });
  assert.equal(slide.playState, 'finished');
  assert.equal(fade.playState, 'finished');
  assert.ok(live.every((a) => a.playState !== 'running'), 'no animation is still running');
});

test('settle: leaves a looping animation alone and still returns', async () => {
  const spinner = animation(Infinity);
  const document = { getAnimations: () => [spinner] };
  await withGlobals({ document, requestAnimationFrame: (cb) => cb() }, async () => {
    const rounds = await settle();
    assert.equal(rounds, 0, 'a looping animation is not waited for');
  });
  assert.equal(spinner.playState, 'running');
});

test('settle: cancels an animation that will not finish', async () => {
  const stuck = animation(500);
  stuck.finish = () => {
    throw new Error('InvalidStateError');
  };
  const document = { getAnimations: () => (stuck.playState === 'running' ? [stuck] : []) };
  await withGlobals({ document, requestAnimationFrame: (cb) => cb() }, async () => {
    await settle();
  });
  assert.equal(stuck.playState, 'idle');
});

test('readStoryError: names the error page and the no-preview page, and nothing else', async () => {
  const page = (classes, message = '') => ({
    body: { classList: { contains: (c) => classes.includes(c) } },
    getElementById: (id) => (id === 'error-message' ? { textContent: message } : null),
  });
  await withGlobals({ document: page(['sb-show-errordisplay'], '  We detected   that you use an implicit action arg ') }, () => {
    assert.deepEqual(readStoryError(), { mode: 'error', message: 'We detected that you use an implicit action arg' });
  });
  await withGlobals({ document: page(['sb-show-nopreview']) }, () => {
    assert.deepEqual(readStoryError(), { mode: 'nopreview', message: '' });
  });
  await withGlobals({ document: page(['sb-show-main']) }, () => {
    assert.deepEqual(readStoryError(), { mode: null, message: '' });
  });
});

test('errorPageOf: an error page is an error with its message; a rendered story is none', () => {
  assert.equal(errorPageOf({ mode: null, message: '' }), null);
  assert.equal(errorPageOf(null), null);
  assert.equal(errorPageOf({ mode: 'error', message: 'Missing fn()' }), 'Storybook error page: Missing fn()');
  assert.equal(errorPageOf({ mode: 'error', message: '' }), 'Storybook error page');
  assert.match(errorPageOf({ mode: 'nopreview', message: '' }), /no preview/);
});

test('REAL_SCALE_CSS: a story scaled to fit measures at its real size', { skip }, async () => {
  const { chromium } = await import('playwright');
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 600, height: 400 } });
    await page.setContent(`<!doctype html><body style="margin:0">
      <div class="plus-page-view__well" style="block-size:90px;overflow-x:clip">
        <div id="stage" data-stage-layout="400" style="inline-size:400px;transform:scale(0.9);transform-origin:top left"><div id="row" style="height:100px;width:200px"></div><div id="own" style="height:100px;width:100px;transform:scale(0.5);transform-origin:top left"></div></div>
      </div></body>`);
    const read = () => page.evaluate(() => document.getElementById('row').getBoundingClientRect().height);
    assert.equal(await read(), 90, 'scaled before the fix');
    await page.addStyleTag({ content: REAL_SCALE_CSS });
    assert.equal(await read(), 100, 'real size after');
    // A prototype's own inline scale is the product's, and stays.
    assert.equal(await page.evaluate(() => document.getElementById('own').getBoundingClientRect().height), 50, 'an inline scale outside the stages is kept');
  } finally {
    await browser.close();
  }
});

test('settle: a running CSS transition is at its end value when it returns', { skip }, async () => {
  const { chromium } = await import('playwright');
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 600, height: 400 } });
    await page.setContent(`<!doctype html><style>#box{height:40px;transition:height 2s linear}#box.open{height:80px}</style><div id="box"></div>`);
    await page.evaluate(() => {
      document.getElementById('box').classList.add('open');
    });
    await page.waitForTimeout(50);
    const mid = await page.evaluate(() => document.getElementById('box').getBoundingClientRect().height);
    assert.ok(mid < 80, `mid-transition (${mid})`);
    await page.evaluate(settle);
    const done = await page.evaluate(() => document.getElementById('box').getBoundingClientRect().height);
    assert.equal(done, 80);
  } finally {
    await browser.close();
  }
});
