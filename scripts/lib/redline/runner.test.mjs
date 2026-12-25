import assert from 'node:assert/strict';
import { test } from 'node:test';

import { judge } from './judge.mjs';
import { LAYER_LADDER } from './parts.mjs';
import { RULES } from './rules/index.mjs';
import {
  PROMOTED_FAIL_RULES,
  applyExceptions,
  areaOf,
  auditExceptions,
  exitCodeOf,
  formatSummary,
  normalizeExceptions,
  pickOverlayWidth,
  rulesForRunner,
  selectStories,
  summarizeRun,
} from './runner.mjs';
import { controlHeights, cornerRadii, layerSteps, modalFit, popupPlacement, spacingSteps } from './tokens.mjs';

const VALUES = {
  steps: spacingSteps(),
  heights: controlHeights(),
  layers: layerSteps(LAYER_LADDER),
  popup: popupPlacement(),
  modal: modalFit(),
  radii: cornerRadii(),
};

/**
 * Builds a minimal finding object for unit tests.
 *
 * @param {Partial<object>} [overrides]
 * @returns {object}
 */
const makeFinding = (overrides = {}) => ({
  rule: 'one-primary',
  severity: 'report',
  selector: 'div.row > button.plus-btn.plus-btn--primary',
  label: 'Save draft',
  expected: 'one enabled Primary per area',
  measured: '2 here',
  offset: 1,
  width: 1440,
  source: 'test',
  ...overrides,
});

// ---------------------------------------------------------------------------
// Story selection
// ---------------------------------------------------------------------------

test('areaOf extracts the top-level title segment and falls back cleanly', () => {
  assert.equal(areaOf('Flows/Post-session/Write a reflection'), 'Flows');
  assert.equal(areaOf('Screens/Toolkit/Reflection'), 'Screens');
  assert.equal(areaOf('Components/Containers/Card'), 'Components');
  assert.equal(areaOf('Components/Buttons/Button'), 'Components');
  assert.equal(areaOf('Standalone'), 'Standalone');
  assert.equal(areaOf(''), '(unknown)');
  assert.equal(areaOf(null), '(unknown)');
});

test('selectStories keeps only story entries and skips docs entries', () => {
  const index = {
    v: 5,
    entries: {
      'components-button--docs': {
        id: 'components-button--docs',
        title: 'Components/Buttons/Button',
        name: 'Docs',
        type: 'docs',
      },
      'components-button--overview': {
        id: 'components-button--overview',
        title: 'Components/Buttons/Button',
        name: 'Overview',
        type: 'story',
        importPath: './Button.stories.jsx',
        tags: ['test'],
      },
      'flows-onboarding--start': {
        id: 'flows-onboarding--start',
        title: 'Flows/Onboarding/Start',
        name: 'Start',
        type: 'story',
        importPath: './Start.stories.jsx',
        tags: ['test', 'dev'],
      },
      'screens-home--default': {
        id: 'screens-home--default',
        title: 'Screens/Home/Home',
        name: 'Default',
        type: 'story',
        importPath: './Home.stories.jsx',
        tags: ['test'],
      },
      'components-containers-card--default': {
        id: 'components-containers-card--default',
        title: 'Components/Containers/Card',
        name: 'Default',
        type: 'story',
        importPath: './Card.stories.jsx',
        tags: ['test'],
      },
    },
  };

  const selected = selectStories(index);
  assert.deepEqual(
    selected.map((s) => [s.id, s.area]),
    [
      ['components-button--overview', 'Components'],
      ['flows-onboarding--start', 'Flows'],
      ['screens-home--default', 'Screens'],
      ['components-containers-card--default', 'Components'],
    ],
  );
});

test('selectStories skips Foundations, Get started and the redline fixtures; a filter that names the fixtures measures them', () => {
  const entry = (id, title) => [id, { id, title, name: 'One', type: 'story' }];
  const index = {
    entries: Object.fromEntries([
      entry('foundations-color--swatches', 'Foundations/Color'),
      entry('get-started-tokens--specimen', 'Get started/Tokens'),
      entry('get-started-redline-fixtures--reflection-before-redesign', 'Get started/Redline fixtures'),
      entry('get-started-redline-fixtures-extra--one', 'Get started/Redline fixtures extra'),
      entry('components-button--one', 'Components/Button'),
    ]),
  };
  assert.deepEqual(
    selectStories(index).map((s) => s.id),
    ['components-button--one'],
  );
  assert.deepEqual(
    selectStories(index, { filter: 'redline-fixtures--' }).map((s) => s.id),
    ['get-started-redline-fixtures--reflection-before-redesign'],
  );
  assert.deepEqual(
    selectStories(index, { filter: 'get-started' }).map((s) => s.id),
    [],
  );
});

test('selectStories supports optional string or RegExp filter against id and title', () => {
  const index = {
    entries: {
      'flows-a--one': { id: 'flows-a--one', title: 'Flows/A', name: 'One', type: 'story' },
      'components-containers-card--one': { id: 'components-containers-card--one', title: 'Components/Containers/Card', name: 'One', type: 'story' },
      'components-containers-card--docs': { id: 'components-containers-card--docs', title: 'Components/Containers/Card', name: 'Docs', type: 'docs' },
    },
  };

  assert.deepEqual(selectStories(index, { filter: 'Components' }).map((s) => s.id), ['components-containers-card--one']);
  assert.deepEqual(selectStories(index, { filter: /^flows-/ }).map((s) => s.id), ['flows-a--one']);
});

// ---------------------------------------------------------------------------
// Exception matching
// ---------------------------------------------------------------------------

test('normalizeExceptions keeps valid entries and drops entries missing reason, rule, or target', () => {
  const normalized = normalizeExceptions({
    accept: [
      { rule: 'one-primary', label: 'Save draft', reason: 'Dual CTA demo.' },
      { rule: 'control-height', selector: 'button.plus-btn', widths: [768], reason: 'Compact bar.' },
      { rule: 'one-primary', label: 'No reason', reason: '   ' },
      { rule: 'one-primary', reason: 'Missing selector and label' },
      { label: 'Missing rule', reason: 'No rule id' },
      null,
    ],
  });

  assert.equal(normalized.length, 2);
  assert.deepEqual(normalized[0], {
    rule: 'one-primary',
    selector: null,
    label: 'Save draft',
    widths: null,
    reason: 'Dual CTA demo.',
  });
  assert.deepEqual(normalized[1], {
    rule: 'control-height',
    selector: 'button.plus-btn',
    label: null,
    widths: [768],
    reason: 'Compact bar.',
  });
});

test('applyExceptions matches by exact selector or label-only, and rejects tail selector matches', () => {
  const findings = [
    makeFinding({ rule: 'one-primary', label: 'Save draft', selector: 'div.row > button.plus-btn.plus-btn--primary', width: 1440 }),
    makeFinding({ rule: 'one-primary', label: 'Submit', selector: 'div.row > button.plus-btn.plus-btn--primary', width: 1440 }),
    makeFinding({ rule: 'control-height', label: 'Add', selector: 'div.form > div.row > button.plus-btn', width: 768 }),
    makeFinding({ rule: 'control-height', label: 'Add', selector: 'div.form > div.row > button.plus-btn', width: 1440 }),
  ];

  const accepted = normalizeExceptions({
    accept: [
      { rule: 'one-primary', label: 'Save draft', reason: 'Intentional secondary CTA in fixture.' },
      { rule: 'control-height', selector: 'div.form > div.row > button.plus-btn', widths: [768], reason: 'Compact height on tablet.' },
      { rule: 'control-height', selector: 'button.plus-btn', widths: [1440], reason: 'Tail selector must not match.' },
    ],
  });

  const out = applyExceptions(findings, accepted);
  assert.equal(out[0].accepted, true);
  assert.equal(out[0].acceptedReason, 'Intentional secondary CTA in fixture.');
  assert.equal(out[1].accepted, undefined);
  assert.equal(out[2].accepted, true);
  assert.equal(out[2].acceptedReason, 'Compact height on tablet.');
  assert.equal(out[3].accepted, undefined, 'tail selector and other widths stay unaccepted');
});

test('auditExceptions separates unknown-rule exceptions from valid-rule unmatched exceptions', () => {
  const findings = [
    makeFinding({ rule: 'one-primary', selector: 'div.a > button.plus-btn', label: 'Save', width: 1440 }),
  ];
  const acceptList = normalizeExceptions({
    accept: [
      { rule: 'one-primary', selector: 'div.a > button.plus-btn', label: 'Save', reason: 'Matches.' },
      { rule: 'one-primary', selector: 'button.plus-btn', reason: 'Tail selector matches nothing.' },
      { rule: 'not-a-real-rule', label: 'Save', reason: 'Typo in rule id.' },
    ],
  });

  const audited = auditExceptions(findings, acceptList);
  assert.equal(audited.unmatched.length, 1);
  assert.equal(audited.unmatched[0].selector, 'button.plus-btn');
  assert.equal(audited.unknownRule.length, 1);
  assert.equal(audited.unknownRule[0].rule, 'not-a-real-rule');
});

test('applyExceptions requires both selector and label when both are specified', () => {
  const findings = [
    makeFinding({ selector: 'div.a > button.plus-btn', label: 'Save' }),
    makeFinding({ selector: 'div.a > button.plus-btn', label: 'Cancel' }),
    makeFinding({ selector: 'div.b > button.plus-btn', label: 'Save' }),
  ];
  const accepted = normalizeExceptions({
    accept: [{ rule: 'one-primary', selector: 'div.a > button.plus-btn', label: 'Save', reason: 'Specific button.' }],
  });

  const out = applyExceptions(findings, accepted);
  assert.equal(out[0].accepted, true);
  assert.equal(out[1].accepted, undefined);
  assert.equal(out[2].accepted, undefined);
});

// ---------------------------------------------------------------------------
// Exit code and rule severity switch
// ---------------------------------------------------------------------------

test('exitCodeOf returns 1 when an unaccepted finding has severity fail or any story errored', () => {
  assert.equal(exitCodeOf([]), 0);
  assert.equal(exitCodeOf([{ id: 'a', findings: [makeFinding({ severity: 'report' })] }]), 0);
  assert.equal(
    exitCodeOf([{ id: 'a', findings: [makeFinding({ severity: 'fail', accepted: true, acceptedReason: 'Deliberate.' })] }]),
    0,
  );
  assert.equal(
    exitCodeOf([{ id: 'a', findings: [makeFinding({ severity: 'fail' })] }]),
    1,
  );
  assert.equal(
    exitCodeOf([{ id: 'a', error: 'Timed out waiting for story', findings: [] }]),
    1,
  );
});

test('only the promoted rules run at fail severity; every other runner rule is report-only', () => {
  const runnerRules = rulesForRunner(RULES);
  // An opt-in rule is left out until it is named.
  assert.deepEqual(RULES.filter((r) => r.optIn).map((r) => r.id), ['four-grid', 'left-edge']);
  assert.equal(runnerRules.length, RULES.length - 2);
  assert.equal(rulesForRunner(RULES, new Set(['left-edge'])).find((r) => r.id === 'left-edge')?.severity, 'fail');
  assert.ok([...PROMOTED_FAIL_RULES].every((id) => RULES.some((r) => r.id === id)), 'every promoted id is a rule');
  for (const r of runnerRules) assert.equal(r.severity, PROMOTED_FAIL_RULES.has(r.id) ? 'fail' : 'report', r.id);
});

test('switching one rule to fail makes the known-bad fixture fail, and switching it back passes', () => {
  // Known-bad reflection-before-redesign shape: equal 12px gaps, off-scale heights, two primary buttons.
  const fixtureMeasurement = {
    width: 1440,
    height: 900,
    elements: [
      {
        id: 'r1',
        parent: null,
        direct: false,
        selector: 'div.redline-fixture-reflection',
        label: 'Form',
        tag: 'div',
        role: null,
        hook: null,
        box: { left: 24, top: 24, width: 720, height: 300 },
        display: 'flex',
        direction: 'column',
        wrap: false,
        rowGap: 12,
        columnGap: 0,
        inset: [24, 24, 24, 24],
        children: 3,
        positioned: false,
        control: null,
        classes: [],
      },
      {
        id: 'r2',
        parent: 'r1',
        direct: true,
        selector: 'div.redline-fixture-question',
        label: 'Question 1',
        tag: 'div',
        role: null,
        hook: null,
        box: { left: 48, top: 48, width: 672, height: 80 },
        display: 'flex',
        direction: 'column',
        wrap: false,
        rowGap: 12,
        columnGap: 0,
        inset: [0, 0, 0, 0],
        children: 2,
        positioned: false,
        control: null,
        classes: [],
      },
      {
        id: 'r3',
        parent: 'r1',
        direct: true,
        selector: 'div.redline-fixture-question',
        label: 'Question 2',
        tag: 'div',
        role: null,
        hook: null,
        box: { left: 48, top: 140, width: 672, height: 80 },
        display: 'flex',
        direction: 'column',
        wrap: false,
        rowGap: 12,
        columnGap: 0,
        inset: [0, 0, 0, 0],
        children: 2,
        positioned: false,
        control: null,
        classes: [],
      },
      {
        id: 'r4',
        parent: 'r1',
        direct: true,
        selector: 'button.plus-btn.plus-btn--primary',
        label: 'Save draft',
        tag: 'button',
        role: null,
        hook: null,
        box: { left: 48, top: 232, width: 100, height: 30 },
        display: 'inline-flex',
        direction: 'row',
        wrap: false,
        rowGap: 0,
        columnGap: 0,
        inset: [6, 12, 6, 12],
        children: 0,
        positioned: false,
        control: 'button', classes: ['plus-btn'],
        classes: ['plus-btn', 'plus-btn--primary'],
        disabled: false,
      },
      {
        id: 'r5',
        parent: 'r1',
        direct: true,
        selector: 'button.plus-btn.plus-btn--primary',
        label: 'Submit reflection',
        tag: 'button',
        role: null,
        hook: null,
        box: { left: 160, top: 232, width: 140, height: 58 },
        display: 'inline-flex',
        direction: 'row',
        wrap: false,
        rowGap: 0,
        columnGap: 0,
        inset: [6, 12, 6, 12],
        children: 0,
        positioned: false,
        control: 'button', classes: ['plus-btn'],
        classes: ['plus-btn', 'plus-btn--primary'],
        disabled: false,
      },
    ],
  };

  const storyId = 'get-started-redline-fixtures--reflection-before-redesign';

  // 1. Default report-only: findings are reported, exit code is 0.
  const reportOnlyFindings = judge(fixtureMeasurement, { ...VALUES, rules: rulesForRunner(RULES) });
  assert.ok(reportOnlyFindings.some((f) => f.rule === 'one-primary'), 'known-bad fixture triggers one-primary');
  assert.ok(reportOnlyFindings.some((f) => f.rule === 'group-gap'), 'known-bad fixture triggers group-gap');
  assert.equal(exitCodeOf([{ id: storyId, findings: reportOnlyFindings }]), 0);

  // 2. Switch one rule (`one-primary`) to fail: known-bad fixture exits 1.
  const promotedFindings = judge(fixtureMeasurement, { ...VALUES, rules: rulesForRunner(RULES, ['one-primary']) });
  assert.equal(
    promotedFindings.filter((f) => f.rule === 'one-primary').every((f) => f.severity === 'fail'),
    true,
  );
  assert.equal(exitCodeOf([{ id: storyId, findings: promotedFindings }]), 1);

  // 3. Accepting those findings with a reason prevents failure even while the rule is at fail severity.
  const accepted = normalizeExceptions({
    accept: [
      { rule: 'one-primary', label: 'Save draft', reason: 'Known-bad fixture demonstration.' },
      { rule: 'one-primary', label: 'Submit reflection', reason: 'Known-bad fixture demonstration.' },
    ],
  });
  const withExceptions = applyExceptions(promotedFindings, accepted);
  assert.equal(exitCodeOf([{ id: storyId, findings: withExceptions }]), 0);

  // 4. Switch back to report-only: exits 0 again.
  const backFindings = judge(fixtureMeasurement, { ...VALUES, rules: rulesForRunner(RULES, []) });
  assert.equal(exitCodeOf([{ id: storyId, findings: backFindings }]), 0);
});

// ---------------------------------------------------------------------------
// Summary by area and by rule, overlay width selection, formatting
// ---------------------------------------------------------------------------

test('summarizeRun aggregates counts by area and by rule, keeping accepted findings separate with reasons', () => {
  const storyResults = [
    {
      id: 'flows-a--one',
      title: 'Flows/A',
      area: 'Flows',
      findings: [
        makeFinding({ rule: 'control-height', width: 1440 }),
        makeFinding({ rule: 'control-height', width: 768 }),
        makeFinding({ rule: 'one-primary', width: 1440, accepted: true, acceptedReason: 'Dual CTA demo.' }),
        makeFinding({ rule: 'one-primary', width: 768, accepted: true, acceptedReason: 'Dual CTA demo.' }),
      ],
    },
    {
      id: 'flows-b--two',
      title: 'Flows/B',
      area: 'Flows',
      findings: [],
    },
    {
      id: 'components-button--primary',
      title: 'Components/Forms/Button',
      area: 'Components',
      findings: [
        makeFinding({ rule: 'token-step', width: 1440, severity: 'fail' }),
      ],
    },
  ];

  const summary = summarizeRun(storyResults);
  assert.equal(summary.totalStories, 3);
  assert.equal(summary.storiesWithFindings, 2);
  assert.equal(summary.totalFindings, 5);
  assert.equal(summary.unacceptedFindings, 3);
  assert.equal(summary.acceptedFindings, 2);
  assert.equal(summary.failFindings, 1);
  assert.equal(summary.exitCode, 1);

  assert.deepEqual(summary.byArea, [
    { area: 'Flows', stories: 2, storiesWithFindings: 1, unaccepted: 2, accepted: 2, fail: 0 },
    { area: 'Components', stories: 1, storiesWithFindings: 1, unaccepted: 1, accepted: 0, fail: 1 },
  ]);

  assert.deepEqual(summary.byRule, [
    { rule: 'control-height', unaccepted: 2, accepted: 0, fail: 0, stories: 1 },
    { rule: 'token-step', unaccepted: 1, accepted: 0, fail: 1, stories: 1 },
    { rule: 'one-primary', unaccepted: 0, accepted: 2, fail: 0, stories: 1 },
  ]);

  assert.equal(summary.accepted.length, 1);
  assert.equal(summary.accepted[0].storyId, 'flows-a--one');
  assert.equal(summary.accepted[0].reason, 'Dual CTA demo.');
  assert.deepEqual(summary.accepted[0].widths, [1440, 768]);

  const text = formatSummary(summary, { elapsedSeconds: 12.4, outDir: 'dist/redline' });
  assert.match(text, /3 stories/);
  assert.match(text, /12\.4s/);
  assert.match(text, /By area:/);
  assert.match(text, /Flows/);
  assert.match(text, /By rule:/);
  assert.match(text, /control-height/);
  assert.match(text, /Accepted findings:/);
  assert.match(text, /Dual CTA demo\./);
});

test('summarizeRun lists unmatched and unknown-rule exceptions per story and fails on story errors', () => {
  const storyResults = [
    {
      id: 'flows-a--one',
      title: 'Flows/A',
      area: 'Flows',
      acceptedRules: normalizeExceptions({
        accept: [
          { rule: 'one-primary', label: 'Nonexistent', reason: 'Stale accept.' },
          { rule: 'made-up-rule', selector: 'div.box', reason: 'Typo rule.' },
        ],
      }),
      findings: [],
    },
    {
      id: 'flows-b--broken',
      title: 'Flows/B',
      area: 'Flows',
      error: 'waitForFunction timeout',
      findings: [],
    },
  ];

  const summary = summarizeRun(storyResults);
  assert.equal(summary.errorStories, 1);
  assert.equal(summary.exitCode, 1);
  assert.equal(summary.unmatchedExceptions.length, 1);
  assert.equal(summary.unmatchedExceptions[0].storyId, 'flows-a--one');
  assert.equal(summary.unmatchedExceptions[0].rule, 'one-primary');
  assert.equal(summary.unknownRuleExceptions.length, 1);
  assert.equal(summary.unknownRuleExceptions[0].storyId, 'flows-a--one');
  assert.equal(summary.unknownRuleExceptions[0].rule, 'made-up-rule');

  const text = formatSummary(summary);
  assert.match(text, /Unmatched exceptions:/);
  assert.match(text, /Stale accept\./);
  assert.match(text, /Unknown-rule exceptions:/);
  assert.match(text, /made-up-rule/);
  assert.match(text, /FAIL \(1 story errors\)/);
});

test('pickOverlayWidth prefers widest width with fail finding, then unaccepted finding, else widest width', () => {
  const widths = [1440, 1280, 1024, 768];
  assert.equal(
    pickOverlayWidth(
      widths,
      new Map([[1440, [makeFinding({ severity: 'report' })]], [768, [makeFinding({ severity: 'fail' })]]]),
    ),
    768,
  );
  assert.equal(
    pickOverlayWidth(widths, new Map([[1440, []], [1280, []], [1024, [makeFinding()]], [768, [makeFinding()]]])),
    1024,
  );
  assert.equal(
    pickOverlayWidth(widths, new Map([[1440, [makeFinding({ accepted: true })]], [768, [makeFinding()]]])),
    768,
  );
  assert.equal(
    pickOverlayWidth(widths, new Map([[1440, []], [1280, []], [1024, []], [768, []]])),
    1440,
  );
});

test('valuesForStory: a story marked as a gallery is judged with gallery; any other keeps the values as they are', async () => {
  const { valuesForStory } = await import('./runner.mjs');
  const values = { steps: [4, 8] };
  assert.deepEqual(valuesForStory(values, { gallery: true }), { steps: [4, 8], gallery: true });
  assert.equal(valuesForStory(values, null), values);
  assert.equal(valuesForStory(values, { gallery: 'yes' }), values, 'only true marks a gallery');
  assert.equal(valuesForStory(values, { accept: [] }), values);
});
