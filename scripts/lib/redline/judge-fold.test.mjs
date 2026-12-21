/**
 * The last rule fixes before the rules are read as a record: each fix is a
 * known-good case the rule now leaves alone, beside the known-bad case it
 * still reports.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { judge } from './judge.mjs';
import { RULES } from './rules/index.mjs';
import { VALUES, btn, el, run } from './fixtures.mjs';

const SHADOW = '0px 4px 12px 0px rgba(0, 0, 0, 0.2)';

// corner-radius

test('corner-radius: a Sidebar row names the row radius token; a chrome Button outside the rows still takes its own', () => {
  const sized = { box: { width: 200, height: 32 }, control: 'button', classes: ['plus-btn'] };
  const [bad] = run([el({ ...sized, radius: 12, inSidebar: true })], 'corner-radius');
  assert.match(bad.expected, /--frame-sidebar-row-radius/);
  assert.doesNotMatch(bad.expected, /--button-radius/);
  // The logo toggle and the Inbox bell are not rows: 6 at 32 passes, 8 does not.
  assert.deepEqual(run([el({ ...sized, radius: 6, inSidebar: false })], 'corner-radius'), []);
  assert.equal(run([el({ ...sized, radius: 8, inSidebar: false })], 'corner-radius').length, 1);
});

// token-step

const boxed = (props) => el({ display: 'flex', direction: 'row', children: 1, inset: [0, 0, 0, 0], padding: [0, 0, 0, 0], ...props });

test('token-step: a story stage box is no product spacing; the same insets on a product box still report', () => {
  const insets = { inset: [97, 97, 97, 97], padding: [97, 97, 97, 97] };
  assert.deepEqual(run([boxed({ selector: '#storybook-root > div', ...insets })], 'token-step'), []);
  assert.equal(run([boxed({ selector: 'div.plus-stack', ...insets })], 'token-step').length, 4);
});

test('token-step: a transparent border keeps its width in the inset; an off-step padding with no border still reports', () => {
  const read = { inset: [11, 11, 11, 11], padding: [11, 11, 11, 11] };
  assert.deepEqual(run([boxed({ ...read, clearBorder: [1, 1, 1, 1] })], 'token-step'), []);
  assert.equal(run([boxed({ ...read })], 'token-step').length, 4);
  // A border width that does not land on a step does not rescue the padding.
  assert.equal(run([boxed({ inset: [13, 13, 13, 13], padding: [13, 13, 13, 13], clearBorder: [1, 1, 1, 1] })], 'token-step').length, 4);
});

test('token-step: a selected choice tile grows its border and trims its padding by the same 1; a tile off by more still reports', () => {
  const tile = (padding, border) => boxed({ classes: ['plus-choice-tile'], inset: [17, 17, 17, 17], padding: [padding, padding, padding, padding], borderWidth: [border, border, border, border] });
  assert.deepEqual(run([tile(15, 2)], 'token-step'), []);
  assert.equal(run([tile(14, 2)], 'token-step').length, 4);
  // Only a choice tile gets the allowance.
  assert.equal(run([boxed({ inset: [17, 17, 17, 17], padding: [15, 15, 15, 15], borderWidth: [2, 2, 2, 2] })], 'token-step').length, 4);
});

// group-gap

test('group-gap: a list item is one group; two blocks in a plain row at the same gap still report', () => {
  const list = (outer) => [
    el({ id: 'o', ...outer, direction: 'column', display: 'flex', rowGap: 8, children: 2 }),
    ...['a', 'b'].map((id) => el({ id, parent: 'o', direct: true, direction: 'column', display: 'flex', rowGap: 8, children: 2 })),
  ];
  assert.deepEqual(run(list({ role: 'listitem' }), 'group-gap'), []);
  assert.equal(run(list({}), 'group-gap').length, 1);
});

// four-grid

test('four-grid: the 7 line box of a tag initials disc is exempt; another 7 line height still reports', () => {
  const line = (props) => el({ text: 'JP', textOnly: true, lineHeight: 7, ...props });
  assert.deepEqual(run([line({ classes: ['plus-tag__initials'] })], 'four-grid'), []);
  assert.equal(run([line({})], 'four-grid').length, 1);
});

// type-weight

const text = (props) => el({ textOnly: true, text: 'Label', fontSize: 14, fontWeight: '400', ...props });
const line = (item, props = {}) => text({ fontWeight: '500', textContext: { itemName: item }, ...props });

test('type-weight: the first 500 line of an item passes, a second 500 line in the same item reports', () => {
  const lines = run([line('i1'), line('i1', { textContext: { itemName: 'i1', inControl: true } }), line('i2')], 'type-weight');
  assert.equal(lines.length, 1);
  assert.equal(lines[0].expected, 'body weight 400');
});

test('type-weight: a control, pagination or menu context is not an allowance for a medium body line', () => {
  for (const key of ['inControl', 'pagination', 'inMenu']) {
    assert.equal(run([text({ fontWeight: '500', textContext: { [key]: true } })], 'type-weight').length, 1, key);
  }
  for (const key of ['besideIcon', 'inLabel', 'boundStyle', 'inChart', 'inHead', 'titled', 'unread']) {
    assert.deepEqual(run([text({ fontWeight: '500', textContext: { [key]: true } })], 'type-weight'), [], key);
  }
});

test('type-weight: a menu row is exactly 400, even when it is also a selected row', () => {
  const row = (weight) => {
    const menu = el({ id: 'menu', role: 'menu' });
    const item = el({ id: 'mi', parent: 'menu', role: 'menuitem', nav: { region: 'menu', depth: 1, part: 'row' }, selected: true, text: null, children: 1 });
    return [menu, item, text({ parent: 'mi', fontWeight: String(weight), textContext: { inMenu: true } })];
  };
  assert.deepEqual(run(row(400), 'type-weight'), []);
  assert.equal(run(row(500), 'type-weight').length, 1);
});

test('type-weight: a link Button is a control label in a table cell and outside one', () => {
  const link = (weight, ctx) => {
    const b = el({ id: 'lk', control: 'button', tag: 'button', classes: ['plus-btn', 'plus-btn--link'], text: null, children: 1 });
    return [b, text({ parent: 'lk', fontWeight: String(weight), textContext: ctx })];
  };
  assert.deepEqual(run(link(500, { linkButton: true }), 'type-weight'), []);
  assert.equal(run(link(400, { linkButton: true }), 'type-weight').length, 1);
});

// repeated-facts

let next = 0;
const say = (words, { phrase = words, place = {}, ...props } = {}) => {
  const id = `f${++next}`;
  return {
    id,
    parent: null,
    textOnly: true,
    selector: `span.${id}`,
    label: words,
    tag: 'span',
    role: null,
    box: { left: 0, top: 0, width: 100, height: 20 },
    text: words,
    phrase,
    phraseId: `p-${id}`,
    place: { nav: false, selectedNav: false, title: false, dialog: null, objects: [], rows: false, disclosure: null, ...place },
    classes: [],
    ...props,
  };
};
const repeats = (elements, extra = {}) => judge({ width: 1440, height: 900, elements }, { ...VALUES, ...extra, rules: RULES.filter((r) => r.id === 'repeated-facts') });

test('repeated-facts: a container slot label and a lone clock time are not facts said twice; a real name still is', () => {
  assert.deepEqual(repeats([say('Content slot'), say('Content slot')]), []);
  assert.deepEqual(repeats([say('3:30 PM'), say('3:30 PM')]), []);
  assert.equal(repeats([say('Lincoln Middle'), say('Lincoln Middle')]).length, 1);
});

test('repeated-facts: a Section description naming its rows is wayfinding; the same name twice in the page body still reports', () => {
  const description = say('Lincoln Middle', { place: { description: true } });
  const row = say('Lincoln Middle', { place: { rows: true, objects: ['o1'] } });
  assert.deepEqual(repeats([description, row]), []);
  assert.equal(repeats([say('Lincoln Middle'), say('Lincoln Middle')]).length, 1);
});

test('repeated-facts: a Button label repeated on two buttons is an action, not a fact', () => {
  const action = () => say('Choose a file', { place: { button: true } });
  assert.deepEqual(repeats([action(), action()]), []);
});

test('repeated-facts: a status, avatar or flag label repeats in a gallery, not in one view', () => {
  const chip = () => say('Completed', { place: { part: true } });
  assert.deepEqual(repeats([chip(), chip()], { gallery: true }), []);
  assert.equal(repeats([chip(), chip()]).length, 1);
});

// shadow-floats

test('shadow-floats: only the current Carousel slide lifts, not every Carousel card', () => {
  assert.equal(run([el({ classes: ['plus-carousel-card'], shadow: SHADOW, floats: false })], 'shadow-floats').length, 1);
  assert.deepEqual(run([el({ classes: ['plus-carousel-slide--active'], shadow: SHADOW, floats: false })], 'shadow-floats'), []);
});

// tag-size

test('tag-size: a 32 tall tag is judged as spacious only when it is the spacious tag', () => {
  const tag = (classes) => el({ classes, box: { width: 80, height: 32 }, padX: 4 });
  assert.equal(run([tag(['plus-tag'])], 'tag-size').length, 1, 'a plain tag at 32 is a wrong size');
  assert.deepEqual(run([el({ classes: ['plus-tag', 'plus-tag--spacious'], box: { width: 80, height: 32 }, padX: 12 })], 'tag-size'), []);
});

// pointer-target

test('pointer-target: compact 24 is right in an inline Popup, not in a dropdown menu or a listbox', () => {
  const small = { box: { width: 60, height: 24 } };
  assert.deepEqual(run([btn({ ...small, inPopup: true })], 'pointer-target'), []);
  assert.equal(run([btn({ ...small })], 'pointer-target').length, 1);
});

// perView

test('the per-view rules declare themselves, and the judge skips them for a gallery', () => {
  const perView = RULES.filter((r) => r.perView).map((r) => r.id).sort();
  assert.deepEqual(perView, ['one-h1', 'one-primary', 'one-raised-card']);
  const two = [el({ tag: 'h1', text: 'A', textOnly: true }), el({ tag: 'h1', text: 'B', textOnly: true })];
  assert.equal(run(two, 'one-h1').length, 1);
  assert.deepEqual(run(two, 'one-h1', { gallery: true }), []);
});
