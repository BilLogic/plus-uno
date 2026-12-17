import assert from 'node:assert/strict';
import { test } from 'node:test';

import { judge } from './judge.mjs';
import { PART_CLASSES } from './parts.mjs';
import { RULES } from './rules/index.mjs';

const RULE = RULES.find((r) => r.id === 'repeated-facts');

let next = 0;
/** One place that sets text: its own words, the phrase it sits in, and where it sits. */
const say = (text, { phrase = text, phraseId, place = {}, ...props } = {}) => {
  const id = `t${++next}`;
  return {
    id,
    parent: null,
    textOnly: true,
    selector: props.selector ?? `span.${id}`,
    label: text,
    tag: 'span',
    role: null,
    box: { left: 0, top: 0, width: 100, height: 20 },
    text,
    phrase,
    phraseId: phraseId ?? `p-${id}`,
    place: { nav: false, selectedNav: false, title: false, dialog: null, objects: [], rows: false, disclosure: null, ...place },
    classes: [],
    ...props,
  };
};

const run = (elements) => judge({ width: 1440, height: 900, elements }, { steps: [], heights: {}, rules: [RULE] });

test('the rule is report-only and cites the Screens section of the Language guideline', () => {
  assert.equal(RULE.severity, 'report');
  assert.match(RULE.source, /content\/language\.md § Screens$/);
});

// identical text

test('repeated-facts: the same words in two places are one finding that names both', () => {
  const [finding, ...rest] = run([say('Goals for next session', { selector: 'h2.title' }), say('Goals for next session', { selector: 'p.helper' })]);
  assert.equal(rest.length, 0);
  assert.equal(finding.rule, 'repeated-facts');
  assert.equal(finding.severity, 'report');
  assert.equal(finding.selector, 'h2.title');
  assert.match(finding.measured, /also at p\.helper/);
  assert.equal(finding.offset, 1);
});

test('repeated-facts: case and spacing do not hide a repeat; three copies are still one finding', () => {
  const findings = run([say('Add a goal'), say('add  a goal'), say('Add a goal ')]);
  assert.equal(findings.length, 1);
  assert.equal(findings[0].offset, 2);
});

test('repeated-facts: edge: different words, or a lone symbol repeated, are not a repeat', () => {
  assert.deepEqual(run([say('Goals'), say('Notes'), say('·'), say('·'), say('12'), say('12')]), []);
});

// exemptions

test('repeated-facts: not a repeat: a summary and its detail at different depths', () => {
  const summary = say('Absences this term', { place: { disclosure: null } });
  const detail = say('Absences this term', { place: { disclosure: 'd1' } });
  assert.deepEqual(run([summary, detail]), []);
});

test('repeated-facts: edge: two places inside the same disclosure are still a repeat', () => {
  assert.equal(run([say('Absences this term', { place: { disclosure: 'd1' } }), say('Absences this term', { place: { disclosure: 'd1' } })]).length, 1);
});

test('repeated-facts: edge: two copies in two different collapsed panels are still a repeat', () => {
  assert.equal(run([say('Absences this term', { place: { disclosure: 'd1' } }), say('Absences this term', { place: { disclosure: 'd2' } })]).length, 1);
});

test('repeated-facts: not a repeat: wayfinding, the selected navigation item and the page title', () => {
  const item = say('Sessions', { place: { nav: true, selectedNav: true } });
  const title = say('Sessions', { place: { title: true } });
  assert.deepEqual(run([item, title]), []);
  assert.deepEqual(run([title, item]), [], 'whichever comes first');
});

test('repeated-facts: edge: an unselected navigation item next to a heading is still a repeat; a selected one next to body text is too', () => {
  assert.equal(run([say('Sessions', { place: { nav: true } }), say('Sessions', { place: { title: true } })]).length, 1);
  assert.equal(run([say('Sessions', { place: { nav: true, selectedNav: true } }), say('Sessions')]).length, 1);
});

test('repeated-facts: edge: the selected navigation item next to a section heading that is not the page title is a repeat', () => {
  const item = say('Sessions', { place: { nav: true, selectedNav: true } });
  assert.equal(run([item, say('Sessions')]).length, 1);
});

test('repeated-facts: not a repeat: a Dialog naming what it acts on', () => {
  const row = say('Ana P.');
  const dialog = say('Ana P.', { place: { dialog: 'g1' } });
  assert.deepEqual(run([row, dialog]), []);
});

test('repeated-facts: not a repeat: the same label on separate rows', () => {
  const rows = ['o1', 'o2', 'o3'].map((o) => say('Unexcused', { place: { objects: [o] } }));
  assert.deepEqual(run(rows), []);
});

test('repeated-facts: edge: a row and the Card that holds it are not separate objects', () => {
  const inRow = say('Unexcused', { place: { objects: ['o1', 'o9'] } });
  const inCard = say('Unexcused', { place: { objects: ['o9'] } });
  assert.equal(run([inRow, inCard]).length, 1);
});

test('repeated-facts: edge: a place that is in no row next to one in a row is still a repeat', () => {
  assert.equal(run([say('Unexcused', { place: { objects: ['o1'] } }), say('Unexcused')]).length, 1);
});

test('repeated-facts: not a repeat: a selected filter tab and the status its rows show', () => {
  const tab = say('Submitted', { place: { nav: true, selectedNav: true } });
  assert.equal(run([tab, say('Submitted', { place: { objects: ['o1'], rows: true } })]).length, 0);
});

test('repeated-facts: edge: an unselected tab, or a tab against text in a Card rather than a row, is still a repeat', () => {
  assert.equal(run([say('Submitted', { place: { nav: true } }), say('Submitted', { place: { objects: ['o1'], rows: true } })]).length, 1);
  assert.equal(run([say('Submitted', { place: { nav: true, selectedNav: true, objects: ['c1'] } }), say('Submitted', { place: { objects: ['c1'] } })]).length, 1);
});

test('repeated-facts: edge: a tab next to body text outside any row is still a repeat', () => {
  assert.equal(run([say('Submitted', { place: { nav: true, selectedNav: true } }), say('Submitted')]).length, 1);
});

test('repeated-facts: a Count tag and a toolbar count inside one Card are reported', () => {
  const tabLabel = say('Unexcused', { phrase: 'Unexcused 12', phraseId: 'tab', place: { nav: true, selectedNav: true, objects: ['c1'] } });
  const count = say('12', { phrase: 'Unexcused 12', phraseId: 'tab', place: { nav: true, selectedNav: true, objects: ['c1'] } });
  const toolbar = say('12 unexcused absences', { place: { objects: ['c1'] } });
  assert.equal(run([tabLabel, count, toolbar]).length, 1);
});

test('repeated-facts: not a repeat: the same option label in separate selects, the same button on separate forms', () => {
  assert.deepEqual(run([say('All', { place: { objects: ['s1'] } }), say('All', { place: { objects: ['s2'] } })]), []);
  assert.deepEqual(run([say('Cancel', { place: { objects: ['f1'] } }), say('Cancel', { place: { objects: ['f2'] } })]), []);
  assert.equal(run([say('Send reminder', { place: { objects: ['f1'] } }), say('Send reminder', { place: { objects: ['f1'] } })]).length, 1, 'twice in one area');
});

test('repeated-facts: the page under an open Modal is out of reach, so it is not compared', () => {
  const blanket = { ...say('x'), id: 'b1', textOnly: false, text: null, place: null, classes: [PART_CLASSES.blanket] };
  const under = say('Remove Ana P.?');
  const inside = say('Remove Ana P.?', { parent: blanket.id });
  const inside2 = say('Cancel', { parent: blanket.id });
  assert.deepEqual(run([blanket, under, inside, inside2]), []);
});

// the same number with its noun

test('repeated-facts: a Count tag and a toolbar count of the same thing are one finding that names both', () => {
  const tabLabel = say('Unexcused', { phrase: 'Unexcused 12', phraseId: 'tab', selector: 'button.plus-tab > span.plus-tab-label' });
  const count = say('12', { phrase: 'Unexcused 12', phraseId: 'tab', selector: 'span.plus-count__value' });
  const toolbar = say('12 unexcused absences', { selector: 'p.toolbar-count' });
  const [finding, ...rest] = run([tabLabel, count, toolbar]);
  assert.equal(rest.length, 0, 'the tab says its number once');
  assert.equal(finding.selector, 'span.plus-count__value');
  assert.match(finding.measured, /also at p\.toolbar-count "12 unexcused absences"/);
});

test('repeated-facts: a number beside a different noun, or a different number, is not a repeat', () => {
  const tab = say('12', { phrase: 'Unexcused 12', phraseId: 'tab' });
  assert.deepEqual(run([tab, say('12 open sessions')]), []);
  assert.deepEqual(run([tab, say('13 unexcused absences')]), []);
});

test('repeated-facts: a number matches whole, and only beside the same noun', () => {
  assert.equal(run([say('8 sessions'), say('3 of 8 sessions')]).length, 1, 'the same count inside a ratio');
  assert.deepEqual(run([say('2 sessions'), say('12 sessions')]), [], '2 is not in 12');
  assert.deepEqual(run([say('3 of 5 skills'), say('2 of 3 skills')]), [], 'the noun follows the number');
  assert.equal(run([say('8 sessions · 7 reflections'), say('8 sessions · 7 reflections')]).length, 1);
  assert.equal(run([say('done · about 2 hr 10 min left'), say('done · about 2 hr 10 min left')]).length, 1);
});

test('repeated-facts: edge: times, dates and years are not counts', () => {
  assert.deepEqual(run([say('Session 3:30 PM ET'), say('Reminder 3:30 PM ET today session'), say('Wed, Nov 13 session'), say('Nov 13 session notes'), say('Fall 2026 session'), say('Spring 2026 session')]), []);
});

test('repeated-facts: the number exemptions hold: summary and detail, a Dialog, separate rows', () => {
  const count = (n, place) => say('12 unexcused absences', { phrase: '12 unexcused absences', phraseId: `n${n}`, place });
  assert.deepEqual(run([count(1, {}), count(2, { disclosure: 'd1' })]), [], 'a collapsed summary and its list');
  assert.deepEqual(run([count(1, {}), count(2, { dialog: 'g1' })]), [], 'a Dialog');
  assert.deepEqual(run([count(1, { objects: ['o1'] }), count(2, { objects: ['o2'] })]), [], 'two rows');
  assert.equal(run([count(1, {}), count(2, {})]).length, 1, 'and the same two in the open are a repeat');
});

test('repeated-facts: the finding shape is the shared one, at the width measured', () => {
  const [finding] = run([say('Goals'), say('Goals')]);
  assert.deepEqual(Object.keys(finding).sort(), ['at', 'expected', 'label', 'measured', 'offset', 'rule', 'selector', 'severity', 'source', 'width']);
  assert.equal(finding.width, 1440);
});

// each part is its own object, generic words, wayfinding

test('repeated-facts: each Section, accordion item and row is its own object; one object repeating itself is still a repeat', () => {
  const inObject = (id) => ({ objects: [id] });
  assert.deepEqual(run([say('Status', { place: inObject('o1') }), say('Status', { place: inObject('o2') })]), []);
  assert.equal(run([say('Status', { place: inObject('o1') }), say('Status', { place: inObject('o1') })]).length, 1);
  // A Section nested in a row: the Section is the nearest object, the row the outer one.
  assert.deepEqual(run([say('Details', { place: { objects: ['sec1', 'row1'] } }), say('Details', { place: { objects: ['sec2', 'row1'] } })]), []);
});

test('repeated-facts: a generic word is not a fact; a real fact repeated still is', () => {
  assert.deepEqual(run([say('All'), say('All'), say('None'), say('None'), say('Cancel'), say('Cancel')]), []);
  assert.equal(run([say('Unexcused absences'), say('Unexcused absences')]).length, 1);
});

test('repeated-facts: a Section title matching one of its own view tabs is wayfinding', () => {
  const title = say('To do', { place: { section: 's1', heading: true, objects: ['s1'] } });
  const tab = say('To do', { place: { section: 's1', tab: true, nav: true, objects: ['s1'] } });
  assert.deepEqual(run([title, tab]), []);
  // The same words as a tab of another Section are still two places for one fact.
  const other = say('To do', { place: { section: 's2', tab: true, nav: true, objects: ['s2'] } });
  assert.equal(run([title, other]).length, 0, 'separate Sections are separate objects');
  // A heading and a plain paragraph in one Section repeating each other is a repeat.
  const para = say('To do', { place: { section: 's1', objects: ['s1'] } });
  assert.equal(run([title, para]).length, 1);
});

// fresh-sample changes

test('repeated-facts: a text is never compared with the phrase it sits in', () => {
  const tag = say('New', { phrase: 'Ana New', phraseId: 'cell1' });
  const name = say('New', { phrase: 'Ana New', phraseId: 'cell1', selector: 'span.name' });
  assert.deepEqual(run([tag, name]), []);
  assert.equal(run([say('Unexcused absences', { phraseId: 'c1' }), say('Unexcused absences', { phraseId: 'c2' })]).length, 1);
});

test('repeated-facts: a denominator is not a fact; a count still is', () => {
  const a = say('10 of 60 min', { place: { objects: ['c1'] } });
  const b = say('25 of 60 min', { place: { objects: ['c1'] } });
  assert.deepEqual(run([a, b]), []);
  assert.equal(run([say('12 unexcused absences', { place: { objects: ['c1'] } }), say('12 unexcused absences', { place: { objects: ['c1'] } })]).length, 1);
});

test('repeated-facts: view tabs, filter buttons and segmented options name where the reader is, against a heading, a row or a description', () => {
  for (const kind of ['tab', 'filter', 'segmented']) {
    const label = say('Late', { place: { [kind]: true, nav: false } });
    assert.deepEqual(run([label, say('Late', { place: { heading: true } })]), [], `${kind} against a heading`);
    assert.deepEqual(run([label, say('Late', { place: { rows: true } })]), [], `${kind} against a row`);
    assert.deepEqual(run([label, say('Late', { place: { description: true } })]), [], `${kind} against a description`);
    assert.equal(run([label, say('Late')]).length, 1, `${kind} against plain body text still repeats`);
  }
});

test('repeated-facts: a Section titled like the selected page tab is wayfinding; a tab against plain text is still a repeat', () => {
  const heading = say('To do', { place: { heading: true } });
  const selected = say('To do', { place: { tab: true, nav: true, selectedNav: true } });
  assert.deepEqual(run([selected, heading]), []);
  assert.deepEqual(run([heading, selected]), [], 'whichever comes first');
  assert.equal(run([say('To do', { place: { tab: true, nav: true, selectedNav: true } }), say('To do')]).length, 1, 'against plain text it still repeats');
});

test('repeated-facts: a Button label is an action, not a fact the title repeats; two Buttons with one label are two actions', () => {
  const title = say('Delete session', { place: { heading: true, dialog: null } });
  const confirm = say('Delete session', { place: { button: true } });
  assert.deepEqual(run([title, confirm]), []);
  assert.deepEqual(run([say('Delete session', { place: { button: true } }), say('Delete session', { place: { button: true } })]), []);
  // Two plain texts with the same words still repeat.
  assert.equal(run([say('Delete session'), say('Delete session')]).length, 1);
});
