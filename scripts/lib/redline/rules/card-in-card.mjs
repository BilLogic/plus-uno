/** A Card never sits inside a Card: a card's fill and edge are its own object boundary. */

import { is } from '../parts.mjs';
import { findAncestor, indexById } from './shared.mjs';

export default {
  id: 'card-in-card',
  description: 'No Card inside a Card.',
  severity: 'report',
  source: 'design-system/src/components/containers/Card/Card.mdx § Never put a card inside a card.',
  judge({ elements }) {
    const index = indexById(elements);
    const findings = [];
    for (const card of elements.filter((e) => is(e, 'card'))) {
      const outer = findAncestor(card, index, (a) => is(a, 'card'));
      if (!outer) continue;
      findings.push({ selector: card.selector, label: card.label, expected: 'no Card inside a Card', measured: `inside the Card ${outer.selector} "${outer.label}"`, offset: null, at: card.id });
    }
    return findings;
  },
};
