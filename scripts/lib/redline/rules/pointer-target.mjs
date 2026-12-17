/**
 * Pointer targets are at least 24 × 24, and at least 32 outside table rows, inline toolbars,
 * Section, Card, Modal and Panel header rows and inline popups.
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
  description: 'Pointer targets are at least 24 × 24, and at least 32 outside table rows, inline toolbars, Section, Card, Modal and Panel header rows, a component\'s own action bar, Card footers and inline popups.',
  severity: 'report',
  source: 'design-system/src/styles/Dimensions.mdx § Accessibility',
  judge({ elements }) {
    const index = indexById(elements);
    const findings = [];
    for (const e of elements) {
      if (!isPointerTarget(e, index) || !e.box) continue;

      // Button.mdx: compact (24) is right in table rows, inline toolbars, Section, Card, Modal and Panel header rows and inline popups.
      const inRowOrToolbar = Boolean(
        e.inTableRow ||
          e.inToolbar ||
          e.inHeaderRow ||
          e.inActionBar ||
          e.inPopup ||
          hasAncestor(e, index, (a) => a.tag === 'tr' || a.role === 'row' || a.role === 'toolbar' || a.inTableRow || a.inToolbar),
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
