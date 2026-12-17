/**
 * Controls use pad-y = (height − 20) ÷ 2 with pad-x larger.
 *
 * Buttons and inline controls have smaller vertical than horizontal padding;
 * containers with stacked content may be equal.
 */

import { isButton, padOf, round, TOLERANCE } from './shared.mjs';

const isControl = (e) => {
  if (e.textOnly) return false;
  return Boolean(e.controlPadding || isButton(e));
};

export default {
  id: 'control-padding',
  description: 'Controls use pad-y = (height − 20) ÷ 2 with pad-x larger.',
  severity: 'report',
  source: 'design-system/src/styles/Spacing.mdx § Pad and § A control',
  judge({ elements }) {
    const findings = [];
    for (const e of elements) {
      if (!isControl(e) || !e.box) continue;
      const pad = padOf(e);
      if (!pad) continue;
      const h = e.box.height;
      if (h < 20) continue;

      const { padY, padX } = pad;

      // A control that sets its height and no padding-block centers its content: the 1 on top is its border.
      if (e.padBlock === 0) continue;

      // Skip icon-only / unpadded controls, and controls laying out stacked or multi-line content
      // (Spacing.mdx § Pad / § A control derives pad-y from a single 20px label line).
      if (padY === 0 && padX === 0) continue;
      if (e.controlPadding === undefined && e.items?.some((it) => it.stack || it.lines > 1)) continue;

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
