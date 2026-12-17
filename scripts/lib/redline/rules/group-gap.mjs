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
 * A Section header's filter row (search field and filter buttons) is one group,
 * and a Tag, checkbox or radio wrapper lays out its own content.
 *
 * A gap between groups equal to or smaller than the gap inside them fails:
 * the groups do not read apart, as in the pre-redesign Reflection form's
 * equal 12s. Larger by less than 8 is reported as weak separation. There is
 * no upper limit: the Sidebar's rows 2 apart in groups 16 apart pass.
 *
 * Both edges carry the half-pixel layout tolerance: a margin up to 0.5 still
 * counts as equal, and a margin of 7.5 (8 minus the tolerance) already counts
 * as clear, so 7.6 passes and 7.4 is weak.
 */

import { is } from '../parts.mjs';
import { TOLERANCE, groupBy, indexById, mainGap, round } from './shared.mjs';

/** Below this margin over the inside gap, groups separate only weakly. */
const CLEAR_MARGIN = 8;

/** A control's own inline content (a tab's label and count, a button's icon and text) is laid out by the control, not a group of its own. */
const OWN_CONTENT = ['tag', 'checkboxWrapper', 'checkboxRow', 'radioWrapper', 'radioRow'];
const isControlContent = (e) => Boolean(e.control || OWN_CONTENT.some((part) => is(e, part)) || e.role === 'tab' || e.role === 'button' || e.role === 'menuitem' || e.tag === 'button' || e.nav?.part === 'row');

export default {
  id: 'group-gap',
  description: 'The gap between groups is larger than the gap inside them: equal or smaller fails, larger by under 8 is weak.',
  severity: 'fail',
  source: 'design-system/src/styles/Spacing.mdx § Space between groups is larger than space inside them',
  judge({ elements }) {
    const index = indexById(elements);
    const groupsOf = groupBy(
      elements.filter((inner) => {
        const outer = index.get(inner.parent);
        return outer && !isControlContent(inner) && inner.direct && inner.direction && outer.direction === inner.direction && mainGap(inner) > 0;
      }),
      (inner) => inner.parent,
    );
    const findings = [];
    for (const [id, groups] of groupsOf) {
      const outer = index.get(id);
      const between = mainGap(outer);
      // A Section header's search field and filter buttons are one group, not two.
      if (is(outer, 'sectionFilterRow')) continue;
      // A list item is one object: the blocks inside it belong to it, whatever gap lays them out.
      if (outer.role === 'listitem' || outer.tag === 'li') continue;
      if (groups.length < 2 || !(between > 0)) continue;
      // The widest gap inside any group is the one the gap between them must clear.
      const widest = groups.reduce((a, b) => (mainGap(b) > mainGap(a) ? b : a));
      const inside = mainGap(widest);
      const margin = between - inside;
      if (margin >= CLEAR_MARGIN - TOLERANCE) continue;
      const fails = margin <= TOLERANCE;
      findings.push({
        severity: fails ? 'fail' : 'report',
        selector: outer.selector,
        label: outer.label,
        expected: fails
          ? `gap between groups larger than the ${round(inside)} inside ${widest.selector}`
          : `gap between groups at least ${round(inside + CLEAR_MARGIN)} (8 more than the ${round(inside)} inside ${widest.selector}); weak separation`,
        measured: round(between),
        offset: round(fails ? margin : margin - CLEAR_MARGIN),
        at: groups[0].id,
        second: groups[1].id,
      });
    }
    return findings;
  },
};
