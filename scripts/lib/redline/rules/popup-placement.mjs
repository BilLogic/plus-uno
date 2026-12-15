/**
 * A Popup hangs `offset` (4) from its trigger, aligned to the trigger's edge
 * on the side it sits, and at least `screenGap` (8) from the screen edge. A
 * menu (a menu or a list of options) is at least as wide as its trigger, and
 * from `minWidth` to `maxWidth` (160 to 320) unless the trigger is wider still.
 * The values come from the `--popup-*` tokens (`popup`).
 *
 * The side and alignment are the ones the positioner reports; with none
 * reported, the side is read from where the layer sits and either edge
 * counts as aligned. A layer pushed off its edge so it keeps the screen gap
 * has been kept on screen, not misaligned.
 */

import { TOLERANCE, round } from './shared.mjs';

const right = (b) => b.left + b.width;
const bottom = (b) => b.top + b.height;

function gapFrom(p, t, side) {
  if (side === 'bottom') return p.top - bottom(t);
  if (side === 'top') return t.top - bottom(p);
  if (side === 'right') return p.left - right(t);
  return t.left - right(p);
}

/** How far the layer's edge sits from the trigger's edge it should align to, or null when aligned. */
function misalignment(p, t, side, align) {
  const across = side === 'top' || side === 'bottom';
  const start = across ? p.left - t.left : p.top - t.top;
  const end = across ? right(p) - right(t) : bottom(p) - bottom(t);
  const middle = across ? p.left + p.width / 2 - (t.left + t.width / 2) : p.top + p.height / 2 - (t.top + t.height / 2);
  if (align === 'start') return Math.abs(start) <= TOLERANCE ? null : { edge: 'start', offset: start };
  if (align === 'end') return Math.abs(end) <= TOLERANCE ? null : { edge: 'end', offset: end };
  if (align === 'center') return Math.abs(middle) <= TOLERANCE ? null : { edge: 'center', offset: middle };
  if (Math.abs(start) <= TOLERANCE || Math.abs(end) <= TOLERANCE) return null;
  return { edge: Math.abs(start) <= Math.abs(end) ? 'start' : 'end', offset: Math.abs(start) <= Math.abs(end) ? start : end };
}

export default {
  id: 'popup-placement',
  description: 'A Popup hangs 4 from its trigger, on its edge, 8 from the screen; a menu is at least the trigger and 160 to 320 wide.',
  severity: 'report',
  source:
    "design-system/src/templates/Popup/Popup.mdx § Hang a Popup 4 below its trigger, aligned to the trigger's edge on the side where it sits. and § Make a menu at least as wide as its trigger, from 160 up to 320.",
  judge({ elements, width, height }, { popup }) {
    if (!popup) return [];
    const findings = [];
    const add = (e, expected, measured, offset) => findings.push({ selector: e.selector, label: e.label, expected, measured: round(measured), offset: round(offset) });
    for (const e of elements) {
      if (!e.popup) continue;
      const p = e.box;
      const t = e.popup.trigger;
      const screenW = width;
      const screenH = height ?? Infinity;
      // On screen, whatever its trigger.
      const sides = { left: p.left, top: p.top, right: screenW - right(p), bottom: screenH - bottom(p) };
      for (const [side, room] of Object.entries(sides)) {
        if (room < popup.screenGap - TOLERANCE) add(e, `at least ${popup.screenGap} from the screen's ${side} edge`, room, room - popup.screenGap);
      }
      if (!t) continue;
      const side = e.popup.side ?? (p.top >= bottom(t) - TOLERANCE ? 'bottom' : p.left >= right(t) - TOLERANCE ? 'right' : bottom(p) <= t.top + TOLERANCE ? 'top' : 'left');
      const gap = gapFrom(p, t, side);
      if (Math.abs(gap - popup.offset) > TOLERANCE) add(e, `hangs ${popup.offset} from its trigger on the ${side}`, gap, gap - popup.offset);
      const off = misalignment(p, t, side, e.popup.align);
      if (off) {
        const across = side === 'top' || side === 'bottom';
        const kept = across
          ? Math.abs(p.left - popup.screenGap) <= TOLERANCE || Math.abs(screenW - right(p) - popup.screenGap) <= TOLERANCE
          : Math.abs(p.top - popup.screenGap) <= TOLERANCE || Math.abs(screenH - bottom(p) - popup.screenGap) <= TOLERANCE;
        if (!kept) add(e, `aligned to the trigger's ${off.edge} edge`, off.offset, off.offset);
      }
      const menu = e.role === 'menu' || e.role === 'listbox';
      if (menu) {
        const least = Math.max(popup.minWidth, t.width);
        const most = Math.max(popup.maxWidth, t.width);
        if (p.width < least - TOLERANCE) add(e, `a menu at least ${round(least)} wide (${popup.minWidth}, or its trigger's width when wider)`, p.width, p.width - least);
        if (p.width > most + TOLERANCE) add(e, `a menu at most ${round(most)} wide (${popup.maxWidth}, or its trigger's width when wider)`, p.width, p.width - most);
      }
    }
    return findings;
  },
};
