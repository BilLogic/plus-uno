/** A Table never sits inside a Card: a table sits in a Section and spans it. */

import { is } from '../parts.mjs';
import { ancestors, byId } from './shared.mjs';

const isTable = (e) => is(e, 'table') || is(e, 'tableTemplate');

export default {
  id: 'table-in-card',
  description: 'No Table inside a Card.',
  severity: 'report',
  source: 'design-system/src/templates/Table/Table.mdx § Related',
  judge({ elements }) {
    const index = byId(elements);
    const findings = [];
    for (const table of elements.filter(isTable)) {
      const above = [...ancestors(table, index)];
      const card = above.find((a) => is(a, 'card'));
      if (!card) continue;
      // The Table template's wrapper and the table it holds are one table: name the outer one.
      const cut = above.indexOf(card);
      if (above.slice(0, cut).some(isTable)) continue;
      findings.push({ selector: table.selector, label: table.label, expected: 'no Table inside a Card', measured: `inside the Card ${card.selector} "${card.label}"`, offset: null });
    }
    return findings;
  },
};
