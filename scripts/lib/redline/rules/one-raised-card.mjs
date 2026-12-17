/**
 * One floating card per view.
 *
 * The raised Card is the one card a view is about, placed first in reading
 * order; a dragged Card floats too. Every floating Card after the first is
 * named.
 */

import { is } from '../parts.mjs';
import { elementsInView } from './shared.mjs';

export default {
  id: 'one-raised-card',
  description: 'At most one floating (raised or dragged) Card per view.',
  severity: 'report',
  source: 'design-system/src/styles/ElevationLayerSystem.mdx § Raised',
  judge({ elements }, { gallery = false } = {}) {
    // A gallery story (`parameters.redline.gallery`) shows many examples side by side, not one view.
    if (gallery) return [];
    const cards = elementsInView(elements, (e) => is(e, 'blanket')).filter((e) => is(e, 'card') && (is(e, 'cardRaised') || is(e, 'cardDragging')));
    if (cards.length < 2) return [];
    const [first, ...rest] = cards;
    return rest.map((c) => ({
      selector: c.selector,
      label: c.label,
      expected: `one floating Card per view; "${first.label}" floats first`,
      measured: cards.length,
      offset: cards.length - 1,
      at: c.id,
    }));
  },
};
