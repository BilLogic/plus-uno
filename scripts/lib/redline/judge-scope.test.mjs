/**
 * What each rule leaves alone: a control's own inline content is not a group,
 * a prose list and a trailing item share no row edge, a leading avatar beside
 * multi-line text is top-aligned, compact buttons are right in their regions,
 * and a gallery story is not one view.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { btn, el, run } from './fixtures.mjs';

// group-gap

test('group-gap: a control\'s own inline content (a tab label and its count) is not a group; real groups still are', () => {
  const row = el({ id: 'tabs', direction: 'row', display: 'flex', columnGap: 8, children: 2 });
  const tab = (id) => el({ id, parent: 'tabs', direct: true, role: 'tab', control: 'button', classes: [], direction: 'row', display: 'flex', columnGap: 8, children: 2 });
  assert.deepEqual(run([row, tab('t1'), tab('t2')], 'group-gap'), []);
  const group = (id) => el({ id, parent: 'tabs', direct: true, direction: 'row', display: 'flex', columnGap: 8, children: 2 });
  assert.equal(run([row, group('g1'), group('g2')], 'group-gap').length, 1);
});

// left-edge

const listRow = (props) => el({ nav: { region: 'list', depth: 1, part: 'row' }, lead: 20, box: { left: 12, top: 0, width: 200, height: 20 }, ...props });

test('left-edge: a prose bullet list is no row edge to share; a navigation list still is', () => {
  const prose = (lead, top) => listRow({ lead, bullets: true, box: { left: 12, top, width: 200, height: 20 } });
  assert.deepEqual(run([prose(20, 0), prose(36, 24)], 'left-edge'), []);
  const nav = (lead, top) => listRow({ lead, box: { left: 12, top, width: 200, height: 32 } });
  assert.equal(run([nav(20, 0), nav(20, 40), nav(36, 80)], 'left-edge').length, 1);
});

test('left-edge: an action at the end of a row (an Undo) is trailing, not an outlier, and does not hide a real outlier', () => {
  const rows = [
    listRow({ lead: 20, box: { left: 12, top: 0, width: 200, height: 32 } }),
    listRow({ lead: 20, box: { left: 12, top: 40, width: 200, height: 32 } }),
    listRow({ lead: 20, box: { left: 12, top: 80, width: 200, height: 32 } }),
    // The trailing Undo on the third row's line, far right.
    listRow({ label: 'Undo', lead: 180, box: { left: 170, top: 84, width: 40, height: 24 } }),
  ];
  assert.deepEqual(run(rows, 'left-edge'), []);
  // Known bad: a row off the edge still reports beside the Undo, and only that row.
  const withOutlier = [...rows, listRow({ label: 'Off', lead: 36, box: { left: 12, top: 120, width: 200, height: 32 } })];
  const found = run(withOutlier, 'left-edge');
  assert.equal(found.length, 1);
  assert.equal(found[0].label, 'Off');
});

// center-line

test('center-line: a leading avatar beside multi-line text is top-aligned by design', () => {
  const item = (top, height, extra = {}) => ({ left: 0, top, width: 60, height, selector: 'x', label: 'x', stack: false, lines: 1, ...extra });
  const row = (items) => el({ direction: 'row', display: 'flex', align: 'flex-start', items });
  // 32 avatar at the top, 2-line text 40 tall, trailing tag centered on the text.
  assert.deepEqual(run([row([item(0, 32), item(0, 40, { lines: 2 }), item(10, 20)])], 'center-line'), []);
  // Known bad: single-line items off one center line still report.
  assert.equal(run([row([item(0, 32), item(10, 20)])], 'center-line').length, 1);
});

// pointer-target

test('pointer-target: 24 is right in table rows, inline toolbars, Section, Card, Modal and Panel header rows and inline popups; 32 elsewhere', () => {
  const small = { box: { width: 24, height: 24 } };
  for (const where of ['inTableRow', 'inToolbar', 'inHeaderRow', 'inPopup']) {
    assert.deepEqual(run([btn({ ...small, [where]: true })], 'pointer-target'), [], `${where} takes 24`);
  }
  const outside = run([btn(small)], 'pointer-target');
  assert.equal(outside.length, 1);
  assert.match(outside[0].expected, /at least 32/);
  // Under 24 fails even there.
  assert.equal(run([btn({ box: { width: 20, height: 20 }, inHeaderRow: true })], 'pointer-target').length, 1);
});

// galleries

test('one-h1, one-primary and one-raised-card skip a story marked as a gallery', () => {
  const h1s = [el({ tag: 'h1', textOnly: true, text: 'A' }), el({ tag: 'h1', textOnly: true, text: 'B' })];
  assert.equal(run(h1s, 'one-h1').length, 1);
  assert.deepEqual(run(h1s, 'one-h1', { gallery: true }), []);
  const primaries = [btn({ classes: ['plus-btn', 'plus-btn--primary'] }), btn({ classes: ['plus-btn', 'plus-btn--primary'] })];
  assert.equal(run(primaries, 'one-primary').length, 2);
  assert.deepEqual(run(primaries, 'one-primary', { gallery: true }), []);
  const raised = ['a', 'b'].map(() => el({ classes: ['plus-container-card', 'plus-container-card--surface-raised'] }));
  assert.equal(run(raised, 'one-raised-card').length, 1);
  assert.deepEqual(run(raised, 'one-raised-card', { gallery: true }), []);
});

test('four-grid: a pagination page is judged on its 32 pill, not its 30 button; another 30 row still reports', () => {
  const row = (props) => el({ nav: { region: 'r', depth: 1, part: 'row' }, box: { width: 30, height: 30 }, ...props });
  assert.deepEqual(run([row({ inPagination: true })], 'four-grid'), []);
  assert.equal(run([row()], 'four-grid').length, 1);
});

test('pointer-target: Section action rows take compact buttons', () => {
  assert.deepEqual(run([btn({ box: { width: 24, height: 24 }, inHeaderRow: true })], 'pointer-target'), []);
});

test('group-gap: a Section header\'s search field and filter buttons are one group; the same two boxes in another row still report', () => {
  const row = (classes) => el({ id: 'hdr', classes, direction: 'row', display: 'flex', columnGap: 8, children: 2 });
  const group = (id) => el({ id, parent: 'hdr', direct: true, direction: 'row', display: 'flex', columnGap: 8, children: 2 });
  assert.deepEqual(run([row(['plus-section-row--filters']), group('g1'), group('g2')], 'group-gap'), []);
  assert.equal(run([row([]), group('g1'), group('g2')], 'group-gap').length, 1);
});

test('group-gap: a Tag, checkbox or radio wrapper lays out its own content, not a group', () => {
  const row = el({ id: 'wrap', direction: 'row', display: 'flex', columnGap: 8, children: 2 });
  for (const cls of ['plus-tag', 'plus-form-checkbox-wrapper', 'plus-form-radio-wrapper', 'plus-form-checkbox-row', 'plus-form-radio-row']) {
    const inner = (id) => el({ id, parent: 'wrap', direct: true, classes: [cls], direction: 'row', display: 'flex', columnGap: 8, children: 2 });
    assert.deepEqual(run([row, inner('c1'), inner('c2')], 'group-gap'), [], cls);
  }
});

test('control-height: a gallery story skips "one height per row" but each control is still judged against its allowed heights', () => {
  const row = el({ id: 'galrow', direction: 'row', display: 'flex', children: 2 });
  const buttons = [
    btn({ parent: 'galrow', box: { left: 0, top: 0, width: 80, height: 32 } }),
    btn({ parent: 'galrow', box: { left: 90, top: 0, width: 80, height: 48 } }),
  ];
  assert.equal(run([row, ...buttons], 'control-height').length, 1, 'a normal story names the odd one out');
  assert.deepEqual(run([row, ...buttons], 'control-height', { gallery: true }), []);
  const off = btn({ parent: 'galrow', box: { left: 0, top: 0, width: 80, height: 40 } });
  assert.equal(run([row, off], 'control-height', { gallery: true }).length, 1, 'an off-scale height still reports');
});

test('pointer-target and control-height: compact 24 is right in a component action bar, a Card footer and a list row; 20 still reports and a bare 24 outside still needs 32', () => {
  const small = { box: { width: 24, height: 24 } };
  assert.deepEqual(run([btn({ ...small, inActionBar: true })], 'pointer-target'), []);
  assert.equal(run([btn({ box: { width: 20, height: 20 }, inActionBar: true })], 'pointer-target').length, 1);
  assert.equal(run([btn(small)], 'pointer-target').length, 1);
  const row = el({ id: 'bar', direction: 'row', display: 'flex' });
  const compact = btn({ parent: 'bar', direct: true, box: { left: 0, top: 0, width: 24, height: 24 }, inActionBar: true });
  const normal = (left) => btn({ parent: 'bar', direct: true, box: { left, top: 0, width: 80, height: 32 } });
  assert.deepEqual(run([row, compact, normal(40), normal(140)], 'control-height'), []);
  const plain = btn({ parent: 'bar', direct: true, box: { left: 0, top: 0, width: 24, height: 24 } });
  assert.equal(run([row, plain, normal(40), normal(140)], 'control-height').length, 1);
});
