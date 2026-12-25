/**
 * A page never scrolls sideways: the Frame's Page (`.plus-frame__surface`) is
 * as wide as what it holds. A wide table scrolls inside its own box, and that is
 * not the page. On a phone, under 768, each Primary is also whole on screen,
 * even inside a table that scrolls. The runner reads this rule at 375 and 320
 * on the stories that promise it (`parameters.redline.phone`).
 */

import { TOLERANCE, round } from './shared.mjs';

/** Where a page counts as a phone's: the narrowest width designed for. */
const PHONE_BELOW = 768;

export default {
  id: 'page-fits',
  description: 'The page does not scroll sideways (a wide table scrolls inside its own box), and under 768 each Primary is whole on screen.',
  severity: 'report',
  phone: true,
  source: 'design-system/src/styles/Grid.mdx § Below 768',
  judge({ elements, width }) {
    const findings = [];
    for (const e of elements) {
      if (!e.pageFit) continue;
      const { room, content, widest, hidden } = e.pageFit;
      if (content > room + 1) {
        findings.push({
          selector: widest?.selector ?? e.selector,
          label: widest?.label ?? e.label,
          expected: `a page no wider than its ${round(room)}`,
          measured: round(content),
          offset: round(content - room),
          at: e.id,
        });
      }
      if (width >= PHONE_BELOW) continue;
      for (const action of hidden) {
        if (action.cut <= TOLERANCE) continue;
        findings.push({
          selector: action.selector,
          label: action.label,
          expected: 'a Primary whole on screen, without scrolling sideways',
          measured: `${round(action.cut)} past the edge`,
          offset: round(action.cut),
          at: e.id,
        });
      }
    }
    return findings;
  },
};
