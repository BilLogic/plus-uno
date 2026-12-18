/**
 * A heading reads as the head of its list. Either it sits farther from its
 * list than the list's items sit from each other, or it is a full row in the
 * list's own rhythm: as tall as an item, so its own padding does the spacing,
 * the same gap below it as between the items, and the larger gap above it
 * (the group gap) tying it to the rows it heads. Closer than the items is
 * always reported.
 *
 * The heading is the one the measure step found labelling the list (the
 * element just before it that is a heading, or holds the list's label). The
 * items' gap is the one most consecutive items share; the heading's gap runs
 * from its bottom to the first item's top. Equal or smaller is reported.
 */

import { TOLERANCE, mode, round } from './shared.mjs';

// The smallest control height (control-sm): the least a heading can be and still read as a row.
const SMALLEST_ROW = 24;

export default {
  id: 'heading-gap',
  description: "A heading sits farther from its list than its items sit from each other, or is a full row in the list's rhythm.",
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
      // A heading as tall as the items is a row of the list: the items' gap is enough.
      // An item that is itself a block of rows (a parent with its children) is taller than one row: measure single rows only.
      // When every item is such a block, a row is at least the smallest control height.
      const rows = items.filter((item) => !item.stack);
      const rowHeight = rows.length ? Math.min(...rows.map((item) => item.height)) : SMALLEST_ROW;
      if (list.heading.height >= rowHeight - TOLERANCE && fromHeading >= between - TOLERANCE) continue;
      findings.push({
        selector: list.selector,
        label: list.heading.label,
        expected: `heading farther from its list than the ${round(between)} between its items, or a full row ${round(between)} above it`,
        measured: round(fromHeading),
        offset: round(fromHeading - between),
        at: list.id,
        second: list.heading.id ?? { left: list.heading.left, top: list.heading.top, width: list.heading.width, height: list.heading.height },
      });
    }
    return findings;
  },
};
