/**
 * Changing numbers and counts use tabular figures.
 *
 * Use tabular figures (font-variant-numeric: tabular-nums) for numbers that
 * line up vertically: table columns, times, and counts in lists and tags.
 */

import { is, PART_CLASSES } from '../parts.mjs';

const isChangingNumber = (e) =>
  Boolean(
    e.changingNumber ||
      e.metric ||
      is(e, 'countTag') ||
      e.classes?.includes(PART_CLASSES.countTag) ||
      e.classes?.includes('num') ||
      e.classes?.some((c) => c.startsWith('plus-count')),
  );

export default {
  id: 'tabular-numbers',
  description: 'Changing numbers and counts use tabular figures.',
  severity: 'report',
  source: 'design-system/src/styles/Typography.mdx § Numbers',
  text: true,
  judge({ elements }) {
    const findings = [];
    for (const e of elements) {
      if (!isChangingNumber(e)) continue;

      if (e.fontVariantNumeric !== 'tabular-nums') {
        findings.push({
          selector: e.selector,
          label: e.label,
          expected: 'font-variant-numeric: tabular-nums',
          measured: e.fontVariantNumeric || 'normal',
          offset: 1,
          at: e.id,
        });
      }
    }
    return findings;
  },
};
