/**
 * A Popup hangs `--popup-offset` from its trigger, aligned to the trigger's
 * edge on the side it sits, and at least `--popup-gap-screen` from the screen
 * edge. A menu (a menu or a list of options) is at least as wide as its
 * trigger, and from `--popup-min-width` to `--popup-max-width` unless the
 * trigger is wider still. The values are read from those tokens (`popup`).
 *
 * The side and alignment are the ones the positioner reports; with none
 * reported, the side is read from where the layer sits and either edge
 * counts as aligned. A layer pushed off its edge so it keeps the screen gap
 * has been kept on screen, not misaligned.
 */

import { TOLERANCE, round } from './shared.mjs';

const right = (b) => b.left + b.width;
const bottom = (b) => b.top + b.height;
const finding = (e, expected, measured, offset) => ({ selector: e.selector, label: e.label, expected, measured: round(measured), offset: round(offset), at: e.id });

/** The side the layer sits on: the one the positioner reports, else read from the boxes. */
function sideOf(p, t, reported) {
  if (reported) return reported;
  if (p.top >= bottom(t) - TOLERANCE) return 'bottom';
  if (p.left >= right(t) - TOLERANCE) return 'right';
  if (bottom(p) <= t.top + TOLERANCE) return 'top';
  return 'left';
}

/** At least the screen gap from every screen edge, whatever its trigger. */
function onScreen(e, { width, height }, popup) {
  const p = e.box;
  const room = { left: p.left, top: p.top, right: width - right(p), bottom: height - bottom(p) };
  return Object.entries(room)
    .filter(([, have]) => have < popup.screenGap - TOLERANCE)
    .map(([side, have]) => finding(e, `at least ${popup.screenGap} (--popup-gap-screen) from the screen's ${side} edge`, have, have - popup.screenGap));
}

/** The offset from the trigger on the side it sits. */
function hang(e, t, side, popup) {
  const p = e.box;
  const gap = { bottom: p.top - bottom(t), top: t.top - bottom(p), right: p.left - right(t), left: t.left - right(p) }[side];
  if (Math.abs(gap - popup.offset) <= TOLERANCE) return [];
  return [finding(e, `hangs ${popup.offset} (--popup-offset) from its trigger on the ${side}`, gap, gap - popup.offset)];
}

/** On the trigger's edge across the side it sits, unless pushed there to keep the screen gap. */
function aligned(e, t, across, screen, popup) {
  const p = e.box;
  const [lo, size, total] = across ? ['left', 'width', screen.width] : ['top', 'height', screen.height];
  const start = p[lo] - t[lo];
  const end = p[lo] + p[size] - (t[lo] + t[size]);
  const middle = p[lo] + p[size] / 2 - (t[lo] + t[size] / 2);
  const within = (n) => Math.abs(n) <= TOLERANCE;
  const align = e.popup.align;
  let off = null;
  if (align === 'start') off = within(start) ? null : { edge: 'start', offset: start };
  else if (align === 'end') off = within(end) ? null : { edge: 'end', offset: end };
  else if (align === 'center') off = within(middle) ? null : { edge: 'center', offset: middle };
  else if (!within(start) && !within(end)) off = Math.abs(start) <= Math.abs(end) ? { edge: 'start', offset: start } : { edge: 'end', offset: end };
  if (!off) return [];
  const kept = within(p[lo] - popup.screenGap) || within(total - (p[lo] + p[size]) - popup.screenGap);
  return kept ? [] : [finding(e, `aligned to the trigger's ${off.edge} edge`, off.offset, off.offset)];
}

/** A menu's width: at least its trigger, within the menu widths unless the trigger is wider. */
function menuWidth(e, t, popup) {
  if (e.role !== 'menu' && e.role !== 'listbox') return [];
  const w = e.box.width;
  const least = Math.max(popup.minWidth, t.width);
  const most = Math.max(popup.maxWidth, t.width);
  if (w < least - TOLERANCE) return [finding(e, `a menu at least ${round(least)} wide (--popup-min-width, or its trigger's width when wider)`, w, w - least)];
  if (w > most + TOLERANCE) return [finding(e, `a menu at most ${round(most)} wide (--popup-max-width, or its trigger's width when wider)`, w, w - most)];
  return [];
}

export default {
  id: 'popup-placement',
  description: "A Popup hangs --popup-offset from its trigger, on its edge, at least --popup-gap-screen from the screen; a menu is at least the trigger's width, from --popup-min-width to --popup-max-width.",
  severity: 'report',
  source:
    "design-system/src/components/containers/Popup/Popup.mdx § Hang a Popup 4 below its trigger, aligned to the trigger's edge on the side where it sits. and § Make a menu at least as wide as its trigger, from 160 up to 320.",
  judge({ elements, width, height }, { popup }) {
    if (!popup) return [];
    const screen = { width, height: height ?? Infinity };
    const findings = [];
    for (const e of elements) {
      if (!e.popup) continue;
      findings.push(...onScreen(e, screen, popup));
      const t = e.popup.trigger;
      if (!t) continue;
      const side = sideOf(e.box, t, e.popup.side);
      const across = side === 'top' || side === 'bottom';
      findings.push(...hang(e, t, side, popup), ...aligned(e, t, across, screen, popup), ...menuWidth(e, t, popup));
    }
    return findings;
  },
};
