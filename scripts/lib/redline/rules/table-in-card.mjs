/** A Table never sits inside a Card: a table sits in a Section and spans it. */

import { is } from '../parts.mjs';
import { findAncestor, indexById } from './shared.mjs';

const isTable = (e) => is(e, 'table') || is(e, 'tableContainer');

export default {
  id: 'table-in-card',
  description: 'No Table inside a Card.',
  severity: 'report',
  source: 'design-system/src/components/text-and-data-display/Table/Table.mdx § Related',
  judge({ elements }) {
    const index = indexById(elements);
    const findings = [];
    for (const table of elements.filter(isTable)) {
      // The nearest Card, or the nearest outer table: the Table container's wrapper
      // and the table it holds are one table, so only the outer one is named.
      const outer = findAncestor(table, index, (a) => is(a, 'card') || isTable(a));
      if (!outer || isTable(outer)) continue;
      findings.push({ selector: table.selector, label: table.label, expected: 'no Table inside a Card', measured: `inside the Card ${outer.selector} "${outer.label}"`, offset: null, at: table.id });
    }
    return findings;
  },
};
