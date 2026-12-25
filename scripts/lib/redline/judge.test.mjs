import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';

import { judge, summarize } from './judge.mjs';
import { RULES } from './rules/index.mjs';
import { controlHeights, cornerRadii, spacingSteps } from './tokens.mjs';

/** The spacing scale as `_scales.scss` declares it, so the tests read like the redlines. */
const STEPS = [0, 1, 2, 4, 6, 8, 10, 12, 16, 20, 24, 32, 40, 48, 64, 80];
/** The control heights as the `--control-*` roles resolve. */
const HEIGHTS = { button: [24, 32, 48], field: [32, 40] };
const RADII = cornerRadii();

let next = 0;
/** One measured element, with only what a test cares about filled in. */
const el = (props = {}) => ({
  id: `e${++next}`,
  parent: null,
  direct: true,
  selector: props.selector ?? `div.e${next}`,
  label: props.label ?? `e${next}`,
  tag: 'div',
  role: null,
  hook: null,
  box: { left: 0, top: 0, width: 100, height: 100 },
  display: 'block',
  direction: null,
  wrap: false,
  rowGap: 0,
  columnGap: 0,
  inset: [0, 0, 0, 0],
  children: 0,
  positioned: false,
  control: null,
  ...props,
});
const column = (gap, props = {}) => el({ display: 'flex', direction: 'column', rowGap: gap, children: 2, ...props });
const row = (gap, props = {}) => el({ display: 'flex', direction: 'row', columnGap: gap, children: 2, ...props });
const control = (kind, height, props = {}) =>
  el({ tag: kind === 'button' ? 'button' : 'input', control: kind, classes: kind === 'button' ? ['plus-btn'] : [], box: { left: 0, top: 0, width: 80, height }, ...props });

const run = (elements, only) =>
  judge({ width: 1440, height: 900, elements }, { steps: STEPS, heights: HEIGHTS, rules: only ? RULES.filter((r) => r.id === only) : RULES });

test('the spacing steps are read from the token source, not restated', () => {
  assert.deepEqual(spacingSteps(), STEPS);
});

test('the control heights resolve from the token source: buttons 24 / 32 / 48, fields 32 / 40', () => {
  assert.deepEqual(controlHeights(), HEIGHTS);
});

test('every rule has an id, a description, a severity, a source and a judge', () => {
  assert.deepEqual(RULES.map((r) => r.id), [
    'token-step',
    'group-gap',
    'control-height',
    'heading-gap',
    'section-gap',
    'card-gutter',
    'four-grid',
    'control-padding',
    'inner-gap',
    'tag-size',
    'pointer-target',
    'close-press',
    'icon-size',
    'avatar-size',
    'left-edge',
    'center-line',
    'icon-beside-text',
    'icon-in-button',
    'list-axes',
    'row-pitch',
    'table-flush',
    'popup-placement',
    'modal-fit',
    'page-fits',
    'one-primary',
    'card-in-card',
    'table-in-card',
    'shadow-floats',
    'one-raised-card',
    'one-selected',
    'z-order',
    'corner-radius',
    'type-weight',
    'sibling-weight',
    'one-h1',
    'text-contrast',
    'text-inset',
    'tabular-numbers',
    'truncation-intent',
    'repeated-facts',
    'container-spec',
  ]);
  // Only group-gap has been seen both ways; every other rule starts as a report.
  assert.deepEqual(RULES.filter((r) => r.severity !== 'report').map((r) => r.id), ['group-gap']);
  for (const rule of RULES) {
    assert.equal(typeof rule.description, 'string');
    assert.ok(rule.source);
    assert.equal(typeof rule.judge, 'function');
  }
});

test('every rule cites the repo doc that owns it, and the section it names is in that doc', () => {
  // A section is a docs block's title, or a Markdown heading.
  const headed = (doc, section) => doc.includes(`title="${section}"`) || doc.split('\n').some((line) => /^#{1,6} /.test(line) && line.replace(/^#{1,6} /, '').trim() === section);
  for (const rule of RULES) {
    const [file, ...sections] = rule.source.split(' § ');
    const doc = fs.readFileSync(new URL(`../../../${file}`, import.meta.url), 'utf8');
    for (const section of sections.join(' § ').split(' and § ').filter(Boolean)) {
      assert.ok(headed(doc, section), `${rule.id}: ${file} has no section "${section}"`);
    }
  }
});

test('a finding carries the full shape: rule, severity, selector, label, expected, measured, offset, width, source, at', () => {
  const [finding] = run([column(14)], 'token-step');
  assert.deepEqual(Object.keys(finding).sort(), ['at', 'expected', 'label', 'measured', 'offset', 'rule', 'selector', 'severity', 'source', 'width'].sort());
  assert.equal(finding.width, 1440);
  assert.equal(finding.severity, 'report');
});

// token-step

test('token-step: a gap and an inset on the scale pass', () => {
  assert.deepEqual(run([column(12, { inset: [16, 12, 16, 12] }), row(8)], 'token-step'), []);
});

test('token-step: a 14 gap is not a step, and the finding names the steps either side', () => {
  const [finding, ...rest] = run([column(14, { selector: 'div.form' })], 'token-step');
  assert.equal(rest.length, 0);
  assert.equal(finding.selector, 'div.form');
  assert.equal(finding.measured, 14);
  assert.match(finding.expected, /12 or 16/);
  assert.equal(finding.offset, 2);
});

test('token-step: an off-scale inset is named with its side', () => {
  const [finding] = run([el({ display: 'flex', inset: [7, 12, 6, 12] })], 'token-step');
  assert.match(finding.expected, /inset-top/);
  assert.equal(finding.measured, 7);
  assert.equal(finding.offset, 1);
});

test('token-step: within half a pixel of a step is on it; just past is not', () => {
  assert.deepEqual(run([column(12.5), row(7.5)], 'token-step'), []);
  assert.equal(run([column(12.6)], 'token-step').length, 1);
});

test('token-step: a box measured for another rule (a list row, a shadowed block) is not a layout box, so its inset is not judged', () => {
  assert.deepEqual(run([el({ inset: [7, 12, 6, 12] })], 'token-step'), []);
  assert.equal(run([el({ control: 'button', classes: ['plus-btn'], inset: [7, 12, 6, 12] })], 'token-step').length, 1);
});

test('token-step: a gap on a container with one child lays nothing out, so it is not judged', () => {
  assert.deepEqual(run([column(14, { children: 1 })], 'token-step'), []);
});

test('token-step: a value past the top of the scale is named as above it', () => {
  const [finding] = run([column(90)], 'token-step');
  assert.match(finding.expected, /80/);
  assert.equal(finding.offset, 10);
});

// group-gap

const groups = (outer, ...inner) => {
  const o = column(outer, { selector: 'form', children: inner.length });
  return [o, ...inner.map((g, i) => column(g, { parent: o.id, selector: `form > div.q${i}` }))];
};

test('group-gap: a gap between groups 8 or more above the gap inside passes', () => {
  assert.deepEqual(run(groups(24, 8, 12), 'group-gap'), []);
});

test('group-gap: the Sidebar, rows 2 apart in groups 16 apart, passes; there is no upper limit', () => {
  assert.deepEqual(run(groups(16, 2, 2, 2), 'group-gap'), []);
  assert.deepEqual(run(groups(80, 2, 2), 'group-gap'), []);
});

test('group-gap: equal 12 gaps inside and between groups fail', () => {
  const [finding, ...rest] = run(groups(12, 12, 12), 'group-gap');
  assert.equal(rest.length, 0, 'one finding per container, not one per group');
  assert.equal(finding.severity, 'fail');
  assert.equal(finding.selector, 'form');
  assert.equal(finding.measured, 12);
  assert.match(finding.expected, /larger than the 12 inside/);
  assert.equal(finding.offset, 0);
});

test('group-gap: a gap between groups smaller than the gap inside fails', () => {
  const [finding] = run(groups(8, 12, 4), 'group-gap');
  assert.equal(finding.severity, 'fail');
  assert.match(finding.expected, /12 inside form > div\.q0/, 'measured against the widest gap inside');
  assert.equal(finding.offset, -4);
});

test('group-gap: larger by less than 8 is reported as weak separation, not failed', () => {
  const [finding] = run(groups(16, 12, 12), 'group-gap');
  assert.equal(finding.severity, 'report');
  assert.match(finding.expected, /at least 20.*weak separation/);
  assert.equal(finding.measured, 16);
  assert.equal(finding.offset, -4);
});

test('group-gap: the edges sit half a pixel either side of equal and of 8 more', () => {
  const severities = (outer, inner) => run(groups(outer, inner, inner), 'group-gap').map((f) => f.severity);
  assert.deepEqual(severities(12.5, 12), ['fail']);
  assert.deepEqual(severities(12.6, 12), ['report']);
  assert.deepEqual(severities(19.4, 12), ['report']);
  assert.deepEqual(severities(19.5, 12), []);
});

test('group-gap: weak separation ends at 8 minus the half-pixel tolerance: 7.4 is weak, 7.6 is clear', () => {
  const severities = (margin) => run(groups(12 + margin, 12, 12), 'group-gap').map((f) => f.severity);
  assert.deepEqual(severities(7.4), ['report']);
  assert.deepEqual(severities(7.6), []);
});

test('group-gap: lists nested inside items beside other content are part of those items, not groups', () => {
  const list = column(2, { selector: 'ul.list', children: 4 });
  const tabs = (label) => column(2, { parent: list.id, direct: false, selector: 'li > ul.tabs', label });
  assert.deepEqual(run([list, tabs('Sessions'), tabs('Students')], 'group-gap'), []);
});

test('group-gap: a heading above one list is not between groups', () => {
  const group = column(2, { selector: 'div.group' });
  assert.deepEqual(run([group, column(2, { parent: group.id, selector: 'ul.list' })], 'group-gap'), []);
});

test('group-gap: a row of buttons inside a column is another axis, so it is not compared', () => {
  const form = column(12, { children: 3 });
  assert.deepEqual(run([form, row(12, { parent: form.id }), row(12, { parent: form.id })], 'group-gap'), []);
});

// control-height

test('control-height: buttons at 24, 32 and 48 and fields at 32 and 40 pass', () => {
  assert.deepEqual(
    run([control('button', 24), control('button', 32), control('button', 48), control('field', 32), control('field', 40)], 'control-height'),
    [],
  );
});

test('control-height: a 30 button and a 38 field are off the allowed heights', () => {
  const findings = run([control('button', 30, { label: 'Save' }), control('field', 38, { label: 'Name' })], 'control-height');
  assert.equal(findings.length, 2);
  const [button, field] = findings;
  assert.equal(button.label, 'Save');
  assert.equal(button.measured, 30);
  assert.match(button.expected, /24, 32 or 48/);
  assert.equal(button.offset, -2);
  assert.match(field.expected, /32 or 40/);
  assert.equal(field.offset, -2);
});

test('control-height: a 48 field is a button height, not a field height', () => {
  const [finding] = run([control('field', 48)], 'control-height');
  assert.equal(finding.offset, 8);
});

test('control-height: half a pixel off is on the height; more is not', () => {
  assert.deepEqual(run([control('button', 32.5), control('field', 39.5)], 'control-height'), []);
  assert.equal(run([control('button', 32.6)], 'control-height').length, 1);
});

test('control-height: controls on one row share a height, and the odd one out is named', () => {
  const bar = row(8, { children: 3 });
  const at = (top, height, label) => control('button', height, { parent: bar.id, label, box: { left: 0, top, width: 80, height } });
  const findings = run([bar, at(0, 32, 'Back'), at(0, 32, 'Next'), at(4, 24, 'Skip')], 'control-height');
  assert.equal(findings.length, 1);
  assert.equal(findings[0].label, 'Skip');
  assert.match(findings[0].expected, /32/);
  assert.equal(findings[0].offset, -8);
});

test('control-height: a field and a button in one row at 40 and 32 differ, and both are allowed heights', () => {
  const bar = row(8);
  const findings = run(
    [
      bar,
      control('field', 40, { parent: bar.id, label: 'Search', box: { left: 0, top: 0, width: 200, height: 40 } }),
      control('button', 32, { parent: bar.id, label: 'Go', box: { left: 210, top: 4, width: 60, height: 32 } }),
    ],
    'control-height',
  );
  assert.equal(findings.length, 1);
  assert.match(findings[0].expected, /one height per row/);
});

test('control-height: a compact button laid over a row out of flow is not part of the row', () => {
  const parent = row(0);
  const findings = run(
    [
      parent,
      control('button', 32, { parent: parent.id, label: 'Sessions', box: { left: 0, top: 0, width: 216, height: 32 } }),
      control('button', 24, { parent: parent.id, label: 'Hide', positioned: true, box: { left: 8, top: 4, width: 24, height: 24 } }),
      control('button', 24, { parent: parent.id, label: 'Close all', positioned: true, box: { left: 184, top: 4, width: 24, height: 24 } }),
    ],
    'control-height',
  );
  assert.deepEqual(findings, []);
});

test('control-height: a field inside its label stack shares the row the stack sits in', () => {
  const bar = row(12);
  const stack = column(12, { parent: bar.id });
  const findings = run(
    [
      bar,
      stack,
      control('field', 38, { parent: stack.id, label: 'Goal', box: { left: 0, top: 24, width: 200, height: 38 } }),
      control('button', 30, { parent: bar.id, label: 'Add', box: { left: 212, top: 0, width: 60, height: 30 } }),
    ],
    'control-height',
  ).filter((f) => /per row/.test(f.expected));
  assert.equal(findings.length, 1);
  assert.equal(findings[0].label, 'Add');
});

test('control-height: a wrapper holding two controls is not walked through to a row above it', () => {
  const page = row(24);
  const left = column(8, { parent: page.id });
  const right = column(8, { parent: page.id });
  const findings = run(
    [
      page,
      left,
      right,
      control('button', 32, { parent: left.id, box: { left: 0, top: 0, width: 80, height: 32 } }),
      control('button', 32, { parent: left.id, box: { left: 0, top: 40, width: 80, height: 32 } }),
      control('field', 40, { parent: right.id, box: { left: 300, top: 0, width: 200, height: 40 } }),
      control('field', 40, { parent: right.id, box: { left: 300, top: 48, width: 200, height: 40 } }),
    ],
    'control-height',
  );
  assert.deepEqual(findings, []);
});

test('control-height: controls stacked in a column are not one row', () => {
  const stack = column(8);
  const findings = run(
    [stack, control('field', 40, { parent: stack.id }), control('button', 32, { parent: stack.id, box: { left: 0, top: 48, width: 80, height: 32 } })],
    'control-height',
  );
  assert.deepEqual(findings, []);
});

// summary

test('summarize counts findings by rule and names each distinct element once across widths', () => {
  const findings = [1440, 768].flatMap((width) => judge({ width, elements: [column(14, { selector: 'div.x', label: 'x' })] }, { steps: STEPS, heights: HEIGHTS, radii: RADII }));
  const summary = summarize(findings);
  assert.deepEqual(summary.byRule, { 'token-step': 2 });
  assert.equal(summary.total, 2);
  assert.equal(summary.distinct.length, 1);
  assert.deepEqual(summary.distinct[0].widths, [1440, 768]);
});

test('summarize keeps two elements apart when they share a selector but not a label', () => {
  const findings = judge({ width: 1440, elements: [control('field', 38, { selector: 'div.plus-field', label: 'Name' }), control('field', 38, { selector: 'div.plus-field', label: 'Notes' })] }, { steps: STEPS, heights: HEIGHTS, radii: RADII });
  assert.equal(summarize(findings).distinct.length, 2);
});

test('summarize lists a width once when two like elements share a selector', () => {
  const findings = judge({ width: 1440, elements: [column(14, { selector: 'li', label: 'x' }), column(14, { selector: 'li', label: 'x' })] }, { steps: STEPS, heights: HEIGHTS, radii: RADII });
  assert.deepEqual(summarize(findings).distinct[0].widths, [1440]);
});

test('conflict notes on rules are copied onto findings and collected into summary.conflicts', () => {
  const conflictRule = {
    id: 'test-conflict',
    description: 'Rule with a doc conflict.',
    severity: 'report',
    source: 'design-system/src/styles/Radius.mdx § Overview',
    conflict: 'Docs say 6; spec says height / 4.',
    judge({ elements }) {
      return elements.map((e) => ({
        selector: e.selector,
        label: e.label,
        expected: 'radius 8',
        measured: 6,
        offset: -2,
        at: e.id,
      }));
    },
  };
  const findings = judge({ width: 1280, elements: [el({ selector: 'button.a', label: 'Save' })] }, { steps: STEPS, heights: HEIGHTS, rules: [conflictRule] });
  assert.equal(findings.length, 1);
  assert.equal(findings[0].conflict, 'Docs say 6; spec says height / 4.');

  const summary = summarize(findings);
  assert.deepEqual(summary.conflicts, { 'test-conflict': 'Docs say 6; spec says height / 4.' });
  assert.equal(summary.distinct[0].conflict, 'Docs say 6; spec says height / 4.');
});
