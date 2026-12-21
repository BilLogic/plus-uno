/**
 * Corner radius follows the control, nested, focus ring and container rules.
 *
 * Control radius = height ÷ 4. A button in a field = field radius − 4.
 * Nested inner = outer − padding. Focus ring drawn 2 outside.
 * Modal and Card 16; Popup, menu and Table 12.
 *
 * Only a framed box (a border, a fill or a shadow) has a corner to judge, and
 * a component with its own radius token (a Tile, a Checkbox, a Date tag) is
 * judged by that token, not by its parent's. The Flag positioner is no Flag:
 * the Flag inside it is.
 */

import { is } from '../parts.mjs';
import { findAncestor, hasAncestor, indexById, isButton, isField, round, TOLERANCE } from './shared.mjs';

/** The rows a list or menu lays out. */
const ROW_ROLES = new Set(['option', 'menuitem', 'menuitemradio', 'menuitemcheckbox', 'treeitem']);

export default {
  id: 'corner-radius',
  description: 'Corner radius follows the control, nested, focus ring and container rules.',
  severity: 'report',
  source: 'design-system/src/styles/Radius.mdx § Overview and § Controls',
  conflict:
    'Radius.mdx § Buttons applies --button-radius-default (6) and --button-radius-compact (4) whether the button sits in a field or not, whereas the sizing spec sets standalone control radius = height ÷ 4 (8 at 32, 6 at 24).',
  judge({ elements }, { radii }) {
    if (!radii) throw new Error('redline: corner-radius requires options.radii (from cornerRadii())');
    const index = indexById(elements);
    const findings = [];
    for (const e of elements) {
      // 1. Containers.
      const isCard = is(e, 'card');
      const isModal = is(e, 'modal') || is(e, 'dialog');
      const isPopup = is(e, 'popup') || is(e, 'menu') || is(e, 'listbox');
      const isFlag = is(e, 'flagContainer');
      const isTable = is(e, 'table') || is(e, 'tableContainer');
      const unframed = e.framed === false;

      if (unframed || isFlag) {
        // Nothing drawn, nothing rounded: no container radius to judge.
      } else if ((isCard || isModal) && e.radius !== undefined) {
        const expected = isCard ? radii.card : radii.modal;
        if (Math.abs(e.radius - expected) > TOLERANCE) {
          findings.push({
            selector: e.selector,
            label: e.label,
            expected: `${isCard ? 'Card' : 'Modal'} radius ${expected}`,
            measured: round(e.radius),
            offset: round(e.radius - expected),
            at: e.id,
          });
        }
      } else if ((isPopup || isTable) && e.radius !== undefined) {
        const expected = isTable ? radii.table : radii.popup;
        if (Math.abs(e.radius - expected) > TOLERANCE) {
          const name = isPopup ? 'Popup' : 'Table';
          findings.push({
            selector: e.selector,
            label: e.label,
            expected: `${name} radius ${expected}`,
            measured: round(e.radius),
            offset: round(e.radius - expected),
            at: e.id,
          });
        }
      }

      const btn = isButton(e);
      const fld = isField(e);
      const suggestion = Boolean(e.suggestion || is(e, 'suggestion'));
      const isPill = e.radius !== undefined && e.radius >= radii.full;
      const isSmallPart = is(e, 'tag') || is(e, 'countTag');

      // Ignore inner elements inside a button (e.g., visual/text slots).
      if (hasAncestor(e, index, isButton)) {
        continue;
      }

      // 2. Button in a field (or standalone button).
      const fieldAncestor = btn ? findAncestor(e, index, isField) : null;
      const isButtonInField = Boolean(e.buttonInField || fieldAncestor);
      if (isButtonInField && e.radius !== undefined && !isPill) {
        const fieldRadius = fieldAncestor?.radius ?? radii.controlLg;
        const expected = Math.max(0, fieldRadius - radii.fieldButtonInset);
        if (Math.abs(e.radius - expected) > TOLERANCE) {
          findings.push({
            selector: e.selector,
            label: e.label,
            expected: `button in field radius = field radius − ${radii.fieldButtonInset} (${expected})`,
            measured: round(e.radius),
            offset: round(e.radius - expected),
            at: e.id,
          });
        }
      } else if (btn && e.box?.height && e.radius !== undefined && !isPill && !(e.splitJoined && e.radius === 0)) {
        const variant =
          e.box.height <= radii.controlSm + TOLERANCE
            ? 'compact'
            : e.box.height >= radii.controlXl - TOLERANCE
              ? 'spacious'
              : 'default';
        // A Button that is a Sidebar row (not its logo toggle or Inbox bell) takes the row radius: Radius.mdx § Tokens.
        const expected = e.inSidebar
          ? radii.sidebarRow
          : variant === 'compact'
            ? radii.buttonCompact
            : variant === 'spacious'
              ? radii.buttonSpacious
              : radii.buttonDefault;
        if (Math.abs(e.radius - expected) > TOLERANCE) {
          findings.push({
            selector: e.selector,
            label: e.label,
            expected: `button radius = ${expected} (${e.inSidebar ? '--frame-sidebar-row-radius' : `--button-radius-${variant}`})`,
            measured: round(e.radius),
            offset: round(e.radius - expected),
            at: e.id,
          });
        }
      }

      // 3. Other controls, fields and suggestions.
      const isOtherControl = Boolean(!btn && !isButtonInField && (suggestion || fld));
      if (isOtherControl && e.box?.height && e.radius !== undefined && !isPill) {
        // Multi-line fields / textareas cap at the default field radius (--radius-control-lg).
        // A Suggestion takes the Tag radius (Suggestion.mdx § Tokens): height ÷ 4 is off the scale at 20.
        const expected = suggestion ? radii.tag : fld && e.box.height > 40 ? radii.controlLg : e.box.height / 4;
        if (Math.abs(e.radius - expected) > TOLERANCE) {
          findings.push({
            selector: e.selector,
            label: e.label,
            expected: suggestion ? `Suggestion radius = Tag radius (${round(expected)})` : `control radius = height ÷ 4 (${round(expected)})`,
            measured: round(e.radius),
            offset: round(e.radius - expected),
            at: e.id,
          });
        }
      }

      // 4. Nested inner.
      const isContainer = isCard || isModal || isPopup || isFlag || isTable;
      const parentPad = e.parentPadding ?? e.padding;
      if (
        (e.nestedInner || (e.parentRadius !== undefined && parentPad !== undefined)) &&
        !isContainer &&
        !unframed &&
        !e.ownRadius &&
        !btn &&
        !fld &&
        !suggestion &&
        !isSmallPart &&
        !isPill
      ) {
        const expected = Math.max(0, e.parentRadius - parentPad);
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

      // 5. Focus ring offset (from focusRing or captured 2px outline; 1px outlines are inset hairline borders).
      const ringOffset =
        e.focusRing?.offset ??
        (e.outline?.style && e.outline.style !== 'none' && e.outline.width >= 2 ? e.outline.offset : undefined);
      // A row inside a scrolling Popup or list draws the ring 2 inside, so a clipped scroller never cuts it (Radius.mdx § Focus ring).
      const insideRow =
        ROW_ROLES.has(e.role) ||
        Boolean(e.inSidebar || e.inSidebarArea) || // a Sidebar row scrolls in its list
        Boolean(e.inClipTrack) || // a part flush inside a clipping track or head row
        hasAncestor(e, index, (a) => is(a, 'popup') || is(a, 'menu') || is(a, 'listbox'));
      const ringInside = insideRow && Math.abs(ringOffset + radii.focusRingOffset) <= TOLERANCE;
      if (ringOffset !== undefined && !ringInside && Math.abs(ringOffset - radii.focusRingOffset) > TOLERANCE) {
        findings.push({
          selector: e.selector,
          label: e.label,
          expected: `focus ring drawn ${radii.focusRingOffset} outside`,
          measured: round(ringOffset),
          offset: round(ringOffset - radii.focusRingOffset),
          at: e.id,
        });
      }
    }
    return findings;
  },
};
