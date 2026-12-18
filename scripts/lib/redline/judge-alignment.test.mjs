import assert from 'node:assert/strict';
import { test } from 'node:test';

import { judge } from './judge.mjs';
import { LAYER_LADDER, PART_CLASSES } from './parts.mjs';
import { RULES } from './rules/index.mjs';
import { dropsShadow, groupBy, hasAncestor, indexById, modes } from './rules/shared.mjs';
import { layerSteps, modalFit, popupPlacement } from './tokens.mjs';

/** The values as the tokens resolve today, written out so the tests read like the redlines. */
const LAYERS = [
  { step: 'overlay', token: '--layer-navigation', value: 200, carriers: LAYER_LADDER[0].carriers, accepts: [199, 203] },
  { step: 'dialog', token: '--layer-dialog', value: 300, carriers: LAYER_LADDER[1].carriers, accepts: [] },
  { step: 'menu', token: '--layer-popup', value: 400, carriers: LAYER_LADDER[2].carriers, accepts: [] },
  { step: 'Blanket', token: '--layer-blanket', value: 500, carriers: LAYER_LADDER[3].carriers, accepts: [] },
  { step: 'Modal', token: '--layer-modal', value: 510, carriers: LAYER_LADDER[4].carriers, accepts: [] },
  { step: 'Flag', token: '--layer-flag', value: 600, carriers: LAYER_LADDER[5].carriers, accepts: [] },
  { step: 'Tooltip', token: '--layer-tooltip', value: 800, carriers: LAYER_LADDER[6].carriers, accepts: [] },
];
const POPUP = { offset: 4, screenGap: 8, minWidth: 160, maxWidth: 320 };
const MODAL = { padX: 16, padY: 64, shortPadY: 24, shortBelow: 640, bodyMin: 80 };

let next = 0;
const el = (props = {}) => ({
  id: `a${++next}`,
  parent: null,
  direct: true,
  selector: props.selector ?? `div.a${next}`,
  label: props.label ?? `a${next}`,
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
const box = (left, top, width, height) => ({ left, top, width, height });
const part = (name, props = {}) => el({ ...props, classes: [...(props.classes ?? []), PART_CLASSES[name]] });
const item = (left, top, width, height, props = {}) => ({ ...box(left, top, width, height), selector: props.selector ?? `i${left}-${top}`, label: props.label ?? `item ${left},${top}`, stack: false, lines: 1, ...props });

const run = (elements, only, measurement = {}) =>
  judge(
    { width: 1440, height: 900, elements, ...measurement },
    { steps: [0, 4, 8, 12, 16], heights: { button: [24, 32, 48], field: [32, 40] }, layers: LAYERS, popup: POPUP, modal: MODAL, rules: RULES.filter((r) => r.id === only) },
  );

test('the ladder, the Popup placement and the Modal fit are read from the token source, not restated', () => {
  assert.deepEqual(layerSteps(LAYER_LADDER), LAYERS);
  assert.deepEqual(popupPlacement(), POPUP);
  assert.deepEqual(modalFit(), MODAL);
});

// shared helpers

test('shared: hasAncestor walks every level up; groupBy keeps order and drops undefined keys; modes returns every tie', () => {
  const root = el();
  const mid = el({ parent: root.id });
  const leaf = el({ parent: mid.id });
  const index = indexById([root, mid, leaf]);
  assert.equal(hasAncestor(leaf, index, (a) => a === root), true);
  assert.equal(hasAncestor(root, index, () => true), false, 'the root has no ancestors');
  const groups = groupBy([1, 2, 3, 4, 5], (n) => (n === 5 ? undefined : n % 2));
  assert.deepEqual([...groups.entries()], [[1, [1, 3]], [0, [2, 4]]]);
  assert.deepEqual(modes([10, 10.4, 20]), [10]);
  assert.deepEqual(modes([10, 20, 30]), [10, 20, 30]);
  assert.deepEqual(modes([]), []);
});

// left-edge: navigation and lists

/** The Sidebar at x 0: rows from 12, section titles, icon slots and text-only labels on 20. */
function sidebar({ titleLead = 20, rowLead = 20, rowBox = 12 } = {}) {
  const nav = el({ tag: 'nav', selector: 'nav.plus-template-sidebar__nav' });
  const row = (top, label, lead = rowLead) =>
    el({ parent: nav.id, label, lead, selector: 'button.plus-template-sidebar__row', box: box(rowBox, top, 228 - rowBox, 32), nav: { region: nav.id, depth: 1, part: 'row' } });
  const title = (top, label) => el({ parent: nav.id, label, lead: titleLead, selector: 'button.plus-template-sidebar__title', box: box(12, top, 216, 32), nav: { region: nav.id, depth: 1, part: 'title' } });
  return [nav, row(88, 'Home'), row(122, 'Slack'), title(170, 'Training'), row(204, 'Lessons'), row(238, 'Onboarding')];
}

test('left-edge: the Sidebar passes: text and icons on x 20, row backgrounds from x 12', () => {
  assert.deepEqual(run(sidebar(), 'left-edge'), []);
});

test('left-edge: a row whose icon starts off the edge is named with its offset', () => {
  const elements = sidebar();
  elements[4].lead = 21.5;
  const [finding, ...rest] = run(elements, 'left-edge');
  assert.equal(rest.length, 0);
  assert.equal(finding.label, 'Lessons');
  assert.equal(finding.measured, 21.5);
  assert.equal(finding.offset, 1.5);
  assert.match(finding.expected, /one left edge.*\(20\).*hang outside/);
});

test('left-edge: titles aligned to the row boxes instead of the row text are the outliers', () => {
  // Rows hang their highlight from 12 with text on 20, but the title starts on the row box.
  const findings = run(sidebar({ titleLead: 12 }), 'left-edge');
  assert.equal(findings.length, 1);
  assert.equal(findings[0].label, 'Training');
  assert.equal(findings[0].offset, -8);
});

test('left-edge: half a pixel off is on the edge; just past is not', () => {
  const at = (lead) => {
    const elements = sidebar();
    elements[2].lead = lead;
    return run(elements, 'left-edge').length;
  };
  assert.equal(at(20.5), 0);
  assert.equal(at(20.6), 1);
});

test('left-edge: a nested list is a deeper level, not an indent', () => {
  const elements = sidebar();
  const nav = elements[0];
  elements.push(el({ parent: nav.id, label: 'Maya R.', lead: 48, box: box(12, 272, 216, 32), nav: { region: nav.id, depth: 2, part: 'row' } }));
  elements.push(el({ parent: nav.id, label: 'Ana P.', lead: 48, box: box(12, 306, 216, 32), nav: { region: nav.id, depth: 2, part: 'row' } }));
  assert.deepEqual(run(elements, 'left-edge'), []);
});

test('left-edge: tabs side by side share no left edge and are not judged', () => {
  const list = el({ role: 'tablist' });
  const tab = (left, label) => el({ parent: list.id, label, lead: left + 12, box: box(left, 0, 80, 36), nav: { region: list.id, depth: 0, part: 'row' } });
  assert.deepEqual(run([list, tab(0, 'Overview'), tab(104, 'Sessions'), tab(208, 'Notes')], 'left-edge'), []);
});

// left-edge: static containers

const column = (items, props = {}) => part('cardInner', { display: 'flex', direction: 'column', children: items.length, items, ...props });

test('left-edge: blocks in a column on one box edge pass', () => {
  assert.deepEqual(run([column([item(24, 0, 600, 80), item(24, 96, 600, 120), item(24, 232, 300, 40)])], 'left-edge'), []);
});

test('left-edge: a block indented off the column edge is named', () => {
  const [finding, ...rest] = run([column([item(24, 0, 600, 80), item(36, 96, 588, 120, { label: 'Notes card' }), item(24, 232, 600, 40)])], 'left-edge');
  assert.equal(rest.length, 0);
  assert.equal(finding.label, 'Notes card');
  assert.equal(finding.offset, 12);
  assert.match(finding.expected, /box on the left edge/);
});

test('left-edge: a block bleeding out equally on both sides is a bleed, not an outlier', () => {
  // The Sidebar's account row bleeds 12 past the pad on both sides.
  assert.deepEqual(run([column([item(12, 0, 216, 32), item(12, 40, 216, 32), item(0, 600, 240, 53)])], 'left-edge'), []);
});

test("left-edge: a Section message's content column is a static container too", () => {
  const content = part('sectionMessageContent', { display: 'flex', direction: 'column', children: 2, items: [item(52, 16, 400, 20), item(60, 44, 392, 20, { label: 'Actions' })] });
  assert.deepEqual(run([content], 'left-edge').map((f) => f.label), ['Actions']);
});

test('left-edge: a flex column outside the static containers is not judged', () => {
  assert.deepEqual(run([el({ display: 'flex', direction: 'column', children: 2, items: [item(24, 0, 600, 80), item(36, 96, 588, 120)] })], 'left-edge'), []);
});

test('left-edge: a centered column has chosen no left edge', () => {
  assert.deepEqual(run([column([item(100, 0, 200, 40), item(140, 48, 120, 32)], { align: 'center' })], 'left-edge'), []);
});

// center-line

const rowOf = (items, props = {}) => el({ display: 'flex', direction: 'row', children: items.length, items, align: 'center', ...props });

test('center-line: a logo and its toggle on one center pass', () => {
  assert.deepEqual(run([rowOf([item(20, 42, 67, 32), item(192, 42, 32, 32)]), rowOf([item(20, 46, 24, 24), item(48, 48, 120, 20)])], 'center-line'), []);
});

test('center-line: a breadcrumb sitting 3 low beside the toggle is named', () => {
  const [finding, ...rest] = run([rowOf([item(16, 24, 32, 32, { label: 'Toggle' }), item(56, 33, 200, 20, { label: 'Students / Maya R.' }), item(260, 24, 32, 32, { label: 'More' })])], 'center-line');
  assert.equal(rest.length, 0);
  assert.equal(finding.label, 'Students / Maya R.');
  assert.equal(finding.measured, 43);
  assert.equal(finding.offset, 3);
});

test('center-line: half a pixel off center is on the line; just past is not', () => {
  assert.deepEqual(run([rowOf([item(0, 0, 32, 32), item(40, 6.5, 100, 20)])], 'center-line'), []);
  assert.equal(run([rowOf([item(0, 0, 32, 32), item(40, 6.6, 100, 20)])], 'center-line').length, 1);
});

test('center-line: on a tie no item is blamed by order: the row is named once with every item', () => {
  const row = rowOf([item(0, 0, 32, 32, { label: 'Toggle' }), item(40, 9, 100, 20, { label: 'Title' })], { selector: 'div.header' });
  const [finding, ...rest] = run([row], 'center-line');
  assert.equal(rest.length, 0);
  assert.equal(finding.selector, 'div.header');
  assert.equal(finding.label, 'Toggle | Title');
  assert.equal(finding.measured, '16, 19');
  assert.equal(finding.offset, 3);
  assert.match(finding.expected, /no line holds more of them \(16, 19\)/);
  // Three items on three centers: still one finding.
  assert.equal(run([rowOf([item(0, 0, 32, 32), item(40, 9, 100, 20), item(150, 0, 20, 20)])], 'center-line').length, 1);
});

test('center-line: a block of rows, wrapped text and a baseline row are left out', () => {
  assert.deepEqual(run([rowOf([item(0, 0, 32, 32), item(40, 0, 200, 62, { stack: true })])], 'center-line'), []);
  assert.deepEqual(run([rowOf([item(0, 0, 16, 16), item(24, 0, 400, 40, { lines: 2 })])], 'center-line'), []);
  assert.deepEqual(run([rowOf([item(0, 0, 100, 24), item(108, 6, 40, 16)], { align: 'baseline' })], 'center-line'), []);
});

// table-flush

const table = (cells, edge, overflows = false) => part('table', { tag: 'table', table: { cells, edge, overflows } });

test('table-flush: first and last cells on the Section edges pass', () => {
  assert.deepEqual(run([table({ left: 24, right: 1016 }, { left: 24, right: 1016 })], 'table-flush'), []);
});

test('table-flush: a table inset from the Section is named at both ends', () => {
  const findings = run([table({ left: 40, right: 1000 }, { left: 24, right: 1016 })], 'table-flush');
  assert.deepEqual(findings.map((f) => f.offset), [16, -16]);
  assert.match(findings[0].expected, /first cell/);
  assert.match(findings[1].expected, /last cell/);
});

test('table-flush: half a pixel is flush; a table that scrolls sideways has no end edge to meet', () => {
  assert.deepEqual(run([table({ left: 24.5, right: 1015.5 }, { left: 24, right: 1016 })], 'table-flush'), []);
  assert.deepEqual(run([table({ left: 24, right: 1400 }, { left: 24, right: 1016 }, true)], 'table-flush'), []);
  assert.equal(run([table({ left: 24.6, right: 1016 }, { left: 24, right: 1016 })], 'table-flush').length, 1);
});

test('table-flush: a table outside a Section is not judged', () => {
  assert.deepEqual(run([table({ left: 40, right: 1000 }, null)], 'table-flush'), []);
});

// one-primary

const button = (appearance, props = {}) => el({ tag: 'button', control: 'button', classes: ['plus-btn', `plus-btn--${appearance}`], box: box(0, 0, 80, 32), ...props });

test('one-primary: one primary beside default and subtle buttons passes', () => {
  assert.deepEqual(run([button('primary'), button('default'), button('subtle'), button('link')], 'one-primary'), []);
});

test('one-primary: two filled buttons in one area are both named', () => {
  const findings = run([button('primary', { label: 'Save draft' }), button('danger', { label: 'Submit reflection' })], 'one-primary');
  assert.deepEqual(findings.map((f) => f.label), ['Save draft', 'Submit reflection']);
  assert.match(findings[0].expected, /one enabled Primary per area.*2 here \(Save draft, Submit reflection\)/);
  assert.equal(findings[0].measured, 2);
});

test('one-primary: two Primary in different areas pass; two in one Section or Card fail', () => {
  const a = part('card');
  const b = part('card');
  assert.deepEqual(run([a, b, button('primary', { parent: a.id }), button('primary', { parent: b.id })], 'one-primary'), []);
  const section = part('section');
  const inner = part('card', { parent: section.id });
  assert.deepEqual(run([section, inner, button('primary', { parent: section.id }), button('primary', { parent: inner.id })], 'one-primary'), []);
  assert.equal(run([a, button('primary', { parent: a.id }), button('ai', { parent: a.id })], 'one-primary').length, 2);
  assert.equal(run([section, button('primary', { parent: section.id }), button('primary', { parent: section.id })], 'one-primary').length, 2);
});

test('one-primary: buttons outside any area share the page, the page header with its actions', () => {
  assert.equal(run([button('primary'), button('primary')], 'one-primary').length, 2);
});

test('one-primary: a disabled filled button does not count', () => {
  assert.deepEqual(run([button('primary'), button('primary', { disabled: true })], 'one-primary'), []);
});

test('one-primary: an open Modal is an area; the page under its Blanket is out of reach', () => {
  const blanket = part('blanket', { zIndex: 500 });
  const modal = part('modal', { parent: blanket.id });
  assert.deepEqual(run([button('primary', { label: 'Page action' }), blanket, modal, button('primary', { parent: modal.id, label: 'Confirm' })], 'one-primary'), []);
  assert.equal(run([blanket, modal, button('primary', { parent: modal.id }), button('ai', { parent: modal.id })], 'one-primary').length, 2);
});

test('one-primary: a Popup is its own area, so its Primary sits beside the page Primary', () => {
  const popup = part('popup');
  assert.deepEqual(run([
    button('primary', { label: 'Next: Reflect' }),
    popup,
    button('primary', { parent: popup.id, label: 'Request lead tutor' }),
  ], 'one-primary'), []);
  assert.equal(run([popup, button('primary', { parent: popup.id }), button('primary', { parent: popup.id })], 'one-primary').length, 2);
});

// card-in-card and table-in-card

test('card-in-card: Cards side by side pass; a Card inside a Card is named', () => {
  const outer = part('card', { label: 'Week' });
  assert.deepEqual(run([outer, part('card')], 'card-in-card'), []);
  const [finding] = run([outer, part('card', { parent: outer.id, label: 'Session' })], 'card-in-card');
  assert.equal(finding.label, 'Session');
  assert.match(finding.measured, /inside the Card .*"Week"/);
});

test('card-in-card: edge: a Card two levels down is still inside, and three deep each names its nearest Card', () => {
  const outer = part('card', { label: 'Week' });
  const wrap = el({ parent: outer.id });
  assert.equal(run([outer, wrap, part('card', { parent: wrap.id })], 'card-in-card').length, 1);
  const middle = part('card', { parent: outer.id, label: 'Day' });
  const findings = run([outer, middle, part('card', { parent: middle.id, label: 'Session' })], 'card-in-card');
  assert.deepEqual(findings.map((f) => f.label), ['Day', 'Session']);
  assert.match(findings[1].measured, /"Day"/);
});

test('table-in-card: a Table in a Section passes', () => {
  const section = part('section');
  assert.deepEqual(run([section, part('table', { parent: section.id })], 'table-in-card'), []);
});

test('table-in-card: a Table in a Card is named', () => {
  const card = part('card', { label: 'Roster' });
  const [finding, ...rest] = run([card, el({ parent: card.id, id: 'wrap1' }), part('table', { parent: 'wrap1', label: 'Students' })], 'table-in-card');
  assert.equal(rest.length, 0);
  assert.equal(finding.label, 'Students');
  assert.match(finding.measured, /inside the Card .*"Roster"/);
});

test('table-in-card: edge: the template wrapper and its table in a Card are one table, named once', () => {
  const card = part('card');
  const wrapper = part('tableTemplate', { parent: card.id, label: 'Students' });
  const findings = run([card, wrapper, part('table', { parent: wrapper.id })], 'table-in-card');
  assert.equal(findings.length, 1, 'the template wrapper and its table are one table');
  assert.equal(findings[0].label, 'Students');
});

// shadow-floats and one-raised-card

const RAISED = 'rgba(29, 27, 22, 0.07) 0px 0px 0px 1px, rgba(29, 27, 22, 0.07) 0px 8px 16px 0px';

test('shadow-floats: what counts as a shadow: a blurred layer, not a ring, an edge line or an inset', () => {
  assert.equal(dropsShadow(RAISED), true);
  assert.equal(dropsShadow('rgba(29, 27, 22, 0.08) 1px 0px 0px 0px'), false, 'the docked Sidebar edge line');
  assert.equal(dropsShadow('rgb(12, 102, 228) 0px 0px 0px 2px'), false, 'a focus ring');
  assert.equal(dropsShadow('rgba(0, 0, 0, 0.1) 0px 2px 4px 0px inset'), false);
  assert.equal(dropsShadow('rgba(0, 0, 0, 0) 0px 8px 16px 0px'), false, 'a clear shadow draws nothing');
  assert.equal(dropsShadow(null), false);
});

test('shadow-floats: a floating layer, an overlay surface and the raised Card may cast a shadow', () => {
  const positioner = part('menuPositioner', { zIndex: 400, floats: true });
  assert.deepEqual(
    run([el({ shadow: RAISED, floats: true }), positioner, part('menu', { parent: positioner.id, shadow: RAISED }), part('card', { classes: [PART_CLASSES.cardRaised], shadow: RAISED })], 'shadow-floats'),
    [],
  );
});

test('shadow-floats: a Modal in the docs stand-in Blanket is still an overlay', () => {
  const blanket = part('blanket', { classes: [PART_CLASSES.blanketInline] });
  assert.deepEqual(run([blanket, part('modal', { parent: blanket.id, shadow: RAISED })], 'shadow-floats'), []);
});

test('shadow-floats: edge: a box deep inside a Popup surface may cast a shadow; a clear or ring shadow in the flow is not named', () => {
  const positioner = part('popupPositioner', { zIndex: 400, floats: true });
  const surface = part('popup', { parent: positioner.id });
  const inner = el({ parent: surface.id });
  assert.deepEqual(run([positioner, surface, inner, el({ parent: inner.id, shadow: RAISED })], 'shadow-floats'), []);
  assert.deepEqual(run([el({ shadow: 'rgba(0, 0, 0, 0) 0px 8px 16px 0px' }), el({ shadow: 'rgb(0, 0, 0) 0px 0px 0px 2px' })], 'shadow-floats'), []);
});

test('shadow-floats: a shadow on a box in the page flow is named', () => {
  const [finding, ...rest] = run([el({ shadow: RAISED, label: 'Stats', selector: 'div.stats' }), el({ shadow: 'rgb(0, 0, 0) 0px 0px 0px 2px' })], 'shadow-floats');
  assert.equal(rest.length, 0);
  assert.equal(finding.label, 'Stats');
  assert.equal(finding.measured, RAISED);
});

const raised = (label, props = {}) => part('card', { classes: [PART_CLASSES.cardRaised], label, ...props });

test('one-raised-card: one raised Card among sunken ones passes', () => {
  assert.deepEqual(run([raised('Today'), part('card'), part('card')], 'one-raised-card'), []);
});

test('one-raised-card: edge: an open Modal is the view, so a raised Card on the page under it does not count against one inside', () => {
  const blanket = part('blanket', { zIndex: 500 });
  const modal = part('modal', { parent: blanket.id });
  assert.deepEqual(run([raised('Page card'), blanket, modal, raised('In the Modal', { parent: modal.id })], 'one-raised-card'), []);
  assert.equal(run([blanket, modal, raised('A', { parent: modal.id }), raised('B', { parent: modal.id })], 'one-raised-card').length, 1);
});

test('one-raised-card: every floating Card after the first is named', () => {
  const findings = run([raised('Today'), raised('This week'), part('card', { classes: [PART_CLASSES.cardDragging], label: 'Dragged' })], 'one-raised-card');
  assert.deepEqual(findings.map((f) => f.label), ['This week', 'Dragged']);
  assert.match(findings[0].expected, /"Today" floats first/);
});

// one-selected

test('one-selected: one current row in the Sidebar passes', () => {
  const nav = el({ tag: 'nav' });
  assert.deepEqual(run([nav, el({ parent: nav.id, selected: true }), el({ parent: nav.id })], 'one-selected'), []);
});

test('one-selected: two current rows in one nav are both named', () => {
  const nav = el({ tag: 'nav', selector: 'nav.sidebar' });
  const group = el({ parent: nav.id, role: 'group' });
  const findings = run([nav, group, el({ parent: group.id, selected: true, label: 'Home' }), el({ parent: nav.id, selected: true, label: 'Sessions' })], 'one-selected');
  assert.deepEqual(findings.map((f) => f.label), ['Home', 'Sessions']);
  assert.match(findings[0].expected, /one selected item in nav\.sidebar; 2 here/);
});

test('one-selected: edge: a tablist inside a nav keeps its own selection', () => {
  const nav = el({ tag: 'nav' });
  const tabs = el({ parent: nav.id, role: 'tablist' });
  assert.deepEqual(run([nav, el({ parent: nav.id, selected: true }), tabs, el({ parent: tabs.id, selected: true })], 'one-selected'), []);
});

test('one-selected: edge: selected items outside any navigation group are not judged', () => {
  assert.deepEqual(run([el({ selected: true }), el({ selected: true })], 'one-selected'), []);
});

// z-order

test('z-order: every carrier exactly on its own step passes', () => {
  const blanket = part('blanket', { zIndex: 500, position: 'fixed' });
  assert.deepEqual(
    run(
      [
        part('sidebarRaised', { zIndex: 200 }),
        part('panelOverlay', { zIndex: 200 }),
        part('popupPositioner', { zIndex: 400 }),
        part('listbox', { zIndex: 400 }),
        blanket,
        part('modal', { parent: blanket.id, zIndex: 510 }),
        part('flagContainer', { zIndex: 600 }),
        part('tooltipPositioner', { zIndex: 800 }),
      ],
      'z-order',
    ),
    [],
  );
});

test('z-order: the dialog step is real: a Panel at 300 passes', () => {
  assert.deepEqual(run([part('panelLayer', { zIndex: 300 }), part('panelOverlay', { zIndex: 300 })], 'z-order'), []);
});

test('z-order: the Frame offsets, one below and three above navigation, are accepted', () => {
  assert.deepEqual(run([part('panelPeek', { zIndex: 203 }), part('panelOverlay', { zIndex: 203 }), part('sidebarRaised', { zIndex: 199 })], 'z-order'), []);
});

test('z-order: a Panel above the dialog step reports its offset from the nearest accepted value', () => {
  assert.equal(run([part('panelLayer', { zIndex: 310 })], 'z-order')[0].offset, 10);
});

test('z-order: a peeking Panel and a Panel on the dialog step both pass', () => {
  assert.deepEqual(run([part('panelPeek', { zIndex: 300 }), part('panelPeek', { zIndex: 203 })], 'z-order'), []);
});

test('z-order: a value off the ladder is still named with its nearest step', () => {
  const [finding, ...rest] = run([part('panelLayer', { zIndex: 250, label: 'Panel' })], 'z-order');
  assert.equal(rest.length, 0);
  assert.equal(finding.measured, 250);
  assert.match(finding.expected, /250 is off the ladder; the nearest step is overlay at 200/);
  assert.match(run([part('panelPeek', { zIndex: 204 })], 'z-order')[0].expected, /nearest step is overlay at 200/);
  // 300 is a step, but not the popup's.
  assert.match(run([part('popupPositioner', { zIndex: 300 })], 'z-order')[0].expected, /on the dialog step instead/);
});

test("z-order: a carrier on another step's value is named with the step it took", () => {
  const findings = run([part('menuPositioner', { zIndex: 500, label: 'Actions' }), part('tooltipPositioner', { zIndex: 600, label: 'Copy link' })], 'z-order');
  assert.equal(findings.length, 2);
  assert.match(findings[0].expected, /z-index 400 \(--layer-popup\), the menu step; on the Blanket step instead/);
  assert.equal(findings[0].offset, 100);
  assert.match(findings[1].expected, /the Tooltip step; on the Flag step instead/);
  assert.equal(findings[1].offset, -200);
});

test('z-order: edge: one off its step is named; a value between two steps names the nearer; equidistant names the lower', () => {
  assert.equal(run([part('popupPositioner', { zIndex: 401 })], 'z-order').length, 1);
  assert.match(run([part('popupPositioner', { zIndex: 1 })], 'z-order')[0].expected, /nearest step is overlay at 200/);
  assert.match(run([part('popupPositioner', { zIndex: 499 })], 'z-order')[0].expected, /nearest step is Blanket at 500/);
  });

test('z-order: a Modal is a carrier only on a real Blanket, and the stand-in Blanket is not a layer', () => {
  const inline = part('blanket', { classes: [PART_CLASSES.blanketInline], zIndex: 1 });
  assert.deepEqual(run([inline, part('modal', { parent: inline.id, zIndex: 1 }), part('modal', { zIndex: 1 })], 'z-order'), []);
});

// popup-placement

const trigger = box(40, 40, 78, 32);
const menu = (props = {}) => el({ role: 'menu', classes: [PART_CLASSES.menu], box: box(40, 76, 226, 106), popup: { side: 'bottom', align: 'start', trigger }, ...props });

test('popup-placement: a menu 4 below its trigger, on its start edge, 160 to 320 wide, passes', () => {
  assert.deepEqual(run([menu()], 'popup-placement'), []);
});

test('popup-placement: 8 below the trigger is named; half a pixel is on it', () => {
  const [finding] = run([menu({ box: box(40, 80, 226, 106) })], 'popup-placement');
  assert.match(finding.expected, /hangs 4 \(--popup-offset\) from its trigger on the bottom/);
  assert.equal(finding.measured, 8);
  assert.equal(finding.offset, 4);
  assert.deepEqual(run([menu({ box: box(40, 76.5, 226, 106) })], 'popup-placement'), []);
});

test("popup-placement: a layer off the trigger's edge is named, unless it was pushed to keep the screen gap", () => {
  const [finding] = run([menu({ box: box(52, 76, 226, 106) })], 'popup-placement');
  assert.match(finding.expected, /start edge/);
  assert.equal(finding.offset, 12);
  // An end-aligned trigger at the right of a 1440 screen: the layer stops 8 from the edge.
  const atEnd = { side: 'bottom', align: 'end', trigger: box(1380, 40, 56, 32) };
  assert.deepEqual(run([menu({ box: box(1206, 76, 226, 106), popup: atEnd })], 'popup-placement'), []);
});

test('popup-placement: closer than 8 to the screen edge is named', () => {
  const [finding] = run([menu({ box: box(1220, 76, 226, 106), popup: { side: 'bottom', align: 'end', trigger: box(1390, 40, 56, 32) } })], 'popup-placement').filter((f) => /screen/.test(f.expected));
  assert.match(finding.expected, /at least 8 \(--popup-gap-screen\) from the screen's right edge/);
  assert.equal(finding.offset, -14);
});

test('popup-placement: a menu narrower than its trigger, or outside 160 to 320, is named', () => {
  const narrow = run([menu({ box: box(40, 76, 140, 106) })], 'popup-placement');
  assert.equal(narrow.length, 1);
  assert.match(narrow[0].expected, /at least 160 wide/);
  const wide = run([menu({ box: box(40, 76, 360, 106) })], 'popup-placement');
  assert.match(wide[0].expected, /at most 320 wide/);
  const wideTrigger = { side: 'bottom', align: 'start', trigger: box(40, 40, 400, 40) };
  assert.deepEqual(run([menu({ box: box(40, 84, 400, 106), popup: wideTrigger })], 'popup-placement'), [], 'a trigger wider than 320 sets the width');
  assert.equal(run([menu({ box: box(40, 84, 380, 106), popup: wideTrigger })], 'popup-placement').length, 1);
});

test('popup-placement: a content Popup is not held to the menu widths, and a layer with no trigger is judged on screen only', () => {
  assert.deepEqual(run([menu({ role: 'dialog', classes: [PART_CLASSES.popup], box: box(40, 76, 420, 106) })], 'popup-placement'), []);
  assert.deepEqual(run([menu({ box: box(400, 400, 226, 106), popup: { side: null, align: null, trigger: null } })], 'popup-placement'), []);
});

// modal-fit

function modalIn(screen, modalBox, bodyHeight = 248) {
  const blanket = part('blanket', { box: screen });
  const modal = part('modal', { parent: blanket.id, box: modalBox, label: 'Edit goal' });
  const body = part('dialogBody', { parent: modal.id, box: box(modalBox.left, modalBox.top + 64, modalBox.width, bodyHeight) });
  return [blanket, modal, body];
}

test('modal-fit: a Modal 16 from the sides and 64 from top and bottom, with an 80 body, passes', () => {
  assert.deepEqual(run(modalIn(box(16, 16, 1024, 520), box(268, 80, 520, 392)), 'modal-fit'), []);
  assert.deepEqual(run(modalIn(box(0, 0, 1440, 900), box(16, 64, 1408, 772), 80), 'modal-fit'), []);
});

test('modal-fit: a Modal 40 from the top and bottom is named on both sides', () => {
  const findings = run(modalIn(box(0, 0, 1440, 900), box(460, 40, 520, 820)), 'modal-fit');
  assert.deepEqual(findings.map((f) => f.offset), [-24, -24]);
  assert.match(findings[0].expected, /at least 64 \(--blanket-pad-y\) from the screen's top edge/);
});

test('modal-fit: under 640 tall the top and bottom need only 24', () => {
  const short = modalIn(box(0, 0, 1440, 600), box(460, 24, 520, 552));
  assert.deepEqual(run(short, 'modal-fit', { height: 600 }), []);
  assert.equal(run(short, 'modal-fit', { height: 900 }).length, 2);
  assert.deepEqual(run(modalIn(box(0, 0, 1440, 639), box(460, 24, 520, 591)), 'modal-fit', { height: 639 }), []);
  assert.equal(run(modalIn(box(0, 0, 1440, 640), box(460, 24, 520, 592)), 'modal-fit', { height: 640 }).length, 2);
});

test('modal-fit: closer than 16 to the side, and a body under 80, are named', () => {
  const findings = run(modalIn(box(0, 0, 1024, 900), box(8, 64, 1008, 400), 60), 'modal-fit');
  assert.deepEqual(findings.map((f) => f.offset), [-8, -8, -20]);
  assert.match(findings[2].expected, /body at least 80 \(--modal-body-min-height\) tall/);
  assert.deepEqual(run(modalIn(box(0, 0, 1024, 900), box(15.5, 64, 993, 400), 79.5), 'modal-fit'), []);
});

// heading-gap

const list = (headingBottom, items, height = 32) => el({ heading: { ...box(12, headingBottom - height, 216, height), label: 'Training' }, items, selector: 'ul.plus-template-sidebar__list' });

test('heading-gap: a heading 8 above rows 2 apart passes', () => {
  assert.deepEqual(run([list(196, [item(12, 204, 216, 32), item(12, 238, 216, 32)])], 'heading-gap'), []);
});

test("heading-gap: the Sidebar's titles are full rows 2 above rows 2 apart, and pass", () => {
  assert.deepEqual(run([list(202, [item(12, 204, 216, 32), item(12, 238, 216, 32), item(12, 272, 216, 32)])], 'heading-gap'), []);
});

test('heading-gap: a full-row title 2 above parent rows that hold their children passes', () => {
  const parent = (top, height) => ({ ...item(12, top, 216, height), stack: true });
  assert.deepEqual(run([list(202, [parent(204, 100), parent(306, 66), item(12, 374, 216, 32)])], 'heading-gap'), []);
  assert.deepEqual(run([list(202, [parent(204, 100), parent(306, 66)])], 'heading-gap'), []);
  assert.equal(run([list(202, [parent(204, 100), parent(306, 66)], 16)], 'heading-gap').length, 1, 'a short heading is still reported');
});

test('heading-gap: a short heading 2 above rows 2 apart is reported', () => {
  const [finding, ...rest] = run([list(202, [item(12, 204, 216, 32), item(12, 238, 216, 32), item(12, 272, 216, 32)], 16)], 'heading-gap');
  assert.equal(rest.length, 0);
  assert.equal(finding.label, 'Training');
  assert.equal(finding.measured, 2);
  assert.equal(finding.offset, 0);
  assert.match(finding.expected, /farther from its list than the 2 between its items/);
});

test('heading-gap: closer than the items, and the half-pixel edge', () => {
  assert.equal(run([list(204, [item(12, 204, 216, 32), item(12, 244, 216, 32)])], 'heading-gap')[0].offset, -8);
  assert.equal(run([list(201.5, [item(12, 204, 216, 32), item(12, 238, 216, 32)], 16)], 'heading-gap').length, 1, '2.5 is still the 2');
  assert.deepEqual(run([list(201.4, [item(12, 204, 216, 32), item(12, 238, 216, 32)], 16)], 'heading-gap'), []);
});

test('heading-gap: a list with no heading, or items side by side, is not judged', () => {
  assert.deepEqual(run([el({ items: [item(0, 0, 100, 32), item(0, 34, 100, 32)] })], 'heading-gap'), []);
  assert.deepEqual(run([list(10, [item(0, 12, 80, 32), item(90, 12, 80, 32)])], 'heading-gap'), []);
});

// card-gutter

function cardRow(gutter, pad = 16, count = 3) {
  const grid = el({ display: 'grid', selector: 'div.cards' });
  const out = [grid];
  for (let i = 0; i < count; i += 1) {
    const card = part('card', { parent: grid.id, label: `Card ${i + 1}`, box: box(i * (304 + gutter), 0, 304, 160) });
    out.push(card, part('cardInner', { parent: card.id, inset: [pad, pad, pad, pad] }));
  }
  return out;
}

test('card-gutter: Cards 16 apart with a 16 pad pass', () => {
  assert.deepEqual(run(cardRow(16), 'card-gutter'), []);
});

test("card-gutter: a 24 gutter between 16-padded Cards is named once per gap", () => {
  const findings = run(cardRow(24), 'card-gutter');
  assert.equal(findings.length, 2);
  assert.equal(findings[0].selector, 'div.cards');
  assert.equal(findings[0].label, 'Card 1 | Card 2');
  assert.equal(findings[0].measured, 24);
  assert.equal(findings[0].offset, 8);
  assert.match(findings[0].expected, /gutter equal to the cards' pad \(16\)/);
});

test('card-gutter: half a pixel is on the pad; Cards stacked in a column are not a row', () => {
  assert.deepEqual(run(cardRow(16.5), 'card-gutter'), []);
  assert.equal(run(cardRow(16.6), 'card-gutter').length, 2);
  const stack = el();
  const a = part('card', { parent: stack.id, box: box(0, 0, 600, 100) });
  const b = part('card', { parent: stack.id, box: box(0, 112, 600, 100) });
  assert.deepEqual(run([stack, a, part('cardInner', { parent: a.id, inset: [16, 16, 16, 16] }), b, part('cardInner', { parent: b.id, inset: [16, 16, 16, 16] })], 'card-gutter'), []);
});
