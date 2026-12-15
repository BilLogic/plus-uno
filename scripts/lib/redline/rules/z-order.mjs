/**
 * Overlays stack on one ladder: overlay (the floating Sidebar and Panels),
 * menu (every Popup), Blanket, Modal, Flag, Tooltip, bottom to top, each step
 * a `--layer-*` token (`layers`, read from the token source).
 *
 * The part that carries a layer is the positioned one: a Popup's positioner,
 * the Blanket, the Modal on it, the Flag container. It sits on its step when
 * its z-index is at least the step and below the next step up, so a local
 * offset inside a step (the Frame lifts a peeking Panel 3 over the floating
 * Sidebar) keeps its place. A Modal is only a carrier on a real Blanket; the
 * docs' in-place stand-in Blanket is not a layer.
 */

import { is } from '../parts.mjs';
import { byId, round } from './shared.mjs';

export default {
  id: 'z-order',
  description: 'Each overlay sits on its step of the ladder: overlay, menu, Blanket, Modal, Flag, Tooltip.',
  severity: 'report',
  source: 'design-system/src/styles/ElevationLayerSystem.mdx § Layer 3 · Non-blocking overlay and § Layer 4 · Blocking overlay and § Not a layer',
  judge({ elements }, { layers = [] }) {
    const index = byId(elements);
    const findings = [];
    for (const e of elements) {
      if (e.zIndex === null || e.zIndex === undefined || is(e, 'blanketInline')) continue;
      const at = layers.findIndex((step) => step.carriers.some((part) => is(e, part)));
      if (at === -1) continue;
      const step = layers[at];
      if (step.carriers.includes('modal')) {
        const parent = index.get(e.parent);
        if (!parent || !is(parent, 'blanket') || is(parent, 'blanketInline')) continue;
      }
      const next = layers[at + 1];
      if (e.zIndex >= step.value && (!next || e.zIndex < next.value)) continue;
      findings.push({
        selector: e.selector,
        label: e.label,
        expected: next
          ? `z-index on the ${step.step} step: ${step.value} (${step.token}) up to below the ${next.step} at ${next.value}`
          : `z-index on the ${step.step} step: ${step.value} (${step.token}) or above`,
        measured: e.zIndex,
        offset: round(e.zIndex - step.value),
      });
    }
    return findings;
  },
};
