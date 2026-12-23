/**
 * Overlays that are part of the page stack on one ladder: overlay (the
 * floating Sidebar), dialog (a floating Panel), menu (a popup held in a
 * container), Blanket, Flag, bottom to top, each step a `--layer-*` token
 * (`layers`, read from the token source). One in the browser's top layer has
 * no z-index, and is not judged.
 *
 * The part that carries a layer is the positioned one: a Popup's surface,
 * the Blanket, the Flag container. It sits on its step when
 * its z-index is the step's value, exactly: the ladder is strict. A carrier
 * on another step's value is named with the step it should sit on; one on a
 * value the ladder does not hold is named with the value and the nearest
 * step. The docs' in-place stand-in Blanket is not a layer.
 */

import { is } from '../parts.mjs';
import { TOLERANCE, nearest, round } from './shared.mjs';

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
  description: 'Each overlay sits on its own step of the ladder, exactly: overlay, dialog, menu, Blanket, Flag; the Frame offsets are accepted.',
  severity: 'report',
  source: 'design-system/src/styles/ElevationLayerSystem.mdx § Layer 3 · Non-blocking overlay and § Layer 4 · Blocking overlay and § Not a layer',
  judge({ elements }, { layers = [] }) {
    const findings = [];
    for (const e of elements) {
      if (e.zIndex === null || e.zIndex === undefined || is(e, 'blanketInline')) continue;
      const steps = layers.filter((s) => s.carriers.some((part) => is(e, part)));
      if (!steps.length) continue;
      const step = steps[0];
      const accepted = steps.flatMap((s) => [s.value, ...(s.accepts ?? [])]);
      if (accepted.some((v) => Math.abs(e.zIndex - v) <= TOLERANCE)) continue;
      findings.push({
        selector: e.selector,
        label: e.label,
        expected: `z-index ${steps.map((s) => `${s.value} (${s.token}), the ${s.step} step`).join(' or ')}; ${whereItSits(e.zIndex, layers)}`,
        measured: e.zIndex,
        offset: round(e.zIndex - nearest(e.zIndex, accepted)),
        at: e.id,
      });
    }
    return findings;
  },
};
