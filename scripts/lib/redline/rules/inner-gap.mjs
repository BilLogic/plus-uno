/**
 * Inside a component, the gap between its parts is never larger than its padding.
 *
 * Inside a component, the gap between its parts (for example icon to label in a
 * Button) is never larger than its padding; a gap between parts with different
 * purposes may be larger.
 */

import { round, TOLERANCE } from './shared.mjs';

const isComponent = (e) =>
  Boolean(
    e.component ||
      e.innerGap !== undefined ||
      e.control ||
      e.classes?.some((c) => c.startsWith('plus-btn') || c.startsWith('plus-tag') || c === 'plus-field'),
  );

export default {
  id: 'inner-gap',
  description: 'Inside a component, the gap between its parts is never larger than its padding.',
  severity: 'report',
  source: 'design-system/src/styles/Spacing.mdx § The gap inside never exceeds the pad',
  judge({ elements }) {
    const findings = [];
    for (const e of elements) {
      if (!isComponent(e)) continue;

      const gap =
        e.innerGap !== undefined
          ? e.innerGap
          : e.direction === 'column'
            ? (e.rowGap ?? 0)
            : (e.columnGap ?? 0);

      const padY = Array.isArray(e.inset) && e.inset.length >= 4 ? (e.inset[0] + e.inset[2]) / 2 : 0;
      const padX = Array.isArray(e.inset) && e.inset.length >= 4 ? (e.inset[1] + e.inset[3]) / 2 : 0;
      const pad =
        e.padding !== undefined
          ? e.padding
          : e.direction === 'row'
            ? padX
            : e.direction === 'column'
              ? padY
              : Math.max(padX, padY);

      // Only components with padding are held to inner gap <= padding.
      if (gap > 0 && pad > 0) {
        const offset = round(gap - pad);
        if (offset > TOLERANCE) {
          findings.push({
            selector: e.selector,
            label: e.label,
            expected: `inner gap ≤ padding: ${round(pad)}`,
            measured: round(gap),
            offset,
            at: e.id,
          });
        }
      }
    }
    return findings;
  },
};
