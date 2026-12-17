/**
 * Pointer targets are at least 24 × 24, and at least 32 outside table rows and inline toolbars.
 *
 * A control is never smaller than 24 × 24, the minimum pointer target; 32 or
 * more outside a table row or inline toolbar.
 */

import { hasAncestor, indexById, round, TOLERANCE } from './shared.mjs';

const isPointerTarget = (e, index) => {
  if (e.textOnly) return false;
  // Inner children inside a button are not the pointer target; the button itself is.
  if (
    hasAncestor(
      e,
      index,
      (a) => a.control === 'button' || a.tag === 'button' || a.classes?.includes('plus-btn'),
    )
  ) {
    return false;
  }
  return Boolean(
    e.pointerTarget ||
      e.control === 'button' ||
      e.role === 'button' ||
      e.tag === 'button' ||
      e.classes?.includes('plus-btn') ||
      e.classes?.some((c) => c.startsWith('plus-btn--')),
  );
};

export default {
  id: 'pointer-target',
  description: 'Pointer targets are at least 24 × 24, and at least 32 outside table rows and inline toolbars.',
  severity: 'report',
  source: 'design-system/src/styles/Dimensions.mdx § Accessibility',
  judge({ elements }) {
    const index = indexById(elements);
    const findings = [];
    for (const e of elements) {
      if (!isPointerTarget(e, index) || !e.box) continue;

      const inRowOrToolbar = Boolean(
        e.inTableRow ||
          e.inToolbar ||
          hasAncestor(e, index, (a) => a.tag === 'tr' || a.role === 'row' || a.role === 'toolbar' || a.table !== null),
      );

      const minSize = inRowOrToolbar ? 24 : 32;
      const w = e.box.width;
      const h = e.box.height;

      if (w < minSize - TOLERANCE || h < minSize - TOLERANCE) {
        findings.push({
          selector: e.selector,
          label: e.label,
          expected: `pointer target at least ${minSize} × ${minSize}`,
          measured: `${round(w)} × ${round(h)}`,
          offset: round(Math.min(w, h) - minSize),
          at: e.id,
        });
      }
    }
    return findings;
  },
};
