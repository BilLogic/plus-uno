import { elementOf } from '@ui-sdk/core/observe';

/**
 * The rendered agent check: after every story, each control the page's ui-sdk
 * agent lists has a name a person would recognize. An unnamed entry is a
 * control an agent can't find.
 *
 * The story gets an `agent-names` report, failed when it lists any, and
 * `check:storybook` fails the run naming each story and kind.
 *
 * A scroll area ui-sdk lists as `disabled` is out of reach (inert, in a closed
 * panel or behind a full-screen layer), so it needs no name. Every other entry,
 * a disabled control a person can see included, does.
 *
 * It reads the agent `startAgentBridge` put on `window`, the one the docs page
 * shares with a browser agent. Entries a story left behind (`offPage`) and the
 * `closed` summary are not controls. ui-sdk lists 100 controls at a time, so a
 * longer page is read in rounds. A page with no agent, or one that can't be read
 * to its end, fails too: nothing was checked there.
 */

/** The report's type, in Storybook's reporting API and in the test's `meta.reports`. */
export const AGENT_REPORT = 'agent-names';

const HIDDEN = 'data-agent-hidden';
const isControl = (entry) => !entry.offPage && entry.component !== 'more' && entry.component !== 'closed';
const leftOut = (entries) => entries.find((entry) => entry.component === 'more')?.more ?? 0;

/**
 * Every control on the page. Each round hides from agents the listed controls
 * that hold no other part, so the next round lists the ones after them. Two
 * controls can share an element, as a button and its menu do, so each round is
 * counted: one that also hid a control not listed yet is taken back and done one
 * element at a time, leaving those. With nothing left to hide, the rest is `unread`.
 */
const readPage = (agent, find) => {
  const seen = new Map();
  const hidden = new Set();
  const shared = new Set();
  const count = (entries) => entries.filter(isControl).length + leftOut(entries);
  const mark = (el) => {
    el.setAttribute(HIDDEN, '');
    hidden.add(el);
  };
  const unmark = (el) => {
    el.removeAttribute(HIDDEN);
    hidden.delete(el);
  };
  try {
    for (;;) {
      const entries = agent.snapshot();
      const listed = entries.filter(isControl);
      for (const entry of listed) seen.set(entry.ref, entry);
      const more = leftOut(entries);
      if (!more) return { controls: [...seen.values()], unread: 0 };

      // Each element, and how many of the listed controls are on it.
      const on = new Map();
      for (const entry of listed) {
        const el = find(entry.ref);
        if (el && !shared.has(el) && !el.hasAttribute(HIDDEN) && !el.querySelector('[data-slot]')) on.set(el, (on.get(el) ?? 0) + 1);
      }
      if (!on.size) return { controls: [...seen.values()], unread: more };

      const total = count(entries);
      for (const el of on.keys()) mark(el);
      if (count(agent.snapshot()) >= total - [...on.values()].reduce((sum, n) => sum + n, 0)) continue;

      for (const el of on.keys()) unmark(el);
      let left = total;
      for (const [el, n] of on) {
        mark(el);
        const now = count(agent.snapshot());
        if (now >= left - n) {
          left = now;
        } else {
          unmark(el);
          shared.add(el);
        }
      }
    }
  } finally {
    for (const el of [...hidden]) unmark(el);
  }
};

/** The unnamed entries on the page now, as `component ref` strings. */
export const unnamedEntries = (agent, find = elementOf) => {
  if (!agent) return ['no-agent page'];
  const { controls, unread } = readPage(agent, find);
  const unnamed = controls
    .filter((entry) => !(entry.component === 'scroll-area' && entry.disabled === true))
    .filter((entry) => !String(entry.label ?? '').trim())
    .map((entry) => `${entry.component} ${entry.ref}`);
  return unread ? [...unnamed, `unread ${unread}`] : unnamed;
};

export async function reportAgentNames({ canvasElement, viewMode, reporting }) {
  if (viewMode !== 'story' || !canvasElement || !reporting) return;
  const unnamed = unnamedEntries(canvasElement.ownerDocument?.defaultView?.agent);
  reporting.addReport({ type: AGENT_REPORT, version: 1, result: { unnamed }, status: unnamed.length ? 'failed' : 'passed' });
}
