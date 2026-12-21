/**
 * A Modal fits the screen: at least the Blanket's side pad (`--blanket-pad-x`)
 * from the sides and its top-and-bottom pad (`--blanket-pad-y`) from the top
 * and bottom, the short-screen pad when the viewport is under the height its
 * media query names, and its body at least `--modal-body-min-height` tall.
 * The values are read from the token source (`modal`).
 *
 * The screen is the Blanket the Modal sits on: the full screen, or the docs'
 * in-place stand-in Blanket, which pads the same way.
 */

import { is } from '../parts.mjs';
import { TOLERANCE, hasAncestor, indexById, round } from './shared.mjs';

export default {
  id: 'modal-fit',
  description: "A Modal keeps the Blanket's pads (--blanket-pad-x at the sides, --blanket-pad-y above and below, lower on a short screen); its body is at least --modal-body-min-height tall.",
  severity: 'report',
  source: 'design-system/src/components/containers/Modal/Modal.mdx § Sizes and § Blanket',
  judge({ elements, height }, { modal }) {
    if (!modal) return [];
    const index = indexById(elements);
    const short = modal.shortBelow !== null && height !== undefined && height < modal.shortBelow;
    const padY = short ? modal.shortPadY : modal.padY;
    const findings = [];
    for (const m of elements) {
      if (!is(m, 'modal')) continue;
      const blanket = index.get(m.parent);
      if (!blanket || !is(blanket, 'blanket')) continue;
      const s = blanket.box;
      const b = m.box;
      const room = {
        left: [b.left - s.left, modal.padX, '--blanket-pad-x'],
        right: [s.left + s.width - (b.left + b.width), modal.padX, '--blanket-pad-x'],
        top: [b.top - s.top, padY, '--blanket-pad-y'],
        bottom: [s.top + s.height - (b.top + b.height), padY, '--blanket-pad-y'],
      };
      for (const [side, [have, need, token]] of Object.entries(room)) {
        if (have >= need - TOLERANCE) continue;
        const shortNote = short && token === '--blanket-pad-y' ? `, under ${modal.shortBelow} tall` : '';
        findings.push({
          selector: m.selector,
          label: m.label,
          expected: `at least ${need} (${token}${shortNote}) from the screen's ${side} edge`,
          measured: round(have),
          offset: round(have - need),
          at: m.id,
        });
      }
      const body = elements.find((e) => is(e, 'dialogBody') && hasAncestor(e, index, (a) => a === m));
      if (body && body.box.height < modal.bodyMin - TOLERANCE) {
        findings.push({ selector: body.selector, label: m.label, expected: `a body at least ${modal.bodyMin} (--modal-body-min-height) tall`, measured: round(body.box.height), offset: round(body.box.height - modal.bodyMin), at: body.id });
      }
    }
    return findings;
  },
};
