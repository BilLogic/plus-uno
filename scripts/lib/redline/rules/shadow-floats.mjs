/**
 * A shadow only on something that floats.
 *
 * The Frame and the Page are flat; a shadow is what lifts an overlay off
 * them. So a box drawing a shadow (a blurred layer: a ring or an edge line
 * drawn as a shadow is a border, not a lift) must float: sit out of flow over
 * the page (fixed, sticky, or absolute on a layer), be or sit inside an
 * overlay part (`OVERLAY_PARTS`: a Blanket, a Popup, a Flag, a Tooltip, the
 * floating Sidebar or a Panel, the raised or dragged Card).
 */

import { OVERLAY_PARTS, is } from '../parts.mjs';
import { dropsShadow, hasAncestor, indexById } from './shared.mjs';

// ElevationUsage.mdx names these as Raised: the Range thumb, the current Carousel slide and an elevated Tag (Tag.mdx § Elevated); a Flag is a Layer 3 overlay (Flag.mdx § Surface); a Dialog surface floats on its own.
const LIFTS = [...OVERLAY_PARTS, 'dialog', 'rangeThumb', 'carouselSlideActive', 'tagElevated', 'flag'];
const overlay = (e) => LIFTS.some((part) => is(e, part));

export default {
  id: 'shadow-floats',
  description: 'A shadow only on something that floats over the page.',
  severity: 'report',
  source: 'design-system/src/styles/ElevationLayerSystem.mdx § Layer 1 · Page and § Layer 3 · Non-blocking overlay',
  judge({ elements }) {
    const index = indexById(elements);
    const findings = [];
    for (const e of elements) {
      if (!dropsShadow(e.shadow) || e.floats || overlay(e) || hasAncestor(e, index, overlay)) continue;
      findings.push({ selector: e.selector, label: e.label, expected: 'no shadow on a box in the page flow; only an overlay or the raised Card lifts', measured: e.shadow, offset: null, at: e.id });
    }
    return findings;
  },
};
