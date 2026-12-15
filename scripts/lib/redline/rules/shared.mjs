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

/** The measured ancestors of an element, nearest first. */
export function* ancestors(element, index) {
  for (let a = index.get(element.parent); a; a = index.get(a.parent)) yield a;
}

/** Whether two boxes share some of their height: they sit on one line. */
export const sameLine = (a, b) => a.top < b.top + b.height && b.top < a.top + a.height;

/** The value most of `values` sit on, within the tolerance; on a tie, the first met. */
export function mode(values) {
  const counts = [];
  for (const v of values) {
    const hit = counts.find((c) => Math.abs(c.value - v) <= TOLERANCE);
    if (hit) hit.n += 1;
    else counts.push({ value: v, n: 1 });
  }
  return counts.reduce((best, c) => (c.n > best.n ? c : best), counts[0])?.value;
}

/**
 * Whether a box shadow draws a shadow: a layer that is not inset, has a blur
 * and a color that is not clear. A ring (`0 0 0 2px`) or an edge line
 * (`1px 0 0 0`) has no blur: it is a border drawn as a shadow, not a lift.
 */
export function dropsShadow(shadow) {
  if (!shadow || shadow === 'none') return false;
  // Split on the commas between layers, not those inside rgba().
  const layers = shadow.split(/,(?![^(]*\))/);
  return layers.some((layer) => {
    if (/\binset\b/.test(layer)) return false;
    const color = /rgba?\(([^)]*)\)/.exec(layer);
    if (color) {
      const parts = color[1].split(/[\s,/]+/).filter(Boolean);
      if (parts.length === 4 && Number(parts[3]) === 0) return false;
    }
    const lengths = layer.replace(/rgba?\([^)]*\)/, '').match(/-?\d*\.?\d+px/g) ?? [];
    return lengths.length >= 3 && parseFloat(lengths[2]) > 0;
  });
}

/**
 * The elements of the view a reader is in: inside the open Modal's Blanket
 * when there is one (the topmost, when there are several), since the page
 * under a Blanket is out of reach; otherwise the whole page.
 */
export function view(elements, isBlanket) {
  const index = byId(elements);
  const blankets = elements.filter(isBlanket);
  if (!blankets.length) return elements;
  const top = blankets.reduce((a, b) => ((b.zIndex ?? 0) >= (a.zIndex ?? 0) ? b : a));
  return elements.filter((e) => [...ancestors(e, index)].includes(top));
}
