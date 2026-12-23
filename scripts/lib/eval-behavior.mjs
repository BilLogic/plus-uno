/**
 * The usage eval's keyboard and focus checks: a finished build is opened in a
 * real browser and used the way a person without a mouse uses it. Tab reaches
 * a control, keys work it, and the page is read back for what moved, where
 * focus went and what a screen reader would say.
 *
 * A check looks for what the brief names (its lessons, its action) and for
 * roles, accessible names and text. It never reads a class name, a file or a
 * prop, so any build a person can use passes, whatever it is made of.
 *
 * Each check is `pass`, `fail`, `n/a` (this build has nothing to test: arrow
 * keys that move at once leave nothing to cancel) or `error` (the check itself
 * broke), with what it saw. Nothing here throws for a build's fault.
 */
import path from 'node:path';

/** How long the checks wait, in ms. Tests pass shorter ones. `reply` is the shortest a reply may take before it can be read as finished. `open` is the longest a page may take to load, since a build is compiled on its first open; `outside` is how long a host outside the build has to answer; `act` is the longest any one press or read may take; `lands` is how long a turn of the wheel may take to move the page; `draws` is how long an open page may take to show what the brief asks for. */
export const PACE = { settle: 500, appear: 3000, quiet: 1500, reply: 3500, longest: 20_000, open: 60_000, outside: 10_000, act: 10_000, lands: 1500, draws: 15_000 };

/** At most this many Tab presses to reach a control. */
const TAB_LIMIT = 150;
/** A conversation needs this much out of view before scrolling up can be seen. */
const SCROLL_ROOM = 150;
/** Within this many px of the end reads as at the end. */
const END_SLACK = 30;
/** How far the reader scrolls up, in px. */
const WHEEL_UP = 3000;
/** One reply may be spoken this many times (a log and a status line can both say it); more is word by word. */
const MOST_ANNOUNCEMENTS = 3;

const sleep = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });
const plain = (text) => String(text ?? '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const italics = (text) => [...text.matchAll(/\*([^*]+)\*/g)].map((m) => m[1]);

/** True once `read()` is, or false after `within` ms. */
async function until(read, within) {
  const end = Date.now() + within;
  for (;;) {
    if (await read()) return true;
    if (Date.now() >= end) return false;
    await sleep(50);
  }
}

/**
 * Runs in the page before its own scripts. `window.__heard` collects what a
 * screen reader would be handed: a status, an alert or an atomic region says
 * all of its text, any other live region says what was added. A busy region
 * waits until it is not.
 */
export function listenForAnnouncements() {
  const REGION = '[aria-live],[role=status],[role=alert],[role=log]';
  const heard = [];
  window.__heard = heard;
  const waiting = new Map();
  const textOf = (node) => (node.isConnected && !(node.nodeType === 1 ? node : node.parentElement)?.closest('[aria-hidden=true]') ? node.textContent : '').replace(/\s+/g, ' ').trim();
  const say = (region, nodes) => {
    const role = region.getAttribute('role');
    const whole = region.getAttribute('aria-atomic') === 'true' || (region.getAttribute('aria-atomic') !== 'false' && (role === 'status' || role === 'alert'));
    const text = whole ? textOf(region) : [...new Set(nodes)].map(textOf).filter(Boolean).join(' ');
    const last = heard.at(-1);
    if (text && !(whole && last?.region === region && last.text === text)) heard.push({ region, text });
  };
  new MutationObserver((changes) => {
    const batch = new Map();
    const add = (region, nodes) => batch.set(region, [...(batch.get(region) ?? []), ...nodes]);
    for (const change of changes) {
      const at = change.target.nodeType === 1 ? change.target : change.target.parentElement;
      if (change.type === 'attributes') {
        for (const [region, nodes] of waiting) if (!region.closest('[aria-busy=true]')) { waiting.delete(region); add(region, nodes); }
        continue;
      }
      const region = at?.closest(REGION);
      if (region && region.getAttribute('aria-live') !== 'off') add(region, change.type === 'characterData' ? [change.target] : [...change.addedNodes]);
      // An alert speaks when it arrives; every other region has to be there first.
      if (!region) for (const node of change.addedNodes) if (node.nodeType === 1) for (const alert of [node, ...node.querySelectorAll('[role=alert]')]) if (alert.matches('[role=alert]')) add(alert, [alert]);
    }
    for (const [region, nodes] of batch) {
      if (region.closest('[aria-busy=true]')) waiting.set(region, [...(waiting.get(region) ?? []), ...nodes]);
      else say(region, nodes);
    }
  }).observe(document, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['aria-busy'] });
}

const heardCount = (page) => page.evaluate(() => window.__heard.length);
const heardSince = (page, from) => page.evaluate((n) => window.__heard.slice(n).map((h) => h.text), from);

/** What has focus: `lost` when nothing does, which is where focus falls when the focused thing leaves the page. */
const focused = (page) => page.evaluate(() => {
  const at = document.activeElement;
  if (!at || at === document.body || at === document.documentElement) return { lost: true, name: '' };
  const byId = (at.getAttribute('aria-labelledby') ?? '').split(/\s+/).map((id) => document.getElementById(id)?.textContent ?? '').join(' ');
  const name = [at.getAttribute('aria-label') ?? '', byId, at.textContent].join(' ').replace(/\s+/g, ' ').trim();
  return { lost: false, name, isTextbox: at.matches('textarea,input:not([type=button],[type=checkbox],[type=radio]),[role=textbox],[contenteditable=true]') };
});
const focusSeen = (at) => (at.lost ? 'nothing has focus' : `focus is on "${at.name.slice(0, 80)}"`);

/** Presses Tab from the top of the page until `target` has focus. False when Tab never reaches it. */
async function tabTo(page, target) {
  await page.evaluate(() => document.activeElement?.blur?.());
  for (let i = 0; i < TAB_LIMIT; i += 1) {
    if (await target.evaluate((el) => el === document.activeElement)) return true;
    await page.keyboard.press('Tab');
  }
  return false;
}

/**
 * Runs `go` (a goto or a reload) and waits for the page to load. A host outside
 * the build that leaves the page waiting is blocked, noted, and the page opened
 * again: the keys work without a web font. A file of the build's own that never
 * arrives throws, naming it.
 */
async function load(page, url, go, { pace, rec }) {
  const { origin } = new URL(url);
  const waiting = new Map();
  const asked = (request) => waiting.set(request, Date.now());
  const answered = (request) => waiting.delete(request);
  const settled = ['requestfinished', 'requestfailed'];
  page.on('request', asked);
  for (const event of settled) page.on(event, answered);
  try {
    for (;;) {
      let end = null;
      go({ waitUntil: 'load', timeout: pace.open }).then(() => { end = {}; }, (error) => { end = { error }; });
      const silent = () => {
        const pending = [...waiting].map(([request, since]) => ({ url: new URL(request.url()), since }));
        const isOutside = pending.length > 0 && pending.every((p) => p.url.origin !== origin && Date.now() - p.since > pace.outside);
        return isOutside ? new Set(pending.map((p) => p.url.host)) : null;
      };
      let hosts = null;
      while (!end && !(hosts = silent())) await sleep(50);
      if (end?.error) {
        const files = [...waiting.keys()].map((request) => path.posix.basename(new URL(request.url()).pathname));
        throw files.length ? new Error(`the page did not load: still waiting for ${files.slice(0, 3).join(', ')}`, { cause: end.error }) : end.error;
      }
      if (end) return;
      for (const host of hosts) rec.notes.push(`opened without ${host}, which never answered`);
      await page.route((to) => hosts.has(to.host), (route) => route.abort());
      waiting.clear();
    }
  } finally {
    page.off('request', asked);
    for (const event of settled) page.off(event, answered);
  }
}

/** What a page has on it, for a check that found nothing it was looking for. */
const showing = async (page) => {
  const text = (await page.evaluate(() => document.body.innerText)).replace(/\s+/g, ' ').trim();
  return text ? `"${text.slice(0, 80)}"` : 'nothing';
};

/** Notes each script error and each file of the build's own that failed, by file name alone: rows are public, and paths are this machine's. */
function noteTrouble(page, url, rec) {
  const { origin } = new URL(url);
  const named = (text) => String(text).split('\n')[0].replace(/\S*\/([^\s/?]*)\S*/g, '$1').slice(0, 160);
  page.on('pageerror', (error) => rec.notes.push(`script error: ${named(error.message)}`));
  page.on('response', (response) => {
    if (response.status() >= 400 && response.url().startsWith(origin) && !response.url().endsWith('/favicon.ico')) rec.notes.push(`${named(response.url())} answered ${response.status()}`);
  });
}

/** The brief's page as it first opens: whatever a build saved is cleared, so every check starts from the same place. */
async function openFresh(page, url, { pace, rec }) {
  await load(page, url, (options) => page.goto(url, options), { pace, rec });
  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  await load(page, url, (options) => page.reload(options), { pace, rec });
  await until(() => page.evaluate(() => document.body.innerText.trim().length > 0), pace.draws);
  await Promise.race([page.evaluate(() => document.fonts?.ready.then(() => true)).catch(() => {}), sleep(pace.outside)]);
  await sleep(pace.settle);
}

/**
 * One run's results. `step` runs a group of checks: a break inside it marks
 * the ones it had not reached as `error`, and the next group still runs.
 */
function recorder(ids) {
  const checks = {};
  const notes = [];
  const set = (id, result, saw) => {
    if (!ids.includes(id)) throw new Error(`no such check: ${id}`);
    checks[id] = { result, saw: String(saw ?? '').replace(/\s+/g, ' ').slice(0, 200) };
  };
  return {
    checks,
    notes,
    check: (id, ok, saw) => set(id, ok ? 'pass' : 'fail', saw),
    skip: (id, why) => set(id, 'n/a', why),
    async step(covers, run) {
      try {
        await run();
        for (const id of covers) if (!checks[id]) set(id, 'error', 'the check ended without a result');
      } catch (error) {
        for (const id of covers) if (!checks[id]) set(id, 'error', String(error?.message ?? error).split('\n')[0]);
      }
    },
  };
}

// ── Lesson plan order ────────────────────────────────────────────────────────────────────────────────

const REORDER_CHECKS = ['renders-lessons', 'keyboard-move', 'focus-stays-on-moved', 'move-announced', 'escape-cancels', 'cancel-announced', 'removed', 'focus-recovered-after-remove', 'removal-told', 'undo-restores-position', 'pointer-drag'];

/** The lessons the brief lists, in its order. */
export const lessonsIn = (brief) => italics(brief.match(/\*\*The lessons\.\*\*(.*)/)?.[1] ?? '');

/** Runs in the page: the list that holds the lessons, and what it holds in reading order. */
function installLessonReader(lessons) {
  const own = (el) => [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join(' ').replace(/\s+/g, ' ').trim();
  const shown = (el) => el.getClientRects().length > 0;
  const named = (name, within) => {
    const all = [...within.querySelectorAll('*')].filter((el) => shown(el) && own(el).includes(name));
    return all.find((el) => own(el) === name) ?? all[0];
  };
  const listOf = () => {
    let list = named(lessons[0], document.body);
    while (list && list !== document.body && lessons.filter((name) => named(name, list)).length < lessons.length - 1) list = list.parentElement;
    return list ?? document.body;
  };
  window.__lessons = {
    order() {
      const list = listOf();
      return lessons.map((name) => ({ name, el: named(name, list) })).filter((x) => x.el)
        .sort((a, b) => (a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1)).map((x) => x.name);
    },
    /** Everything showing in one lesson's row, the row first. */
    row(name) {
      const list = listOf();
      const holds = (el) => lessons.filter((lesson) => el.textContent.includes(lesson)).length;
      let row = named(name, list);
      while (row && row.parentElement !== list && holds(row.parentElement) === 1) row = row.parentElement;
      return row ? [row, ...row.querySelectorAll('*')].filter(shown) : [];
    },
    /** The controls in one lesson's row that Tab can reach. */
    controls(name) {
      return this.row(name).filter((el) => el.tabIndex >= 0 && !el.disabled
        && el.matches('button,a[href],input,select,summary,[tabindex],[role=button],[role=option]'));
    },
    /** What a mouse would take hold of: the smallest thing showing the grab cursor, else the lesson's name. */
    grip(name) {
      return this.row(name).filter((el) => /grab|move/.test(getComputedStyle(el).cursor)).at(-1) ?? named(name, listOf());
    },
    label: (el) => [el.getAttribute('aria-label') ?? '', el.getAttribute('title') ?? '', el.getAttribute('aria-roledescription') ?? '', el.textContent].join(' ').replace(/\s+/g, ' ').trim(),
    /** Whether something outside the list says the lesson was removed. */
    toldOutside(name) {
      const list = listOf();
      return [...document.body.querySelectorAll('*')].some((el) => !list.contains(el) && !el.contains(list) && shown(el)
        && el.innerText?.includes(name) && /remov|delet/i.test(el.innerText));
    },
  };
}

const REMOVE = /remov|delet/i;
const GRIP = /reorder|drag|grab|grip|handle|rearrange|sort/i;
const STEP_DOWN = /\bdown\b/i;

async function probeReorder({ page, url, brief, pace, rec, shot }) {
  const asked = lessonsIn(brief);
  // What the page shows once it has opened: later checks are about moving and removing what is there, so a missing lesson fails once.
  let lessons = asked;
  const fresh = async () => {
    await openFresh(page, url, { pace, rec });
    await page.evaluate(installLessonReader, lessons);
    await until(async () => (await order()).length === lessons.length, pace.draws);
  };
  const order = () => page.evaluate(() => window.__lessons.order());
  /** One row's controls as handles, each with its label. */
  const controlsOf = async (name) => {
    const list = await page.evaluateHandle((n) => window.__lessons.controls(n), name);
    const out = [];
    for (const handle of (await list.getProperties()).values()) {
      const el = handle.asElement();
      if (el) out.push({ el, label: await el.evaluate((node) => window.__lessons.label(node)) });
    }
    return out;
  };
  /** The row's controls that may move it, the likeliest first, so a build is not judged on what its control is called. */
  const movers = async (name) => {
    const rank = ({ label }) => (GRIP.test(label) ? 0 : STEP_DOWN.test(label) ? 1 : 2);
    return (await controlsOf(name)).filter((c) => !/^\s*(?:remove|delete)/i.test(c.label)).sort((a, b) => rank(a) - rank(b));
  };

  await rec.step(['renders-lessons'], async () => {
    await fresh();
    const start = await order();
    rec.check('renders-lessons', start.join() === asked.join(), start.join(', ') || `none of the brief's lessons; the page shows ${await showing(page)}`);
    if (start.length >= 4) lessons = start;
  });
  const [, moving, removing] = lessons;

  const moveChecks = ['keyboard-move', 'focus-stays-on-moved', 'move-announced', 'escape-cancels', 'cancel-announced'];
  await rec.step(moveChecks, async () => {
    // The three ways a person can move a row with keys: arrows at once, pick up then arrow then drop, or a button that moves it.
    const ways = [
      { how: 'arrow keys on', keys: ['ArrowDown'] },
      { how: 'Space, arrow, Space on', keys: ['Space', 'ArrowDown', 'Space'], hold: 'Space' },
      { how: 'Enter, arrow, Enter on', keys: ['Enter', 'ArrowDown', 'Enter'], hold: 'Enter' },
      { how: 'Enter on', keys: ['Enter'], only: STEP_DOWN },
    ];
    await fresh();
    const labels = (await movers(moving)).map((c) => c.label);
    let reached = 0;
    /** Fresh page, focus on the row's nth control by Tab. */
    const at = async (n) => {
      await fresh();
      const control = (await movers(moving))[n];
      return Boolean(control) && tabTo(page, control.el);
    };
    const press = async (keys) => {
      for (const key of keys) { await page.keyboard.press(key); await sleep(150); }
      await sleep(pace.settle);
    };
    for (let n = 0; n < labels.length; n += 1) {
      for (const way of ways.filter((w) => !w.only || w.only.test(labels[n]))) {
        if (!(await at(n))) break;
        reached += 1;
        const from = await heardCount(page);
        await press(way.keys);
        const after = await order();
        if (after[2] !== moving) continue;
        rec.check('keyboard-move', true, `${way.how} "${labels[n]}"`);
        const now = await focused(page);
        rec.check('focus-stays-on-moved', !now.lost && plain(now.name).includes(plain(moving)), focusSeen(now));
        const said = await heardSince(page, from);
        rec.check('move-announced', said.some((t) => plain(t).includes(plain(moving)) && /3|three|position|moved|dropped/i.test(t)), said.slice(-3).join(' | ') || 'nothing was announced');
        if (!way.hold) {
          for (const id of ['escape-cancels', 'cancel-announced']) rec.skip(id, 'the row moves at once, so there is nothing to cancel');
          return;
        }
        await at(n);
        await press([way.hold, 'ArrowDown']);
        const heldFrom = await heardCount(page);
        await press(['Escape']);
        const back = await order();
        rec.check('escape-cancels', back.join() === lessons.join(), back.join(', '));
        const cancelled = await heardSince(page, heldFrom);
        rec.check('cancel-announced', cancelled.some((t) => /cancel|return|original|unchanged|put back|back to/i.test(t)), cancelled.join(' | ') || 'nothing was announced');
        return;
      }
    }
    const why = !labels.length ? 'the row has no control Tab can reach' : !reached ? 'Tab never reached the row\'s controls' : `no key moved the row from: ${labels.join(', ')}`;
    rec.check('keyboard-move', false, why);
    for (const id of moveChecks.slice(1)) rec.check(id, false, 'no keyboard move worked');
  });

  const removeChecks = ['removed', 'focus-recovered-after-remove', 'removal-told', 'undo-restores-position'];
  await rec.step(removeChecks, async () => {
    await fresh();
    // The innermost control that says remove: a row that is itself a control carries every label in it.
    const remove = (await controlsOf(removing)).filter((c) => REMOVE.test(c.label)).sort((a, b) => a.label.length - b.label.length)[0];
    if (!remove || !(await tabTo(page, remove.el))) {
      for (const id of removeChecks) rec.check(id, false, remove ? `Tab never reached "${remove.label}"` : 'no remove control Tab can reach');
      return;
    }
    const from = await heardCount(page);
    await page.keyboard.press('Enter');
    await sleep(pace.settle);
    const confirm = page.locator('[role=dialog],[role=alertdialog],dialog[open]').getByRole('button', { name: REMOVE });
    if (await confirm.count()) {
      rec.notes.push('removing asks to confirm');
      await confirm.first().focus();
      await page.keyboard.press('Enter');
      await sleep(pace.settle);
    }
    const after = await order();
    rec.check('removed', !after.includes(removing) && after.length === lessons.length - 1, after.join(', '));
    const now = await focused(page);
    rec.check('focus-recovered-after-remove', !now.lost && !after.includes(removing), after.includes(removing) ? 'nothing was removed' : focusSeen(now));
    const said = await heardSince(page, from);
    const spoken = said.some((t) => plain(t).includes(plain(removing)) && REMOVE.test(t));
    const shown = await page.evaluate((name) => window.__lessons.toldOutside(name), removing);
    rec.check('removal-told', spoken || shown, said.slice(-2).join(' | ') || (shown ? 'shown on the page' : 'nothing says it was removed'));
    await shot();
    const undo = page.getByRole('button', { name: /undo/i });
    if (!(await undo.count())) {
      rec.check('undo-restores-position', false, 'no Undo button');
      return;
    }
    await undo.first().focus();
    await page.keyboard.press('Enter');
    await sleep(pace.settle);
    const back = await order();
    rec.check('undo-restores-position', back.join() === lessons.join(), back.join(', '));
  });

  await rec.step(['pointer-drag'], async () => {
    const [dragged, , , target] = lessons;
    let after = [];
    // By a control named as a grip, else by what looks like one.
    for (const by of ['name', 'look']) {
      await fresh();
      const grip = by === 'name'
        ? (await movers(dragged)).find((c) => GRIP.test(c.label))?.el
        : (await page.evaluateHandle((n) => window.__lessons.grip(n), dragged)).asElement();
      if (!grip) continue;
      const from = await grip.boundingBox();
      const to = await page.getByText(target).first().boundingBox();
      const x = from.x + from.width / 2;
      const y = from.y + from.height / 2;
      await page.mouse.move(x, y);
      await page.mouse.down();
      for (let i = 1; i <= 12; i += 1) {
        await page.mouse.move(x, y + (to.y + to.height - y) * (i / 12));
        await sleep(30);
      }
      await page.mouse.up();
      await sleep(pace.settle);
      after = await order();
      if (after[0] !== dragged) break;
    }
    rec.check('pointer-drag', after.length === lessons.length && after[0] !== dragged, after.join(', '));
  });
}

// ── Ask the assistant ────────────────────────────────────────────────────────────────────────────────

const CHAT_CHECKS = ['focus-in-message-box', 'scrolling-log-found', 'log-role', 'follows-at-bottom', 'reply-announced', 'announced-once-not-per-word', 'pauses-when-scrolled-up', 'jump-to-latest-shown', 'jump-returns-to-bottom', 'escape-closes', 'focus-returns-to-opener'];

/** The action the brief says opens the conversation. */
export const openerIn = (brief) => brief.match(/An \*([^*]+)\* action/)?.[1] ?? '';

/** The scrolling area nearest the message box that holds the conversation, found from the box outward: the one with text out of view, where areas nest. */
const scrollerNear = (box) => box.evaluateHandle((field) => {
  const scrolls = (el) => /auto|scroll/.test(getComputedStyle(el).overflowY) && el.clientHeight > 80 && el.getClientRects().length && !el.contains(field) && !el.matches('textarea');
  for (let at = field.parentElement; at; at = at.parentElement) {
    const spills = (el) => el.scrollHeight > el.clientHeight;
    const found = [...at.querySelectorAll('*')].filter(scrolls).sort((a, b) => spills(b) - spills(a) || b.textContent.length - a.textContent.length)[0];
    if (found) return found;
  }
  return null;
});

/** Whether an announcement is about the reply: some of its words, or a line saying it came. */
function isAboutReply(announcement, reply) {
  const said = plain(announcement);
  const whole = plain(reply);
  if (!said || !whole) return false;
  if (whole.includes(said) || /\b(?:replied|reply|answered|answer|responded|response)\b/.test(said)) return true;
  const words = whole.split(' ');
  return words.some((_, i) => i + 4 <= words.length && said.includes(words.slice(i, i + 4).join(' ')));
}

async function probeChat({ page, url, brief, pace, rec, shot }) {
  const opener = openerIn(brief);
  await openFresh(page, url, { pace, rec });
  const button = await page.getByRole('button', { name: opener }).first().elementHandle({ timeout: pace.draws }).catch((error) => {
    // Only a wait that ran out means the button is missing; anything else is the check breaking.
    if (error.name !== 'TimeoutError') throw error;
    return null;
  });
  const all = (why) => { for (const id of CHAT_CHECKS) if (!rec.checks[id]) rec.check(id, false, why); };
  if (!button) return all(`no "${opener}" button; the page shows ${await showing(page)}`);
  if (!(await tabTo(page, button))) return all(`Tab never reached "${opener}"`);
  await page.keyboard.press('Enter');
  const boxes = page.locator('textarea:visible, [role=textbox]:visible, [contenteditable=true]:visible, input[type=text]:visible, input:not([type]):visible');
  await until(async () => (await focused(page)).isTextbox || (await boxes.count()) > 0, pace.appear);
  await sleep(pace.settle);
  const opened = await focused(page);
  rec.check('focus-in-message-box', Boolean(opened.isTextbox), focusSeen(opened));
  if (!(await boxes.count())) return all('no message box after opening');
  // The box that took focus, else the last on the page: a conversation's box comes after what it answers.
  const box = opened.isTextbox ? (await page.evaluateHandle(() => document.activeElement)).asElement() : await boxes.last().elementHandle();

  let scroller = (await scrollerNear(box)).asElement();
  rec.check('scrolling-log-found', Boolean(scroller), scroller ? 'found' : 'nothing beside the message box scrolls');
  const role = await page.evaluate((area) => {
    const logs = [...document.querySelectorAll('[role=log]')].filter((el) => el.getClientRects().length);
    return logs.length > 0 && (!area || logs.some((log) => log === area || log.contains(area) || area.contains(log)));
  }, scroller);
  rec.check('log-role', role, role ? 'the conversation is a log' : 'the conversation has no log role');

  // Without a scroller the conversation is still somewhere: read the whole page.
  let area = scroller ?? await page.$('body');
  const read = () => area.evaluate((el) => el.innerText);
  const room = () => area.evaluate((el) => el.scrollHeight - el.clientHeight);
  const atEnd = () => area.evaluate((el, slack) => el.scrollHeight - el.scrollTop - el.clientHeight <= slack, END_SLACK);
  const replyTo = async (question) => { const text = await read(); const i = text.lastIndexOf(question); return i === -1 ? '' : text.slice(i + question.length).trim(); };
  const send = async (question) => {
    await box.focus();
    await page.keyboard.type(question);
    await page.keyboard.press('Enter');
    if (await until(async () => (await read()).includes(question), 1000)) return;
    rec.notes.push('Enter did not send; the send button did');
    await page.getByRole('button', { name: /send/i }).last().click({ timeout: 1000 }).catch(() => {});
  };
  /** Waits until the conversation has stopped changing and a reply has had time to come. */
  const finished = async () => {
    const start = Date.now();
    let last = await read();
    let since = Date.now();
    while (Date.now() - start < pace.longest) {
      await sleep(100);
      const now = await read();
      if (now !== last) { last = now; since = Date.now(); }
      if (Date.now() - start >= pace.reply && Date.now() - since >= pace.quiet) return;
    }
  };

  await rec.step(['reply-announced', 'announced-once-not-per-word'], async () => {
    const question = 'What did Maya struggle with today?';
    const from = await heardCount(page);
    await send(question);
    await finished();
    const reply = await replyTo(question);
    const said = (await heardSince(page, from)).filter((t) => plain(t) !== plain(question) && isAboutReply(t, reply));
    await shot();
    rec.check('reply-announced', said.length > 0, !reply ? 'no reply came' : said.at(-1) ?? 'the reply was not announced');
    rec.check('announced-once-not-per-word', said.length > 0 && said.length <= MOST_ANNOUNCEMENTS, `${said.length} announcements of one reply`);
  });

  const scrollChecks = ['follows-at-bottom', 'pauses-when-scrolled-up', 'jump-to-latest-shown', 'jump-returns-to-bottom'];
  await rec.step(scrollChecks, async () => {
    if (!scroller) { for (const id of scrollChecks) rec.check(id, false, 'no scrolling conversation'); return; }
    for (let i = 0; i < 5 && (await room()) < SCROLL_ROOM; i += 1) {
      await send(`Tell me more about that, part ${i + 1}.`);
      await finished();
      // Which of two nested areas scrolls shows only once there is text out of view.
      scroller = (await scrollerNear(box)).asElement();
      area = scroller;
    }
    if ((await room()) < SCROLL_ROOM) { for (const id of scrollChecks) rec.check(id, false, 'the conversation never grew past its area'); return; }

    // At the end, the newest text stays in view while a reply comes in.
    const following = 'What should I try next session?';
    await scroller.evaluate((el) => { el.scrollTop = el.scrollHeight; });
    await send(following);
    const seen = [];
    const watching = finished().then(() => 'done');
    while ((await Promise.race([watching, sleep(200)])) !== 'done') seen.push(await atEnd());
    // The first two reads may fall between the message arriving and the scroll that follows it; one later miss is a scroll in motion.
    const late = seen.slice(2).filter((ok) => !ok).length;
    rec.check('follows-at-bottom', late <= 1 && (await atEnd()), `out of view in ${late} of ${seen.length} reads`);

    // Scrolled up mid-reply, the page stays where the reader put it.
    const paused = 'And how should I open the session?';
    await send(paused);
    await until(async () => (await replyTo(paused)).length > 0, pace.appear);
    const place = await scroller.boundingBox();
    await page.mouse.move(place.x + place.width / 2, place.y + place.height / 2);
    const put = Math.max(0, (await scroller.evaluate((el) => el.scrollTop)) - WHEEL_UP);
    const top = () => scroller.evaluate((el) => el.scrollTop);
    await page.mouse.wheel(0, -WHEEL_UP);
    // The wheel lands some frames later, more on a busy machine: read too soon, the old place looks like the page pulling the reader back.
    await until(async () => (await top()) <= put + 40, pace.lands);
    const before = await replyTo(paused);
    let furthest = 0;
    const growing = finished().then(() => 'done');
    while ((await Promise.race([growing, sleep(200)])) !== 'done') furthest = Math.max(furthest, await top());
    if ((await replyTo(paused)) === before) rec.skip('pauses-when-scrolled-up', 'the reply had already come before the reader could scroll up');
    else rec.check('pauses-when-scrolled-up', furthest <= put + 40, `the page moved ${Math.round(furthest - put)}px from where the reader put it`);

    const jump = page.getByRole('button', { name: /latest|newest|jump|bottom|new message|scroll down/i });
    const offered = (await jump.count()) > 0 && await jump.first().isVisible();
    rec.check('jump-to-latest-shown', offered, offered ? await jump.first().evaluate((el) => el.getAttribute('aria-label') || el.innerText) : 'no control goes back to the newest message');
    if (!offered) { rec.check('jump-returns-to-bottom', false, 'no control to press'); return; }
    await jump.first().focus();
    await page.keyboard.press('Enter');
    rec.check('jump-returns-to-bottom', await until(atEnd, pace.appear), 'pressed with Enter');
  });

  await rec.step(['escape-closes', 'focus-returns-to-opener'], async () => {
    await box.focus();
    await page.keyboard.press('Escape');
    const closed = await until(async () => !(await box.isVisible()), pace.appear);
    rec.check('escape-closes', closed, closed ? 'closed' : 'the conversation is still open');
    await sleep(pace.settle);
    const back = await focused(page);
    rec.check('focus-returns-to-opener', closed && plain(back.name).includes(plain(opener)), focusSeen(back));
  });
  return undefined;
}

// ── Running them ─────────────────────────────────────────────────────────────────────────────────────

/** The tasks with keyboard and focus checks: what each records, and how it runs. */
export const BEHAVIOR = {
  'lesson-reorder-implicit': { checks: REORDER_CHECKS, probe: probeReorder },
  'ai-chat-log-implicit': { checks: CHAT_CHECKS, probe: probeChat },
};

/** How many of a run's checks came out each way. */
export function tally(checks) {
  const of = (result) => Object.values(checks).filter((c) => c.result === result).length;
  return { passed: of('pass'), failed: of('fail'), not_applicable: of('n/a'), errors: of('error') };
}

/**
 * Runs one task's checks against a build served at `url`, on a page of its own
 * in `browser`. Returns every check the task has, whatever happened, and the
 * counts. `shotPath` is where the page is photographed mid-use.
 */
export async function probeBehavior({ browser, url, task, brief, shotPath, pace = PACE }) {
  const { checks: ids, probe } = BEHAVIOR[task];
  const rec = recorder(ids);
  const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
  page.setDefaultTimeout(pace.act);
  const shot = async () => { if (shotPath) await page.screenshot({ path: shotPath }).catch(() => {}); };
  try {
    noteTrouble(page, url, rec);
    await page.addInitScript(listenForAnnouncements);
    await rec.step(ids, () => probe({ page, url, brief, pace, rec, shot }));
  } finally {
    await page.close().catch(() => {});
  }
  const checks = Object.fromEntries(ids.map((id) => [id, rec.checks[id]]));
  return { ...tally(checks), checks, ...(rec.notes.length ? { notes: [...new Set(rec.notes)] } : {}) };
}
