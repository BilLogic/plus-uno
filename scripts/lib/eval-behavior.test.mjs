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
const pace = { settle: 200, appear: 1500, quiet: 500, reply: REPLY_MS + 300, longest: 8000, open: 4000, outside: 800, act: 2000, lands: 1200, draws: 2000 };

// The checks press keys in a real page; a machine without Chromium (CI) skips them and says why.
const { chromium } = await import('playwright').catch(() => ({}));
const skip = process.env.SKIP_BROWSER_TESTS ? 'SKIP_BROWSER_TESTS is set (test:scripts:quick)' : !chromium ? 'needs playwright (npm ci)' : !fs.existsSync(chromium.executablePath()) ? 'needs a browser: npx playwright install chromium' : false;

let browser;
let server;
let origin;
let elsewhere;
let elsewhereOrigin;
let lateBy = 0;
/** A file each page can ask for in its head: from the build's own server, late or never, or from another host that never answers. */
const HEAD = {
  late: () => '<script src="/late.js"></script>',
  never: () => '<script src="/never.js"></script>',
  broken: () => '<script src="/deep/gone.js"></script><script>throw new Error("no such file: /home/someone/src/App.jsx")</script>',
  outside: () => `<link rel="stylesheet" href="${elsewhereOrigin}/font.css">`,
};
before(async () => {
  if (skip) return;
  // Over http, since a build keeps what it saved in the page's own storage.
  server = http.createServer((request, response) => {
    const { pathname, searchParams } = new URL(request.url, 'http://x');
    if (pathname === '/never.js') return;
    if (pathname === '/deep/gone.js') { response.statusCode = 500; response.end(); return; }
    if (pathname === '/late.js') {
      // Late once, as a file is while the server compiles it; ready from then on.
      setTimeout(() => response.end(''), lateBy);
      lateBy = 0;
      return;
    }
    response.setHeader('content-type', 'text/html');
    const html = { '/reorder': reorderPage, '/chat': chatPage }[pathname]?.(Object.fromEntries(searchParams)) ?? '<!doctype html><p>Nothing here</p>';
    response.end(html.replace('<head>', `<head>${HEAD[searchParams.get('head')]?.() ?? ''}`));
  });
  elsewhere = http.createServer(() => {});
  await new Promise((resolve) => { elsewhere.listen(0, '127.0.0.1', resolve); });
  elsewhereOrigin = `http://127.0.0.1:${elsewhere.address().port}`;
  await new Promise((resolve) => { server.listen(0, '127.0.0.1', resolve); });
  origin = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch();
});
after(async () => {
  await browser?.close();
  for (const each of [server, elsewhere]) {
    each?.closeAllConnections();
    each?.close();
  }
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

test('lessons drawn some time after the page loads are still found', { skip }, async () => {
  const late = await run(REORDER, '?lessons=late');
  assert.deepEqual(notPassed(late), [], seen(late));
});

test('a wheel whose scroll lands late is not taken for the page pulling the reader back', { skip }, async () => {
  const late = await run(CHAT, '?wheel=late');
  assert.deepEqual(notPassed(late), [], seen(late));
});

test('a build slow to compile on its first open is still checked', { skip }, async () => {
  lateBy = pace.act + 1000;
  const slow = await run(REORDER, '?head=late');
  assert.deepEqual(notPassed(slow), [], seen(slow));
  assert.equal(slow.notes, undefined);
});

test('a host outside the build that never answers is left out and noted, and every check still runs', { skip }, async () => {
  const cut = await run(REORDER, '?head=outside');
  assert.deepEqual(notPassed(cut), [], seen(cut));
  assert.deepEqual(cut.notes, [`opened without ${new URL(elsewhereOrigin).host}, which never answered`]);
});

test('a script error and a failed file are noted by name, with no path from this machine', { skip }, async () => {
  const broken = await run(REORDER, '?head=broken');
  assert.deepEqual(broken.notes, ['gone.js answered 500', 'script error: no such file: App.jsx']);
});

test('a build whose own file never arrives is an error on every check, naming the file', { skip }, async () => {
  const stuck = await run(REORDER, '?head=never');
  assert.equal(stuck.errors, BEHAVIOR[REORDER].checks.length, seen(stuck));
  assert.match(Object.values(stuck.checks)[0].saw, /still waiting for never\.js/);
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
  const bare = await probeBehavior({ browser, url: `${origin}/none`, task: REORDER, brief: briefOf(REORDER), pace });
  assert.equal(bare.checks['renders-lessons'].saw, 'none of the brief\'s lessons; the page shows "Nothing here"');
  const gone = await probeBehavior({ browser, url: 'http://127.0.0.1:1/', task: REORDER, brief: briefOf(REORDER), pace });
  assert.equal(gone.errors, BEHAVIOR[REORDER].checks.length, seen(gone));
  assert.match(gone.checks.removed.saw, /ERR_/);
});
