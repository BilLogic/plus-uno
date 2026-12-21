import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  SIDEBAR_CLOSED_SPEC,
  SIDEBAR_INNER_SPEC,
  SIDEBAR_SPEC,
} from '../../../design-system/src/components/navigation/Sidebar/Sidebar.redline.mjs';
import { judge, judgeWithPasses } from './judge.mjs';
import { overlayOf } from './overlay.mjs';
import containerSpecRule from './rules/container-spec.mjs';
import { CONTAINER_SPECS } from './container-specs.mjs';

const SPECS = [SIDEBAR_SPEC, SIDEBAR_INNER_SPEC, SIDEBAR_CLOSED_SPEC];

/**
 * Creates a measured element fixture with defaults for container-spec tests.
 *
 * @param {object} props Partial measured element fields.
 * @returns {object} Normalized measured element.
 */
const makeEl = (props) => ({
  parent: null,
  direct: true,
  selector: props.selector ?? `div.${props.id}`,
  label: props.label ?? props.id,
  tag: 'div',
  role: null,
  hook: null,
  box: { left: 0, top: 0, width: 100, height: 32 },
  display: 'flex',
  direction: null,
  wrap: false,
  rowGap: 0,
  columnGap: 0,
  inset: [0, 0, 0, 0],
  children: 0,
  positioned: false,
  control: null,
  radius: 0,
  ...props,
});

/**
 * Runs only the container-spec rule against a synthetic measurement.
 *
 * @param {object[]} elements Measured elements.
 * @param {object[]} [containerSpecs] Specs to apply.
 * @param {number} [width] Viewport width.
 * @returns {object[]} Findings from the container-spec rule.
 */
const runSpec = (elements, containerSpecs = SPECS, width = 1440) =>
  judge({ width, height: 900, elements }, { rules: [containerSpecRule], containerSpecs });

/**
 * Runs judgeWithPasses for only the container-spec rule.
 *
 * @param {object[]} elements Measured elements.
 * @param {object[]} [containerSpecs] Specs to apply.
 * @param {number} [width] Viewport width.
 * @returns {{ findings: object[], passes: object[] }} Findings and passes.
 */
const runSpecWithPasses = (elements, containerSpecs = SPECS, width = 1440) =>
  judgeWithPasses({ width, height: 900, elements }, { rules: [containerSpecRule], containerSpecs });

/**
 * Builds a clean outer Sidebar fixture positioned at `(originX, originY)` that
 * satisfies every Sidebar spec number: pad 12, rows x 12..228, height 32,
 * radius 8, row gap 2, group gap 20, first row 12 below logo row, icon center
 * x 32, label x 48, trailing center x 208, titles/mark/icon-slot x 20.
 *
 * @param {{ originX?: number, originY?: number, overrides?: Record<string, object> }} [options] Fixture positioning and per-id overrides.
 * @returns {object[]} Measured elements for an outer Sidebar.
 */
const buildOuterSidebar = ({ originX = 40, originY = 0, overrides = {} } = {}) => {
  const apply = (id, base) => {
    const patch = overrides[id];
    if (!patch) return makeEl({ id, ...base });
    const box = patch.box ? { ...base.box, ...patch.box } : base.box;
    return makeEl({ id, ...base, ...patch, box });
  };

  // Logo row: y 24..60 (height 36). First row starts at y 72 (12 below logo row).
  const root = apply('sb', {
    selector: 'div.plus-container-sidebar',
    label: 'Sidebar',
    hook: 'data-redline=sidebar',
    box: { left: originX, top: originY, width: 240, height: 760 },
    inset: [12, 12, 12, 12],
  });
  const logoRow = apply('logo-row', {
    parent: 'sb',
    selector: 'div.plus-container-sidebar__logo-row',
    label: 'Logo row',
    hook: 'data-redline=sidebar.logo-row',
    box: { left: originX + 12, top: originY + 24, width: 216, height: 36 },
  });
  const mark = apply('mark', {
    parent: 'logo-row',
    selector: 'span.plus-logo',
    label: 'PLUS',
    hook: 'data-redline=sidebar.mark',
    box: { left: originX + 20, top: originY + 30, width: 64, height: 24 },
  });
  const toggle = apply('toggle', {
    parent: 'logo-row',
    selector: 'button.plus-container-sidebar__toggle',
    label: 'Close sidebar',
    hook: 'data-redline=sidebar.toggle',
    control: 'button', classes: ['plus-btn'],
    box: { left: originX + 192, top: originY + 26, width: 32, height: 32 },
  });

  // Group 1 (untitled): Home (y 72..104) + 2 + Slack (y 106..138) -> height 66
  const group1 = apply('group-1', {
    parent: 'sb',
    selector: 'div.plus-container-sidebar__group',
    label: 'Home group',
    hook: 'data-redline=sidebar.group',
    box: { left: originX + 12, top: originY + 72, width: 216, height: 66 },
  });
  const rowHome = apply('row-home', {
    parent: 'group-1',
    selector: 'button.plus-container-sidebar__row',
    label: 'Home',
    hook: 'data-redline=sidebar.row',
    control: 'button', classes: ['plus-btn'],
    radius: 8,
    box: { left: originX + 12, top: originY + 72, width: 216, height: 32 },
  });
  const slotHome = apply('slot-home', {
    parent: 'row-home',
    selector: 'span.plus-container-sidebar__slot',
    label: 'Home icon',
    hook: 'data-redline=sidebar.icon-slot',
    box: { left: originX + 20, top: originY + 76, width: 24, height: 24 },
  });
  const labelHome = apply('label-home', {
    parent: 'row-home',
    selector: 'span.plus-container-sidebar__label',
    label: 'Home',
    hook: 'data-redline=sidebar.label',
    box: { left: originX + 48, top: originY + 78, width: 120, height: 20 },
  });

  const rowSlack = apply('row-slack', {
    parent: 'group-1',
    selector: 'a.plus-container-sidebar__row',
    label: 'Slack',
    hook: 'data-redline=sidebar.row',
    radius: 8,
    box: { left: originX + 12, top: originY + 106, width: 216, height: 32 },
  });
  const slotSlack = apply('slot-slack', {
    parent: 'row-slack',
    selector: 'span.plus-container-sidebar__slot',
    label: 'Slack icon',
    hook: 'data-redline=sidebar.icon-slot',
    box: { left: originX + 20, top: originY + 110, width: 24, height: 24 },
  });
  const labelSlack = apply('label-slack', {
    parent: 'row-slack',
    selector: 'span.plus-container-sidebar__label',
    label: 'Slack',
    hook: 'data-redline=sidebar.label',
    box: { left: originX + 48, top: originY + 112, width: 120, height: 20 },
  });
  const endSlack = apply('end-slack', {
    parent: 'row-slack',
    selector: 'span.plus-container-sidebar__end',
    label: 'Slack external',
    hook: 'data-redline=sidebar.trailing',
    box: { left: originX + 196, top: originY + 110, width: 24, height: 24 },
  });

  // Group 2 (Training): 20 below group 1 -> y 158..224 (title y 158..190, Lessons y 192..224)
  const group2 = apply('group-2', {
    parent: 'sb',
    selector: 'div.plus-container-sidebar__group',
    label: 'Training group',
    hook: 'data-redline=sidebar.group',
    box: { left: originX + 12, top: originY + 158, width: 216, height: 66 },
  });
  const titleTraining = apply('title-training', {
    parent: 'group-2',
    selector: 'button.plus-container-sidebar__title',
    label: 'Training',
    hook: 'data-redline=sidebar.title',
    control: 'button', classes: ['plus-btn'],
    radius: 8,
    box: { left: originX + 12, top: originY + 158, width: 216, height: 32 },
  });
  const titleTextTraining = apply('title-text-training', {
    parent: 'title-training',
    selector: 'span.plus-container-sidebar__title-text',
    label: 'Training',
    hook: 'data-redline=sidebar.title-text',
    box: { left: originX + 20, top: originY + 166, width: 68, height: 16 },
  });
  const rowLessons = apply('row-lessons', {
    parent: 'group-2',
    selector: 'button.plus-container-sidebar__row',
    label: 'Lessons',
    hook: 'data-redline=sidebar.row',
    control: 'button', classes: ['plus-btn'],
    radius: 8,
    box: { left: originX + 12, top: originY + 192, width: 216, height: 32 },
  });
  const slotLessons = apply('slot-lessons', {
    parent: 'row-lessons',
    selector: 'span.plus-container-sidebar__slot',
    label: 'Lessons icon',
    hook: 'data-redline=sidebar.icon-slot',
    box: { left: originX + 20, top: originY + 196, width: 24, height: 24 },
  });
  const labelLessons = apply('label-lessons', {
    parent: 'row-lessons',
    selector: 'span.plus-container-sidebar__label',
    label: 'Lessons',
    hook: 'data-redline=sidebar.label',
    box: { left: originX + 48, top: originY + 198, width: 120, height: 20 },
  });
  const endLessons = apply('end-lessons', {
    parent: 'row-lessons',
    selector: 'span.plus-container-sidebar__end',
    label: '2 assigned lessons left',
    hook: 'data-redline=sidebar.trailing',
    box: { left: originX + 196, top: originY + 196, width: 24, height: 24 },
  });

  // Account row parts
  const avatar = apply('account-avatar', {
    parent: 'sb',
    selector: 'span.plus-avatar',
    label: 'MK',
    hook: 'data-redline=sidebar.account-avatar',
    box: { left: originX + 20, top: originY + 720, width: 24, height: 24 },
  });
  const accountName = apply('account-name', {
    parent: 'sb',
    selector: 'span.plus-sidebar-account__name',
    label: 'Maya K.',
    hook: 'data-redline=sidebar.account-name',
    // Avatar sits at left 20..44; fixed 8 px gap puts the account name at x 52.
    box: { left: originX + 52, top: originY + 722, width: 80, height: 20 },
  });
  const bell = apply('account-bell', {
    parent: 'sb',
    selector: 'button.plus-sidebar-account__bell',
    label: 'Inbox',
    hook: 'data-redline=sidebar.bell',
    control: 'button', classes: ['plus-btn'],
    box: { left: originX + 192, top: originY + 716, width: 32, height: 32 },
  });

  return [
    root,
    logoRow,
    mark,
    toggle,
    group1,
    rowHome,
    slotHome,
    labelHome,
    rowSlack,
    slotSlack,
    labelSlack,
    endSlack,
    group2,
    titleTraining,
    titleTextTraining,
    rowLessons,
    slotLessons,
    labelLessons,
    endLessons,
    avatar,
    accountName,
    bell,
  ];
};

/**
 * Builds a clean inner Sidebar fixture with Back (32 tall, 12 below logo row),
 * step rows (indent 20, 32 tall, 2 apart), and child rows (indent 36, 28 tall,
 * 2 apart).
 *
 * @param {{ originX?: number, overrides?: Record<string, object> }} [options] Fixture positioning and overrides.
 * @returns {object[]} Measured elements for an inner Sidebar.
 */
const buildInnerSidebar = ({ originX = 0, overrides = {} } = {}) => {
  const apply = (id, base) => {
    const patch = overrides[id];
    if (!patch) return makeEl({ id, ...base });
    const box = patch.box ? { ...base.box, ...patch.box } : base.box;
    return makeEl({ id, ...base, ...patch, box });
  };

  return [
    apply('sb', {
      selector: 'div.plus-container-sidebar',
      label: 'Sidebar',
      hook: 'data-redline=sidebar',
      box: { left: originX, top: 0, width: 240, height: 520 },
      inset: [12, 12, 12, 12],
    }),
    apply('logo-row', {
      parent: 'sb',
      selector: 'div.plus-container-sidebar__logo-row',
      label: 'Logo row',
      hook: 'data-redline=sidebar.logo-row',
      box: { left: originX + 12, top: 24, width: 216, height: 36 },
    }),
    apply('mark', {
      parent: 'logo-row',
      selector: 'span.plus-logo',
      label: 'PLUS',
      hook: 'data-redline=sidebar.mark',
      box: { left: originX + 20, top: 30, width: 64, height: 24 },
    }),
    apply('toggle', {
      parent: 'logo-row',
      selector: 'button.plus-container-sidebar__toggle',
      label: 'Close sidebar',
      hook: 'data-redline=sidebar.toggle',
      control: 'button', classes: ['plus-btn'],
      box: { left: originX + 192, top: 26, width: 32, height: 32 },
    }),
    apply('inner', {
      parent: 'sb',
      selector: 'div.plus-container-sidebar__inner',
      label: 'Inner',
      hook: 'data-redline=sidebar.inner',
      box: { left: originX + 12, top: 72, width: 216, height: 200 },
    }),
    apply('back', {
      parent: 'inner',
      selector: 'button.plus-container-sidebar__back',
      label: 'Sessions',
      hook: 'data-redline=sidebar.inner.back',
      control: 'button', classes: ['plus-btn'],
      radius: 8,
      box: { left: originX + 12, top: 72, width: 216, height: 32 },
    }),
    apply('back-icon', {
      parent: 'back',
      selector: 'i.plus-icon',
      label: 'Back arrow',
      hook: 'data-redline=sidebar.inner.back-icon',
      box: { left: originX + 24, top: 80, width: 16, height: 16 },
    }),
    apply('step-1', {
      parent: 'inner',
      selector: 'button.plus-container-sidebar__row',
      label: 'Prep',
      hook: 'data-redline=sidebar.inner.step-row',
      control: 'button', classes: ['plus-btn'],
      radius: 8,
      box: { left: originX + 12, top: 106, width: 216, height: 32 },
    }),
    apply('step-1-label', {
      parent: 'step-1',
      selector: 'span.plus-container-sidebar__label',
      label: 'Prep',
      hook: 'data-redline=sidebar.inner.step-label',
      box: { left: originX + 20, top: 112, width: 140, height: 20 },
    }),
    apply('child-1', {
      parent: 'inner',
      selector: 'button.plus-container-sidebar__row',
      label: 'Notes',
      hook: 'data-redline=sidebar.inner.child-row',
      control: 'button', classes: ['plus-btn'],
      radius: 8,
      box: { left: originX + 12, top: 140, width: 216, height: 28 },
    }),
    apply('child-1-label', {
      parent: 'child-1',
      selector: 'span.plus-container-sidebar__label',
      label: 'Notes',
      hook: 'data-redline=sidebar.inner.child-label',
      box: { left: originX + 36, top: 144, width: 140, height: 20 },
    }),
    apply('step-2', {
      parent: 'inner',
      selector: 'button.plus-container-sidebar__row',
      label: 'Session',
      hook: 'data-redline=sidebar.inner.step-row',
      control: 'button', classes: ['plus-btn'],
      radius: 8,
      box: { left: originX + 12, top: 170, width: 216, height: 32 },
    }),
    apply('step-2-label', {
      parent: 'step-2',
      selector: 'span.plus-container-sidebar__label',
      label: 'Session',
      hook: 'data-redline=sidebar.inner.step-label',
      box: { left: originX + 20, top: 176, width: 140, height: 20 },
    }),
  ];
};

/**
 * Builds a clean Closed Sidebar fixture: toggle centered x 32, breadcrumb from
 * x 56, content edge x 24.
 *
 * @param {{ originX?: number, overrides?: Record<string, object> }} [options] Fixture positioning and overrides.
 * @returns {object[]} Measured elements for a closed Sidebar frame.
 */
const buildClosedSidebar = ({ originX = 0, overrides = {} } = {}) => {
  const apply = (id, base) => {
    const patch = overrides[id];
    if (!patch) return makeEl({ id, ...base });
    const box = patch.box ? { ...base.box, ...patch.box } : base.box;
    return makeEl({ id, ...base, ...patch, box });
  };

  return [
    apply('frame', {
      selector: 'div.plus-frame',
      label: 'Frame',
      hook: 'data-redline=sidebar.closed',
      box: { left: originX, top: 0, width: 1280, height: 760 },
    }),
    apply('closed-toggle', {
      parent: 'frame',
      selector: 'button.plus-frame__toggle',
      label: 'Open sidebar',
      hook: 'data-redline=sidebar.closed.toggle',
      control: 'button', classes: ['plus-btn'],
      box: { left: originX + 16, top: 26, width: 32, height: 32 },
    }),
    apply('closed-breadcrumb', {
      parent: 'frame',
      selector: 'nav.plus-breadcrumb',
      label: 'breadcrumb',
      hook: 'data-redline=sidebar.closed.breadcrumb',
      box: { left: originX + 56, top: 32, width: 160, height: 20 },
    }),
    apply('closed-content', {
      parent: 'frame',
      selector: 'main.plus-frame__content',
      label: 'Main content',
      hook: 'data-redline=sidebar.closed.content',
      box: { left: originX + 24, top: 76, width: 1232, height: 660 },
    }),
  ];
};

test('CONTAINER_SPECS registers the Sidebar outer, inner, and closed specs', () => {
  assert.ok(CONTAINER_SPECS.some((s) => s.id === 'sidebar'));
  assert.ok(CONTAINER_SPECS.some((s) => s.id === 'sidebar-inner'));
  assert.ok(CONTAINER_SPECS.some((s) => s.id === 'sidebar-closed'));
  assert.equal(containerSpecRule.source, 'scripts/lib/redline/container-specs.mjs');
});

test('container-spec: clean outer Sidebar fixture reports zero findings', () => {
  const findings = runSpec(buildOuterSidebar());
  assert.deepEqual(findings, []);
});

test('container-spec: one part nudged 1.5 px reports exactly that part with offset 1.5', () => {
  const elements = buildOuterSidebar({
    originX: 40,
    overrides: {
      'label-slack': { box: { left: 40 + 49.5 } },
    },
  });
  const findings = runSpec(elements);
  assert.equal(findings.length, 1);
  const [finding] = findings;
  assert.equal(finding.rule, 'container-spec');
  assert.equal(finding.severity, 'report');
  assert.equal(finding.selector, 'span.plus-container-sidebar__label');
  assert.equal(finding.label, 'Slack');
  assert.equal(finding.measured, 49.5);
  assert.equal(finding.offset, 1.5);
  assert.equal(finding.width, 1440);
  assert.match(finding.expected, /48/);
  assert.ok(finding.source);
  assert.equal(finding.at, 'label-slack');
});

test('container-spec: trailing part nudged 1.5 px reports offset 1.5 on trailing center x 208', () => {
  const elements = buildOuterSidebar({
    originX: 0,
    overrides: {
      'end-lessons': { box: { left: 197.5 } }, // center 197.5 + 12 = 209.5 (+1.5 from 208)
    },
  });
  const findings = runSpec(elements);
  assert.equal(findings.length, 1);
  assert.equal(findings[0].label, '2 assigned lessons left');
  assert.equal(findings[0].measured, 209.5);
  assert.equal(findings[0].offset, 1.5);
});

test('container-spec: tolerance is 0.5 px (0.5 passes, 0.6 reports)', () => {
  const atLimit = buildOuterSidebar({
    originX: 0,
    overrides: {
      'label-home': { box: { left: 48.5 } },
      'end-slack': { box: { left: 195.5 } }, // center 207.5 (-0.5)
    },
  });
  assert.deepEqual(runSpec(atLimit), []);

  const pastLimit = buildOuterSidebar({
    originX: 0,
    overrides: {
      'label-home': { box: { left: 48.6 } },
    },
  });
  const findings = runSpec(pastLimit);
  assert.equal(findings.length, 1);
  assert.equal(findings[0].offset, 0.6);
});

test('container-spec: pad 12, row bounds x 12..228, height 32, and radius 8 are checked', () => {
  const elements = buildOuterSidebar({
    originX: 0,
    overrides: {
      sb: { inset: [12, 12, 12, 16] },
      'row-home': { box: { left: 14, width: 212, height: 34 }, radius: 6 },
    },
  });
  const findings = runSpec(elements);
  const byExpected = (re) => findings.find((f) => re.test(f.expected));
  assert.equal(byExpected(/pad-left 12/i)?.offset, 4);
  assert.equal(byExpected(/sidebar\.row left 12/i)?.offset, 2);
  assert.equal(byExpected(/sidebar\.row right 228/i)?.offset, -2);
  assert.equal(byExpected(/sidebar\.row height 32/i)?.offset, 2);
  assert.equal(byExpected(/sidebar\.row radius 8/i)?.offset, -2);
});

test('container-spec: row gap 2, group gap 20, and first row 12 below logo row are checked', () => {
  // Shift first row to y 76 (+4 below logo row -> 16 instead of 12),
  // second row to y 112 (gap 4 instead of 2), group 2 to y 156 (group gap 12 instead of 20).
  const elements = buildOuterSidebar({
    originX: 0,
    overrides: {
      'group-1': { box: { top: 76, height: 68 } }, // bottom 144
      'row-home': { box: { top: 76 } }, // bottom 108 (16 below logo-row bottom 60)
      'row-slack': { box: { top: 112 } }, // gap 4 below row-home
      'group-2': { box: { top: 156, height: 66 } }, // gap 12 below group-1
      'title-training': { box: { top: 156 } },
      'row-lessons': { box: { top: 190 } },
    },
  });
  const findings = runSpec(elements);
  const firstRow = findings.find((f) => /first-row|below/i.test(f.expected));
  const rowGap = findings.find((f) => /row-gap/i.test(f.expected));
  const groupGap = findings.find((f) => /group-gap/i.test(f.expected));

  assert.equal(firstRow?.measured, 16);
  assert.equal(firstRow?.offset, 4);
  assert.equal(rowGap?.measured, 4);
  assert.equal(rowGap?.offset, 2);
  assert.equal(groupGap?.measured, 12);
  assert.equal(groupGap?.offset, -8);
});

test('container-spec: titles and mark are checked on x 20; nudged icon slot reports once on center x 32', () => {
  const elements = buildOuterSidebar({
    originX: 0,
    overrides: {
      'title-text-training': { box: { left: 22 } },
      mark: { box: { left: 18 } },
      'slot-home': { box: { left: 21.5 } }, // center 33.5 (+1.5 from 32)
    },
  });
  const findings = runSpec(elements);
  assert.equal(findings.find((f) => f.at === 'title-text-training')?.offset, 2);
  assert.equal(findings.find((f) => f.at === 'mark')?.offset, -2);
  const slotFindings = findings.filter((f) => f.at === 'slot-home');
  assert.equal(slotFindings.length, 1);
  assert.equal(slotFindings[0].measured, 33.5);
  assert.equal(slotFindings[0].offset, 1.5);
});

test('container-spec: account avatar to account name fixed gap is 8 px (8 passes; 4 and 12 report)', () => {
  // Clean fixture places avatar at 20..44 and account name at 52 (gap = 8).
  assert.deepEqual(runSpec(buildOuterSidebar({ originX: 0 })), []);

  const tooClose = buildOuterSidebar({
    originX: 0,
    overrides: {
      'account-name': { box: { left: 48 } }, // gap = 4 (-4 from 8)
    },
  });
  const closeFindings = runSpec(tooClose);
  assert.equal(closeFindings.length, 1);
  assert.equal(closeFindings[0].at, 'account-name');
  assert.equal(closeFindings[0].measured, 4);
  assert.equal(closeFindings[0].offset, -4);
  assert.match(closeFindings[0].expected, /account-avatar-name-gap.*8/);

  const tooFar = buildOuterSidebar({
    originX: 0,
    overrides: {
      'account-name': { box: { left: 56 } }, // gap = 12 (+4 from 8)
    },
  });
  const farFindings = runSpec(tooFar);
  assert.equal(farFindings.length, 1);
  assert.equal(farFindings[0].at, 'account-name');
  assert.equal(farFindings[0].measured, 12);
  assert.equal(farFindings[0].offset, 4);
});

test('container-spec: missing required part is reported; optional child rows may be omitted', () => {
  // Removing a required hook from the outer Sidebar reports a container-spec finding.
  const withoutMark = buildOuterSidebar().filter((el) => el.id !== 'mark');
  const markFindings = runSpec(withoutMark);
  assert.equal(markFindings.length, 1);
  assert.equal(markFindings[0].rule, 'container-spec');
  assert.equal(markFindings[0].measured, 'missing');
  assert.equal(markFindings[0].offset, null);
  assert.match(markFindings[0].expected, /sidebar\.mark/);

  // Removing a required hook from the closed Sidebar reports it; the breadcrumb and content are optional (Frame renders them only when given).
  const withoutToggle = buildClosedSidebar().filter((el) => el.id !== 'closed-toggle');
  const toggleFindings = runSpec(withoutToggle);
  assert.equal(toggleFindings.length, 1);
  assert.equal(toggleFindings[0].rule, 'container-spec');
  assert.equal(toggleFindings[0].measured, 'missing');
  assert.match(toggleFindings[0].expected, /sidebar\.closed\.toggle/);
  assert.deepEqual(runSpec(buildClosedSidebar().filter((el) => el.id !== 'closed-breadcrumb')), []);
  assert.deepEqual(runSpec(buildClosedSidebar().filter((el) => el.id !== 'closed-content')), []);

  // Inner Sidebar renders no child rows yet: omitting child-row and child-label passes.
  const innerNoChildren = buildInnerSidebar().filter(
    (el) => el.id !== 'child-1' && el.id !== 'child-1-label',
  );
  // Adjust step-2 top to sit 2 px below step-1 (106 + 32 + 2 = 140) when child-1 is absent.
  const adjustedInner = innerNoChildren.map((el) =>
    el.id === 'step-2' ? { ...el, box: { ...el.box, top: 140 } } : el,
  );
  assert.deepEqual(runSpec(adjustedInner), []);

  // Removing a required inner hook (back button) reports a missing-part finding.
  const withoutBack = adjustedInner.filter((el) => el.id !== 'back');
  const backFindings = runSpec(withoutBack);
  assert.ok(backFindings.some((f) => f.rule === 'container-spec' && f.measured === 'missing' && /sidebar\.inner\.back\b/.test(f.expected)));
});

test('container-spec: element with matching class name but no data-redline hook is ignored', () => {
  // Off-grid element carrying the Sidebar label class name without a data-redline hook.
  const elements = [
    ...buildOuterSidebar({ originX: 40 }),
    makeEl({
      id: 'stray-class-only',
      parent: 'row-home',
      selector: 'span.plus-container-sidebar__label',
      classes: ['plus-container-sidebar__label'],
      label: 'Unhooked label',
      hook: null,
      box: { left: 40 + 120, top: 78, width: 80, height: 20 },
    }),
  ];
  assert.deepEqual(runSpec(elements), []);

  // Standalone Sidebar-classed elements with bad geometry and no hooks produce zero findings.
  const classOnlyPage = [
    makeEl({
      id: 'sb-class',
      selector: 'div.plus-container-sidebar',
      classes: ['plus-container-sidebar'],
      label: 'Sidebar',
      hook: null,
      inset: [20, 20, 20, 20],
      box: { left: 0, top: 0, width: 240, height: 500 },
    }),
    makeEl({
      id: 'row-class',
      parent: 'sb-class',
      selector: 'button.plus-container-sidebar__row',
      classes: ['plus-container-sidebar__row'],
      label: 'Home',
      hook: null,
      radius: 2,
      box: { left: 30, top: 40, width: 180, height: 40 },
    }),
  ];
  assert.deepEqual(runSpec(classOnlyPage), []);
});

test('container-spec: clean inner Sidebar fixture passes; Back, step rows, and child rows report drift', () => {
  assert.deepEqual(runSpec(buildInnerSidebar()), []);

  const badInner = buildInnerSidebar({
    overrides: {
      back: { box: { top: 76, height: 36 } }, // 16 below logo-row (+4), height 36 (+4)
      'step-1-label': { box: { left: 24 } }, // indent 24 (+4 from 20)
      'child-1': { box: { height: 32 } }, // height 32 (+4 from 28)
      'child-1-label': { box: { left: 40 } }, // indent 40 (+4 from 36)
    },
  });
  const findings = runSpec(badInner);
  assert.ok(findings.some((f) => f.at === 'back' && /height.*32/i.test(f.expected) && f.offset === 4));
  assert.ok(findings.some((f) => f.at === 'back' && /12/.test(f.expected) && f.offset === 4));
  assert.ok(findings.some((f) => f.at === 'step-1-label' && f.offset === 4));
  assert.ok(findings.some((f) => f.at === 'child-1' && /height.*28/i.test(f.expected) && f.offset === 4));
  assert.ok(findings.some((f) => f.at === 'child-1-label' && f.offset === 4));
});

test('container-spec: clean Closed Sidebar fixture passes; toggle, breadcrumb, and content edge report drift', () => {
  assert.deepEqual(runSpec(buildClosedSidebar()), []);

  const badClosed = buildClosedSidebar({
    originX: 10,
    overrides: {
      'closed-toggle': { box: { left: 10 + 18 } }, // center 34 (+2 from 32)
      'closed-breadcrumb': { box: { left: 10 + 60 } }, // left 60 (+4 from 56)
      'closed-content': { box: { left: 10 + 28 } }, // left 28 (+4 from 24)
    },
  });
  const findings = runSpec(badClosed);
  assert.equal(findings.length, 3);
  assert.equal(findings.find((f) => f.at === 'closed-toggle')?.offset, 2);
  assert.equal(findings.find((f) => f.at === 'closed-breadcrumb')?.offset, 4);
  assert.equal(findings.find((f) => f.at === 'closed-content')?.offset, 4);
});

test('container-spec: a closed Sidebar frame wider than its content column is measured from that column', () => {
  // A 1440 frame centers a 720 content column: the column starts at 360 - 24 = 336 with its pad.
  const centered = (offsets = {}) => [
    makeEl({ id: 'frame', selector: 'div.plus-frame', hook: 'data-redline=sidebar.closed', box: { left: 0, top: 0, width: 1440, height: 760 } }),
    makeEl({ id: 'closed-toggle', parent: 'frame', hook: 'data-redline=sidebar.closed.toggle', control: 'button', classes: ['plus-btn'], box: { left: 336 + 16 + (offsets.toggle ?? 0), top: 26, width: 32, height: 32 } }),
    makeEl({ id: 'closed-breadcrumb', parent: 'frame', hook: 'data-redline=sidebar.closed.breadcrumb', box: { left: 336 + 56, top: 32, width: 160, height: 20 } }),
    makeEl({ id: 'closed-content', parent: 'frame', hook: 'data-redline=sidebar.closed.content', box: { left: 336 + 24, top: 76, width: 720, height: 660 } }),
  ];
  assert.deepEqual(runSpec(centered()), []);
  // Known bad: the toggle 4 off its column is still reported.
  const bad = runSpec(centered({ toggle: 4 }));
  assert.equal(bad.length, 1);
  assert.equal(bad[0].at, 'closed-toggle');
  assert.equal(bad[0].offset, 4);
});

test('container-spec: a closed Sidebar frame with a docked Panel is measured from its content column\'s live left edge', () => {
  // A 400 Panel docks at the right: the 720 column centers in the 1040 left of it, so it starts at 160 and its origin is 136.
  const docked = (toggleLeft) => [
    makeEl({ id: 'frame', selector: 'div.plus-frame', hook: 'data-redline=sidebar.closed', box: { left: 0, top: 0, width: 1440, height: 760 } }),
    makeEl({ id: 'closed-toggle', parent: 'frame', hook: 'data-redline=sidebar.closed.toggle', control: 'button', classes: ['plus-btn'], box: { left: toggleLeft, top: 26, width: 32, height: 32 } }),
    makeEl({ id: 'closed-content', parent: 'frame', hook: 'data-redline=sidebar.closed.content', box: { left: 160, top: 76, width: 720, height: 660 } }),
  ];
  assert.deepEqual(runSpec(docked(136 + 16)), []);
  const bad = runSpec(docked(136 + 20));
  assert.equal(bad.length, 1);
  assert.equal(bad[0].offset, 4);
});

test('container-spec overlay: draws the three column guides (32, 48, 208) and row rhythm guides on the Sidebar', () => {
  const elements = buildOuterSidebar({ originX: 40 });
  const { findings, passes } = runSpecWithPasses(elements);
  assert.equal(findings.length, 0);

  const marks = overlayOf(findings, { width: 1440, height: 900, elements }, { passes });
  const xGuides = new Set(marks.filter((m) => m.guide?.axis === 'x').map((m) => m.guide.at));
  const yGuides = marks.filter((m) => m.guide?.axis === 'y');

  assert.ok(xGuides.has(40 + 32), 'icon center column guide at originX + 32');
  assert.ok(xGuides.has(40 + 48), 'label column guide at originX + 48');
  assert.ok(xGuides.has(40 + 208), 'trailing center column guide at originX + 208');
  assert.ok(yGuides.length >= 3, 'row rhythm guides (first row offset, row gap, group gap) are emitted');
  assert.ok(yGuides.every((m) => typeof m.guide.start === 'number' && typeof m.guide.end === 'number'), 'row rhythm guides stay bounded to the Sidebar');
});

test('container-spec: stays quiet on pages with no hooked container root', () => {
  const { findings, passes } = runSpecWithPasses([
    makeEl({ id: 'plain', selector: 'div.page', label: 'Page', box: { left: 0, top: 0, width: 800, height: 600 } }),
  ]);
  assert.deepEqual(findings, []);
  assert.deepEqual(passes, []);
});

test('container-spec: two Sidebars on one page are each measured from their own root box', () => {
  const first = buildOuterSidebar({ originX: 0 });
  const second = buildOuterSidebar({ originX: 300 }).map((e) => ({
    ...e,
    id: `b-${e.id}`,
    parent: e.parent ? `b-${e.parent}` : null,
  }));
  assert.deepEqual(runSpec([...first, ...second]), []);
});
