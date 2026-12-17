/**
 * One Primary per area.
 *
 * A Primary here is a button drawn on a bold fill: the primary, warning,
 * danger, discovery and AI appearances (`FILLED_BUTTON_CLASSES`). A disabled
 * one does not count. An area is a Section, a Card, a Modal or a Popup; a
 * button belongs to the nearest one, and a button outside all four belongs to
 * the page, the page header with its own actions. Two Primary in different
 * areas are not a finding; two in one area are, each named so the finding
 * says which to demote. A Popup is its own area, so its main action can be
 * Primary beside the page's. The view is the page, or the open Modal when one
 * is up, since the page under its Blanket is out of reach.
 */

import { FILLED_BUTTON_CLASSES, is } from '../parts.mjs';
import { elementsInView, findAncestor, groupBy, indexById } from './shared.mjs';

const PAGE = Symbol('page');
const AREAS = ['section', 'card', 'modal', 'popup'];
const filled = (e) => e.control === 'button' && !e.disabled && e.classes?.some((c) => FILLED_BUTTON_CLASSES.includes(c));

export default {
  id: 'one-primary',
  description: 'At most one enabled Primary per area (Section, Card, Modal, Popup or the page header); with more, each is named.',
  severity: 'report',
  perView: true, // the judge skips it for a gallery story (`parameters.redline.gallery`)
  source: 'design-system/src/components/forms-and-inputs/Button/Button.mdx § Use one primary action per area.',
  judge({ elements }) {
    const index = indexById(elements);
    const buttons = elementsInView(elements, (e) => is(e, 'blanket')).filter(filled);
    const areaOf = (b) => findAncestor(b, index, (a) => AREAS.some((part) => is(a, part)))?.id ?? PAGE;
    const findings = [];
    for (const group of groupBy(buttons, areaOf).values()) {
      if (group.length < 2) continue;
      for (const b of group) {
        findings.push({
          selector: b.selector,
          label: b.label,
          expected: `one enabled Primary per area; ${group.length} here (${group.map((o) => o.label).join(', ')})`,
          measured: group.length,
          offset: group.length - 1,
          at: b.id,
        });
      }
    }
    return findings;
  },
};
