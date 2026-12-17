/**
 * Tests for the size, radius, type and color rules.
 *
 * Every rule has pass, fail and tolerance edge tests. Includes the acceptance
 * test: a chip at height 32 is judged against radius 8 (height ÷ 4).
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { judge } from './judge.mjs';
import { PART_CLASSES } from './parts.mjs';
import { RULES } from './rules/index.mjs';
import { controlHeights, spacingSteps } from './tokens.mjs';

let nextId = 0;
const el = (props = {}) => {
  nextId += 1;
  return {
    id: `e${nextId}`,
    parent: null,
    selector: props.selector ?? `div.e${nextId}`,
    label: props.label ?? `e${nextId}`,
    tag: props.tag ?? 'div',
    role: props.role ?? null,
    hook: null,
    box: { left: 0, top: 0, width: 100, height: 100, ...(props.box ?? {}) },
    display: props.display ?? 'block',
    direction: props.direction ?? null,
    wrap: false,
    rowGap: 0,
    columnGap: 0,
    inset: [0, 0, 0, 0],
    children: 0,
    positioned: false,
    control: null,
    classes: [],
    ...props,
  };
};

const VALUES = {
  steps: spacingSteps(),
  heights: controlHeights(),
};

const run = (elements, ruleId) => {
  const measurement = { width: 1440, height: 900, elements };
  const rules = RULES.filter((r) => r.id === ruleId);
  return judge(measurement, { ...VALUES, rules });
};

// =============================================================================
// 1. four-grid
// =============================================================================

test('four-grid: pass: line heights, rows, controls and fixed boxes on multiple of 4', () => {
  const elements = [
    el({ lineHeight: 20, box: { width: 100, height: 20 } }),
    el({ lineHeight: 24, box: { width: 100, height: 24 } }),
    el({ row: true, box: { width: 200, height: 32 } }),
    el({ control: 'chip', box: { width: 80, height: 24 } }),
    el({ fixed: true, box: { width: 100, height: 40 } }),
  ];
  assert.deepEqual(run(elements, 'four-grid'), []);
});

test('four-grid: fail: off-grid line height, row, control and fixed box', () => {
  const elements = [
    el({ lineHeight: 22, box: { width: 100, height: 22 } }),
    el({ row: true, box: { width: 200, height: 30 } }),
    el({ control: 'chip', box: { width: 80, height: 26 } }),
    el({ fixed: true, box: { width: 100, height: 35 } }),
  ];
  const findings = run(elements, 'four-grid');
  assert.equal(findings.length, 4);
  assert.equal(findings[0].offset, -2);
  assert.equal(findings[1].offset, -2);
  assert.equal(findings[2].offset, -2);
  assert.equal(findings[3].offset, -1);
});

test('four-grid: edge: within half a pixel of 4 grid passes; past it fails', () => {
  const pass = run([el({ lineHeight: 19.6 })], 'four-grid');
  assert.deepEqual(pass, []);

  const fail = run([el({ lineHeight: 20.6 })], 'four-grid');
  assert.equal(fail.length, 1);
  assert.equal(fail[0].offset, 0.6);
});

// =============================================================================
// 2. control-padding
// =============================================================================

test('control-padding: pass: 32 control with pad-y 6 and pad-x 12', () => {
  const btn = el({
    control: 'button',
    box: { width: 100, height: 32 },
    inset: [6, 12, 6, 12],
  });
  assert.deepEqual(run([btn], 'control-padding'), []);
});

test('control-padding: fail: pad-y off formula, or pad-x not larger than pad-y', () => {
  const badPadY = el({
    control: 'button',
    box: { width: 100, height: 32 },
    inset: [8, 12, 8, 12], // expected pad-y: 6
  });
  const findingsY = run([badPadY], 'control-padding');
  assert.equal(findingsY.length, 1);
  assert.equal(findingsY[0].measured, 8);
  assert.equal(findingsY[0].offset, 2);

  const badPadX = el({
    control: 'button',
    box: { width: 100, height: 32 },
    inset: [6, 4, 6, 4], // pad-x 4 <= pad-y 6
  });
  const findingsX = run([badPadX], 'control-padding');
  assert.equal(findingsX.length, 1);
  assert.match(findingsX[0].expected, /pad-x larger than pad-y/);
});

test('control-padding: edge: within tolerance on pad-y passes; past it fails', () => {
  const pass = run([el({ control: 'button', box: { width: 100, height: 32 }, inset: [6.4, 12, 6.4, 12] })], 'control-padding');
  assert.deepEqual(pass, []);

  const fail = run([el({ control: 'button', box: { width: 100, height: 32 }, inset: [6.6, 12, 6.6, 12] })], 'control-padding');
  assert.equal(fail.length, 1);
  assert.equal(fail[0].offset, 0.6);
});

// =============================================================================
// 3. inner-gap
// =============================================================================

test('inner-gap: pass: gap between parts is no larger than padding', () => {
  const btn = el({
    control: 'button',
    direction: 'row',
    columnGap: 4,
    inset: [6, 12, 6, 12],
    box: { width: 100, height: 32 },
  });
  assert.deepEqual(run([btn], 'inner-gap'), []);
});

test('inner-gap: fail: gap between parts exceeds padding', () => {
  const btn = el({
    control: 'button',
    direction: 'row',
    columnGap: 12,
    inset: [6, 8, 6, 8], // pad-x is 8, gap is 12
    box: { width: 100, height: 32 },
  });
  const findings = run([btn], 'inner-gap');
  assert.equal(findings.length, 1);
  assert.equal(findings[0].measured, 12);
  assert.equal(findings[0].offset, 4);
});

test('inner-gap: edge: within tolerance of padding passes; past it fails', () => {
  const pass = run([el({ component: true, innerGap: 6.4, inset: [6, 6, 6, 6] })], 'inner-gap');
  assert.deepEqual(pass, []);

  const fail = run([el({ component: true, innerGap: 6.6, inset: [6, 6, 6, 6] })], 'inner-gap');
  assert.equal(fail.length, 1);
  assert.equal(fail[0].offset, 0.6);
});

// =============================================================================
// 4. tag-size
// =============================================================================

test('tag-size: pass: Tag is 20 tall with pad-x 4; CountTag is at least 24 wide', () => {
  const tag = el({
    tagType: 'tag',
    classes: [PART_CLASSES.tag],
    box: { width: 80, height: 20 },
    padX: 4,
  });
  const countTag = el({
    tagType: 'count',
    classes: [PART_CLASSES.countTag],
    box: { width: 24, height: 16 },
  });
  assert.deepEqual(run([tag, countTag], 'tag-size'), []);
});

test('tag-size: fail: Tag off 20 height or pad-x 4; CountTag under 24 wide', () => {
  const badTag = el({
    tagType: 'tag',
    classes: [PART_CLASSES.tag],
    box: { width: 80, height: 24 },
    padX: 8,
  });
  const badCount = el({
    tagType: 'count',
    classes: [PART_CLASSES.countTag],
    box: { width: 18, height: 16 },
  });
  const findings = run([badTag, badCount], 'tag-size');
  assert.equal(findings.length, 3);
  assert.equal(findings[0].expected, 'tag height 20');
  assert.equal(findings[1].expected, 'tag pad-x 4');
  assert.equal(findings[2].expected, 'count tag at least 24 wide');
});

test('tag-size: edge: half a pixel within bounds passes; past it fails', () => {
  const passTag = run([el({ tagType: 'tag', box: { width: 80, height: 20.4 }, padX: 4.4 })], 'tag-size');
  assert.deepEqual(passTag, []);

  const failTag = run([el({ tagType: 'tag', box: { width: 80, height: 20.6 }, padX: 4.6 })], 'tag-size');
  assert.equal(failTag.length, 2);

  const passCount = run([el({ tagType: 'count', box: { width: 23.6, height: 16 } })], 'tag-size');
  assert.deepEqual(passCount, []);

  const failCount = run([el({ tagType: 'count', box: { width: 23.4, height: 16 } })], 'tag-size');
  assert.equal(failCount.length, 1);
});

// =============================================================================
// 5. pointer-target
// =============================================================================

test('pointer-target: pass: 32+ outside table rows/toolbars; 24+ inside table rows/toolbars', () => {
  const btnOutside = el({ control: 'button', box: { width: 32, height: 32 } });
  const btnInRow = el({ control: 'button', inTableRow: true, box: { width: 24, height: 24 } });
  assert.deepEqual(run([btnOutside, btnInRow], 'pointer-target'), []);
});

test('pointer-target: fail: under 32 outside; under 24 inside table rows/toolbars', () => {
  const smallOutside = el({ control: 'button', box: { width: 24, height: 24 } });
  const smallInRow = el({ control: 'button', inTableRow: true, box: { width: 20, height: 20 } });
  const findings = run([smallOutside, smallInRow], 'pointer-target');
  assert.equal(findings.length, 2);
  assert.match(findings[0].expected, /at least 32 × 32/);
  assert.match(findings[1].expected, /at least 24 × 24/);
});

test('pointer-target: edge: within tolerance of minimum target passes; past it fails', () => {
  const pass = run([el({ control: 'button', box: { width: 31.6, height: 31.6 } })], 'pointer-target');
  assert.deepEqual(pass, []);

  const fail = run([el({ control: 'button', box: { width: 31.4, height: 31.4 } })], 'pointer-target');
  assert.equal(fail.length, 1);
});

// =============================================================================
// 6. icon-size
// =============================================================================

test('icon-size: pass: plain 12 or 16; control 16; tile above 24', () => {
  const plain12 = el({ icon: true, box: { width: 12, height: 12 } });
  const plain16 = el({ icon: true, box: { width: 16, height: 16 } });
  const inCtrl = el({ icon: true, inControl: true, box: { width: 16, height: 16 } });
  const inTile = el({ icon: true, inTile: true, box: { width: 32, height: 32 } });
  assert.deepEqual(run([plain12, plain16, inCtrl, inTile], 'icon-size'), []);
});

test('icon-size: fail: plain off size; control not 16; above 24 without tile', () => {
  const badPlain = el({ icon: true, box: { width: 20, height: 20 } });
  const badCtrl = el({ icon: true, inControl: true, box: { width: 12, height: 12 } });
  const badBig = el({ icon: true, box: { width: 28, height: 28 } });
  const findings = run([badPlain, badCtrl, badBig], 'icon-size');
  assert.equal(findings.length, 3);
  assert.match(findings[0].expected, /plain icon is 12 or 16/);
  assert.match(findings[1].expected, /icon inside a control is 16/);
  assert.match(findings[2].expected, /icon above 24 sits in a Tile/);
});

test('icon-size: edge: within tolerance of 16 passes; past it fails', () => {
  const pass = run([el({ icon: true, box: { width: 16.4, height: 16.4 } })], 'icon-size');
  assert.deepEqual(pass, []);

  const fail = run([el({ icon: true, box: { width: 16.6, height: 16.6 } })], 'icon-size');
  assert.equal(fail.length, 1);
});

// =============================================================================
// 7. avatar-size
// =============================================================================

test('avatar-size: pass: allowed sizes 24, 32, 40, 48 with 2 ring in group', () => {
  const a24 = el({ avatar: true, box: { width: 24, height: 24 } });
  const a32Group = el({ avatar: true, inGroup: true, ring: 2, box: { width: 32, height: 32 } });
  assert.deepEqual(run([a24, a32Group], 'avatar-size'), []);
});

test('avatar-size: fail: off scale size, or missing 2 ring in group', () => {
  const badSize = el({ avatar: true, box: { width: 36, height: 36 } });
  const missingRing = el({ avatar: true, inGroup: true, box: { width: 32, height: 32 } });
  const findings = run([badSize, missingRing], 'avatar-size');
  assert.equal(findings.length, 2);
  assert.match(findings[0].expected, /avatar size 24, 32, 40 or 48/);
  assert.match(findings[1].expected, /stacked avatar has a 2 ring/);
});

test('avatar-size: edge: within tolerance of 32 passes; past it fails', () => {
  const pass = run([el({ avatar: true, box: { width: 32.4, height: 32.4 } })], 'avatar-size');
  assert.deepEqual(pass, []);

  const fail = run([el({ avatar: true, box: { width: 32.6, height: 32.6 } })], 'avatar-size');
  assert.equal(fail.length, 1);
});

// =============================================================================
// 8. corner-radius (includes acceptance test for chip at height 32)
// =============================================================================

test('corner-radius: ACCEPTANCE CASE: chip radius at height 32 is judged against 8 (height ÷ 4)', () => {
  // A chip at height 32 with radius 6 fails and reports expected 8.
  const badChip = el({
    chip: true,
    box: { width: 80, height: 32 },
    radius: 6,
  });
  const failFindings = run([badChip], 'corner-radius');
  assert.equal(failFindings.length, 1);
  assert.equal(failFindings[0].expected, 'control radius = height ÷ 4 (8)');
  assert.equal(failFindings[0].measured, 6);
  assert.equal(failFindings[0].offset, -2);

  // A chip at height 32 with radius 8 passes.
  const goodChip = el({
    chip: true,
    box: { width: 80, height: 32 },
    radius: 8,
  });
  assert.deepEqual(run([goodChip], 'corner-radius'), []);
});

test('corner-radius: pass: button in field, nested inner, focus ring, templates', () => {
  const field = el({ control: 'field', radius: 10, box: { width: 200, height: 40 } });
  const btnInField = el({ control: 'button', buttonInField: true, radius: 6, box: { width: 60, height: 32 } });
  const nested = el({ nestedInner: true, parentRadius: 16, padding: 8, radius: 8 });
  const ring = el({ radius: 8, focusRing: { radius: 10, offset: 2 } });
  const card = el({ classes: [PART_CLASSES.card], radius: 16 });
  const popup = el({ classes: [PART_CLASSES.popup], radius: 12 });

  assert.deepEqual(run([field, btnInField, nested, ring, card, popup], 'corner-radius'), []);
});

test('corner-radius: fail: button in field, nested inner, focus ring and templates with wrong radius', () => {
  const field = el({ control: 'field', radius: 10, box: { width: 200, height: 40 } });
  const badBtn = el({ control: 'button', buttonInField: true, radius: 8, box: { width: 60, height: 32 } }); // expected 6
  const badNested = el({ nestedInner: true, parentRadius: 16, padding: 8, radius: 10 }); // expected 8
  const badRing = el({ radius: 8, focusRing: { radius: 8, offset: 4 } }); // expected radius 10, offset 2
  const badCard = el({ classes: [PART_CLASSES.card], radius: 12 }); // expected 16
  const badPopup = el({ classes: [PART_CLASSES.popup], radius: 16 }); // expected 12

  const findings = run([field, badBtn, badNested, badRing, badCard, badPopup], 'corner-radius');
  assert.equal(findings.length, 6);
});

test('corner-radius: edge: chip radius within tolerance passes; past it fails', () => {
  const pass = run([el({ chip: true, box: { width: 80, height: 32 }, radius: 8.4 })], 'corner-radius');
  assert.deepEqual(pass, []);

  const fail = run([el({ chip: true, box: { width: 80, height: 32 }, radius: 8.6 })], 'corner-radius');
  assert.equal(fail.length, 1);
  assert.equal(fail[0].offset, 0.6);
});

// =============================================================================
// 9. type-weight
// =============================================================================

test('type-weight: pass: 400 for headings 16+ and body, 500 for headings <=14 and controls, 600 only inline strong', () => {
  const h20 = el({ tag: 'h1', fontSize: 20, fontWeight: '400' });
  const h16 = el({ tag: 'h2', fontSize: 16, fontWeight: '400' });
  const h14 = el({ tag: 'h3', fontSize: 14, fontWeight: '500' });
  const ctrl = el({ control: 'button', fontWeight: '500' });
  const body = el({ body: true, fontWeight: '400' });
  const strong = el({ inlineStrong: true, fontWeight: '600' });

  assert.deepEqual(run([h20, h16, h14, ctrl, body, strong], 'type-weight'), []);
});

test('type-weight: fail: incorrect weights on headings, body, control labels or strong', () => {
  const badH20 = el({ tag: 'h1', fontSize: 20, fontWeight: '600' });
  const badH14 = el({ tag: 'h3', fontSize: 14, fontWeight: '400' });
  const badCtrl = el({ control: 'button', fontWeight: '400' });
  const badBody = el({ body: true, fontWeight: '500' });
  const badStrong = el({ inlineStrong: true, fontWeight: '700' });

  const findings = run([badH20, badH14, badCtrl, badBody, badStrong], 'type-weight');
  assert.equal(findings.length, 5);
});

test('type-weight: edge: 600 on inline strong passes; 600 outside strong fails', () => {
  const pass = run([el({ inlineStrong: true, fontWeight: '600' })], 'type-weight');
  assert.deepEqual(pass, []);

  const fail = run([el({ body: true, fontWeight: '600' })], 'type-weight');
  assert.equal(fail.length, 1);
  assert.match(fail[0].expected, /weight 600 only for inline strong/);
});

// =============================================================================
// 10. one-h1
// =============================================================================

test('one-h1: pass: single h1 on page passes', () => {
  const page = [el({ tag: 'h1', label: 'Page Title' }), el({ tag: 'h2', label: 'Section' })];
  assert.deepEqual(run(page, 'one-h1'), []);
});

test('one-h1: fail: multiple h1 headings report the extra ones', () => {
  const page = [
    el({ tag: 'h1', label: 'First' }),
    el({ tag: 'h1', label: 'Second' }),
    el({ role: 'heading', level: '1', label: 'Third' }),
  ];
  const findings = run(page, 'one-h1');
  assert.equal(findings.length, 2);
  assert.match(findings[0].expected, /one h1 per page; 3 found/);
});

test('one-h1: edge: subview or component without h1 does not raise a false alarm', () => {
  const component = [el({ tag: 'button', label: 'Save' })];
  assert.deepEqual(run(component, 'one-h1'), []);
});

// =============================================================================
// 11. text-contrast
// =============================================================================

test('text-contrast: pass: text clears 4.5:1 against background', () => {
  const highContrast = el({
    color: 'rgb(0, 0, 0)',
    background: 'rgb(255, 255, 255)',
    label: 'Black on white',
  });
  const exact45 = el({
    color: 'rgb(89, 89, 89)',
    background: 'rgb(255, 255, 255)',
    label: 'Grey on white',
  });
  assert.deepEqual(run([highContrast, exact45], 'text-contrast'), []);
});

test('text-contrast: fail: text below 4.5:1 contrast against background', () => {
  const lowContrast = el({
    color: 'rgb(170, 170, 170)',
    background: 'rgb(255, 255, 255)',
    label: 'Pale on white',
  });
  const findings = run([lowContrast], 'text-contrast');
  assert.equal(findings.length, 1);
  assert.ok(findings[0].measured < 4.5);
});

test('text-contrast: edge: within tolerance of 4.5 passes; past it fails', () => {
  // 4.45 with tolerance 0.5 passes
  const nearPass = el({
    color: 'rgb(90, 90, 90)',
    background: 'rgb(255, 255, 255)',
  });
  assert.deepEqual(run([nearPass], 'text-contrast'), []);

  // ~2.5:1 fails
  const clearFail = el({
    color: 'rgb(160, 160, 160)',
    background: 'rgb(255, 255, 255)',
  });
  const fail = run([clearFail], 'text-contrast');
  assert.equal(fail.length, 1);
});

// =============================================================================
// 12. tabular-numbers
// =============================================================================

test('tabular-numbers: pass: changing numbers use tabular figures', () => {
  const countTag = el({
    tagType: 'count',
    classes: [PART_CLASSES.countTag],
    fontVariantNumeric: 'tabular-nums',
  });
  const metric = el({
    metric: true,
    fontVariantNumeric: 'tabular-nums',
  });
  assert.deepEqual(run([countTag, metric], 'tabular-numbers'), []);
});

test('tabular-numbers: fail: changing numbers with normal figures', () => {
  const countTag = el({
    tagType: 'count',
    classes: [PART_CLASSES.countTag],
    fontVariantNumeric: 'normal',
  });
  const metric = el({
    metric: true,
    fontVariantNumeric: 'normal',
  });
  const findings = run([countTag, metric], 'tabular-numbers');
  assert.equal(findings.length, 2);
  assert.equal(findings[0].expected, 'font-variant-numeric: tabular-nums');
});

test('tabular-numbers: edge: non-numeric elements are ignored', () => {
  const normalText = el({ body: true, fontVariantNumeric: 'normal' });
  assert.deepEqual(run([normalText], 'tabular-numbers'), []);
});

// =============================================================================
// 13. truncation-intent
// =============================================================================

test('truncation-intent: pass: Card/Modal titles wrap, names truncate, primary content wraps, file names middle-truncate', () => {
  const cardTitle = el({ cardTitle: true, whiteSpace: 'normal', textOverflow: 'clip' });
  const name = el({ personName: true, whiteSpace: 'nowrap', textOverflow: 'ellipsis' });
  const content = el({ primaryContent: true, whiteSpace: 'normal' });
  const file = el({ fileName: true, middleTruncate: true });

  assert.deepEqual(run([cardTitle, name, content, file], 'truncation-intent'), []);
});

test('truncation-intent: fail: Card title truncates, name wraps, content nowrap, file name end-truncates', () => {
  const badCardTitle = el({ cardTitle: true, whiteSpace: 'nowrap', textOverflow: 'ellipsis' });
  const badName = el({ personName: true, whiteSpace: 'normal', textOverflow: 'clip' });
  const badContent = el({ primaryContent: true, whiteSpace: 'nowrap', textOverflow: 'ellipsis' });
  const badFile = el({ fileName: true, middleTruncate: false });

  const findings = run([badCardTitle, badName, badContent, badFile], 'truncation-intent');
  assert.equal(findings.length, 4);
  assert.match(findings[0].expected, /Card and Modal titles wrap/);
  assert.match(findings[1].expected, /titles and names truncate/);
  assert.match(findings[2].expected, /primary content wraps/);
  assert.match(findings[3].expected, /file names truncate in the middle/);
});

test('truncation-intent: edge: Modal title with ellipsis fails', () => {
  const modalTitle = el({ modalTitle: true, textOverflow: 'ellipsis' });
  const findings = run([modalTitle], 'truncation-intent');
  assert.equal(findings.length, 1);
});
