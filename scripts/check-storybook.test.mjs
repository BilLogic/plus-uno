/**
 * Tests for the Storybook gate's judgment.
 *
 * #191's lesson: a guard nobody has watched fail is a guard nobody knows works.
 * The browser suite itself takes ~135s and needs Playwright, so it cannot ride
 * `check:harness` — but the part that DECIDES, given a report, whether the branch
 * is red is pure and cheap, and that is what is asserted here. Every case is a
 * report the gate MUST block or MUST let through.
 *
 * The fixtures below are trimmed from a real `--reporter=json` run
 * (2026-08-26): the a11y message shape is verbatim from
 * `@storybook/addon-a11y`'s matcher, because a test against a re-typed message
 * would still pass after the addon changed the real one.
 *
 * Run: npm run test:scripts
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import {
  UNIDENTIFIED_RULE,
  classify,
  compare,
  openBaseline,
  recordFrom,
  reoptimizationFailures,
  ruleCounts,
  verdict,
  writeBaseline,
} from './check-storybook.mjs';
import { AGENT_REPORT, unnamedEntries } from '../.storybook/agent-names.js';

const ROOT = '/repo';

/** The addon-a11y matcher's real message, one violation, verbatim in shape. */
const a11yMessage = (rule) =>
  `Error: expect(received).toHaveNoViolations(expected)\n\n` +
  `Expected the HTML found at $('#root > div') to have no violations:\n\n` +
  `<div class="thing">…</div>\n\n` +
  `Received:\n\n` +
  `"Some elements must satisfy something (${rule})"\n\n` +
  `Fix any of the following:\n  Element has insufficient something\n\n` +
  `You can find more information on this issue here: \n` +
  `https://dequeuniversity.com/rules/axe/4.12/${rule}?application=axeAPI`;

/** A `play` failure, which carries no a11y marker anywhere. */
const playMessage =
  'AssertionError: expected element to be visible\n' +
  ' ❯ play design-system/src/components/Thing/Thing.stories.jsx:42:5';

const report = (files) => ({
  numTotalTests: files.reduce((n, f) => n + (f.assertionResults?.length ?? 0), 0),
  numPassedTests: files.reduce(
    (n, f) => n + (f.assertionResults ?? []).filter((t) => t.status === 'passed').length,
    0,
  ),
  numFailedTests: files.reduce(
    (n, f) => n + (f.assertionResults ?? []).filter((t) => t.status === 'failed').length,
    0,
  ),
  testResults: files,
});

const story = (name, status, failureMessages = []) => ({
  fullName: name,
  title: name,
  status,
  failureMessages,
  meta: { storyId: 'x', reports: [{ type: AGENT_REPORT, version: 1, result: { unnamed: [] }, status: 'passed' }] },
});

const file = (rel, assertionResults, extra = {}) => ({
  name: `${ROOT}/${rel}`,
  status: assertionResults.some((t) => t.status === 'failed') ? 'failed' : 'passed',
  assertionResults,
  ...extra,
});

test('a green report yields nothing to block on and nothing to baseline', () => {
  const { a11y, blocking, totals } = classify(
    report([file('a.stories.jsx', [story('Default', 'passed'), story('Loading', 'passed')])]),
    ROOT,
  );
  assert.deepEqual(a11y, {});
  assert.deepEqual(blocking, []);
  assert.equal(totals.tests, 2);
  assert.equal(totals.passed, 2);
});

test('an a11y violation is recorded by rule, not treated as a blocking failure', () => {
  const { a11y, blocking } = classify(
    report([
      file('a.stories.jsx', [story('Default', 'failed', [a11yMessage('color-contrast')])]),
    ]),
    ROOT,
  );
  assert.deepEqual(a11y, { 'a.stories.jsx::Default': ['color-contrast'] });
  assert.deepEqual(blocking, []);
});

test('several rules on one story are all recorded, sorted', () => {
  const { a11y } = classify(
    report([
      file('a.stories.jsx', [
        story('Default', 'failed', [
          `${a11yMessage('label')}\n────────\n${a11yMessage('button-name')}`,
        ]),
      ]),
    ]),
    ROOT,
  );
  assert.deepEqual(a11y['a.stories.jsx::Default'], ['button-name', 'label']);
});

test('a play failure blocks and is never recorded as an a11y violation', () => {
  const { a11y, blocking } = classify(
    report([file('a.stories.jsx', [story('Default', 'failed', [playMessage])])]),
    ROOT,
  );
  assert.deepEqual(a11y, {});
  assert.equal(blocking.length, 1);
  assert.equal(blocking[0].where, 'a.stories.jsx::Default');
});

test('a file that failed without producing assertions blocks — the #157 flake shape', () => {
  const { blocking } = classify(
    report([
      {
        name: `${ROOT}/a.stories.jsx`,
        status: 'failed',
        assertionResults: [],
        message: "Failed to load url .storybook/vitest.setup.ts",
      },
    ]),
    ROOT,
  );
  assert.equal(blocking.length, 1);
  assert.match(blocking[0].message, /vitest\.setup\.ts/);
});

test('a violation with no helpUrl is still counted, under a named placeholder', () => {
  const { a11y } = classify(
    report([
      file('a.stories.jsx', [
        story('Default', 'failed', ['Expected the HTML found at $(\'#root\') to have no violations:']),
      ]),
    ]),
    ROOT,
  );
  assert.deepEqual(a11y['a.stories.jsx::Default'], [UNIDENTIFIED_RULE]);
});

const RECORD = 'scripts/baselines/a11y-baseline.json';

/** A scratch tree holding a record whose `stories` set lists `stories` (story → rules) and whose `suite` set holds `suite`. */
function tree(stories, suite = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'a11y-'));
  if (stories !== null) {
    const entries = {};
    for (const [story, rules] of Object.entries(stories)) for (const rule of rules) entries[`${story}|${rule}`] = { count: 1 };
    const sized = Object.fromEntries(Object.entries(suite).map(([k, n]) => [k, { count: n }]));
    fs.mkdirSync(path.join(root, 'scripts/baselines'), { recursive: true });
    fs.writeFileSync(
      path.join(root, RECORD),
      `${JSON.stringify({ why: 'x', sets: { stories: { entries }, suite: { direction: 'grow-only', entries: sized } } }, null, 2)}\n`,
    );
  }
  return root;
}
const opened = (stories, suite) => {
  const root = tree(stories, suite);
  const baseline = openBaseline(root);
  fs.rmSync(root, { recursive: true, force: true });
  return baseline;
};
const ratchet = (a11y, stories) => compare(a11y, opened(stories).stories);

test('the ratchet passes when the report matches the baseline exactly', () => {
  const base = { 'a.stories.jsx::Default': ['color-contrast'] };
  const { regressions, cleared } = ratchet({ 'a.stories.jsx::Default': ['color-contrast'] }, base);
  assert.deepEqual(regressions, []);
  assert.deepEqual(cleared, []);
});

test('a NEW rule on an already-violating story is a regression', () => {
  const base = { 'a.stories.jsx::Default': ['color-contrast'] };
  const { regressions } = ratchet({ 'a.stories.jsx::Default': ['color-contrast', 'label'] }, base);
  assert.equal(regressions.length, 1);
  assert.deepEqual(regressions[0].added, ['label']);
});

test('a violation on a story that had none is a regression', () => {
  const { regressions } = ratchet({ 'b.stories.jsx::New': ['label'] }, {});
  assert.equal(regressions.length, 1);
  assert.equal(regressions[0].story, 'b.stories.jsx::New');
});

test('the ratchet does not net out — one fixed and one broken still fails', () => {
  // The reason the baseline is keyed per story rather than kept as a total.
  const base = { 'a.stories.jsx::A': ['label'], 'b.stories.jsx::B': [] };
  const { regressions, cleared } = ratchet({ 'b.stories.jsx::B': ['label'] }, base);
  assert.equal(regressions.length, 1, 'the newly broken story must be reported');
  assert.deepEqual(cleared, ['a.stories.jsx::A'], 'the fixed one is a gain, not a pass');
});

test('fewer violations than the baseline passes, and reports the gain', () => {
  const base = { 'a.stories.jsx::A': ['label'], 'b.stories.jsx::B': ['label'] };
  const { regressions, cleared } = ratchet({ 'a.stories.jsx::A': ['label'] }, base);
  assert.deepEqual(regressions, []);
  assert.deepEqual(cleared, ['b.stories.jsx::B']);
});

test('dropping a rule from a story is a pass, not a regression', () => {
  const base = { 'a.stories.jsx::A': ['label', 'button-name'] };
  const { regressions } = ratchet({ 'a.stories.jsx::A': ['label'] }, base);
  assert.deepEqual(regressions, []);
});

test('the recorded baseline round-trips through the ratchet it feeds', () => {
  const root = tree(null);
  const parsed = classify(
    report([
      file('a.stories.jsx', [story('Default', 'failed', [a11yMessage('label')])]),
      file('b.stories.jsx', [story('Default', 'failed', [a11yMessage('color-contrast')])]),
    ]),
    ROOT,
  );
  try {
    const baseline = openBaseline(root);
    writeBaseline(baseline, parsed);
    const written = JSON.parse(fs.readFileSync(path.join(root, RECORD), 'utf8'));
    assert.deepEqual(Object.keys(written.sets.stories.entries), ['a.stories.jsx::Default|label', 'b.stories.jsx::Default|color-contrast']);
    assert.equal(written.sets.suite.direction, 'grow-only', 'a record written from nothing still holds the suite as a floor');
    assert.deepEqual(written.sets.suite.entries, { storyFiles: { count: 2 }, tests: { count: 2 } });
    assert.deepEqual(compare(parsed.a11y, openBaseline(root).stories), { regressions: [], cleared: [] });
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('--update refuses to lower the suite floor, and still records the violations', () => {
  const root = tree({ 'old.stories.jsx::Default': ['label'] }, { storyFiles: 3, tests: 5 });
  const parsed = classify(
    report([
      file('a.stories.jsx', [story('Default', 'failed', [a11yMessage('label')])]),
      file('b.stories.jsx', [story('Default', 'passed')]),
    ]),
    ROOT,
  );
  try {
    const { refused } = writeBaseline(openBaseline(root), parsed);
    const written = JSON.parse(fs.readFileSync(path.join(root, RECORD), 'utf8'));
    assert.ok(refused, 'a run shorter than the floor is refused');
    assert.deepEqual(written.sets.suite.entries, { storyFiles: { count: 3 }, tests: { count: 5 } }, 'the floor stands');
    assert.deepEqual(Object.keys(written.sets.stories.entries), ['a.stories.jsx::Default|label'], 'the violations are recorded as before');
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('a refused fall names only the count that fell', (t) => {
  const root = tree({}, { storyFiles: 1, tests: 5 });
  const parsed = classify(
    report([file('a.stories.jsx', [story('Default', 'passed')]), file('b.stories.jsx', [story('Default', 'passed')])]),
    ROOT,
  );
  const said = [];
  t.mock.method(console, 'error', (text) => said.push(text));
  try {
    const { refused } = writeBaseline(openBaseline(root), parsed);
    assert.ok(refused);
    assert.match(said.join('\n'), /2 tests \(floor 5\)/);
    assert.doesNotMatch(said.join('\n'), /\d+ story files/, 'the story-file count rose, so it is not named');
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('--update raises the suite floor when the run is larger', () => {
  const root = tree({}, { storyFiles: 1, tests: 1 });
  const parsed = classify(
    report([file('a.stories.jsx', [story('Default', 'passed')]), file('b.stories.jsx', [story('Default', 'passed')])]),
    ROOT,
  );
  try {
    const { refused } = writeBaseline(openBaseline(root), parsed);
    const written = JSON.parse(fs.readFileSync(path.join(root, RECORD), 'utf8'));
    assert.ok(!refused);
    assert.deepEqual(written.sets.suite.entries, { storyFiles: { count: 2 }, tests: { count: 2 } });
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('rule counts are ordered heaviest first', () => {
  const counts = ruleCounts({ a: ['label'], b: ['label'], c: ['button-name'] });
  assert.deepEqual(Object.keys(counts), ['label', 'button-name']);
});

/* ------------------------------------------ the re-optimization flake shape */

test('a blocking failure that names the setup file is identified as the flake', () => {
  // The real message, from run 33239327882: the file blamed is a story, the
  // file named in the message is the setup file every test imports.
  const blocking = [
    {
      where: 'design-system/src/components/_internal/Table/Table.stories.jsx',
      message: 'Error: Failed to import test file /home/runner/work/plus-uno/plus-uno/.storybook/vitest.setup.ts',
    },
  ];
  assert.equal(reoptimizationFailures(blocking).length, 1);
});

test('a genuine play-function failure is not mistaken for the flake', () => {
  // Otherwise the guidance would tell someone to ignore a real break.
  const blocking = [
    { where: 'a.stories.jsx::Story', message: 'AssertionError: expected 1 to equal 2' },
    { where: 'b.stories.jsx', message: 'Failed to import test file /repo/b.stories.jsx' },
  ];
  assert.deepEqual(reoptimizationFailures(blocking), []);
});

test('the flake is reported alongside the real failures, never instead of them', () => {
  // It must stay blocking: a setup file that genuinely cannot import is a real
  // break, and nothing in the report can tell the two apart.
  const blocking = [
    { where: 'a.stories.jsx::Story', message: 'AssertionError: nope' },
    { where: 'b.stories.jsx', message: 'Failed to import test file /repo/.storybook/vitest.setup.ts' },
  ];
  assert.equal(reoptimizationFailures(blocking).length, 1);
  assert.equal(blocking.length, 2);
});

/* ------------------------------------------------------- the whole verdict */

/*
 * `verdict` is the exit code, so these are the cases the gate exists for. They
 * were unreachable while the decision sat inside `main()` beside the spawn, and
 * the zero-test hole below is what that cost: a run whose project filter matched
 * nothing printed `0 tests` and exited 0, because every other assertion the gate
 * makes is over what the report contains.
 */

/** A committed baseline, opened over the shared ratchet; `null` is no record on disk. */
const baseline = (stories, suite = {}) =>
  stories === null ? opened(null) : opened(stories, { storyFiles: Object.keys(stories).length, tests: 0, ...suite });

/** Everything the verdict would print, joined, for matching against. */
const printed = (lines, stream) =>
  lines
    .filter((l) => stream === undefined || l.stream === stream)
    .map((l) => l.text)
    .join('\n');

const decide = (rep, base, options = {}) => verdict(rep, base, { root: ROOT, ...options });

test('a run that collected no tests fails, and blames the suite rather than the stories', () => {
  const { status, lines } = decide(report([]), baseline({}, { tests: 700 }));
  assert.equal(status, 1);
  assert.match(printed(lines, 'err'), /0 tests — the suite did not run/);
  assert.match(printed(lines, 'err'), /harness failure, not a story failure/);
  assert.doesNotMatch(printed(lines, 'err'), /violation/);
});

test('zero tests fails even with no baseline to measure against', () => {
  // The hole seen during #507: the baseline itself had been measured at a moment
  // the suite was empty, so no floor derived from it could catch the next one.
  assert.equal(decide(report([]), baseline(null)).status, 1);
  assert.equal(decide(report([]), baseline({})).status, 1);
});

test('zero tests is not recorded as a baseline, even under --update', () => {
  const { status, recorded } = decide(report([]), baseline(null), { update: true });
  assert.equal(status, 1);
  assert.equal(recorded, undefined, 'a run that did not happen must not set the floors to zero');
});

test('a run with fewer tests than the baseline recorded fails, as a short file count does', () => {
  const rep = report([file('a.stories.jsx', [story('Default', 'passed')])]);
  const { status, lines } = decide(rep, baseline({ 'a.stories.jsx::Default': [] }, { tests: 700 }));
  assert.equal(status, 1);
  assert.match(printed(lines, 'err'), /ran 1 tests, but the baseline was measured at 700/);
  assert.match(printed(lines, 'err'), /A short run cannot clear a ratchet/);
  assert.match(printed(lines, 'err'), /re-record with --update in the same PR/);
});

test('a baseline with no recorded test count leaves only the zero floor', () => {
  // Baselines written before this floor existed carry `suite.storyFiles` alone;
  // an absent count must not be read as "expected zero tests", nor block.
  const rep = report([file('a.stories.jsx', [story('Default', 'passed')])]);
  assert.equal(decide(rep, opened({}, { storyFiles: 1 })).status, 0);
});

test('a green run passes and says what it compared against', () => {
  const rep = report([
    file('a.stories.jsx', [story('Default', 'passed')]),
    file('b.stories.jsx', [story('Default', 'passed')]),
  ]);
  const { status, lines } = decide(rep, baseline({}, { storyFiles: 2, tests: 2 }));
  assert.equal(status, 0);
  assert.match(printed(lines, 'out'), /✓ check:storybook/);
  assert.equal(printed(lines, 'err'), '');
});

test('a blocking failure fails the gate and is printed with its diagnostic', () => {
  const rep = report([file('a.stories.jsx', [story('Default', 'failed', [playMessage])])]);
  const { status, lines } = decide(rep, baseline({}, { storyFiles: 1, tests: 1 }));
  assert.equal(status, 1);
  assert.match(printed(lines, 'err'), /failed for a reason that is not an accessibility/);
  assert.match(printed(lines, 'err'), /a\.stories\.jsx::Default/);
  assert.match(printed(lines, 'err'), /check:storybook FAILED/);
});

test('an a11y regression fails the gate and names the new rule', () => {
  const rep = report([file('a.stories.jsx', [story('Default', 'failed', [a11yMessage('label')])])]);
  const { status, lines } = decide(rep, baseline({}, { storyFiles: 1, tests: 1 }));
  assert.equal(status, 1);
  assert.match(printed(lines, 'err'), /violate an accessibility rule they did not violate/);
  assert.match(printed(lines, 'err'), /new: label/);
});

test('a baselined violation that is gone passes, and the gain is reported', () => {
  const rep = report([file('a.stories.jsx', [story('Default', 'passed')])]);
  const base = baseline({ 'b.stories.jsx::Default': ['label'] }, { storyFiles: 1, tests: 1 });
  const { status, lines } = decide(rep, base);
  assert.equal(status, 0);
  assert.match(printed(lines, 'out'), /1 baselined story is now clean/);
  assert.match(printed(lines, 'out'), /lock the gain in/);
});

test('--update hands the record back to the caller, and still reports blocking failures', () => {
  const rep = report([
    file('a.stories.jsx', [story('Default', 'failed', [a11yMessage('label')])]),
    file('b.stories.jsx', [story('Default', 'failed', [playMessage])]),
  ]);
  const { status, lines, recorded } = decide(rep, baseline(null), { update: true });
  assert.equal(status, 1, 'the baseline covers accessibility only');
  assert.deepEqual(recordFrom(recorded), {
    stories: { 'a.stories.jsx::Default|label': 1 },
    suite: { storyFiles: 2, tests: 2 },
  });
  assert.match(printed(lines, 'err'), /NON-a11y failure\(s\) were present during --update/);
});

test('a missing baseline is a failure with the one-off remedy, not a silent pass', () => {
  const rep = report([file('a.stories.jsx', [story('Default', 'passed')])]);
  const { status, lines } = decide(rep, baseline(null));
  assert.equal(status, 1);
  assert.match(printed(lines, 'err'), /no a11y baseline at scripts\/baselines\/a11y-baseline\.json/);
});

const withAgentReport = (test, unnamed) => ({ ...test, meta: { storyId: 'x', reports: [{ type: AGENT_REPORT, version: 1, result: { unnamed }, status: unnamed.length ? 'failed' : 'passed' }] } });

test('an unnamed control an agent lists fails the run, named by story and kind, and is never baselined', () => {
  const run = report([
    file('a.stories.jsx', [withAgentReport(story('Default', 'passed'), ['tabs c3', 'card c7', 'tabs c9'])]),
    file('b.stories.jsx', [withAgentReport(story('Open', 'passed'), ['tabs c1']), withAgentReport(story('Named', 'passed'), [])]),
  ]);
  const { a11y, agent, blocking } = classify(run, ROOT);
  assert.deepEqual(agent, { 'a.stories.jsx::Default': ['card', 'tabs'], 'b.stories.jsx::Open': ['tabs'] });
  assert.deepEqual(a11y, {});
  assert.deepEqual(blocking, []);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sb-agent-'));
  try {
    const baseline = openBaseline(dir);
    writeBaseline(baseline, { a11y: {}, totals: { files: 2, tests: 3 } });
    const result = verdict(run, openBaseline(dir), { root: ROOT });
    assert.equal(result.status, 1);
    const text = result.lines.map((l) => l.text).join('\n');
    assert.match(text, /rendered agent check: 2 of 3 stories list a control an agent can't name · by kind: tabs \(2\) · card \(1\)/);
    assert.match(text, /a\.stories\.jsx::Default: card, tabs/);
    assert.match(text, /b\.stories\.jsx::Open: tabs/);
    const quiet = fs.mkdtempSync(path.join(os.tmpdir(), 'sb-agent-'));
    try {
      const named = report([file('b.stories.jsx', [withAgentReport(story('Named', 'passed'), [])])]);
      writeBaseline(openBaseline(quiet), { a11y: {}, totals: { files: 1, tests: 1 } });
      assert.equal(verdict(named, openBaseline(quiet), { root: ROOT }).status, 0, 'quiet when every control has a name');
    } finally {
      fs.rmSync(quiet, { recursive: true, force: true });
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('the rendered agent check names each unnamed entry and skips what is not a control', () => {
  const agent = { snapshot: () => [
    { ref: 'c1', component: 'tabs', label: '' },
    { ref: 'c2', component: 'button', label: 'Save' },
    { ref: 'c3', component: 'card', label: '   ' },
    { ref: 'c4', component: 'menu', offPage: true },
    { ref: 'c5', component: 'more' },
    { ref: 'c6', component: 'closed' },
    // ui-sdk lists an inert scroll area (a closed panel, the page behind full screen) as disabled: out of reach, it needs no name.
    { ref: 'c7', component: 'scroll-area', disabled: true },
    { ref: 'c8', component: 'scroll-area', disabled: false },
    { ref: 'c9', component: 'select', disabled: true },
  ] };
  assert.deepEqual(unnamedEntries(agent), ['tabs c1', 'card c3', 'scroll-area c8', 'select c9']);
});

test('a story the agent check did not run on fails the run', () => {
  assert.deepEqual(unnamedEntries(undefined), ['no-agent page']);
  const { meta, ...unchecked } = story('Default', 'passed');
  const { agent } = classify(report([file('a.stories.jsx', [unchecked, { ...unchecked, fullName: 'Broken', status: 'failed', failureMessages: ['x'] }])]), ROOT);
  assert.ok(meta);
  assert.deepEqual(agent, { 'a.stories.jsx::Default': ['no-report'] }, 'a failed story already blocks on its own');
});

/** A page of `total` controls, listed as ui-sdk does: those not hidden, 100 at a time, then how many are left. */
const longPage = (total, { names = () => false, unnamed = [] } = {}) => {
  const els = Array.from({ length: total }, (_, i) => {
    const marks = new Set();
    const el = {
      ref: `c${i}`,
      hasAttribute: (name) => marks.has(name),
      setAttribute: (name) => marks.add(name),
      removeAttribute: (name) => marks.delete(name),
      // Inside a <label>, so it names another control and is never hidden.
      closest: () => (names(i) ? {} : null),
      isHidden: () => marks.size > 0,
      contains: (other) => other === el,
    };
    return el;
  });
  const snapshot = () => {
    const shown = els.filter((el) => !el.isHidden()).map(({ ref }) => ({ ref, component: 'button', label: unnamed.includes(ref) ? '' : ref }));
    return shown.length > 100 ? [...shown.slice(0, 100), { ref: 'more', component: 'more', more: shown.length - 100 }] : shown;
  };
  return { els, agent: { snapshot }, find: (ref) => els.find((el) => el.ref === ref) };
};

test('a page of more than 100 controls is read to its end, and left as it was', () => {
  const { els, agent, find } = longPage(250, { names: (i) => i % 10 === 0, unnamed: ['c7', 'c130', 'c249'] });
  assert.deepEqual(unnamedEntries(agent, find), ['button c7', 'button c130', 'button c249']);
  assert.equal(els.some((el) => el.isHidden()), false);
});

test('a long page that cannot be read to its end fails, never passes in part', () => {
  const stuck = longPage(150, { names: () => true });
  assert.deepEqual(unnamedEntries(stuck.agent, stuck.find), ['unread 50']);
});

test('a control that shares its element with one not listed yet is left, and that one is still read', () => {
  const page = longPage(150, { unnamed: ['c140'] });
  const [first] = page.els;
  const twin = page.els[140];
  const { setAttribute, removeAttribute } = first;
  first.setAttribute = (name) => { setAttribute(name); twin.setAttribute(name); };
  first.removeAttribute = (name) => { removeAttribute(name); twin.removeAttribute(name); };
  assert.deepEqual(unnamedEntries(page.agent, page.find), ['button c140']);
  assert.equal(page.els.some((el) => el.isHidden()), false);
});

test('what a story left behind is counted, so a readable long page passes', () => {
  const page = longPage(150);
  const left = Array.from({ length: 30 }, (_, i) => ({ ref: `gone${i}`, component: 'input', offPage: true }));
  const snapshot = () => {
    const all = [...page.els.filter((el) => !el.isHidden()).map(({ ref }) => ({ ref, component: 'button', label: ref })), ...left];
    return all.length > 100 ? [...all.slice(0, 100), { ref: 'more', component: 'more', more: all.length - 100 }] : all;
  };
  assert.deepEqual(unnamedEntries({ snapshot }, page.find), []);
});

test('--update still fails on an unnamed control, which the baseline does not cover', () => {
  const rep = report([file('a.stories.jsx', [withAgentReport(story('Default', 'passed'), ['tabs c3'])])]);
  const { status, lines } = decide(rep, baseline(null), { update: true });
  assert.equal(status, 1);
  assert.match(lines.map((l) => l.text).join('\n'), /a\.stories\.jsx::Default: tabs/);
});
