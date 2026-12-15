/**
 * Gaps inside a group are smaller than the gaps between groups: 2 to 3 times.
 *
 * A group is a flex container whose nearest measured ancestor is another flex
 * container on the same axis. The ancestor's gap is the gap between groups;
 * the group's own gap is the gap inside it. Equal gaps everywhere, the
 * pre-redesign Reflection form, is the failure this names.
 */

import { TOLERANCE, byId, mainGap, round } from './shared.mjs';

const LOW = 2;
const HIGH = 3;

export default {
  id: 'group-gap',
  description: 'The gap between groups is 2 to 3 times the gap inside them.',
  severity: 'report',
  source: 'Reflection craft case: inside a group is smaller than between groups, 2 to 3 times',
  needs: ['parent', 'direction', 'rowGap', 'columnGap', 'children'],
  judge({ elements }) {
    const index = byId(elements);
    const findings = [];
    const seen = new Set();
    for (const inner of elements) {
      const outer = index.get(inner.parent);
      if (!outer || !inner.direction || outer.direction !== inner.direction) continue;
      const inside = mainGap(inner);
      const around = mainGap(outer);
      if (!(inside > 0) || !(around > 0)) continue;
      const min = inside * LOW;
      const max = inside * HIGH;
      let offset = 0;
      if (around < min - TOLERANCE) offset = around - min;
      else if (around > max + TOLERANCE) offset = around - max;
      if (!offset) continue;
      // One finding per container and inside gap: three equal questions in one form are one redline.
      const key = `${outer.id}|${inside}`;
      if (seen.has(key)) continue;
      seen.add(key);
      findings.push({
        selector: outer.selector,
        label: outer.label,
        expected: `gap between groups ${round(min)} to ${round(max)} (2 to 3 times the ${round(inside)} inside ${inner.selector})`,
        measured: round(around),
        offset: round(offset),
      });
    }
    return findings;
  },
};
