/**
 * Weights are 400 for headings 16 and up and body, 500 for headings 14 and 12, eyebrow labels and control labels, 400 at rest / 500 selected for nav rows, and 600 only inline strong.
 *
 * Medium (500) is also right for the xsmall headings (table heads, titles),
 * text beside an icon, choice and field labels and an unread title; an
 * initials mark has no weight clause.
 *
 * Headings from 16 up and body are regular (400); headings 14 and 12,
 * eyebrow labels and control labels are medium (500); a navigation row is
 * regular at rest and medium when selected; 600 is only for inline strong
 * text in running copy.
 */

import { is } from '../parts.mjs';
import { ancestors, findAncestor, hasAncestor, indexById, isButton, round } from './shared.mjs';

/** What makes a medium (500) body line right: each is a source in Typography.mdx or a component doc. A control, pagination or menu context is not one; those are judged by their own branches. */
const MEDIUM_CONTEXTS = ['besideIcon', 'inLabel', 'boundStyle', 'inHead', 'titled', 'unread', 'inChart'];

const isHeadingElement = (e) => Boolean(e.headingRole || e.role === 'heading' || /^h[1-6]$/.test(e.tag ?? ''));

const isIconGlyph = (e) =>
  Boolean(
    e.icon ||
      e.tag === 'i' ||
      e.tag === 'svg' ||
      is(e, 'icon') ||
      e.classes?.some((c) => c.startsWith('fa-')),
  );

export default {
  id: 'type-weight',
  description:
    'Weights are 400 for headings 16 and up and body, 500 for headings 14 and 12, eyebrow labels and control labels, 400/500 for nav rows, and 600 only inline strong.',
  severity: 'report',
  source: 'design-system/src/styles/Typography.mdx § Headings and § Body, metric and weights and § Labels',
  text: true,
  judge({ elements }) {
    const index = indexById(elements);
    const findings = [];
    // The one line that names an item (a list row, tile or comment) is medium; a second medium line in the same item is not.
    const named = new Set();
    for (const e of elements) {
      if (!e.fontWeight) continue;
      // Only elements that own visible text nodes (or synthetic test elements where text is omitted) are typography text.
      if (e.text === null || e.text === '' || isIconGlyph(e)) continue;

      const weight = Number(e.fontWeight);
      if (!Number.isFinite(weight)) continue;

      const isStrong = Boolean(e.inlineStrong || e.tag === 'strong' || e.tag === 'b');
      const headingAncestor = findAncestor(e, index, isHeadingElement);
      const isHeading = Boolean(
        isHeadingElement(e) ||
          (headingAncestor &&
            (headingAncestor.fontSize === undefined ||
              e.fontSize === undefined ||
              Math.abs(e.fontSize - headingAncestor.fontSize) <= 0.5)),
      );
      const isInitials = Boolean(
        is(e, 'avatarInitials') || is(e, 'tagInitials') || is(e, 'avatar'),
      );
      const isCountOrTagLabel = Boolean(
        is(e, 'countTag') ||
          hasAncestor(e, index, (a) => is(a, 'countTag')) ||
          is(e, 'tagLabel') ||
          hasAncestor(e, index, (a) => is(a, 'tagLabel')),
      );
      const navRow = findAncestor(e, index, (a) => a.nav?.part === 'row');
      const rowTarget = e.nav?.part === 'row' ? e : navRow;
      const navRegion = rowTarget?.nav?.region ? index.get(rowTarget.nav.region) : null;
      // A link Button in a table cell is a control label, not a navigation row.
      const isTableLink = Boolean(e.textContext?.linkButton);
      const isNavRow = Boolean(
        rowTarget &&
          !isTableLink &&
          !isCountOrTagLabel &&
          !isInitials &&
          (!navRegion ||
            navRegion.tag === 'nav' ||
            navRegion.role === 'navigation' ||
            navRegion.role === 'menu'),
      );
      const isEyebrow = Boolean(
        e.eyebrow || e.nav?.part === 'title' || hasAncestor(e, index, (a) => a.nav?.part === 'title'),
      );

      // If this element is a container holding element children, skip it unless it is the heading node itself:
      // its text child carries the typography style.
      if (e.children > 0 && !e.textOnly && !isHeadingElement(e)) {
        continue;
      }

      const buttonAncestor = isButton(e) ? e : findAncestor(e, index, isButton);
      const isButtonAsHeading = Boolean(
        buttonAncestor &&
          headingAncestor &&
          headingAncestor.text === null &&
          (headingAncestor.children === 1 ||
            (headingAncestor.label && headingAncestor.label === buttonAncestor.label)),
      );
      const isControlLabel = Boolean(
        !isNavRow &&
          !isEyebrow &&
          !isCountOrTagLabel &&
          !isInitials &&
          !isButtonAsHeading &&
          (e.controlLabel || (!isHeading && Boolean(buttonAncestor))),
      );

      if (isStrong) {
        if (weight > 600) {
          findings.push({
            selector: e.selector,
            label: e.label,
            expected: 'inline strong weight at most 600',
            measured: weight,
            offset: weight - 600,
            at: e.id,
          });
        }
        continue;
      }

      if (weight > 600) {
        findings.push({
          selector: e.selector,
          label: e.label,
          expected: 'weights above 600 are not allowed',
          measured: weight,
          offset: weight - 500,
          at: e.id,
        });
        continue;
      }

      if (weight === 600) {
        findings.push({
          selector: e.selector,
          label: e.label,
          expected: 'weight 600 only for inline strong',
          measured: 600,
          offset: 100,
          at: e.id,
        });
        continue;
      }

      // Initials have no weight clause in Typography.mdx; only the 600 ceiling above applies.
      if (isInitials) continue;

      if (isHeading) {
        const size = e.fontSize ?? 16;
        if (size >= 16) {
          if (weight !== 400) {
            findings.push({
              selector: e.selector,
              label: e.label,
              expected: `heading ${round(size)} weight 400`,
              measured: weight,
              offset: weight - 400,
              at: e.id,
            });
          }
        } else if (size <= 14) {
          if (weight !== 500) {
            findings.push({
              selector: e.selector,
              label: e.label,
              expected: `heading ${round(size)} weight 500`,
              measured: weight,
              offset: weight - 500,
              at: e.id,
            });
          }
        }
      } else if (isEyebrow) {
        if (weight !== 500) {
          findings.push({
            selector: e.selector,
            label: e.label,
            expected: 'eyebrow weight 500',
            measured: weight,
            offset: weight - 500,
            at: e.id,
          });
        }
      } else if (isNavRow) {
        let isSelected = Boolean(e.selected || rowTarget?.selected);
        if (!isSelected && rowTarget) {
          for (const a of ancestors(e, index)) {
            if (a.selected) {
              isSelected = true;
              break;
            }
            if (a === rowTarget) break;
          }
        }
        // A menu row stays regular even when selected: its selection shows in a check and a fill.
        const expected = e.textContext?.inMenu ? 400 : isSelected ? 500 : 400;
        // A pagination page is a button label: medium.
        if (weight !== expected && !(weight === 500 && e.textContext?.pagination)) {
          findings.push({
            selector: e.selector,
            label: e.label,
            expected: `navigation row weight ${expected}`,
            measured: weight,
            offset: weight - expected,
            at: e.id,
          });
        }
      } else if (isControlLabel) {
        // A menu row reads like a navigation row: exactly regular, its selection shown by check and fill.
        const expected = e.textContext?.inMenu ? 400 : 500;
        if (weight !== expected) {
          findings.push({
            selector: e.selector,
            label: e.label,
            expected: `control label weight ${expected}`,
            measured: weight,
            offset: weight - 500,
            at: e.id,
          });
        }
      } else if (e.body || e.textOnly || e.tag === 'p' || e.tag === 'span') {
        // Medium has a source here: Typography.mdx names Body/default/medium for text beside an icon,
        // Heading/xsmall for table heads and titles, and the component docs for choice and field labels and an unread title.
        const itemKey = e.textContext?.itemName;
        const nameLine = weight === 500 && Boolean(itemKey) && !named.has(itemKey);
        if (nameLine) named.add(itemKey);
        const mediumOk = weight === 500 && !e.textContext?.inMenu && (nameLine || MEDIUM_CONTEXTS.some((key) => e.textContext?.[key]));
        if (weight !== 400 && !mediumOk) {
          findings.push({
            selector: e.selector,
            label: e.label,
            expected: 'body weight 400',
            measured: weight,
            offset: weight - 400,
            at: e.id,
          });
        }
      }
    }
    return findings;
  },
};
