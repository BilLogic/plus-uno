/**
 * The gap between groups is larger than the gap inside them.
 *
 * Groups are the flex containers a parent flex container lays out on the
 * same axis: its own children. A list nested inside an item beside other
 * content is part of that item, not a group of the outer list. The parent's
 * gap is the gap between groups, and each group's own gap is the gap inside
 * it. The parent counts as holding groups only when it lays
 * out two or more of them: a heading above one list is a different relation,
 * judged by another rule.
 *
 * A gap between groups equal to or smaller than the gap inside them fails:
 * the groups do not read apart, as in the pre-redesign Reflection form's
 * equal 12s. Larger by less than 8 is reported as weak separation. There is
 * no upper limit: the Sidebar's rows 2 apart in groups 16 apart pass.
 */

import { TOLERANCE, byId, mainGap, round } from './shared.mjs';

/** Below this margin over the inside gap, groups separate only weakly. */
const CLEAR_MARGIN = 8;

export default {
  id: 'group-gap',
  description: 'The gap between groups is larger than the gap inside them: equal or smaller fails, larger by under 8 is weak.',
  severity: 'fail',
  source: 'Reflection craft case and Bill’s ruling on the spacing source: inside a group is smaller than between groups',
  needs: ['parent', 'direct', 'direction', 'rowGap', 'columnGap', 'children'],
  judge({ elements }) {
    const index = byId(elements);
    const groupsOf = new Map();
    for (const inner of elements) {
      const outer = index.get(inner.parent);
      if (!outer || !inner.direct || !inner.direction || outer.direction !== inner.direction || !(mainGap(inner) > 0)) continue;
      if (!groupsOf.has(outer.id)) groupsOf.set(outer.id, []);
      groupsOf.get(outer.id).push(inner);
    }
    const findings = [];
    for (const [id, groups] of groupsOf) {
      const outer = index.get(id);
      const around = mainGap(outer);
      if (groups.length < 2 || !(around > 0)) continue;
      // The widest gap inside any group is the one the gap around them must clear.
      const widest = groups.reduce((a, b) => (mainGap(b) > mainGap(a) ? b : a));
      const inside = mainGap(widest);
      const margin = around - inside;
      if (margin >= CLEAR_MARGIN - TOLERANCE) continue;
      const fails = margin <= TOLERANCE;
      findings.push({
        severity: fails ? 'fail' : 'report',
        selector: outer.selector,
        label: outer.label,
        expected: fails
          ? `gap between groups larger than the ${round(inside)} inside ${widest.selector}`
          : `gap between groups at least ${round(inside + CLEAR_MARGIN)} (8 more than the ${round(inside)} inside ${widest.selector}); weak separation`,
        measured: round(around),
        offset: round(fails ? margin : margin - CLEAR_MARGIN),
      });
    }
    return findings;
  },
};
