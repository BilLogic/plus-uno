/**
 * Text clears at least 4.5:1 contrast against its real background.
 *
 * Text clears 4.5:1 against what it sits on in light and dark mode.
 */

import { composite, contrast, parseColor } from '../../../../design-system/src/lib/tokens.mjs';
import { is } from '../parts.mjs';
import { findAncestor, indexById, isButton, isField, round } from './shared.mjs';

const CONTRAST_MIN = 4.5;
const CONTRAST_EPSILON = 1e-6;

const isControl = (e) =>
  Boolean(e.control || isButton(e) || isField(e) || e.tag === 'input' || e.tag === 'select' || e.tag === 'textarea');

const isNotText = (e) =>
  Boolean(
    e.text === null ||
      e.text === '' ||
      e.isDot ||
      e.classes?.includes('plus-count--dot') ||
      e.tag === 'i' ||
      e.tag === 'svg' ||
      is(e, 'icon') ||
      e.classes?.some((c) => c.startsWith('fa-')),
  );

export default {
  id: 'text-contrast',
  description: 'Text clears at least 4.5:1 contrast against its real background.',
  severity: 'report',
  source: 'design-system/src/styles/Accessibility.mdx § Contrast',
  text: true,
  judge({ elements }) {
    const index = indexById(elements);
    const isDisabledControlLabel = (e) => {
      if (e.disabled && isControl(e)) return true;
      const ctrl = findAncestor(e, index, isControl);
      return Boolean(ctrl?.disabled);
    };
    const findings = [];
    for (const e of elements) {
      if (isNotText(e) || !e.color || !e.background) continue;
      // Exempt only a disabled control's own label (disabled uses a dedicated token pair per Colors.mdx § Disabled; WCAG 1.4.3).
      if (isDisabledControlLabel(e) || e.disabledText) continue;
      const front = parseColor(e.color);
      const back = parseColor(e.background);
      if (!front || !back) continue;

      const painted = front.a < 1 ? composite(front, back) : front;
      const ratio = contrast(painted, back);

      if (ratio < CONTRAST_MIN - CONTRAST_EPSILON) {
        findings.push({
          selector: e.selector,
          label: e.label,
          expected: 'contrast at least 4.5:1',
          measured: ratio,
          offset: round(ratio - CONTRAST_MIN),
          at: e.id,
        });
      }
    }
    return findings;
  },
};
