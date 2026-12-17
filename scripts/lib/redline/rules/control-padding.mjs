/**
 * Controls use pad-y = (height − 20) ÷ 2 with pad-x larger.
 *
 * Buttons and inline controls have smaller vertical than horizontal padding;
 * containers with stacked content may be equal.
 */

import { is } from '../parts.mjs';
import { round, TOLERANCE } from './shared.mjs';

const isControl = (e) => {
  if (e.textOnly) return false;
  // Exclude navigation rows, accordion triggers, progress tracker items, and link buttons.
  if (e.nav?.part === 'row' || e.classes?.some((c) => c.includes('sidebar__row') || c.includes('sidebar__title') || c.includes('accordion-trigger') || c.includes('progress-tracker') || c === 'plus-btn--link')) {
    return false;
  }
  return Boolean(
    e.controlPadding ||
      (e.control === 'button' && !e.classes?.includes('plus-btn--link')) ||
      e.classes?.includes('plus-btn') ||
      e.classes?.some((c) => c.startsWith('plus-btn--')),
  );
};

export default {
  id: 'control-padding',
  description: 'Controls use pad-y = (height − 20) ÷ 2 with pad-x larger.',
  severity: 'report',
  source: 'design-system/src/styles/Spacing.mdx § A control',
  judge({ elements }) {
    const findings = [];
    for (const e of elements) {
      if (!isControl(e) || !e.box || !Array.isArray(e.inset) || e.inset.length < 4) continue;
      const h = e.box.height;
      if (h < 20) continue;

      const padY = (e.inset[0] + e.inset[2]) / 2;
      const padX = (e.inset[1] + e.inset[3]) / 2;

      // Skip icon-only / unpadded controls.
      if (padY === 0 && padX === 0) continue;

      // If vertical padding is explicitly set (> 0), it must follow the formula.
      // Controls with padY == 0 use flex centering to place content on the line.
      if (padY > 0) {
        const expectedPadY = (h - 20) / 2;
        const offsetY = round(padY - expectedPadY);
        if (Math.abs(offsetY) > TOLERANCE) {
          findings.push({
            selector: e.selector,
            label: e.label,
            expected: `pad-y = (height − 20) ÷ 2: ${expectedPadY}`,
            measured: round(padY),
            offset: offsetY,
            at: e.id,
          });
        }
      }

      if (padX <= padY + TOLERANCE) {
        findings.push({
          selector: e.selector,
          label: e.label,
          expected: `pad-x larger than pad-y (${round(padY)})`,
          measured: round(padX),
          offset: round(padX - (padY + 1)),
          at: e.id,
        });
      }
    }
    return findings;
  },
};
