import assert from 'node:assert/strict';
import { test } from 'node:test';

import { judge, judgeWithPasses } from './judge.mjs';
import { overlayOf } from './overlay.mjs';
import { LAYER_LADDER, PART_CLASSES } from './parts.mjs';
import { RULES } from './rules/index.mjs';
import { controlHeights, cornerRadii, layerSteps, modalFit, popupPlacement, spacingSteps } from './tokens.mjs';
import { stripForJson } from '../../redline.mjs';

const STEPS = spacingSteps();
const HEIGHTS = controlHeights();
const LAYERS = layerSteps(LAYER_LADDER);
const POPUP = popupPlacement();
const MODAL = modalFit();
const RADII = cornerRadii();

const VALUES = {
  steps: STEPS,
  heights: HEIGHTS,
  layers: LAYERS,
  popup: POPUP,
  modal: MODAL,
  radii: RADII,
};

let next = 0;
const el = (props = {}) => ({
  id: `t${++next}`,
  parent: null,
  direct: true,
  selector: props.selector ?? `div.t${next}`,
  label: props.label ?? `t${next}`,
  tag: 'div',
  role: null,
  hook: null,
  box: { left: 10, top: 20, width: 100, height: 100 },
  display: 'block',
  direction: null,
  wrap: false,
  rowGap: 0,
  columnGap: 0,
  inset: [0, 0, 0, 0],
  children: 0,
  positioned: false,
  control: null,
  classes: [],
  position: 'static',
  zIndex: null,
  shadow: null,
  floats: false,
  disabled: false,
  selected: false,
  align: null,
  items: null,
  nav: null,
  lead: null,
  heading: null,
  table: null,
  popup: null,
  ...props,
});

const RAISED = 'rgba(29, 27, 22, 0.07) 0px 0px 0px 1px, rgba(29, 27, 22, 0.07) 0px 8px 16px 0px';

const box = (left, top, width, height) => ({ left, top, width, height });
const part = (name, props = {}) => el({ ...props, classes: [...(props.classes ?? []), PART_CLASSES[name]] });
const column = (gap, props = {}) => el({ display: 'flex', direction: 'column', rowGap: gap, children: 2, ...props });
const control = (kind, height, props = {}) =>
  el({ tag: kind === 'button' ? 'button' : 'input', control: kind, classes: kind === 'button' ? ['plus-btn'] : [], box: box(0, 0, 80, height), ...props });
const button = (appearance, props = {}) =>
  control('button', 32, { classes: ['plus-btn', `plus-btn--${appearance}`], ...props });
const item = (left, top, width, height, props = {}) => ({
  ...box(left, top, width, height),
  selector: props.selector ?? `i${left}-${top}`,
  label: props.label ?? `item ${left},${top}`,
  stack: false,
  lines: 1,
  ...props,
});

test('every finding appears in the overlay data: one mark per finding, correct box, rule, and kind', () => {
  // A measurement that breaks multiple rules at once:
  // - token-step: column with gap 14
  // - control-height: button with height 30 (not 24/32/48)
  // - shadow-floats: non-floating box casting a shadow
  // - one-primary: two primary buttons in one area
  const col = column(14, { box: box(20, 30, 400, 300) });
  const btn1 = control('button', 30, {
    parent: col.id,
    classes: ['plus-btn--primary'],
    box: box(20, 30, 100, 30),
  });
  const btn2 = control('button', 32, {
    parent: col.id,
    classes: ['plus-btn--primary'],
    box: box(140, 30, 100, 32),
  });
  const shadowed = el({
    parent: col.id,
    shadow: RAISED,
    box: box(20, 80, 200, 50),
  });

  const measurement = {
    width: 1440,
    height: 900,
    elements: [col, btn1, btn2, shadowed],
  };

  const findings = judge(measurement, VALUES);
  assert.ok(findings.length >= 4, 'breaks multiple rules');

  const marks = overlayOf(findings, measurement);
  assert.equal(marks.length, findings.length, 'exactly one mark per finding');

  for (let i = 0; i < findings.length; i += 1) {
    const f = findings[i];
    const m = marks[i];
    assert.equal(m.rule, f.rule);
    assert.equal(m.kind, f.severity);
    assert.ok(m.box !== null, `mark for ${f.rule} has a box`);

    // Verify box corresponds to offending element or specified box
    if (typeof f.at === 'string') {
      const offending = measurement.elements.find((e) => e.id === f.at);
      assert.deepEqual(m.box, offending.box);
    } else if (typeof f.at === 'object' && f.at !== null) {
      assert.deepEqual(m.box, f.at);
    }
  }
});

test('every rule in RULES produces findings with an at that resolves to a box', () => {
  // Map of rule id to builder creating a measurement that breaks it
  const exercisedRules = new Set();

  function checkRule(ruleId, elements, measurementProps = {}) {
    exercisedRules.add(ruleId);
    const measurement = { width: 1440, height: 900, elements, ...measurementProps };
    const findings = judge(measurement, { ...VALUES, rules: RULES.filter((r) => r.id === ruleId) });
    assert.ok(findings.length > 0, `rule ${ruleId} produced at least one finding`);
    const marks = overlayOf(findings, measurement);
    assert.equal(marks.length, findings.length);
    for (const mark of marks) {
      assert.equal(mark.rule, ruleId);
      assert.ok(mark.box !== null, `rule ${ruleId} finding carried an at that resolved to a box`);
      assert.equal(typeof mark.box.left, 'number');
      assert.equal(typeof mark.box.top, 'number');
      assert.equal(typeof mark.box.width, 'number');
      assert.equal(typeof mark.box.height, 'number');
    }
  }

  // 1. token-step
  checkRule('token-step', [column(14, { box: box(0, 0, 200, 100) })]);

  // 2. group-gap
  const outerCol = column(12, { selector: 'form', children: 2, box: box(0, 0, 300, 200) });
  const inner1 = column(12, { parent: outerCol.id, selector: 'form > div.q0', box: box(0, 0, 300, 90) });
  const inner2 = column(12, { parent: outerCol.id, selector: 'form > div.q1', box: box(0, 102, 300, 90) });
  checkRule('group-gap', [outerCol, inner1, inner2]);

  // 3. control-height
  checkRule('control-height', [control('button', 30, { box: box(0, 0, 80, 30) })]);

  // 4. heading-gap
  const listEl = el({
    selector: 'ul.list',
    heading: { left: 12, top: 186, width: 216, height: 16, label: 'Section' },
    items: [item(12, 204, 216, 32), item(12, 238, 216, 32)],
    box: box(12, 204, 216, 66),
  });
  checkRule('heading-gap', [listEl]);

  // 5. card-gutter
  const grid = el({ display: 'grid', selector: 'div.cards', box: box(0, 0, 700, 200) });
  const card1 = part('card', { parent: grid.id, label: 'Card 1', box: box(0, 0, 304, 160) });
  const innerCard1 = part('cardInner', { parent: card1.id, inset: [16, 16, 16, 16], box: box(0, 0, 304, 160) });
  const card2 = part('card', { parent: grid.id, label: 'Card 2', box: box(328, 0, 304, 160) });
  const innerCard2 = part('cardInner', { parent: card2.id, inset: [16, 16, 16, 16], box: box(328, 0, 304, 160) });
  checkRule('card-gutter', [grid, card1, innerCard1, card2, innerCard2]);

  // 6. left-edge
  const nav = el({ tag: 'nav', selector: 'nav.plus-container-sidebar__nav', box: box(0, 0, 240, 400) });
  const row1 = el({ parent: nav.id, label: 'Home', lead: 20, box: box(12, 88, 216, 32), nav: { region: nav.id, depth: 1, part: 'row' } });
  const row2 = el({ parent: nav.id, label: 'Lessons', lead: 30, box: box(12, 122, 216, 32), nav: { region: nav.id, depth: 1, part: 'row' } });
  checkRule('left-edge', [nav, row1, row2]);

  // 7. center-line
  const rowContainer = el({
    display: 'flex',
    direction: 'row',
    wrap: false,
    box: box(0, 0, 400, 60),
    items: [item(16, 24, 32, 32), item(56, 33, 200, 20)],
  });
  checkRule('center-line', [rowContainer]);

  // 7b. list-axes and row-pitch: the Certified row of a To do list, 2 off the icon axis and 4 taller.
  const todoRow = (top, mark, props = {}) =>
    el({ display: 'flex', direction: 'row', listId: 'todo', axes: { mark, title: 316, trail: 905 }, items: [{ lines: 0 }, { lines: 1 }], box: box(276, top, 630, 41), ...props });
  const todo = [todoRow(0, 292), todoRow(57, 292), todoRow(114, 292), todoRow(175, 294)];
  checkRule('list-axes', todo);
  checkRule('row-pitch', todo);

  // 7c. sibling-weight: a title at 400 among titles at 500.
  const named = (item, top, weight) =>
    el({ textOnly: true, text: `Item ${item}`, fontSize: 14, fontWeight: weight, box: box(316, top, 100, 20), textContext: { itemName: item, itemGroup: 'g' }, place: {} });
  checkRule('sibling-weight', [named('a', 0, '500'), named('b', 60, '500'), named('c', 120, '500'), named('d', 180, '400')]);

  // 7d. text-inset: three tiles with text 4 from the edge.
  const dayTile = (i) =>
    el({ display: 'flex', direction: 'column', filled: true, cohort: 'g:1', padding: [6, 4, 6, 4], textInset: { left: 4, right: 4, top: 6, bottom: 6 }, items: [{ lines: 1 }], box: box(i * 70, 0, 60, 48) });
  checkRule('text-inset', [dayTile(0), dayTile(1), dayTile(2)]);

  // 7e. section-gap: a Section that starts where the Card above it ends.
  checkRule('section-gap', [
    el({ classes: ['plus-container-card'], stackId: 'n1', box: box(264, 164, 992, 78) }),
    el({ classes: ['plus-container-section'], stackId: 'n1', box: box(264, 242, 992, 370) }),
  ]);

  // 8. table-flush
  const tableEl = el({
    selector: 'table.data',
    box: box(40, 100, 960, 200),
    table: { edge: { left: 24, right: 1016 }, cells: { left: 40, right: 1000 }, overflows: false },
  });
  checkRule('table-flush', [tableEl]);

  // 9. popup-placement
  const trigger = box(40, 40, 120, 32);
  const menuEl = el({
    role: 'menu',
    box: box(40, 80, 226, 106),
    popup: { trigger, side: 'bottom', align: 'start' },
  });
  checkRule('popup-placement', [menuEl]);

  // 10. modal-fit
  const blanket = part('blanket', { box: box(0, 0, 1440, 900) });
  const modalEl = part('modal', { parent: blanket.id, box: box(460, 40, 520, 820) });
  checkRule('modal-fit', [blanket, modalEl]);

  // 11. one-primary
  const p1 = button('primary', { label: 'Save', box: box(10, 10, 80, 32) });
  const p2 = button('primary', { label: 'Submit', box: box(100, 10, 80, 32) });
  checkRule('one-primary', [p1, p2]);

  // 12. card-in-card
  const outerCard = part('card', { label: 'Outer', box: box(0, 0, 400, 300) });
  const nestedCard = part('card', { parent: outerCard.id, label: 'Nested', box: box(20, 20, 360, 260) });
  checkRule('card-in-card', [outerCard, nestedCard]);

  // 13. table-in-card
  const cardWithTable = part('card', { label: 'Card with table', box: box(0, 0, 500, 300) });
  const tableInCardEl = part('table', { parent: cardWithTable.id, label: 'Roster', box: box(20, 20, 460, 200) });
  checkRule('table-in-card', [cardWithTable, tableInCardEl]);

  // 14. shadow-floats
  const shadowedInFlow = el({ shadow: RAISED, floats: false, box: box(10, 10, 200, 100) });
  checkRule('shadow-floats', [shadowedInFlow]);

  // 15. one-raised-card
  const raised1 = part('card', { classes: [PART_CLASSES.cardRaised], label: 'First', box: box(10, 10, 200, 100) });
  const raised2 = part('card', { classes: [PART_CLASSES.cardRaised], label: 'Second', box: box(220, 10, 200, 100) });
  checkRule('one-raised-card', [raised1, raised2]);

  // 16. one-selected
  const navGroup = el({ tag: 'nav', selector: 'nav.main', box: box(0, 0, 200, 300) });
  const sel1 = el({ parent: navGroup.id, selected: true, label: 'Tab 1', box: box(10, 10, 180, 32) });
  const sel2 = el({ parent: navGroup.id, selected: true, label: 'Tab 2', box: box(10, 50, 180, 32) });
  checkRule('one-selected', [navGroup, sel1, sel2]);

  // 17. z-order
  const panel = part('panelLayer', { zIndex: 250, box: box(0, 0, 300, 600) });
  checkRule('z-order', [panel]);

  // 18. repeated-facts
  let phraseCount = 0; // each place is its own phrase: a text is never a repeat of the phrase it sits in
  const phrase = (text) => ({ phrase: text, phraseId: `${text.toLowerCase().replace(/\s+/g, '-')}-${(phraseCount += 1)}` });
  const say = (text) =>
    el({
      text,
      ...phrase(text),
      box: box(10, 10, 200, 30),
      place: { nav: false, selectedNav: false, title: false, rows: false, dialog: null, objects: [], disclosure: null },
    });
  checkRule('repeated-facts', [say('Goals'), say('Goals')]);

  // 19. four-grid
  checkRule('four-grid', [el({ lineHeight: 22, box: box(0, 0, 100, 30) })]);

  // 20. control-padding
  checkRule('control-padding', [
    el({
      control: 'button', classes: ['plus-btn'],
      box: box(0, 0, 100, 32),
      inset: [4, 12, 4, 12],
    }),
  ]);

  // 21. inner-gap
  checkRule('inner-gap', [
    el({
      control: 'button', classes: ['plus-btn'],
      direction: 'row',
      children: 2,
      columnGap: 16,
      inset: [6, 12, 6, 12],
      box: box(0, 0, 100, 32),
    }),
  ]);

  // 22. tag-size
  checkRule('tag-size', [
    el({
      tagType: 'tag',
      classes: [PART_CLASSES.tag],
      box: box(0, 0, 60, 24),
    }),
  ]);

  // 23. pointer-target
  checkRule('pointer-target', [
    el({
      control: 'button', classes: ['plus-btn'],
      box: box(0, 0, 20, 20),
    }),
  ]);

  // 24. icon-size
  checkRule('icon-size', [
    el({
      icon: true,
      classes: [PART_CLASSES.icon],
      box: box(0, 0, 20, 20),
    }),
  ]);

  // 25. avatar-size
  checkRule('avatar-size', [
    el({
      avatar: true,
      classes: [PART_CLASSES.avatar],
      box: box(0, 0, 50, 50),
    }),
  ]);

  // 26. corner-radius
  checkRule('corner-radius', [
    el({
      suggestion: true,
      box: box(0, 0, 80, 32),
      radius: 6,
    }),
  ]);

  // 27. type-weight
  checkRule('type-weight', [
    el({
      tag: 'h2',
      fontSize: 20,
      fontWeight: '600',
      box: box(0, 0, 200, 30),
    }),
  ]);

  // 28. one-h1
  checkRule('one-h1', [
    el({ tag: 'h1', box: box(0, 0, 200, 40) }),
    el({ tag: 'h1', box: box(0, 50, 200, 40) }),
  ]);

  // 29. text-contrast
  checkRule('text-contrast', [
    el({
      color: 'rgb(200, 200, 200)',
      background: 'rgb(255, 255, 255)',
      box: box(0, 0, 200, 30),
    }),
  ]);

  // 30. tabular-numbers
  checkRule('tabular-numbers', [
    el({
      tagType: 'count',
      classes: [PART_CLASSES.countTag],
      fontVariantNumeric: 'normal',
      box: box(0, 0, 30, 16),
    }),
  ]);

  // 31. truncation-intent
  checkRule('truncation-intent', [
    el({
      cardTitle: true,
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap',
      box: box(0, 0, 200, 24),
    }),
  ]);

  // 32. container-spec
  const sbRoot = el({
    hook: 'data-redline=sidebar',
    inset: [12, 12, 12, 12],
    box: box(0, 0, 240, 400),
  });
  const sbLabel = el({
    parent: sbRoot.id,
    hook: 'data-redline=sidebar.label',
    label: 'Sessions',
    box: box(50, 78, 120, 20),
  });
  checkRule('container-spec', [sbRoot, sbLabel]);

  // 33. page-fits
  checkRule('page-fits', [el({ classes: [PART_CLASSES.frameSurface], box: box(0, 0, 375, 800), pageFit: { room: 375, content: 768, widest: null, hidden: [] } })]);

  // 34. icon-beside-text
  checkRule('icon-beside-text', [el({ box: box(0, 0, 100, 20), pairs: [{ selector: 'i', label: 'Add', mark: 8.5, words: 10, box: box(0, 2, 16, 16) }] })]);

  // icon-in-button and close-press: a trash can drawn 2 px off, and a × a press reaches on three sides.
  checkRule('icon-in-button', [el({ box: box(0, 0, 32, 32), iconDrawn: { glyph: 'fa-trash', x: -2, y: 0 } })]);
  checkRule('close-press', [el({ box: box(0, 0, 16, 16), pressReach: 3 })]);

  // Confirm that every registered rule in RULES was exercised
  for (const rule of RULES) {
    assert.ok(exercisedRules.has(rule.id), `rule ${rule.id} was exercised and verified`);
  }
  assert.equal(exercisedRules.size, RULES.length, `all ${RULES.length} rules exercised`);
});

test('unresolvable at produces a mark with box: null', () => {
  const findings = [
    { rule: 'token-step', severity: 'report', selector: 'div.unknown', label: 'u', expected: 'step', measured: 14, offset: 2, at: 'nonexistent-id' },
    { rule: 'control-height', severity: 'fail', selector: 'div.null', label: 'n', expected: 'height', measured: 30, offset: 6, at: null },
  ];
  const marks = overlayOf(findings, { width: 1440, elements: [] });
  assert.equal(marks.length, 2);
  assert.equal(marks[0].box, null);
  assert.equal(marks[0].rule, 'token-step');
  assert.equal(marks[0].kind, 'report');
  assert.equal(marks[1].box, null);
  assert.equal(marks[1].rule, 'control-height');
  assert.equal(marks[1].kind, 'fail');
});

test('passes become kind: pass marks with converted box and text', () => {
  const passes = [
    { box: box(100, 200, 50, 80), text: 'column 1', guide: { axis: 'x', at: 100 } },
    { box: box(0, 0, 10, 10), text: 'anchor' },
  ];
  const marks = overlayOf([], { width: 1440, elements: [] }, { passes });
  assert.equal(marks.length, 2);
  assert.equal(marks[0].kind, 'pass');
  assert.equal(marks[0].text, 'column 1');
  assert.deepEqual(marks[0].box, box(100, 200, 50, 80));
  assert.deepEqual(marks[0].guide, { axis: 'x', at: 100 });

  assert.equal(marks[1].kind, 'pass');
  assert.equal(marks[1].text, 'anchor');
  assert.deepEqual(marks[1].box, box(0, 0, 10, 10));
});

test('text format: rule id with signed offset for numeric findings, shortened measured for non-numeric', () => {
  const findings = [
    { rule: 'control-height', severity: 'report', offset: 6, measured: 38, at: null },
    { rule: 'control-height', severity: 'report', offset: -4, measured: 28, at: null },
    { rule: 'group-gap', severity: 'fail', offset: 0, measured: 16, expected: 24, at: null },
    { rule: 'card-in-card', severity: 'report', offset: null, measured: 'inside the Card div.card "Overview"', at: null },
    { rule: 'shadow-floats', severity: 'report', offset: null, measured: 'rgba(0, 0, 0, 0.2) 0px 8px 16px', at: null },
  ];
  const marks = overlayOf(findings, { width: 1440, elements: [] });
  assert.equal(marks[0].text, 'control-height +6');
  assert.equal(marks[1].text, 'control-height -4');
  assert.equal(marks[2].text, 'group-gap 16 ≠ 24');
  assert.equal(marks[3].text, 'card-in-card inside the Card div.card');
  assert.equal(marks[4].text, 'shadow-floats rgba(0, 0, 0, 0.2) 0px 8');
});

test('offset 0 or missing shows measured and expected instead of 0', () => {
  const findings = [
    { rule: 'group-gap', severity: 'fail', offset: 0, measured: 16, expected: 24, at: null },
    { rule: 'heading-gap', severity: 'report', offset: 0, measured: 2, expected: 8, at: null },
    { rule: 'control-height', severity: 'fail', offset: null, measured: 30, expected: 32, at: null },
    { rule: 'group-gap', severity: 'report', offset: 0, measured: 12, expected: 'larger than 16', at: null },
  ];
  const marks = overlayOf(findings, { width: 1440, elements: [] });
  assert.equal(marks[0].text, 'group-gap 16 ≠ 24');
  assert.equal(marks[1].text, 'heading-gap 2 ≠ 8');
  assert.equal(marks[2].text, 'control-height 30 ≠ 32');
  assert.equal(marks[3].text, 'group-gap 12, needs > 16');
});

test('a bound in prose keeps its comparison in the tag', () => {
  const findings = [
    { rule: 'group-gap', severity: 'fail', offset: 0, measured: 12, expected: 'gap between groups larger than the 12 inside .group', at: null },
    { rule: 'group-gap', severity: 'report', offset: 0, measured: 16, expected: 'gap between groups at least 20 (8 more than the 12 inside .group); weak separation', at: null },
    { rule: 'heading-gap', severity: 'report', offset: 0, measured: 2, expected: 'heading farther from its list than the 2 between its items', at: null },
  ];
  const marks = overlayOf(findings, { width: 1440, elements: [] });
  assert.equal(marks[0].text, 'group-gap 12, needs > 12');
  assert.equal(marks[1].text, 'group-gap 16, needs ≥ 20');
  assert.equal(marks[2].text, 'heading-gap 2, needs > 2');
});

test('gap guides: gap finding with at and second produces a mark with a thin band', () => {
  const boxA = box(10, 20, 100, 30); // bottom = 50
  const boxB = box(10, 66, 100, 40); // top = 66, gap = 16
  const findings = [
    { rule: 'group-gap', severity: 'fail', offset: 0, measured: 16, expected: 24, at: boxA, second: boxB },
  ];
  const marks = overlayOf(findings, { width: 1440, elements: [] });
  assert.equal(marks.length, 1);
  assert.ok(marks[0].band, 'gap finding produces a band');
  assert.deepEqual(marks[0].band, { left: 10, top: 50, width: 100, height: 16 });
});

test('guides: emitted when finding provides guide line (left-edge and center-line)', () => {
  const findings = [
    { rule: 'left-edge', severity: 'report', offset: 4, measured: 24, at: { left: 24, top: 10, width: 100, height: 30 }, guide: { axis: 'x', at: 20 } },
    { rule: 'center-line', severity: 'report', offset: 3, measured: 35, at: { left: 10, top: 30, width: 80, height: 20 }, guide: { axis: 'y', at: 32 } },
  ];
  const marks = overlayOf(findings, { width: 1440, elements: [] });
  assert.deepEqual(marks[0].guide, { axis: 'x', at: 20 });
  assert.deepEqual(marks[1].guide, { axis: 'y', at: 32 });
});

test('--json shape: printed findings have no at or guide keys', () => {
  const findingWithInternal = {
    rule: 'token-step',
    severity: 'report',
    selector: 'div.test',
    label: 'Test',
    expected: 'step on 12 or 16',
    measured: 14,
    offset: 2,
    width: 1440,
    source: 'doc',
    at: 't1',
    guide: { axis: 'x', at: 20 },
  };

  const stripped = stripForJson(findingWithInternal);
  assert.equal('at' in stripped, false, 'stripped finding has no at key');
  assert.equal('guide' in stripped, false, 'stripped finding has no guide key');
  assert.deepEqual(Object.keys(stripped).sort(), ['expected', 'label', 'measured', 'offset', 'rule', 'selector', 'severity', 'source', 'width'].sort());

  const jsonStr = JSON.stringify([stripped]);
  const parsed = JSON.parse(jsonStr);
  assert.equal('at' in parsed[0], false);
  assert.equal('guide' in parsed[0], false);
});

test('alignment rule: a measurement with one aligned anchor and one off-line anchor gives one pass and one finding, producing one pass and one report mark', () => {
  // Navigation list with two rows: row 1 aligned at x=20, row 2 off-line at x=24 (+4)
  const navRegion = el({ tag: 'nav', selector: 'nav.side', box: box(0, 0, 240, 400) });
  const rowAligned = el({
    id: 'row1',
    parent: navRegion.id,
    selector: 'a.row1',
    lead: 20,
    box: box(12, 10, 216, 32),
    nav: { region: navRegion.id, depth: 1, part: 'row' },
  });
  const rowOff = el({
    id: 'row2',
    parent: navRegion.id,
    selector: 'a.row2',
    lead: 24,
    box: box(12, 50, 216, 32),
    nav: { region: navRegion.id, depth: 1, part: 'row' },
  });

  const measurement = { width: 1440, height: 900, elements: [navRegion, rowAligned, rowOff] };
  const { findings, passes } = judgeWithPasses(measurement, { ...VALUES, rules: RULES.filter((r) => r.id === 'left-edge') });

  assert.equal(findings.length, 1, 'one off-line anchor produces one finding');
  assert.equal(findings[0].rule, 'left-edge');
  assert.equal(findings[0].offset, 4);

  assert.equal(passes.length, 1, 'one aligned anchor produces one pass');
  assert.equal(passes[0].rule, 'left-edge');
  assert.equal(passes[0].at, 'row1');

  // Verify an anchor with a finding is never also a pass
  const passAts = new Set(passes.map((p) => p.at));
  for (const f of findings) {
    assert.equal(passAts.has(f.at), false, 'anchor with finding is never in passes');
  }

  const marks = overlayOf(findings, measurement, { passes });
  const passMarks = marks.filter((m) => m.kind === 'pass');
  const findingMarks = marks.filter((m) => m.kind === 'report' || m.kind === 'fail');

  assert.equal(passMarks.length, 1, 'overlay data has exactly one pass mark');
  assert.deepEqual(passMarks[0].box, rowAligned.box);
  assert.deepEqual(passMarks[0].guide, { axis: 'x', at: 20 });

  assert.equal(findingMarks.length, 1, 'overlay data has exactly one report/fail mark');
  assert.deepEqual(findingMarks[0].box, rowOff.box);
  assert.deepEqual(findingMarks[0].guide, { axis: 'x', at: 20 });
});

test('center-line rule: aligned and off-line items produce corresponding pass and finding marks', () => {
  // A row with 3 items: 2 on center line (y=20), 1 off-line at center y=26 (+6)
  const row = el({
    selector: 'div.row',
    direction: 'row',
    items: [
      item(10, 10, 40, 20), // center 20 (aligned)
      item(60, 10, 40, 20), // center 20 (aligned)
      item(110, 16, 40, 20), // center 26 (off-line +6)
    ],
  });

  const measurement = { width: 1440, height: 900, elements: [row] };
  const { findings, passes } = judgeWithPasses(measurement, { ...VALUES, rules: RULES.filter((r) => r.id === 'center-line') });

  assert.equal(findings.length, 1, 'off-line item produces one finding');
  assert.equal(findings[0].offset, 6);

  assert.equal(passes.length, 2, 'aligned items produce two passes');
  assert.ok(passes.every((p) => p.rule === 'center-line'));

  const marks = overlayOf(findings, measurement, { passes });
  assert.equal(marks.filter((m) => m.kind === 'pass').length, 2);
  assert.equal(marks.filter((m) => m.kind === 'report').length, 1);
});

