/**
 * A shadow only on something that floats.
 *
 * The Frame and the Page are flat; a shadow is what lifts an overlay off
 * them. So a box drawing a shadow (a blurred layer: a ring or an edge line
 * drawn as a shadow is a border, not a lift) must float: sit out of flow over
 * the page (fixed, sticky, or absolute on a layer), sit inside an overlay
 * (a Blanket, a Popup, a Flag, a Tooltip, the floating Sidebar or a Panel),
 * or be the raised or dragged Card.
 */

import { LAYER_LADDER, is } from '../parts.mjs';
import { ancestors, byId, dropsShadow } from './shared.mjs';

const OVERLAYS = [...new Set([...LAYER_LADDER.flatMap((s) => s.carriers), 'blanketInline', 'popup', 'menu', 'listbox', 'cardRaised', 'cardDragging'])];
const overlay = (e) => OVERLAYS.some((part) => is(e, part));

export default {
  id: 'shadow-floats',
  description: 'A shadow only on something that floats over the page.',
  severity: 'report',
  source: 'design-system/src/styles/ElevationLayerSystem.mdx § Layer 1 · Page and § Layer 3 · Non-blocking overlay',
  judge({ elements }) {
    const index = byId(elements);
    const findings = [];
    for (const e of elements) {
      if (!dropsShadow(e.shadow) || e.floats || overlay(e)) continue;
      if ([...ancestors(e, index)].some(overlay)) continue;
      findings.push({ selector: e.selector, label: e.label, expected: 'no shadow on a box in the page flow; only an overlay or the raised Card lifts', measured: e.shadow, offset: null });
    }
    return findings;
  },
};

