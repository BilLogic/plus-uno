/**
 * The gate's evidence: each rule the runner holds at fail severity is seen
 * failing a deliberately bad measured case and staying quiet on its good twin.
 * A rule is promoted only with a pair here (and the rendered bad case in the
 * `CraftBreaks` fixture story, measured by the live test in
 * `scripts/redline-stories.test.mjs`).
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { el, VALUES } from './fixtures.mjs';
import { judge } from './judge.mjs';
import { PART_CLASSES } from './parts.mjs';
import { RULES } from './rules/index.mjs';
import { PROMOTED_FAIL_RULES, exitCodeOf, rulesForRunner } from './runner.mjs';

const part = (name, props = {}) => el({ ...props, classes: [...(props.classes ?? []), PART_CLASSES[name]] });
const box = (left, top, width, height) => ({ left, top, width, height });
const item = (left, top, width, height) => ({ ...box(left, top, width, height), selector: `i${left}-${top}`, label: `item ${top}`, stack: false, lines: 1 });
const raised = (label, props = {}) => part('card', { classes: [PART_CLASSES.cardRaised], label, ...props });

/** One bad and one good set of measured elements per promoted rule. */
const CASES = {
  'card-in-card': () => {
    const outer = part('card', { label: 'Week' });
    return { bad: [outer, part('card', { parent: outer.id, label: 'Session' })], good: [outer, part('card')] };
  },
  'heading-gap': () => {
    const list = (headingBottom) => el({ heading: { ...box(12, headingBottom - 16, 216, 16), label: 'Training' }, items: [item(12, 204, 216, 32), item(12, 238, 216, 32)], selector: 'ul.list' });
    return { bad: [list(202)], good: [list(196)] };
  },
  'one-raised-card': () => ({ bad: [raised('Today'), raised('This week')], good: [raised('Today'), part('card')] }),
  'one-selected': () => {
    const nav = el({ tag: 'nav', selector: 'nav.sidebar' });
    return {
      bad: [nav, el({ parent: nav.id, selected: true, label: 'Home' }), el({ parent: nav.id, selected: true, label: 'Sessions' })],
      good: [nav, el({ parent: nav.id, selected: true }), el({ parent: nav.id })],
    };
  },
  'page-fits': () => {
    const page = (props) => part('frameSurface', { pageFit: { room: 375, content: 375, widest: null, hidden: [], ...props } });
    return { bad: [page({ content: 768, widest: { selector: 'div.steps', label: 'Steps' }, hidden: [{ selector: 'button.go', label: 'Continue', cut: 40 }] })], good: [page()] };
  },
  'tabular-numbers': () => ({
    bad: [el({ classes: [PART_CLASSES.countTag], fontVariantNumeric: 'normal' })],
    good: [el({ classes: [PART_CLASSES.countTag], fontVariantNumeric: 'tabular-nums' })],
  }),
  'truncation-intent': () => ({
    bad: [el({ cardTitle: true, whiteSpace: 'nowrap', textOverflow: 'ellipsis' })],
    good: [el({ cardTitle: true, whiteSpace: 'normal', textOverflow: 'clip' })],
  }),
};

const measure = (elements) => ({ width: 1440, height: 900, elements });

test('every promoted rule has a bad and a good case here, and no case is for a rule left at report', () => {
  assert.deepEqual(Object.keys(CASES).sort(), [...PROMOTED_FAIL_RULES].sort());
});

for (const id of Object.keys(CASES)) {
  test(`${id}: the gate fails a bad case and stays quiet on the good one`, () => {
    const { bad, good } = CASES[id]();
    const rules = rulesForRunner(RULES.filter((r) => r.id === id));
    const failed = judge(measure(bad), { ...VALUES, rules });
    assert.ok(failed.length > 0, 'the bad case is found');
    assert.ok(failed.every((f) => f.rule === id && f.severity === 'fail'), 'at fail severity');
    assert.equal(exitCodeOf([{ id: 'bad', findings: failed }]), 1, 'and it exits 1');
    assert.deepEqual(judge(measure(good), { ...VALUES, rules }), [], 'the good case is quiet');
  });
}
