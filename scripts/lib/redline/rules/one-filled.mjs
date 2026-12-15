/**
 * One enabled filled button at a time.
 *
 * A filled button is one drawn on a bold fill: the primary, warning, danger,
 * discovery and AI appearances (`FILLED_BUTTON_CLASSES`). A disabled one
 * does not count. The view is the page, or the open Modal when one is up,
 * since the page under its Blanket is out of reach. With two or more, every
 * one is named, so the finding says which to demote.
 */

import { FILLED_BUTTON_CLASSES, is } from '../parts.mjs';
import { elementsInView } from './shared.mjs';

const filled = (e) => e.control === 'button' && !e.disabled && e.classes?.some((c) => FILLED_BUTTON_CLASSES.includes(c));

export default {
  id: 'one-filled',
  description: 'At most one enabled filled button in the view; with more, each is named.',
  severity: 'report',
  source: 'design-system/src/components/forms-and-inputs/Button/Button.mdx § Use one primary action per area.',
  judge({ elements }) {
    const buttons = elementsInView(elements, (e) => is(e, 'blanket')).filter(filled);
    if (buttons.length < 2) return [];
    return buttons.map((b) => ({
      selector: b.selector,
      label: b.label,
      expected: `one enabled filled button in the view; ${buttons.length} here (${buttons.map((o) => o.label).join(', ')})`,
      measured: buttons.length,
      offset: buttons.length - 1,
    }));
  },
};
