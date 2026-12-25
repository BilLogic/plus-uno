/**
 * A mark and the words beside it share one middle line, by what each draws.
 *
 * A box can be centered while its drawing sits high, and a taller line can push
 * words off the icon beside them, so this compares the middle of the icon's glyph
 * (of a checkbox's or radio's box) with the middle of the capitals on the first
 * line of the words. An icon centered on a row of two or more lines is left
 * alone: that is how rows are drawn.
 */

import { round } from './shared.mjs';

/**
 * How far apart, in px, the two middles may be. A lopsided glyph (a speech bubble with its tail) reads
 * level while its drawn middle sits 1.1 off; the drag handle people saw as high was 1.5.
 */
export const LIMIT = 1.25;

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
    return { findings, passes };
  },
};
