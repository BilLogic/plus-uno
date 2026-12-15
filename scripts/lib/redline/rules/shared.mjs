/** Shared by the redline rules: rounding and the elements a rule reads. */

/** Half a pixel: layout is fractional, and the Sidebar refresh redlines were judged to this. */
export const TOLERANCE = 0.5;

export const round = (n) => Math.round(n * 100) / 100;

/** The value in `values` closest to `value`. */
export const nearest = (value, values) => values.reduce((best, v) => (Math.abs(v - value) < Math.abs(best - value) ? v : best));

/** The gap a flex or grid container lays out between its children along its main axis, or 0. */
export function mainGap(element) {
  if (element.children < 2) return 0;
  if (element.direction === 'row') return element.columnGap;
  if (element.direction === 'column') return element.rowGap;
  return 0;
}

/** Elements by id, for walking `parent`. */
export const byId = (elements) => new Map(elements.map((e) => [e.id, e]));
