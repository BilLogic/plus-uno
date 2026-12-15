/**
 * A Modal fits the screen: at least `padX` (16) from the sides and `padY`
 * (64) from the top and bottom, or `shortPadY` (24) when the viewport is
 * under `shortBelow` (640) tall, and its body at least `bodyMin` (80) tall.
 * The values are the Blanket's pads and the body's minimum height from the
 * token source (`modal`).
 *
 * The screen is the Blanket the Modal sits on: the full screen, or the docs'
 * in-place stand-in Blanket, which pads the same way.
 */

import { is } from '../parts.mjs';
import { TOLERANCE, ancestors, byId, round } from './shared.mjs';

export default {
  id: 'modal-fit',
  description: 'A Modal sits 16 from the sides and 64 from top and bottom (24 under 640 tall); its body is at least 80 tall.',
  severity: 'report',
  source: 'design-system/src/templates/Modal/Modal.mdx § Sizes and § Blanket',
  judge({ elements, height }, { modal }) {
    if (!modal) return [];
    const index = byId(elements);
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
        left: [b.left - s.left, modal.padX],
        right: [s.left + s.width - (b.left + b.width), modal.padX],
        top: [b.top - s.top, padY],
        bottom: [s.top + s.height - (b.top + b.height), padY],
      };
      for (const [side, [have, need]] of Object.entries(room)) {
        if (have >= need - TOLERANCE) continue;
        findings.push({
          selector: m.selector,
          label: m.label,
          expected: `at least ${need} from the screen's ${side} edge${side === 'top' || side === 'bottom' ? (short ? ` (under ${modal.shortBelow} tall)` : '') : ''}`,
          measured: round(have),
          offset: round(have - need),
        });
      }
      const body = elements.find((e) => is(e, 'dialogBody') && [...ancestors(e, index)].includes(m));
      if (body && body.box.height < modal.bodyMin - TOLERANCE) {
        findings.push({ selector: body.selector, label: m.label, expected: `a body at least ${modal.bodyMin} tall`, measured: round(body.box.height), offset: round(body.box.height - modal.bodyMin) });
      }
    }
    return findings;
  },
};
