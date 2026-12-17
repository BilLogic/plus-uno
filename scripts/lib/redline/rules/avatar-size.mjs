/**
 * Avatars use the Avatar.mdx sizes, with a 2 ring when stacked.
 *
 * Avatars 16 / 24 / 32 / 40 / 96 / 128; a stacked group overlaps with a 2 white ring.
 */

import { is } from '../parts.mjs';
import { hasAncestor, indexById, nearest, round, TOLERANCE } from './shared.mjs';

// Avatar.mdx § Sizes.
const ALLOWED_SIZES = [16, 24, 32, 40, 96, 128];

const isAvatar = (e) => Boolean(e.avatar || is(e, 'avatar'));

export default {
  id: 'avatar-size',
  description: 'Avatars use the Avatar.mdx sizes (16, 24, 32, 40, 96, 128), with a 2 ring when stacked in a group.',
  severity: 'report',
  source: 'design-system/src/components/images-and-icons/Avatar/Avatar.mdx § Sizes',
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
          expected: 'avatar size 16, 24, 32, 40, 96 or 128',
          measured: round(size),
          offset: offsetSize,
          at: e.id,
        });
      }

      const inGroup = Boolean(
        e.inGroup || hasAncestor(e, index, (a) => is(a, 'avatarGroup')),
      );

      if (inGroup) {
        if (e.ring !== 2) {
          findings.push({
            selector: e.selector,
            label: e.label,
            expected: 'stacked avatar has a 2 ring',
            measured: e.ring != null ? e.ring : 'no ring',
            offset: e.ring != null ? round(e.ring - 2) : -2,
            at: e.id,
          });
        }
      }
    }
    return findings;
  },
};
