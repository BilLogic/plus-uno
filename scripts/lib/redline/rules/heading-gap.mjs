/**
 * A heading sits farther from its list than the list's items sit from each
 * other: the heading is not part of the list, so space must say so.
 *
 * The heading is the one the measure step found labelling the list (the
 * element just before it that is a heading, or holds the list's label). The
 * items' gap is the one most consecutive items share; the heading's gap runs
 * from its bottom to the first item's top. Equal or smaller is reported.
 */

import { TOLERANCE, mode, round } from './shared.mjs';

export default {
  id: 'heading-gap',
  description: "A heading sits farther from its list than the list's items sit from each other.",
  severity: 'report',
  source: 'design-system/src/styles/Spacing.mdx § Hierarchy',
  judge({ elements }) {
    const findings = [];
    for (const list of elements) {
      if (!list.heading || !list.items || list.items.length < 2) continue;
      const items = [...list.items].sort((a, b) => a.top - b.top);
      const gaps = [];
      for (let i = 1; i < items.length; i += 1) {
        const gap = items[i].top - (items[i - 1].top + items[i - 1].height);
        if (gap >= -TOLERANCE) gaps.push(gap);
      }
      // Items side by side are not a stacked list.
      if (gaps.length < items.length - 1) continue;
      const between = Math.max(0, mode(gaps));
      const fromHeading = items[0].top - (list.heading.top + list.heading.height);
      if (fromHeading > between + TOLERANCE) continue;
      findings.push({
        selector: list.selector,
        label: list.heading.label,
        expected: `heading farther from its list than the ${round(between)} between its items`,
        measured: round(fromHeading),
        offset: round(fromHeading - between),
        at: list.id,
        second: list.heading.id ?? { left: list.heading.left, top: list.heading.top, width: list.heading.width, height: list.heading.height },
      });
    }
    return findings;
  },
};
