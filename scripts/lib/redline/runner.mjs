/**
 * Pure helpers for the Storybook redline runner (`npm run redline:stories`):
 * story selection, per-story exception matching, rule severity promotion,
 * summary aggregation by area and rule, and exit-code calculation.
 *
 * No browser or filesystem dependency lives here, so every seam is unit-tested
 * without Playwright (`scripts/lib/redline/runner.test.mjs`).
 *
 * ## Galleries (`parameters.redline.gallery`)
 *
 * A story that shows many examples side by side marks itself with
 * `parameters: { redline: { gallery: true } }`; the rules marked `perView` (one-h1, one-primary and
 * one-raised-card) skip it, and control-height skips its one-height-per-row check.
 *
 * ## Phones (`parameters.redline.phone`)
 *
 * A page that works on a phone marks its stories with `parameters: { redline: { phone: true } }`:
 * they are measured at 375 and 320 too, by the rules marked `phone` (page-fits) alone.
 *
 * ## Story exceptions (`parameters.redline.accept`)
 *
 * A story can accept a named finding with a written reason in its Storybook
 * parameters (either at file level on `export default` or per story):
 *
 * ```js
 * parameters: {
 *   redline: {
 *     accept: [
 *       {
 *         rule: 'one-primary',          // required: rule id
 *         selector: 'div.row > button.plus-btn', // exact finding selector
 *         label: 'Save draft',          // exact finding label (selector or label required; both = AND)
 *         widths: [768],                // optional: limit acceptance to these viewport widths
 *         reason: 'Intentional dual primary action for comparison.', // required, non-empty
 *       },
 *     ],
 *   },
 * }
 * ```
 *
 * Accepted findings remain in the per-story JSON and run summary with their
 * `acceptedReason`, and never contribute to a non-zero exit code.
 */

import { RULES } from './rules/index.mjs';

/** Default viewport widths measured per story, widest first. */
export const DEFAULT_WIDTHS = [1440, 1280, 1024, 768];

/**
 * The phone widths added for a story that sets `parameters: { redline: { phone: true } }`,
 * the pages the Grid page promises work there. Only the rules marked `phone`
 * run at them: the rest hold the design, and the narrowest width designed for is 768.
 */
export const PHONE_WIDTHS = [375, 320];

/** Default viewport height measured per story. */
export const DEFAULT_HEIGHT = 900;

/**
 * Rule ids promoted to fail severity in the Storybook runner: each one is quiet
 * on every story of the known-good set and fails a deliberately bad case, both
 * seen (`judge-gate.test.mjs` for the measured bad and good cases; the
 * `CraftBreaks` fixture story for a rendered one). A rule joins only on both.
 * Every other rule stays at report. `--fail-rule` adds a rule for one run.
 *
 * @type {ReadonlySet<string>}
 */
export const PROMOTED_FAIL_RULES = Object.freeze(
  new Set(['card-in-card', 'heading-gap', 'one-raised-card', 'one-selected', 'page-fits', 'tabular-numbers', 'truncation-intent']),
);

/**
 * Extracts the top-level area from a Storybook title (`'Flows/A/B'` -> `'Flows'`).
 *
 * @param {string | null | undefined} title
 * @returns {string}
 */
export const areaOf = (title) => {
  if (typeof title !== 'string') return '(unknown)';
  const first = title.split('/')[0]?.trim();
  return first || '(unknown)';
};

/** Doc areas whose stories are specimens and guides, not product screens. */
const DOCS_STORY_PREFIXES = ['foundations-', 'get-started-'];

/**
 * The known-bad fixtures the rules must keep catching. They break rules on
 * purpose, so the gate run leaves them out; a `--filter` that names them
 * measures them (the check's own tests and a local proof do).
 */
const FIXTURE_STORY_PREFIX = 'get-started-redline-fixtures--';

const isFixture = (id) => id.startsWith(FIXTURE_STORY_PREFIX);
const isDocsStory = (id) => DOCS_STORY_PREFIXES.some((p) => id.startsWith(p)) && !isFixture(id);

/**
 * Selects runnable stories from a built Storybook `index.json`, skipping docs
 * entries, Foundations and Get started specimen stories (not product) and the
 * redline fixtures (unless the filter names them), and optionally filtering by string substring or RegExp against story
 * id or title.
 *
 * @param {{ entries?: Record<string, object> }} index
 * @param {{ filter?: string | RegExp | null }} [options]
 * @returns {Array<{ id: string, title: string, name: string, area: string, importPath: string | null, tags: string[] }>}
 */
export const selectStories = (index, { filter = null } = {}) => {
  const entries = Object.values(index?.entries ?? {});
  const namesFixtures =
    filter instanceof RegExp ? filter.test(FIXTURE_STORY_PREFIX) || filter.test('redline-fixtures') : String(filter ?? '').toLowerCase().includes('redline-fixtures');
  const matchesFilter = (entry) => {
    if (!filter) return true;
    if (filter instanceof RegExp) return filter.test(entry.id) || filter.test(entry.title ?? '');
    const needle = String(filter).toLowerCase();
    return entry.id.toLowerCase().includes(needle) || (entry.title ?? '').toLowerCase().includes(needle);
  };
  return entries
    .filter((entry) => entry?.type === 'story' && typeof entry.id === 'string' && !isDocsStory(entry.id) && (!isFixture(entry.id) || namesFixtures) && matchesFilter(entry))
    .map((entry) => ({
      id: entry.id,
      title: entry.title ?? '',
      name: entry.name ?? '',
      area: areaOf(entry.title),
      importPath: entry.importPath ?? null,
      tags: Array.isArray(entry.tags) ? [...entry.tags] : [],
    }));
};

/**
 * Validates and normalizes `parameters.redline` into a clean exception list.
 * Entries missing `rule`, a non-empty `reason`, or both `selector` and `label`
 * are ignored so no finding is silently accepted without a target and reason.
 *
 * @param {{ accept?: unknown[] } | null | undefined} redlineParam
 * @returns {Array<{ rule: string, selector: string | null, label: string | null, widths: number[] | null, reason: string }>}
 */
export const normalizeExceptions = (redlineParam) => {
  const raw = Array.isArray(redlineParam?.accept) ? redlineParam.accept : [];
  return raw.flatMap((entry) => {
    if (!entry || typeof entry !== 'object') return [];
    const rule = typeof entry.rule === 'string' ? entry.rule.trim() : '';
    const reason = typeof entry.reason === 'string' ? entry.reason.trim() : '';
    const selector = typeof entry.selector === 'string' && entry.selector.trim() ? entry.selector.trim() : null;
    const label = typeof entry.label === 'string' && entry.label.trim() ? entry.label.trim() : null;
    if (!rule || !reason || (!selector && !label)) return [];
    const widths = Array.isArray(entry.widths)
      ? entry.widths.filter((w) => Number.isInteger(w) && w > 0)
      : null;
    return [{ rule, selector, label, widths: widths && widths.length ? widths : null, reason }];
  });
};

/**
 * Checks whether a single finding matches a normalized exception entry.
 * Selectors require an exact match; a label-only entry is still allowed.
 *
 * @param {object} finding
 * @param {{ rule: string, selector: string | null, label: string | null, widths: number[] | null, reason: string }} exception
 * @returns {boolean}
 */
export const matchesException = (finding, exception) => {
  if (finding.rule !== exception.rule) return false;
  if (exception.selector && (finding.selector ?? '') !== exception.selector) return false;
  if (exception.label && finding.label !== exception.label) return false;
  if (exception.widths && !exception.widths.includes(finding.width)) return false;
  return true;
};

/**
 * Audits a story's normalized exception list against its findings and the known
 * rule registry, separating entries that name an unknown rule from valid-rule
 * entries that matched no finding in the story.
 *
 * @param {object[]} findings
 * @param {ReturnType<typeof normalizeExceptions>} acceptList
 * @param {Iterable<string | { id: string }>} [knownRules]
 * @returns {{
 *   unknownRule: ReturnType<typeof normalizeExceptions>,
 *   unmatched: ReturnType<typeof normalizeExceptions>,
 * }}
 */
export const auditExceptions = (findings, acceptList, knownRules = RULES) => {
  const knownIds = new Set([...knownRules].map((r) => (typeof r === 'string' ? r : r.id)));
  const unknownRule = [];
  const unmatched = [];
  for (const entry of acceptList ?? []) {
    if (!knownIds.has(entry.rule)) {
      unknownRule.push(entry);
    } else if (!(findings ?? []).some((finding) => matchesException(finding, entry))) {
      unmatched.push(entry);
    }
  }
  return { unknownRule, unmatched };
};

/**
 * Marks matching findings with `accepted: true` and `acceptedReason`, returning
 * a new array without mutating the input findings.
 *
 * @param {object[]} findings
 * @param {ReturnType<typeof normalizeExceptions>} acceptList
 * @returns {object[]}
 */
export const applyExceptions = (findings, acceptList) => {
  if (!acceptList?.length) return findings.map((f) => ({ ...f }));
  return findings.map((finding) => {
    const matched = acceptList.find((entry) => matchesException(finding, entry));
    return matched ? { ...finding, accepted: true, acceptedReason: matched.reason } : { ...finding };
  });
};

/**
 * The values a story is judged with: the token values, and `gallery` when its
 * `parameters.redline.gallery` says the story shows many examples side by side
 * (a Part page, a comparison), which the one-per-view rules then skip.
 *
 * @param {object} values
 * @param {{ gallery?: unknown } | null | undefined} redlineParam
 * @returns {object}
 */
export const valuesForStory = (values, redlineParam) => (redlineParam?.gallery === true ? { ...values, gallery: true } : values);

/**
 * Wraps the rule registry for the Storybook runner so only rules in `failRules`
 * emit `'fail'` severity (preserving any rule-internal `'report'` sub-grade),
 * while every other rule runs report-only (`'report'`).
 *
 * @param {object[]} [rules]
 * @param {Iterable<string>} [failRules]
 * @returns {object[]}
 */
export const rulesForRunner = (rules = RULES, failRules = PROMOTED_FAIL_RULES) => {
  const promoted = failRules instanceof Set ? failRules : new Set(failRules);
  // An opt-in rule runs only when it is named with `--fail-rule`.
  return rules.filter((rule) => !rule.optIn || promoted.has(rule.id)).map((rule) => {
    const isPromoted = promoted.has(rule.id);
    const downgrade = (list) => (isPromoted ? list : list.map((f) => ({ ...f, severity: 'report' })));
    return {
      ...rule,
      severity: isPromoted ? 'fail' : 'report',
      judge(measurement, values) {
        const result = rule.judge(measurement, values);
        if (Array.isArray(result)) return downgrade(result);
        if (result && Array.isArray(result.findings)) {
          return { ...result, findings: downgrade(result.findings) };
        }
        return result;
      },
    };
  });
};

/**
 * Computes the runner exit code: `1` when any story errored or has at least one
 * unaccepted finding carrying `severity === 'fail'`, otherwise `0`.
 *
 * @param {Array<{ findings?: object[], error?: string | null }>} storyResults
 * @returns {0 | 1}
 */
export const exitCodeOf = (storyResults) =>
  storyResults.some(
    (story) => Boolean(story.error) || (story.findings ?? []).some((f) => f.severity === 'fail' && !f.accepted),
  )
    ? 1
    : 0;

/**
 * Picks which measured width to screenshot for a story's overlay PNG: the
 * widest width in `widths` that has an unaccepted fail finding, else the widest
 * width with any unaccepted finding, else the widest width overall.
 *
 * @param {number[]} widths
 * @param {Map<number, object[]>} findingsByWidth
 * @returns {number}
 */
export const pickOverlayWidth = (widths, findingsByWidth) => {
  const ordered = [...widths].sort((a, b) => b - a);
  const withFail = ordered.find((w) => (findingsByWidth.get(w) ?? []).some((f) => f.severity === 'fail' && !f.accepted));
  if (withFail !== undefined) return withFail;
  const withActive = ordered.find((w) => (findingsByWidth.get(w) ?? []).some((f) => !f.accepted));
  return withActive ?? ordered[0];
};

/**
 * Formats an exception target (`selector`, `"label"`, optional `@widths`) for
 * human-readable summary lines.
 *
 * @param {{ selector?: string | null, label?: string | null, widths?: number[] | null }} entry
 * @returns {string}
 */
const formatExceptionTarget = (entry) => {
  const target = [entry.selector, entry.label ? `"${entry.label}"` : ''].filter(Boolean).join(' ');
  const widthSuffix = Array.isArray(entry.widths) && entry.widths.length ? `  @${entry.widths.join('/')}` : '';
  return `${target}${widthSuffix}`;
};

/**
 * Aggregates per-story results into counts by area and by rule, distinct
 * accepted findings with their reasons, unmatched and unknown-rule exceptions,
 * and the overall exit code.
 *
 * @param {Array<{
 *   id: string,
 *   title?: string,
 *   area?: string,
 *   findings?: object[],
 *   acceptedRules?: ReturnType<typeof normalizeExceptions>,
 *   error?: string | null,
 * }>} storyResults
 * @param {{ rules?: Iterable<string | { id: string }> }} [options]
 * @returns {{
 *   totalStories: number,
 *   storiesWithFindings: number,
 *   errorStories: number,
 *   totalFindings: number,
 *   unacceptedFindings: number,
 *   acceptedFindings: number,
 *   failFindings: number,
 *   byArea: Array<{ area: string, stories: number, storiesWithFindings: number, unaccepted: number, accepted: number, fail: number }>,
 *   byRule: Array<{ rule: string, unaccepted: number, accepted: number, fail: number, stories: number }>,
 *   accepted: Array<{ storyId: string, title: string, rule: string, selector: string, label: string, reason: string, widths: number[] }>,
 *   unmatchedExceptions: Array<{ storyId: string, title: string, rule: string, selector: string | null, label: string | null, widths: number[] | null, reason: string }>,
 *   unknownRuleExceptions: Array<{ storyId: string, title: string, rule: string, selector: string | null, label: string | null, widths: number[] | null, reason: string }>,
 *   exitCode: 0 | 1,
 * }}
 */
export const summarizeRun = (storyResults, { rules = RULES } = {}) => {
  const areaMap = new Map();
  const ruleMap = new Map();
  const acceptedMap = new Map();
  const unmatchedExceptions = [];
  const unknownRuleExceptions = [];

  let storiesWithFindings = 0;
  let errorStories = 0;
  let totalFindings = 0;
  let unacceptedFindings = 0;
  let acceptedFindings = 0;
  let failFindings = 0;

  for (const story of storyResults) {
    const area = story.area ?? areaOf(story.title);
    if (!areaMap.has(area)) {
      areaMap.set(area, { area, stories: 0, storiesWithFindings: 0, unaccepted: 0, accepted: 0, fail: 0 });
    }
    const areaRow = areaMap.get(area);
    areaRow.stories += 1;
    if (story.error) errorStories += 1;

    const findings = story.findings ?? [];
    if (!story.error && Array.isArray(story.acceptedRules) && story.acceptedRules.length) {
      const audited = auditExceptions(findings, story.acceptedRules, rules);
      for (const entry of audited.unknownRule) {
        unknownRuleExceptions.push({ storyId: story.id, title: story.title ?? '', ...entry });
      }
      for (const entry of audited.unmatched) {
        unmatchedExceptions.push({ storyId: story.id, title: story.title ?? '', ...entry });
      }
    }

    const seenRulesInStory = new Set();
    let storyHasUnaccepted = false;

    for (const f of findings) {
      totalFindings += 1;
      if (!ruleMap.has(f.rule)) {
        ruleMap.set(f.rule, { rule: f.rule, unaccepted: 0, accepted: 0, fail: 0, stories: 0 });
      }
      const ruleRow = ruleMap.get(f.rule);
      if (!seenRulesInStory.has(f.rule)) {
        seenRulesInStory.add(f.rule);
        ruleRow.stories += 1;
      }

      if (f.accepted) {
        acceptedFindings += 1;
        areaRow.accepted += 1;
        ruleRow.accepted += 1;
        const key = `${story.id}|${f.rule}|${f.selector ?? ''}|${f.label ?? ''}|${f.acceptedReason ?? ''}`;
        if (!acceptedMap.has(key)) {
          acceptedMap.set(key, {
            storyId: story.id,
            title: story.title ?? '',
            rule: f.rule,
            selector: f.selector ?? '',
            label: f.label ?? '',
            reason: f.acceptedReason ?? '',
            widths: [],
          });
        }
        const entry = acceptedMap.get(key);
        if (typeof f.width === 'number' && !entry.widths.includes(f.width)) {
          entry.widths.push(f.width);
        }
      } else {
        storyHasUnaccepted = true;
        unacceptedFindings += 1;
        areaRow.unaccepted += 1;
        ruleRow.unaccepted += 1;
        if (f.severity === 'fail') {
          failFindings += 1;
          areaRow.fail += 1;
          ruleRow.fail += 1;
        }
      }
    }

    if (storyHasUnaccepted) {
      storiesWithFindings += 1;
      areaRow.storiesWithFindings += 1;
    }
  }

  const byArea = [...areaMap.values()].sort((a, b) => b.unaccepted - a.unaccepted || a.area.localeCompare(b.area));
  const byRule = [...ruleMap.values()].sort(
    (a, b) => b.unaccepted - a.unaccepted || b.accepted - a.accepted || a.rule.localeCompare(b.rule),
  );

  return {
    totalStories: storyResults.length,
    storiesWithFindings,
    errorStories,
    totalFindings,
    unacceptedFindings,
    acceptedFindings,
    failFindings,
    byArea,
    byRule,
    accepted: [...acceptedMap.values()],
    unmatchedExceptions,
    unknownRuleExceptions,
    exitCode: exitCodeOf(storyResults),
  };
};

/**
 * Formats the run summary as human-readable CLI text: headline with runtime,
 * table by area, table by rule, accepted findings with their reasons, and any
 * unmatched or unknown-rule exceptions.
 *
 * @param {ReturnType<typeof summarizeRun>} summary
 * @param {{ elapsedSeconds?: number | null, outDir?: string | null, widths?: number[] }} [options]
 * @returns {string}
 */
export const formatSummary = (summary, { elapsedSeconds = null, outDir = null, widths = DEFAULT_WIDTHS } = {}) => {
  const lines = [];
  const timePart = typeof elapsedSeconds === 'number' ? ` in ${elapsedSeconds.toFixed(1)}s` : '';
  lines.push(`[redline:stories] ${summary.totalStories} stories x ${widths.length} widths${timePart}`);
  lines.push(
    `[redline:stories] ${summary.unacceptedFindings} unaccepted findings across ${summary.storiesWithFindings} stories` +
      ` (${summary.failFindings} fail, ${summary.acceptedFindings} accepted` +
      (summary.errorStories ? `, ${summary.errorStories} errors` : '') +
      `)`,
  );

  if (summary.byArea.length) {
    lines.push('\nBy area:');
    const areaWidth = Math.max(12, ...summary.byArea.map((r) => r.area.length)) + 2;
    for (const row of summary.byArea) {
      lines.push(
        `  ${row.area.padEnd(areaWidth)}` +
          `${String(row.stories).padStart(5)} stories  ` +
          `${String(row.storiesWithFindings).padStart(5)} with findings  ` +
          `${String(row.unaccepted).padStart(7)} findings` +
          (row.accepted ? `  (${row.accepted} accepted)` : '') +
          (row.fail ? `  [${row.fail} fail]` : ''),
      );
    }
  }

  if (summary.byRule.length) {
    lines.push('\nBy rule:');
    const ruleWidth = Math.max(16, ...summary.byRule.map((r) => r.rule.length)) + 2;
    for (const row of summary.byRule) {
      lines.push(
        `  ${row.rule.padEnd(ruleWidth)}` +
          `${String(row.unaccepted).padStart(7)} findings  ` +
          `${String(row.stories).padStart(5)} stories` +
          (row.accepted ? `  (${row.accepted} accepted)` : '') +
          (row.fail ? `  [${row.fail} fail]` : ''),
      );
    }
  } else {
    lines.push('\nBy rule: none');
  }

  if (summary.accepted.length) {
    lines.push('\nAccepted findings:');
    for (const item of summary.accepted) {
      const target = [item.selector, item.label ? `"${item.label}"` : ''].filter(Boolean).join(' ');
      lines.push(`  ${item.storyId}  ${item.rule}  ${target}  @${item.widths.join('/')}  reason: ${item.reason}`);
    }
  }

  if (summary.unmatchedExceptions?.length) {
    lines.push('\nUnmatched exceptions:');
    for (const item of summary.unmatchedExceptions) {
      lines.push(`  ${item.storyId}  ${item.rule}  ${formatExceptionTarget(item)}  reason: ${item.reason}`);
    }
  }

  if (summary.unknownRuleExceptions?.length) {
    lines.push('\nUnknown-rule exceptions:');
    for (const item of summary.unknownRuleExceptions) {
      lines.push(`  ${item.storyId}  ${item.rule}  ${formatExceptionTarget(item)}  reason: ${item.reason}`);
    }
  }

  if (outDir) {
    lines.push(`\n[redline:stories] output written to ${outDir}`);
  }
  if (summary.exitCode === 0) {
    lines.push('[redline:stories] PASS (0 unaccepted fail-severity findings, 0 story errors)');
  } else {
    const reasons = [];
    if (summary.failFindings > 0) reasons.push(`${summary.failFindings} unaccepted fail-severity findings`);
    if (summary.errorStories > 0) reasons.push(`${summary.errorStories} story errors`);
    lines.push(`[redline:stories] FAIL (${reasons.join(', ')})`);
  }
  return lines.join('\n');
};

/**
 * Whether a story is in one part of the run. By its id, not its place in the list: two
 * Storybooks list different stories when a change adds one, and both must split alike.
 */
export function shardOf(spec) {
  const [part, total] = spec.split('/').map(Number);
  if (!(part >= 1 && part <= total)) throw new Error(`--shard must look like 1/3 (got ${spec})`);
  return ({ id }) => [...id].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) % 1_000_003, 7) % total === part - 1;
}
