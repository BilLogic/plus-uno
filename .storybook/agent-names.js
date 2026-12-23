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
const isSummary = (entry) => entry.component === 'more' || entry.component === 'closed';
const isControl = (entry) => !entry.offPage && !isSummary(entry);
const leftOut = (entries) => entries.find((entry) => entry.component === 'more')?.more ?? 0;

/**
 * Whether a control not read yet takes its name from this element: hidden from agents, it would take that name away.
 * `read` holds the elements of the controls already read, whose names are kept.
 */
const namesAnother = (el, read) => {
  const label = el.closest?.('label');
  if (label && !read.has(label.control)) return true;
  const doc = el.ownerDocument;
  const ids = [...(doc?.querySelectorAll('[aria-labelledby]') ?? [])]
    .filter((named) => !el.contains(named) && !read.has(named))
    .flatMap((named) => named.getAttribute('aria-labelledby').split(/\s+/));
  return ids.some((id) => {
    const source = id && doc.getElementById(id);
    return source && (source.contains(el) || el.contains(source));
  });
};

/**
 * What to hide for a control: the outermost Tooltip trigger around it, or itself. ui-sdk leaves a closed Tooltip off
 * the list while its trigger holds a listed control. Hiding only that control would add the Tooltip to the page, which
 * could make up for one lost.
 */
const toHide = (el) => {
  let target = el;
  for (let up = el; up; up = up.parentElement?.closest('[data-slot="tooltip-trigger"]')) target = up;
  return target;
};

/**
 * Every control on the page. Each round hides from agents the listed controls
 * that hold no other listed control and name nothing still to read, so the next
 * round lists the ones after them. A control keeps its first reading,
 * from before anything was hidden. Hiding is counted, because an element can hold
 * a control not listed yet, or share one with it, as a button and its menu do: a
 * group that hid anything but what was listed is taken back and split, down to the
 * element that did it, which stays. With nothing left to hide, the rest is `unread`.
 */
const readPage = (agent, find) => {
  const seen = new Map();
  const hidden = new Set();
  const kept = new Set();
  const read = new Set();
  // `more` counts what a story left behind too, so those listed count here.
  const count = (entries) => entries.filter((entry) => !isSummary(entry)).length + leftOut(entries);
  const unmark = (el) => {
    el.removeAttribute(HIDDEN);
    hidden.delete(el);
  };
  /** Hides a group of `[element, how many listed controls it holds]`, and returns the page after it. */
  const hide = (group, before) => {
    if (!leftOut(before)) return before;
    for (const [el] of group) {
      el.setAttribute(HIDDEN, '');
      hidden.add(el);
    }
    const after = agent.snapshot();
    if (count(after) === count(before) - group.reduce((sum, [, n]) => sum + n, 0)) return after;
    for (const [el] of group) unmark(el);
    if (group.length === 1) {
      kept.add(group[0][0]);
      return before;
    }
    const half = Math.ceil(group.length / 2);
    return hide(group.slice(half), hide(group.slice(0, half), before));
  };
  try {
    for (let entries = agent.snapshot(); ;) {
      const listed = entries.filter(isControl);
      for (const entry of listed) if (!seen.has(entry.ref)) seen.set(entry.ref, entry);
      const more = leftOut(entries);
      if (!more) return { controls: [...seen.values()], unread: 0 };

      const els = listed.map((entry) => find(entry.ref)).filter(Boolean);
      for (const el of els) read.add(el);
      const holders = new Set();
      for (const el of els) for (let up = el.parentElement; up; up = up.parentElement) if (read.has(up)) holders.add(up);
      const targets = new Set(els.filter((el) => !holders.has(el)).map(toHide));
      const group = [...targets]
        .filter((el) => !kept.has(el) && !hidden.has(el) && !namesAnother(el, read))
        .map((el) => [el, els.filter((other) => el.contains(other)).length]);
      if (!group.length) return { controls: [...seen.values()], unread: more };
      entries = hide(group, entries);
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
