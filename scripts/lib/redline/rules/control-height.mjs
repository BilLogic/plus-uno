/**
 * Controls use the allowed heights, and controls on one row share a height.
 *
 * A Button's height is one of the control roles it binds, a single-line
 * field's one of its own (24, 32 or 48 and 32 or 40 today; the judge is
 * handed them from the token source, `controlHeights`). A row is the
 * controls a flex row lays out side by side, their vertical extents
 * overlapping. A control belongs to the nearest flex row above it, reached
 * through wrappers that hold no other control (a field inside its label
 * stack sits in the row the stack sits in). One positioned out of flow, like
 * a button laid over a row, is not laid out by it. The height most of a row's
 * controls share is the row's, and each one off it is named. A gallery story
 * (`parameters.redline.gallery`) shows sizes side by side, so only the allowed
 * heights are judged there.
 */

import { TOLERANCE, indexById, isButton, nearest, round } from './shared.mjs';

const list = (values) => `${values.slice(0, -1).join(', ')} or ${values.at(-1)}`;

const overlaps = (a, b) => a.top < b.top + b.height && b.top < a.top + a.height;

/** The height most controls in a row share; on a tie, the taller. */
function rowHeight(controls) {
  const counts = new Map();
  for (const c of controls) {
    const h = round(c.box.height);
    const key = [...counts.keys()].find((k) => Math.abs(k - h) <= TOLERANCE) ?? h;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0][0];
}

export default {
  id: 'control-height',
  description: 'Each control is one of the heights its kind binds; controls on one row share a height.',
  severity: 'report',
  source: 'design-system/src/styles/Dimensions.mdx § Controls side by side',
  judge({ elements }, { heights, gallery = false }) {
    const findings = [];
    // A bare <button> is a tab, a row or a day: its height is its own spec's, not a Button's.
    const controls = elements.filter((e) => heights[e.control] && (e.control !== 'button' || isButton(e)));
    for (const c of controls) {
      const allowed = heights[c.control];
      const height = c.box.height;
      const to = nearest(height, allowed);
      if (Math.abs(height - to) > TOLERANCE) {
        findings.push({
          selector: c.selector,
          label: c.label,
          expected: `${c.control} height ${list(allowed)}`,
          measured: round(height),
          offset: round(height - to),
          at: c.id,
        });
      }
    }
    // A gallery story (`parameters.redline.gallery`) sets sizes side by side on purpose: no row shares one height there.
    if (gallery) return findings;
    const index = indexById(elements);
    const controlsWithin = new Map();
    for (const c of controls) for (let a = index.get(c.parent); a; a = index.get(a.parent)) controlsWithin.set(a.id, (controlsWithin.get(a.id) ?? 0) + 1);
    const rowOf = (c) => {
      if (c.positioned) return null;
      for (let a = index.get(c.parent); a; a = index.get(a.parent)) {
        if (a.direction === 'row') return a.id;
        if (a.positioned || controlsWithin.get(a.id) > 1) return null;
      }
      return null;
    };
    const rows = new Map();
    for (const c of controls) {
      const row = rowOf(c);
      if (!row) continue;
      if (!rows.has(row)) rows.set(row, []);
      rows.get(row).push(c);
    }
    for (const members of rows.values()) {
      // Only the controls that sit side by side: a wrapped second line is its own row.
      // A compact (24) button in a component's own action bar or a Card footer is right beside a 32 one.
      const line = members.filter((c) => members.some((o) => o !== c && overlaps(c.box, o.box)) && !(c.inActionBar && Math.abs(c.box.height - 24) <= TOLERANCE));
      if (line.length < 2) continue;
      const shared = rowHeight(line);
      for (const c of line) {
        const offset = round(c.box.height - shared);
        if (Math.abs(offset) <= TOLERANCE) continue;
        findings.push({ selector: c.selector, label: c.label, expected: `one height per row: ${shared}`, measured: round(c.box.height), offset, at: c.id });
      }
    }
    return findings;
  },
};
