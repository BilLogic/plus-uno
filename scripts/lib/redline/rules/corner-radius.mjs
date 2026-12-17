/**
 * Corner radius follows the control, nested, focus ring and template rules.
 *
 * Control radius = height ÷ 4. A button in a field = field radius − 4.
 * Nested inner = outer − padding. Focus ring = radius + 2 drawn 2 outside.
 * Modal and Card 16; Popup, menu, Flag and Table 12.
 */

import { is, PART_CLASSES } from '../parts.mjs';
import { findAncestor, hasAncestor, indexById, round, TOLERANCE } from './shared.mjs';

const isButton = (e) =>
  Boolean(
    (e.control === 'button' ||
      e.classes?.includes('plus-btn') ||
      e.classes?.some((c) => c.startsWith('plus-btn--'))) &&
      !e.nav &&
      !e.classes?.some((c) => c.includes('sidebar') || c.includes('accordion') || c.includes('nav')),
  );

const isContainerOrGroup = (e) =>
  Boolean(
    e.tag === 'fieldset' ||
      e.classes?.some(
        (c) =>
          c.includes('field-stack') ||
          c.includes('checkbox-group') ||
          c.includes('radio-group') ||
          c.includes('form-checkbox') ||
          c.includes('form-radio') ||
          c.includes('accordion') ||
          c.includes('field__content'),
      ),
  );

export default {
  id: 'corner-radius',
  description: 'Corner radius follows the control, nested, focus ring and template rules.',
  severity: 'report',
  source: 'design-system/src/styles/Radius.mdx § Overview and § Controls',
  judge({ elements }) {
    const index = indexById(elements);
    const findings = [];
    for (const e of elements) {
      // 1. Templates.
      const isCard = is(e, 'card');
      const isModal = is(e, 'modal') || is(e, 'dialog');
      const isPopup = is(e, 'popup') || is(e, 'menu') || is(e, 'listbox');
      const isFlag = is(e, 'flagContainer');
      const isTable = is(e, 'table') || is(e, 'tableTemplate');

      if ((isCard || isModal) && e.radius !== undefined) {
        if (Math.abs(e.radius - 16) > TOLERANCE) {
          findings.push({
            selector: e.selector,
            label: e.label,
            expected: `${isCard ? 'Card' : 'Modal'} radius 16`,
            measured: round(e.radius),
            offset: round(e.radius - 16),
            at: e.id,
          });
        }
      } else if ((isPopup || isFlag || isTable) && e.radius !== undefined) {
        if (Math.abs(e.radius - 12) > TOLERANCE) {
          const name = isPopup ? 'Popup' : isFlag ? 'Flag' : 'Table';
          findings.push({
            selector: e.selector,
            label: e.label,
            expected: `${name} radius 12`,
            measured: round(e.radius),
            offset: round(e.radius - 12),
            at: e.id,
          });
        }
      }

      // Ignore inner elements inside buttons or non-control containers.
      if (
        hasAncestor(e, index, (a) => a.control === 'button' || a.classes?.includes('plus-btn')) ||
        isContainerOrGroup(e)
      ) {
        continue;
      }

      // 2. Button in a field (or standalone button).
      const isButtonInField = Boolean(
        e.buttonInField ||
          (isButton(e) &&
            hasAncestor(e, index, (a) => a.control === 'field' || a.classes?.some((c) => c === 'plus-field' || c === 'plus-field-box'))),
      );
      if (isButtonInField && e.radius !== undefined) {
        const field = findAncestor(e, index, (a) => a.control === 'field' || a.classes?.some((c) => c === 'plus-field' || c === 'plus-field-box'));
        const fieldRadius = field?.radius ?? 10;
        const expected = fieldRadius - 4;
        if (Math.abs(e.radius - expected) > TOLERANCE) {
          findings.push({
            selector: e.selector,
            label: e.label,
            expected: `button in field radius = field radius − 4 (${expected})`,
            measured: round(e.radius),
            offset: round(e.radius - expected),
            at: e.id,
          });
        }
      } else if (isButton(e) && e.box?.height && e.radius !== undefined) {
        // Buttons: 32 has radius 6 (--button-radius-default), 24 has 4 (--button-radius-compact), 48 has 10.
        const expected = e.box.height <= 24 ? 4 : e.box.height >= 48 ? 10 : 6;
        if (Math.abs(e.radius - expected) > TOLERANCE) {
          findings.push({
            selector: e.selector,
            label: e.label,
            expected: `button radius ${expected}`,
            measured: round(e.radius),
            offset: round(e.radius - expected),
            at: e.id,
          });
        }
      }

      // 3. Other controls, fields and chips.
      const isField = Boolean(
        e.control === 'field' ||
          e.classes?.some((c) => c === 'plus-field' || c === 'plus-field-box' || c === 'plus-input'),
      );
      const isOtherControl = Boolean(
        !isButton(e) &&
          !isButtonInField &&
          (e.chip ||
            is(e, 'chip') ||
            e.classes?.includes(PART_CLASSES.chip) ||
            isField ||
            e.classes?.some(
              (c) =>
                c.includes('sidebar__row') ||
                c.includes('sidebar__title') ||
                c.includes('sidebar-account__trigger'),
            )),
      );
      if (isOtherControl && e.box?.height && e.radius !== undefined) {
        // Multi-line fields / textareas cap at the default field radius 10 (--radius-control-lg).
        const expected = isField && e.box.height > 40 ? 10 : e.box.height / 4;
        if (Math.abs(e.radius - expected) > TOLERANCE) {
          findings.push({
            selector: e.selector,
            label: e.label,
            expected: `control radius = height ÷ 4 (${round(expected)})`,
            measured: round(e.radius),
            offset: round(e.radius - expected),
            at: e.id,
          });
        }
      }

      // 4. Nested inner.
      if (e.nestedInner || (e.parentRadius !== undefined && e.padding !== undefined)) {
        const expected = Math.max(0, e.parentRadius - e.padding);
        if (e.radius !== undefined && Math.abs(e.radius - expected) > TOLERANCE) {
          findings.push({
            selector: e.selector,
            label: e.label,
            expected: `nested inner radius = outer − padding (${round(expected)})`,
            measured: round(e.radius),
            offset: round(e.radius - expected),
            at: e.id,
          });
        }
      }

      // 5. Focus ring.
      if (e.focusRing) {
        const expectedRadius = (e.radius ?? 0) + 2;
        if (e.focusRing.radius !== undefined && Math.abs(e.focusRing.radius - expectedRadius) > TOLERANCE) {
          findings.push({
            selector: e.selector,
            label: e.label,
            expected: `focus ring radius = element radius + 2 (${expectedRadius})`,
            measured: round(e.focusRing.radius),
            offset: round(e.focusRing.radius - expectedRadius),
            at: e.id,
          });
        }
        if (e.focusRing.offset !== undefined && Math.abs(e.focusRing.offset - 2) > TOLERANCE) {
          findings.push({
            selector: e.selector,
            label: e.label,
            expected: 'focus ring drawn 2 outside',
            measured: round(e.focusRing.offset),
            offset: round(e.focusRing.offset - 2),
            at: e.id,
          });
        }
      }
    }
    return findings;
  },
};
