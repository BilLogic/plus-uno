/**
 * Text clears at least 4.5:1 contrast against its real background.
 *
 * Text clears 4.5:1 against what it sits on in light and dark mode.
 */

import { composite, contrast, parseColor } from '../../../../design-system/src/lib/tokens.mjs';
import { round, TOLERANCE } from './shared.mjs';

const isNotText = (e) =>
  Boolean(
    e.isDot ||
      e.classes?.includes('plus-count--dot') ||
      e.tag === 'i' ||
      e.tag === 'svg' ||
      e.classes?.some((c) => c.startsWith('fa-') || c.includes('ai-question__icon') || c.includes('ai-trail__node')),
  );

export default {
  id: 'text-contrast',
  description: 'Text clears at least 4.5:1 contrast against its real background.',
  severity: 'report',
  source: 'design-system/src/styles/Accessibility.mdx § Contrast',
  text: true,
  judge({ elements }) {
    const findings = [];
    for (const e of elements) {
      if (isNotText(e) || !e.color || !e.background) continue;
      const front = parseColor(e.color);
      const back = parseColor(e.background);
      if (!front || !back) continue;

      const painted = front.a < 1 ? composite(front, back) : front;
      const ratio = contrast(painted, back);

      if (ratio < 4.5 - TOLERANCE) {
        findings.push({
          selector: e.selector,
          label: e.label,
          expected: 'contrast at least 4.5:1',
          measured: ratio,
          offset: round(ratio - 4.5),
          at: e.id,
        });
      }
    }
    return findings;
  },
};
