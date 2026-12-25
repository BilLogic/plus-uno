#!/usr/bin/env node
/**
 * `npm run check:focus-kept` — one question asked of every component: after a button is
 * pressed from the keyboard, is focus still on something?
 *
 * When the pressed thing disappears (a removed tag, a dismissed message) and nothing
 * takes focus, it falls back to the page: the next Tab starts from the top, and a screen
 * reader loses its place. The stress test found 37 of these, one story at a time. This
 * asks the question of stories nobody wrote a test for.
 *
 * Buttons of one kind on a component page (same style, same first word: every "Remove …")
 * count as one, pressed up to eight times on freshly loaded stories, so a gallery does not
 * press a hundred. Flows and screens are left
 * out: a button there may change the whole page, which is a different question.
 *
 * It takes about 40 minutes, so it runs nightly on `main` (`.github/workflows/nightly.yml`).
 * Known failures are recorded in `scripts/baselines/focus-kept-baseline.json`, which may
 * only shrink. A story that will not load fails the check, since nothing was asked of it.
 *
 * Usage:
 *   npm run check:focus-kept                       over dist/storybook
 *   npm run check:focus-kept -- --url <storybook>  over a running or deployed Storybook
 *   npm run check:focus-kept -- --filter tag       only stories whose id or title has it
 *   npm run check:focus-kept -- --update           record what this run found
 */

import { openStorybook } from './redline-stories.mjs';
import { isEntry } from './lib/findings.mjs';
import { openRatchet } from './lib/ratchet.mjs';
import { selectStories } from './lib/redline/runner.mjs';
import { settle } from './lib/redline/settle.mjs';
import { walkStories } from './lib/story-walk.mjs';

const BASELINE = 'scripts/baselines/focus-kept-baseline.json';
const WHY =
  'Buttons that drop keyboard focus onto the page when pressed, as `component page|kind of button`. ' +
  'An entry leaves when the component hands focus on; a new one is fixed.';

/** How long a press gets to finish what it starts: a saved message, a closing surface. */
const AFTER_PRESS_MS = 700;

/** How long a reloaded story is left alone before the press that confirms a loss. */
const QUIET_MS = 1000;

/** Presses per kind: the same button can hand focus on in one state and drop it in another. */
const PRESSES = 8;

const BUTTONS = '#storybook-root button:not([disabled]):not([aria-disabled="true"])';

/** The areas whose buttons act on their own component. */
const ASKED = (story) => !/^(Flows|Screens)$/.test(story.area);

/** The visible buttons' kinds, in page order: first word, then style. Runs in the page. */
export const buttonKinds = (selector) =>
  [...document.querySelectorAll(selector)]
    .filter((button) => button.checkVisibility())
    .map((button) => {
      const name = (button.getAttribute('aria-label') || button.textContent).trim().split(/\s+/);
      return `${name[0]}${name.length > 1 ? ' …' : ''} (${button.classList[0] ?? 'button'})`;
    });

/** Focuses the nth visible button; false when it will not take focus. Runs in the page. */
export const focusNth = ({ selector, nth }) => {
  const button = [...document.querySelectorAll(selector)].filter((b) => b.checkVisibility())[nth];
  button?.focus();
  return Boolean(button) && document.activeElement === button;
};

/** Whether focus has fallen back to the page. A frame that holds focus still has it. Runs in the page. */
export const focusFell = () => {
  const at = document.activeElement;
  return !at || at === document.body || at === document.documentElement;
};

/** Presses the nth button; true when focus ends up on nothing. */
const dropsFocus = async (page, nth) => {
  if (!(await page.evaluate(focusNth, { selector: BUTTONS, nth }))) return false;
  await page.keyboard.press('Enter');
  await page.waitForTimeout(AFTER_PRESS_MS);
  await page.evaluate(settle);
  return page.evaluate(focusFell);
};

/** Presses each kind of button still owed a press on this component page; says which lost focus. */
export const pressEach = (pressed) => async (page, story, reload) => {
  const kinds = await page.evaluate(buttonKinds, BUTTONS);
  const here = new Set();
  const lost = [];
  let moved = false;
  for (const [nth, kind] of kinds.entries()) {
    const key = `${story.title}|${kind}`;
    // Once per story, so the presses fall in different states of the component.
    if (here.has(key) || (pressed.get(key) ?? 0) >= PRESSES) continue;
    here.add(key);
    pressed.set(key, (pressed.get(key) ?? 0) + 1);
    if (moved) await reload();
    moved = true;
    if (!(await dropsFocus(page, nth))) continue;
    // Again on a story left alone for a moment: some demos let go of focus once, just after
    // they open, and that is not the button's doing.
    await reload();
    await page.waitForTimeout(QUIET_MS);
    if (await dropsFocus(page, nth)) lost.push(key);
  }
  return { lost, pressed: moved };
};

/**
 * @param {string[]} lost `component page|button` keys this run found
 * @param {ReturnType<typeof openRatchet>} ratchet
 * @param {{partial?: boolean}} options a filtered run cannot say a recorded entry is gone
 * @returns {{added: string[], gone: string[]}}
 */
export function compare(lost, ratchet, { partial = false } = {}) {
  const now = new Set(lost);
  const known = ratchet.absent ? [] : [...ratchet.entries.keys()];
  return {
    added: [...now].filter((key) => !known.includes(key)).sort(),
    gone: partial ? [] : known.filter((key) => !now.has(key)).sort(),
  };
}

async function main() {
  const argv = process.argv.slice(2);
  const after = (flag) => (argv.includes(flag) ? argv[argv.indexOf(flag) + 1] : null);
  const filter = after('--filter');
  const started = Date.now();
  const { index, base, close } = await openStorybook({ dir: after('--dir') ?? 'dist/storybook', url: after('--url') });
  const stories = selectStories(index, { filter }).filter(ASKED);
  const pressed = new Map();
  const { results, errors } = await walkStories(stories, {
    base,
    leftChanged: (result) => result.pressed,
    // A story is loaded afresh for each button, so one with many takes minutes.
    limitMs: 10 * 60_000,
    visit: pressEach(pressed),
  });
  await close();

  const lost = [...new Set([...results.values()].flatMap((result) => result.lost))].sort();
  console.log(`[focus-kept] ${stories.length} stories, ${pressed.size} kinds of button, ${((Date.now() - started) / 1000).toFixed(0)}s`);
  if (!pressed.size) {
    console.error('✗ check:focus-kept pressed nothing, so it checked nothing.');
    return 1;
  }
  for (const [id, message] of errors) console.error(`  ✗ ${id} was not checked: ${message}`);

  const ratchet = openRatchet({ file: BASELINE });
  if (argv.includes('--update')) {
    if (filter || errors.size) {
      console.error('✗ --update records a whole, clean run: no --filter, and every story loaded.');
      return 1;
    }
    ratchet.update(lost, { seed: { why: WHY } });
    console.log(`[focus-kept] recorded ${lost.length} -> ${BASELINE}`);
    return 0;
  }

  const { added, gone } = compare(lost, ratchet, { partial: Boolean(filter) || errors.size > 0 });
  for (const key of added) console.error(`  ✗ ${key.replace('|', ': ')} drops focus onto the page`);
  for (const key of gone) console.error(`  ✓ ${key} keeps focus now; run with --update to lock it in`);
  if (added.length) {
    console.error(
      '\n  -> When what was pressed goes away, move focus to what a person would use next: the\n' +
        '     neighbor in a list, else the control that opened it. See\n' +
        '     design-system/src/lib/useFocusRecovery.js and focusSuccessor.js.',
    );
  }
  if (added.length || errors.size) return 1;
  console.log(`✓ check:focus-kept — nothing new loses focus (${lost.length} known)`);
  return 0;
}

if (isEntry(import.meta.url)) process.exit(await main());
