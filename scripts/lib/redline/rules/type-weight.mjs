/**
 * Weights are 400 for headings 16 and up and body, 500 for headings 14 and 12 and control labels, and 600 only inline strong.
 *
 * Headings from 16 up and body are regular (400); headings 14 and 12 and
 * control labels are medium (500); 600 is only for inline strong text in
 * running copy.
 */

import { findAncestor, hasAncestor, indexById, round } from './shared.mjs';

const isIconGlyph = (e) =>
  Boolean(
    e.icon ||
      e.tag === 'i' ||
      e.tag === 'svg' ||
      e.classes?.includes('plus-icon') ||
      e.classes?.some((c) => c.startsWith('fa-')),
  );

const isSlotOrContainer = (e) =>
  Boolean(
    e.classes?.some(
      (c) =>
        c.includes('sidebar__slot') ||
        c.includes('sidebar__end') ||
        c.includes('btn-visual') ||
        c.includes('count--dot') ||
        c.includes('ai-trail__node') ||
        c.includes('ai-question__icon'),
    ),
  );

export default {
  id: 'type-weight',
  description:
    'Weights are 400 for headings 16 and up and body, 500 for headings 14 and 12 and control labels, and 600 only inline strong.',
  severity: 'report',
  source: 'design-system/src/styles/Typography.mdx § Headings and § Body, metric and weights',
  text: true,
  judge({ elements }) {
    const index = indexById(elements);
    const findings = [];
    for (const e of elements) {
      if (!e.fontWeight) continue;
      // Icon glyphs and icon/end slots are not typography text.
      if (isIconGlyph(e) || isSlotOrContainer(e)) continue;

      const weight = Number(e.fontWeight);
      if (!Number.isFinite(weight)) continue;

      // Accordion headers are compound section headers; their triggers and title/summary spans use body text.
      const isAccordion = Boolean(
        e.classes?.some((c) => c.includes('accordion')) ||
          hasAncestor(e, index, (a) => a.classes?.some((c) => c.includes('accordion'))),
      );
      if (isAccordion) continue;

      const isStrong = Boolean(e.inlineStrong || e.tag === 'strong' || e.tag === 'b');
      const isHeading = Boolean(e.headingRole || e.role === 'heading' || /^h[1-6]$/.test(e.tag ?? ''));
      const isAvatarInitials = Boolean(
        e.classes?.includes('plus-avatar__initials') ||
          (e.classes?.includes('plus-avatar') && e.children > 0),
      );
      const navRow = findAncestor(
        e,
        index,
        (a) => a.nav?.part === 'row' || a.classes?.some((c) => c.includes('sidebar__row') || c.includes('sidebar-account')),
      );
      const isNavRowWrapper = Boolean(
        e.nav?.part === 'row' ||
          e.classes?.some((c) => c.includes('sidebar__row') || c.includes('sidebar-account__trigger')),
      );

      // If this element is a container holding element children, skip it:
      // its text child (or leaf span/text node) carries the typography style.
      if (e.children > 0 && !e.textOnly && !isHeading) {
        continue;
      }

      const isNavRow = Boolean(!isAvatarInitials && (navRow || isNavRowWrapper));
      const isEyebrow = Boolean(
        e.eyebrow ||
          e.classes?.some(
            (c) =>
              c.includes('eyebrow') ||
              c.includes('title-text') ||
              c.includes('ai-question__title') ||
              c.includes('progress-tracker__label') ||
              c.includes('ai-trail__label'),
          ),
      );
      const isControlLabel = Boolean(
        !isNavRow &&
          !isAvatarInitials &&
          (e.controlLabel ||
            (!isHeading &&
              (e.control === 'button' ||
                e.role === 'button' ||
                e.tag === 'button' ||
                e.classes?.includes('plus-btn') ||
                hasAncestor(
                  e,
                  index,
                  (a) => a.control === 'button' || a.classes?.includes('plus-btn'),
                )))),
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
      } else if (isAvatarInitials || isEyebrow) {
        if (weight !== 500) {
          findings.push({
            selector: e.selector,
            label: e.label,
            expected: 'eyebrow/initials weight 500',
            measured: weight,
            offset: weight - 500,
            at: e.id,
          });
        }
      } else if (isNavRow) {
        const targetRow = navRow ?? e;
        const isSelected = Boolean(
          targetRow.selected ||
            targetRow.classes?.some((c) => c.includes('selected') || c.includes('current')) ||
            e.classes?.some((c) => c.includes('selected') || c.includes('current')) ||
            hasAncestor(e, index, (a) => a.classes?.some((c) => c.includes('selected') || c.includes('current'))),
        );
        const expected = isSelected ? 500 : 400;
        if (weight !== expected) {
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
        if (weight !== 500) {
          findings.push({
            selector: e.selector,
            label: e.label,
            expected: 'control label weight 500',
            measured: weight,
            offset: weight - 500,
            at: e.id,
          });
        }
      } else if (e.body || e.textOnly || e.tag === 'p' || e.tag === 'span') {
        if (weight !== 400) {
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
