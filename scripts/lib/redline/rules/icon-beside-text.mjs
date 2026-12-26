/**
 * A mark and the words beside it share one middle line, by what each draws.
 *
 * A box can be centered while its drawing sits high, and a taller line can push
 * words off the icon beside them, so this compares the middle of the icon's glyph
 * (of a checkbox's or radio's box) with the middle of the capitals on the first
 * line of the words. An icon centered on a row of two or more lines is left
 * alone: that is how rows are drawn.
 *
 * Across, one icon pushed sideways shows against its neighbours: where three or
 * more rows of a list start their words at one place, their icons share one
 * column too.
 */

import { round } from './shared.mjs';

/**
 * How far apart, in px, the two middles may be. A lopsided glyph (a speech bubble with its tail) reads
 * level while its drawn middle sits 1.1 off, and so do a check and a pen 1.29 off; the drag handle people saw as
 * high was 1.5.
 */
export const LIMIT = 1.3;

/** Icons that leave the column the other rows of their list keep. */
function outOfColumn(elements) {
  const columns = new Map();
  for (const pair of elements.flatMap((element) => element.pairs ?? [])) {
    if (pair.list === undefined) continue;
    // To the half pixel, so rows that start together group together.
    const key = `${pair.list}:${Math.round(pair.wordsX * 2)}`;
    columns.set(key, [...(columns.get(key) ?? []), pair]);
  }
  return [...columns.values()].flatMap((pairs) => {
    const xs = pairs.map((pair) => pair.x).sort((a, b) => a - b);
    const usual = xs[Math.floor(xs.length / 2)];
    const keeping = pairs.filter((pair) => Math.abs(pair.x - usual) <= 0.5).length;
    // Two rows cannot say which one moved.
    if (keeping < 2 || keeping * 2 <= pairs.length) return [];
    return pairs.filter((pair) => Math.abs(pair.x - usual) > LIMIT).map((pair) => ({
      selector: pair.selector,
      label: pair.label,
      expected: `icon in the column the other rows keep (${usual})`,
      measured: pair.x,
      offset: round(pair.x - usual),
      at: pair.box,
      guide: { axis: 'x', at: usual },
    }));
  });
}

export default {
  id: 'icon-beside-text',
  description: 'An icon, checkbox or radio and the words beside it share one middle line, by the drawn shape and the capitals.',
  severity: 'report',
  source: 'design-system/guidelines/foundations/craft-rules.md § Compare what people see',
  judge({ elements }) {
    const findings = [];
    const passes = [];
    for (const element of elements) {
      for (const pair of element.pairs ?? []) {
        const offset = round(pair.mark - pair.words);
        const guide = { axis: 'y', at: pair.words };
        if (Math.abs(offset) <= LIMIT) {
          passes.push({ at: pair.box, guide });
          continue;
        }
        findings.push({
          selector: pair.selector,
          label: pair.label,
          expected: `mark drawn on the middle line of the words' capitals (${pair.words})`,
          measured: pair.mark,
          offset,
          at: pair.box,
          guide,
        });
      }
    }
    findings.push(...outOfColumn(elements));
    return { findings, passes };
  },
};
