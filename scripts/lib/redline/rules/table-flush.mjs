/**
 * A table spans its Section: its first and last cells sit flush with the
 * Section's edges. The edge is the Section column the table sits in (the
 * content, or its main or side column). A table wider than the box it
 * scrolls in has no right edge to meet, so only its first cell is judged.
 */

import { TOLERANCE, round } from './shared.mjs';

export default {
  id: 'table-flush',
  description: "A table's first and last cells sit flush with the Section edge.",
  severity: 'report',
  source: 'design-system/src/components/text-and-data-display/Table/Table.mdx § Usage',
  judge({ elements }) {
    const findings = [];
    for (const t of elements) {
      if (!t.table?.edge) continue;
      const { cells, edge, overflows } = t.table;
      const start = round(cells.left - edge.left);
      if (Math.abs(start) > TOLERANCE) {
        findings.push({ selector: t.selector, label: t.label, expected: `first cell flush with the Section's start edge (${round(edge.left)})`, measured: round(cells.left), offset: start, at: t.id });
      }
      const end = round(cells.right - edge.right);
      if (!overflows && Math.abs(end) > TOLERANCE) {
        findings.push({ selector: t.selector, label: t.label, expected: `last cell flush with the Section's end edge (${round(edge.right)})`, measured: round(cells.right), offset: end, at: t.id });
      }
    }
    return findings;
  },
};
