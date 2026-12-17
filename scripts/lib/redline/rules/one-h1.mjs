/**
 * At most one h1 heading per page.
 *
 * Keep one h1 per page and step down one heading level at a time.
 * When a modal blanket is open, elementsInView scopes the check to the blanket,
 * so page-level duplicate h1s behind the blanket go unreported while it is open.
 */

import { is } from '../parts.mjs';
import { elementsInView } from './shared.mjs';

const isH1 = (e) =>
  e.tag === 'h1' ||
  (e.role === 'heading' && String(e['aria-level'] ?? e.level ?? '') === '1');

export default {
  id: 'one-h1',
  description: 'At most one h1 heading per page.',
  severity: 'report',
  source: 'design-system/src/styles/Typography.mdx § Accessibility',
  text: true,
  judge({ elements }, { gallery = false } = {}) {
    // A gallery story (`parameters.redline.gallery`) shows many examples side by side, not one view.
    if (gallery) return [];
    const findings = [];
    const h1s = elementsInView(elements, (e) => is(e, 'blanket') || is(e, 'blanketInline')).filter(isH1);

    if (h1s.length > 1) {
      for (let i = 1; i < h1s.length; i += 1) {
        const extra = h1s[i];
        findings.push({
          selector: extra.selector,
          label: extra.label,
          expected: `one h1 per page; ${h1s.length} found`,
          measured: h1s.length,
          offset: h1s.length - 1,
          at: extra.id,
        });
      }
    }

    return findings;
  },
};
