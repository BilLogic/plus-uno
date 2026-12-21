/**
 * The Sections stacked in a page stand apart.
 *
 * A Section, and the Card or Section above it in the same Page, keep at least
 * the smallest page stack gap (`--page-stack-sm`) between them. At 0 the
 * Section's title sits on the edge of the block above and reads as part of it.
 * A Page that takes its blocks beside a bare `title` lays out no gap; its
 * `header` slot does. Blocks side by side, and Cards with no Section between
 * them, are not read.
 */

import { PART_CLASSES } from '../parts.mjs';
import { TOLERANCE, groupBy, round } from './shared.mjs';

const SECTION = 'plus-container-section';
const isBlock = (e) => e.stackId && e.classes?.some((c) => c === SECTION || c === PART_CLASSES.card);
const isSection = (e) => e.classes.includes(SECTION);

export default {
  id: 'section-gap',
  description: 'A Section keeps at least the smallest page stack gap from the Card or Section above it.',
  severity: 'report',
  source: 'design-system/guidelines/foundations/craft-rules.md § Section gap',
  judge({ elements }, { pageStack = 16 } = {}) {
    const findings = [];
    for (const blocks of groupBy(elements.filter(isBlock), (e) => e.stackId).values()) {
      const ordered = [...blocks].sort((a, b) => a.box.top - b.box.top);
      for (let i = 1; i < ordered.length; i += 1) {
        const [above, below] = [ordered[i - 1], ordered[i]];
        if (!isSection(above) && !isSection(below)) continue;
        const gap = below.box.top - (above.box.top + above.box.height);
        // Overlapping heights or different columns: side by side, not stacked.
        if (gap < -TOLERANCE || Math.abs(above.box.left - below.box.left) > 1) continue;
        if (gap >= pageStack - TOLERANCE) continue;
        findings.push({
          selector: below.selector,
          label: below.label,
          expected: `at least ${pageStack} below the block above (the smallest page stack gap)`,
          measured: round(gap),
          offset: round(gap - pageStack),
          at: above.id,
          second: below.id,
        });
      }
    }
    return findings;
  },
};
