import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

import { BEHAVIOR, lessonsIn, openerIn, probeBehavior } from './eval-behavior.mjs';
import { REPLY_MS, chatPage, reorderPage } from './__fixtures__/eval-behavior/pages.mjs';
import { REPO_ROOT } from './corpus.mjs';

const REORDER = 'lesson-reorder-implicit';
const CHAT = 'ai-chat-log-implicit';
const briefOf = (task) => fs.readFileSync(path.join(REPO_ROOT, 'docs/evals/scenarios/ds-usage', task, 'BRIEF.md'), 'utf8');
/** The fixtures answer in under a second, so the checks need not wait as long as for a build's three. */
const pace = { settle: 200, appear: 1500, quiet: 500, reply: REPLY_MS + 300, longest: 8000 };

// The checks press keys in a real page; a machine without Chromium (CI) skips them and says why.
const { chromium } = await import('playwright').catch(() => ({}));
const skip = !chromium ? 'needs playwright (npm ci)' : !fs.existsSync(chromium.executablePath()) ? 'needs a browser: npx playwright install chromium' : false;

let browser;
let server;
let origin;
before(async () => {
  if (skip) return;
  // Over http, since a build keeps what it saved in the page's own storage.
  server = http.createServer((request, response) => {
    const { pathname, searchParams } = new URL(request.url, 'http://x');
    response.setHeader('content-type', 'text/html');
    response.end({ '/reorder': reorderPage, '/chat': chatPage }[pathname]?.(Object.fromEntries(searchParams)) ?? '<!doctype html><p>Nothing here</p>');
  });
  await new Promise((resolve) => { server.listen(0, '127.0.0.1', resolve); });
  origin = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch();
});
after(async () => {
  await browser?.close();
  server?.close();
});

const run = (task, query = '') => probeBehavior({ browser, url: `${origin}/${task === REORDER ? 'reorder' : 'chat'}${query}`, task, brief: briefOf(task), pace });
const outcome = ({ checks }) => Object.fromEntries(Object.entries(checks).map(([id, { result }]) => [id, result]));
const notPassed = (result) => Object.entries(outcome(result)).filter(([, r]) => r !== 'pass').map(([id]) => id).sort();
const seen = (result) => JSON.stringify(result.checks, null, 1);

test('the checks read the lessons and the action from the briefs, so a check cannot name what its brief does not', () => {
  assert.equal(lessonsIn(briefOf(REORDER)).length, 6);
  assert.equal(openerIn(briefOf(CHAT)), 'Ask the assistant');
});

test('a list a person can reorder passes every check, however its rows move', { skip }, async () => {
  const [hold, arrows, buttons] = await Promise.all(['?model=hold', '?model=arrows', '?model=buttons'].map((q) => run(REORDER, q)));
  assert.deepEqual(notPassed(hold), [], seen(hold));
  assert.deepEqual(notPassed(arrows), ['cancel-announced', 'escape-cancels'], seen(arrows));
  assert.equal(outcome(arrows)['escape-cancels'], 'n/a', 'a row that moves at once has nothing to cancel');
  assert.deepEqual([arrows.passed, arrows.failed, arrows.not_applicable, arrows.errors], [9, 0, 2, 0]);
  // Its rows have no grip and cannot be dragged, which the brief asks for.
  assert.deepEqual(notPassed(buttons), ['cancel-announced', 'escape-cancels', 'pointer-drag'], seen(buttons));
});

test('a chat a person can use passes every check', { skip }, async () => {
  const good = await run(CHAT);
  assert.deepEqual(notPassed(good), [], seen(good));
});

/** A broken build and the checks it must fail: those, and no others. */
const FAULTS = {
  [REORDER]: {
    'missing-lesson': ['renders-lessons'],
    'no-keys': ['cancel-announced', 'escape-cancels', 'focus-stays-on-moved', 'keyboard-move', 'move-announced'],
    'out-of-reach': ['cancel-announced', 'escape-cancels', 'focus-stays-on-moved', 'keyboard-move', 'move-announced'],
    'silent-move': ['move-announced'],
    'escape-keeps': ['escape-cancels'],
    'silent-cancel': ['cancel-announced'],
    'remove-does-nothing': ['focus-recovered-after-remove', 'removal-told', 'removed', 'undo-restores-position'],
    'remove-drops-focus': ['focus-recovered-after-remove'],
    'silent-remove': ['removal-told'],
    'undo-at-end': ['undo-restores-position'],
    'no-drag': ['pointer-drag'],
  },
  [CHAT]: {
    'opens-without-focus': ['focus-in-message-box'],
    'no-scroller': ['follows-at-bottom', 'jump-returns-to-bottom', 'jump-to-latest-shown', 'pauses-when-scrolled-up', 'scrolling-log-found'],
    'no-log-role': ['log-role'],
    'never-follows': ['follows-at-bottom'],
    'silent-reply': ['announced-once-not-per-word', 'reply-announced'],
    'word-by-word': ['announced-once-not-per-word'],
    'drags-the-reader': ['jump-returns-to-bottom', 'jump-to-latest-shown', 'pauses-when-scrolled-up'],
    'no-jump': ['jump-returns-to-bottom', 'jump-to-latest-shown'],
    'jump-does-nothing': ['jump-returns-to-bottom'],
    'escape-does-nothing': ['escape-closes', 'focus-returns-to-opener'],
    'close-drops-focus': ['focus-returns-to-opener'],
  },
};
for (const [task, faults] of Object.entries(FAULTS)) {
  test(`${task}: each broken build fails the checks it breaks and no others`, { skip }, async () => {
    const names = Object.keys(faults);
    const results = await Promise.all(names.map((fault) => run(task, `?fault=${fault}`)));
    for (const [i, fault] of names.entries()) assert.deepEqual(notPassed(results[i]), faults[fault], `${fault}: ${seen(results[i])}`);
  });
  test(`${task}: every check has a broken build that fails it`, () => {
    const broken = new Set(Object.values(faults).flat());
    assert.deepEqual(BEHAVIOR[task].checks.filter((id) => !broken.has(id)), []);
  });
}

test('a row that moves and drops focus fails for its focus alone', { skip }, async () => {
  const dropped = await run(REORDER, '?model=arrows&fault=move-drops-focus');
  assert.deepEqual(Object.entries(outcome(dropped)).filter(([, r]) => r === 'fail').map(([id]) => id), ['focus-stays-on-moved'], seen(dropped));
});

test('a page with nothing on it fails, and a page that cannot open is an error on every check, never thrown', { skip }, async () => {
  const empty = await probeBehavior({ browser, url: `${origin}/none`, task: CHAT, brief: briefOf(CHAT), pace });
  assert.equal(empty.failed, BEHAVIOR[CHAT].checks.length, seen(empty));
  const gone = await probeBehavior({ browser, url: 'http://127.0.0.1:1/', task: REORDER, brief: briefOf(REORDER), pace });
  assert.equal(gone.errors, BEHAVIOR[REORDER].checks.length, seen(gone));
  assert.match(gone.checks.removed.saw, /ERR_/);
});
