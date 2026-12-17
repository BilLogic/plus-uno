/**
 * Changing numbers and counts use tabular figures.
 *
 * Use tabular figures (font-variant-numeric: tabular-nums) for numbers that
 * line up vertically: table columns, times, and counts in lists and tags.
 */

import { is } from '../parts.mjs';

const isChangingNumber = (e) =>
  Boolean(
    !e.isDot &&
      !e.classes?.includes('plus-count--dot') &&
      (e.changingNumber || e.metric || is(e, 'countTag')),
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

      if (!/\btabular-nums\b/.test(e.fontVariantNumeric ?? '')) {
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
