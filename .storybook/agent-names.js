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
 * `more` and `closed` summaries are not controls.
 */

/** The report's type, in Storybook's reporting API and in the test's `meta.reports`. */
export const AGENT_REPORT = 'agent-names';

/** The unnamed entries on the page now, as `component ref` strings. */
export const unnamedEntries = (agent) =>
  (agent?.snapshot() ?? [])
    .filter((entry) => !entry.offPage && entry.component !== 'more' && entry.component !== 'closed')
    .filter((entry) => !(entry.component === 'scroll-area' && entry.disabled === true))
    .filter((entry) => !String(entry.label ?? '').trim())
    .map((entry) => `${entry.component} ${entry.ref}`);

export async function reportAgentNames({ canvasElement, viewMode, reporting }) {
  if (viewMode !== 'story' || !canvasElement || !reporting) return;
  const unnamed = unnamedEntries(canvasElement.ownerDocument?.defaultView?.agent);
  reporting.addReport({ type: AGENT_REPORT, version: 1, result: { unnamed }, status: unnamed.length ? 'failed' : 'passed' });
}
