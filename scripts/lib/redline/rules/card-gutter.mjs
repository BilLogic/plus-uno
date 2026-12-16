/**
 * Card gutter = card pad: Cards side by side sit as far apart as their own
 * padding (`--card-pad`), so the space between two cards reads the same as
 * the space inside one. The pad is the one each Card draws, measured on its
 * inner box; the gutter is the space between neighbors on one line.
 */

import { is } from '../parts.mjs';
import { TOLERANCE, groupBy, indexById, round, sameLine } from './shared.mjs';

export default {
  id: 'card-gutter',
  description: 'Cards side by side sit as far apart as their pad (the grid gutter, --card-pad; Card.mdx § Cards in a row).',
  severity: 'report',
  source: 'design-system/src/styles/Spacing.mdx § Gutter',
  judge({ elements }) {
    const index = indexById(elements);
    const padOf = new Map();
    for (const inner of elements) {
      const card = is(inner, 'cardInner') ? index.get(inner.parent) : null;
      if (card && is(card, 'card') && !padOf.has(card.id)) padOf.set(card.id, inner.inset[3]);
    }
    const byParent = groupBy(
      elements.filter((card) => is(card, 'card') && padOf.has(card.id)),
      (card) => card.parent,
    );
    const findings = [];
    for (const [parentId, cards] of byParent) {
      const parent = index.get(parentId);
      const sorted = [...cards].sort((a, b) => a.box.top - b.box.top || a.box.left - b.box.left);
      for (let i = 0; i < sorted.length; i += 1) {
        const a = sorted[i];
        const next = sorted
          .filter((b) => b !== a && sameLine(a.box, b.box) && b.box.left >= a.box.left + a.box.width - TOLERANCE)
          .sort((x, y) => x.box.left - y.box.left)[0];
        if (!next) continue;
        const gutter = next.box.left - (a.box.left + a.box.width);
        const pad = padOf.get(a.id);
        if (Math.abs(gutter - pad) <= TOLERANCE) continue;
        findings.push({
          selector: parent?.selector ?? a.selector,
          label: `${a.label} | ${next.label}`,
          expected: `a gutter equal to the cards' pad (${round(pad)})`,
          measured: round(gutter),
          offset: round(gutter - pad),
          at: { left: round(a.box.left + a.box.width), top: a.box.top, width: round(gutter), height: a.box.height },
        });
      }
    }
    return findings;
  },
};
