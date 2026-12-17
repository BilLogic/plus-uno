/**
 * Inside a component, the gap between its parts is never larger than its padding.
 *
 * Inside a component, the gap between its parts (for example icon to label in a
 * Button) is never larger than its padding; a gap between parts with different
 * purposes may be larger.
 */

import { is } from '../parts.mjs';
import { isButton, isField, padOf, round, TOLERANCE } from './shared.mjs';

const isComponent = (e) =>
  Boolean(
    e.component ||
      e.innerGap !== undefined ||
      e.control ||
      isButton(e) ||
      isField(e) ||
      is(e, 'tag') ||
      is(e, 'suggestion'),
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
      // Only containers laying out two or more parts have a gap between parts.
      if (e.innerGap === undefined && e.children !== undefined && e.children < 2) continue;

      const gap =
        e.innerGap !== undefined
          ? e.innerGap
          : e.direction === 'column'
            ? (e.rowGap ?? 0)
            : (e.columnGap ?? 0);

      const insetPad = padOf(e);
      const padY = insetPad?.padY ?? 0;
      const padX = insetPad?.padX ?? 0;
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
