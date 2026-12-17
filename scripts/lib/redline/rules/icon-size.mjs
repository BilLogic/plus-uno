/**
 * Icons follow Icons.mdx § Sizes: 12 or 16 plain, 16 inside a control (12 in
 * a compact one, a tag, a status or a table head), angles and chevrons always
 * 12, 24 only inside a Tile or an Avatar, and anything above 24 sits in a Tile.
 */

import { is } from '../parts.mjs';
import { hasAncestor, indexById, isButton, isField, round, TOLERANCE } from './shared.mjs';

const isIcon = (e) =>
  Boolean(e.icon || is(e, 'icon') || e.classes?.some((c) => c.startsWith('fa-')));

// The angle and chevron glyphs: fa-angle-down, fa-angles-right, fa-chevron-up. Not fa-triangle-exclamation.
const ANGLE_GLYPH = /^fa-(?:angles?|chevrons?)(?:-|$)/;
const isAngleOrChevron = (e) => Boolean(e.angle || e.chevron || e.classes?.some((c) => ANGLE_GLYPH.test(c)));

export default {
  id: 'icon-size',
  description: 'Icons are 12 or 16 plain, 16 inside a control, and sit in a Tile above 24.',
  severity: 'report',
  source: 'design-system/src/styles/Icons.mdx § Sizes: 12 and 16 and § Above 16, use a Tile',
  conflict:
    'Icons.mdx § Above 16, use a Tile states 16 is the top of the plain icon scale and larger marks belong in a Tile (16 to 48), whereas the sizing spec allows plain icons up to 24 before requiring a Tile.',
  judge({ elements }) {
    const index = indexById(elements);
    const findings = [];
    for (const e of elements) {
      if (!isIcon(e) || !e.box) continue;

      // Icon font glyphs scale by font-size; box dimensions can be affected by CSS transforms.
      const size = e.fontSize && e.fontSize > 0 ? e.fontSize : Math.max(e.box.width, e.box.height);
      const inTile = Boolean(
        e.inTile || is(e, 'tile') || hasAncestor(e, index, (a) => is(a, 'tile')),
      );
      const inAvatar = Boolean(is(e, 'avatar') || hasAncestor(e, index, (a) => is(a, 'avatar')));
      const inControl = Boolean(
        e.inControl || hasAncestor(e, index, (a) => isButton(a) || isField(a)),
      );
      // Icons.mdx § Sizes: 12 for compact controls such as tags, Count tags, statuses, secondary actions and table heads.
      const inCompact = Boolean(
        e.inTableHead ||
          hasAncestor(
            e,
            index,
            (a) => is(a, 'tag') || is(a, 'countTag') || a.classes?.includes('plus-status') || (isButton(a) && a.box && a.box.height <= 24 + TOLERANCE),
          ),
      );

      if (size > 24 + TOLERANCE && !inTile) {
        findings.push({
          selector: e.selector,
          label: e.label,
          expected: 'icon above 24 sits in a Tile',
          measured: round(size),
          offset: round(size - 24),
          at: e.id,
        });
      } else if (isAngleOrChevron(e)) {
        if (Math.abs(size - 12) > TOLERANCE) {
          findings.push({
            selector: e.selector,
            label: e.label,
            expected: 'angle or chevron icon is 12',
            measured: round(size),
            offset: round(size - 12),
            at: e.id,
          });
        }
      } else if (inControl) {
        const compactOk = inCompact && Math.abs(size - 12) <= TOLERANCE;
        if (Math.abs(size - 16) > TOLERANCE && !compactOk) {
          findings.push({
            selector: e.selector,
            label: e.label,
            expected: 'icon inside a control is 16',
            measured: round(size),
            offset: round(size - 16),
            at: e.id,
          });
        }
      } else if (!inTile) {
        const drawn24 = inAvatar && Math.abs(size - 24) <= TOLERANCE;
        if (Math.abs(size - 12) > TOLERANCE && Math.abs(size - 16) > TOLERANCE && !drawn24) {
          const target = size < 14 ? 12 : 16;
          findings.push({
            selector: e.selector,
            label: e.label,
            expected: 'plain icon is 12 or 16',
            measured: round(size),
            offset: round(size - target),
            at: e.id,
          });
        }
      }
    }
    return findings;
  },
};
