/** Shared by the redline rules: rounding and the elements a rule reads. */

import { is } from '../parts.mjs';

/** Half a pixel: layout is fractional, and the Sidebar refresh redlines were judged to this. */
export const TOLERANCE = 0.5;

export const round = (n) => Math.round(n * 100) / 100;

/** A box object from an item with left, top, width, and height. */
export const boxOf = (item) => ({ left: item.left, top: item.top, width: item.width, height: item.height });

/** Vertical and horizontal average inset (`padY`, `padX`) when `element.inset` has four sides, else `null`. */
export function padOf(element) {
  if (!Array.isArray(element.inset) || element.inset.length < 4) return null;
  return {
    padY: (element.inset[0] + element.inset[2]) / 2,
    padX: (element.inset[1] + element.inset[3]) / 2,
  };
}

/**
 * Whether a measured element is a PLUS Button (`.plus-btn`). Another
 * `<button>` is a different part (a Sidebar row, a tab, a menu row, a Calendar
 * day, a Tag, a pagination page) and answers to the rule its own spec names.
 */
export const isButton = (element) => is(element, 'button');

/** Whether a measured element is a field control. */
export const isField = (element) =>
  Boolean(element.control === 'field' || is(element, 'field'));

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
export const indexById = (elements) => new Map(elements.map((e) => [e.id, e]));

/** The measured ancestors of an element, nearest first. */
export function* ancestors(element, index) {
  for (let a = index.get(element.parent); a; a = index.get(a.parent)) yield a;
}

/** The nearest ancestor that matches `pred`, or undefined. */
export function findAncestor(element, index, pred) {
  for (const a of ancestors(element, index)) if (pred(a)) return a;
  return undefined;
}

/** Whether some ancestor matches `pred`. */
export const hasAncestor = (element, index, pred) => findAncestor(element, index, pred) !== undefined;

/** `items` in a Map by `keyOf(item)`, each key's items in their order; an item whose key is undefined is left out. */
export function groupBy(items, keyOf) {
  const groups = new Map();
  for (const item of items) {
    const key = keyOf(item);
    if (key === undefined) continue;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  }
  return groups;
}

/** Whether two boxes share some of their height: they sit on one line. */
export const sameLine = (a, b) => a.top < b.top + b.height && b.top < a.top + a.height;

/**
 * The values the most of `values` sit on, within the tolerance, in the order
 * first met: one value when one wins, several on a tie.
 */
export function modes(values) {
  const counts = [];
  for (const v of values) {
    const hit = counts.find((c) => Math.abs(c.value - v) <= TOLERANCE);
    if (hit) hit.n += 1;
    else counts.push({ value: v, n: 1 });
  }
  const most = Math.max(0, ...counts.map((c) => c.n));
  return counts.filter((c) => c.n === most).map((c) => c.value);
}

/** The value most of `values` sit on, within the tolerance; on a tie, the first met. */
export const mode = (values) => modes(values)[0];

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
export function elementsInView(elements, isBlanket) {
  const index = indexById(elements);
  const blankets = elements.filter(isBlanket);
  if (!blankets.length) return elements;
  const top = blankets.reduce((a, b) => ((b.zIndex ?? 0) >= (a.zIndex ?? 0) ? b : a));
  return elements.filter((e) => hasAncestor(e, index, (a) => a === top));
}

/**
 * The rows of a repeated list, in order from the top: the measured rows that
 * share one `listId` (the element their DOM parent is), when there are at
 * least three and they stack in one column (each starts at the left the others
 * do and below the one before it). Anything else is not a list a reader runs
 * a finger down.
 */
export function listsOf(elements) {
  const lists = [];
  for (const rows of groupBy(elements.filter((e) => e.listId && e.axes), (e) => e.listId).values()) {
    if (rows.length < 3) continue;
    const ordered = [...rows].sort((a, b) => a.box.top - b.box.top);
    const column = ordered.every((r, i) => Math.abs(r.box.left - ordered[0].box.left) <= 1 && (i === 0 || r.box.top >= ordered[i - 1].box.top + ordered[i - 1].box.height - TOLERANCE));
    // A list of code lines (their height is their wrapping) or of rows that hold controls of different sizes (a size demo) has no one pitch or axis by design.
    const sizes = ordered.filter((r) => r.axes.controls?.length).map((r) => Math.max(...r.axes.controls));
    const showsSizes = sizes.some((s) => Math.abs(s - sizes[0]) > TOLERANCE);
    if (column && !showsSizes && !ordered.some((r) => r.axes.inCode)) lists.push(ordered);
  }
  return lists;
}
