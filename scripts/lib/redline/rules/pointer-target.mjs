/**
 * Pointer targets are at least 24 × 24, and at least 32 outside table rows and inline toolbars.
 *
 * A control is never smaller than 24 × 24, the minimum pointer target; 32 or
 * more outside a table row or inline toolbar.
 */

import { hasAncestor, indexById, isButton, round, TOLERANCE } from './shared.mjs';

const isPointerTarget = (e, index) => {
  if (e.textOnly) return false;
  // Inner children inside a button are not the pointer target; the button itself is.
  if (hasAncestor(e, index, isButton)) {
    return false;
  }
  return Boolean(e.pointerTarget || isButton(e));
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
          hasAncestor(e, index, (a) => a.tag === 'tr' || a.role === 'row' || a.role === 'toolbar' || a.inTableRow || a.inToolbar),
      );

      // The inline message trigger is a 24 compact icon button. That size is the component; the 32 floor does not apply.
      const inlineMessageTrigger = e.classes?.includes('plus-inline-message-trigger');
      const minSize = inRowOrToolbar || inlineMessageTrigger ? 24 : 32;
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
