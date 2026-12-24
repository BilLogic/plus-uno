/**
 * The rendered agent check: after every story, each control the page's ui-sdk
 * agent lists has a name a person would recognize. An unnamed entry is a
 * control an agent can't find.
 *
 * It reports, it doesn't fail: the story gets an `agent-names` report with
 * status `warning` (yellow in Storybook's test panel), and `check:storybook`
 * prints the count by kind. It starts failing once no story lists one.
 *
 * It reads the agent `startAgentBridge` put on `window`, the one the docs page
 * shares with a browser agent. Entries a story left behind (`offPage`) and the
 * `more` and `closed` summaries are not controls.
 */

/** The report's type, in Storybook's reporting API and in the test's `meta.reports`. */
export const AGENT_REPORT = 'agent-names';

/** The unnamed entries on the page now, as `component ref` strings. */
export const unnamedEntries = (agent) =>
  (agent?.snapshot() ?? [])
    .filter((entry) => !entry.offPage && entry.component !== 'more' && entry.component !== 'closed')
    .filter((entry) => !String(entry.label ?? '').trim())
    .map((entry) => `${entry.component} ${entry.ref}`);

export async function reportAgentNames({ canvasElement, viewMode, reporting }) {
  if (viewMode !== 'story' || !canvasElement || !reporting) return;
  const unnamed = unnamedEntries(canvasElement.ownerDocument?.defaultView?.agent);
  reporting.addReport({ type: AGENT_REPORT, version: 1, result: { unnamed }, status: unnamed.length ? 'warning' : 'passed' });
}
