/**
 * Overlays stack on one ladder: overlay (the floating Sidebar and Panels),
 * menu (every Popup), Blanket, Modal, Flag, Tooltip, bottom to top, each step
 * a `--layer-*` token (`layers`, read from the token source).
 *
 * The part that carries a layer is the positioned one: a Popup's positioner,
 * the Blanket, the Modal on it, the Flag container. It sits on its step when
 * its z-index is the step's value, exactly: the ladder is strict. A carrier
 * on another step's value is named with the step it should sit on; one on a
 * value the ladder does not hold is named with the value and the nearest
 * step. A Modal is only a carrier on a real Blanket; the docs' in-place
 * stand-in Blanket is not a layer.
 */

import { is } from '../parts.mjs';
import { TOLERANCE, indexById, nearest, round } from './shared.mjs';

/** Why a z-index is off its step: on another step, or off the ladder with its nearest step. */
function whereItSits(zIndex, layers) {
  const on = layers.find((s) => Math.abs(s.value - zIndex) <= TOLERANCE);
  if (on) return `on the ${on.step} step instead`;
  const close = nearest(zIndex, layers.map((s) => s.value));
  const step = layers.find((s) => s.value === close);
  return `${zIndex} is off the ladder; the nearest step is ${step.step} at ${step.value} (${step.token})`;
}

export default {
  id: 'z-order',
  description: 'Each overlay sits on its own step of the ladder, exactly: overlay, menu, Blanket, Modal, Flag, Tooltip.',
  severity: 'report',
  source: 'design-system/src/styles/ElevationLayerSystem.mdx § Layer 3 · Non-blocking overlay and § Layer 4 · Blocking overlay and § Not a layer',
  judge({ elements }, { layers = [] }) {
    const index = indexById(elements);
    const findings = [];
    for (const e of elements) {
      if (e.zIndex === null || e.zIndex === undefined || is(e, 'blanketInline')) continue;
      const step = layers.find((s) => s.carriers.some((part) => is(e, part)));
      if (!step) continue;
      if (step.carriers.includes('modal')) {
        const parent = index.get(e.parent);
        if (!parent || !is(parent, 'blanket') || is(parent, 'blanketInline')) continue;
      }
      if (Math.abs(e.zIndex - step.value) <= TOLERANCE) continue;
      findings.push({
        selector: e.selector,
        label: e.label,
        expected: `z-index ${step.value} (${step.token}), the ${step.step} step; ${whereItSits(e.zIndex, layers)}`,
        measured: e.zIndex,
        offset: round(e.zIndex - step.value),
      });
    }
    return findings;
  },
};
