/**
 * The rows of a list share one pitch.
 *
 * Pitch is top to top. In a repeated list (the same rows `list-axes` reads)
 * each row sits one pitch under the one before it, within a pixel; a row whose
 * box is taller than its siblings pushes the next one down and is named. The
 * last row, which has none after it, is held to its height plus the list's
 * usual gap, and only when it is taller: a shorter last row (a step without
 * the line to the next one) moves nothing below it. A list in which a row sets two lines of text is left out: its
 * rows differ in height by design, as do code lines and rows that hold
 * controls of different sizes.
 */

import { boxOf, listsOf, mode, round } from './shared.mjs';

/** A pixel: a pitch is a sum of a height and a gap, each rounded by layout. */
const PITCH_TOLERANCE = 1;

export default {
  id: 'row-pitch',
  description: 'The rows of a repeated list sit one pitch (top to top) apart, within a pixel; a row off it is named.',
  severity: 'report',
  source: 'design-system/guidelines/foundations/craft-rules.md § Row pitch',
  judge({ elements }) {
    const findings = [];
    const passes = [];
    for (const rows of listsOf(elements)) {
      if (rows.some((r) => (r.items ?? []).some((i) => (i.lines ?? 0) > 1))) continue;
      const gaps = rows.slice(1).map((r, i) => r.box.top - (rows[i].box.top + rows[i].box.height));
      const gap = mode(gaps);
      const pitches = rows.map((r, i) => (i < rows.length - 1 ? rows[i + 1].box.top - r.box.top : r.box.height + gap));
      const line = mode(pitches);
      rows.forEach((row, i) => {
        const offset = round(pitches[i] - line);
        const isShortLast = i === rows.length - 1 && offset < 0;
        if (Math.abs(offset) <= PITCH_TOLERANCE || isShortLast) {
          passes.push({ at: boxOf(row.box), guide: { axis: 'y', at: round(row.box.top) } });
          return;
        }
        findings.push({
          selector: row.selector,
          label: row.label,
          expected: `row pitch ${round(line)}, the pitch the list's other rows keep`,
          measured: round(pitches[i]),
          offset,
          at: boxOf(row.box),
        });
      });
    }
    return { findings, passes };
  },
};
