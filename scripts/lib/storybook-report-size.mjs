/**
 * Keeps the Storybook gate's JSON report small enough to write: a Vitest
 * reporter that drops each story's attached reports once the story finishes.
 *
 * WHY. `addon-vitest` attaches every story's whole accessibility report to the
 * test's `meta.reports`: each rule checked, with the markup of each element it
 * looked at. Vitest's JSON reporter writes `meta` out with the test, and builds
 * the report as one string. Measured on the toolkit Flow stories, that is about
 * 330 KB a story at the median and several MB for a full page. Across the
 * suite the string passes the longest one the runtime can hold, the reporter
 * throws `RangeError: Invalid string length` after every test has passed, and
 * the gate has no report to read.
 *
 * WHAT THE GATE READS. `scripts/check-storybook.mjs` reads each test's status
 * and failure messages. An accessibility violation reaches it as the matcher's
 * failure message, not through `meta.reports`, so nothing it reads is dropped.
 * The one report it reads, the rendered agent check's (a few names a story), is
 * kept.
 *
 * HOW. `TestCase.meta()` hands back the same object the JSON reporter later
 * serializes, so deleting `reports` here, as each test reports its result, is
 * enough. Everything else in `meta` (the story id, the component) is kept.
 *
 * Wired in by `scripts/check-storybook.mjs` (`--reporter`). Tested in
 * `storybook-report-size.test.mjs`.
 */

import { AGENT_REPORT } from '../../.storybook/agent-names.js';

/**
 * Drops the attached reports from one test's `meta`, keeping the rendered agent
 * check's small one (`.storybook/agent-names.js`), which the gate reads.
 * Returns the same object.
 */
export function dropReports(meta) {
  if (!meta || typeof meta !== 'object') return meta;
  const kept = Array.isArray(meta.reports) ? meta.reports.filter((r) => r?.type === AGENT_REPORT) : [];
  if (kept.length) meta.reports = kept;
  else delete meta.reports;
  return meta;
}

/** The Vitest reporter. */
export default class ReportSize {
  onTestCaseResult(testCase) {
    dropReports(testCase?.meta?.());
  }
}
