/**
 * Avatars use sizes 24, 32, 40 or 48, with a 2 ring when stacked.
 *
 * Avatars 24 / 32 / 40 / 48; a stacked group overlaps with a 2 white ring.
 */

import { is, PART_CLASSES } from '../parts.mjs';
import { hasAncestor, indexById, nearest, round, TOLERANCE } from './shared.mjs';

const ALLOWED_SIZES = [24, 32, 40, 48];

const isAvatar = (e) =>
  Boolean(e.avatar || is(e, 'avatar') || e.classes?.includes(PART_CLASSES.avatar));

export default {
  id: 'avatar-size',
  description: 'Avatars use sizes 24, 32, 40 or 48, with a 2 ring when stacked in a group.',
  severity: 'report',
  source: 'design-system/src/components/images-and-icons/Avatar/Avatar.mdx § Sizes',
  conflict:
    'Avatar.mdx § Sizes lists sizes 16 to 40 (16, 24, 32, 40, 96, 128), whereas the sizing spec specifies avatars 24 / 32 / 40 / 48.',
  judge({ elements }) {
    const index = indexById(elements);
    const findings = [];
    for (const e of elements) {
      if (!isAvatar(e) || !e.box) continue;

      const size = Math.max(e.box.width, e.box.height);
      const closest = nearest(size, ALLOWED_SIZES);
      const offsetSize = round(size - closest);

      if (Math.abs(offsetSize) > TOLERANCE) {
        findings.push({
          selector: e.selector,
          label: e.label,
          expected: 'avatar size 24, 32, 40 or 48',
          measured: round(size),
          offset: offsetSize,
          at: e.id,
        });
      }

      const inGroup = Boolean(
        e.inGroup ||
          hasAncestor(e, index, (a) => is(a, 'avatarGroup') || a.classes?.includes(PART_CLASSES.avatarGroup)),
      );

      if (inGroup) {
        const hasRing = e.ring === 2 || (e.shadow && /0(?:px)?\s+0(?:px)?\s+0(?:px)?\s+2px/.test(e.shadow));
        if (!hasRing) {
          findings.push({
            selector: e.selector,
            label: e.label,
            expected: 'stacked avatar has a 2 ring',
            measured: e.ring !== undefined ? e.ring : 'no ring',
            offset: e.ring !== undefined ? round(e.ring - 2) : -2,
            at: e.id,
          });
        }
      }
    }
    return findings;
  },
};
