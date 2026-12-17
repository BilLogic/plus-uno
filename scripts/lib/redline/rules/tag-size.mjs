/**
 * Tags are 20 tall with pad-x 4; a count tag is at least 24 wide.
 *
 * A Tag is a 16 line plus 2 above and below, with 4 at each side: 20 tall.
 * A numeric Count tag is 16 high and at least 24 wide (status dots are 8 × 8).
 */

import { is, PART_CLASSES } from '../parts.mjs';
import { round, TOLERANCE } from './shared.mjs';

const isTag = (e) =>
  Boolean(e.tagType === 'tag' || is(e, 'tag') || e.classes?.includes(PART_CLASSES.tag));

const isCountTag = (e) =>
  Boolean(
    (e.tagType === 'count' || is(e, 'countTag') || e.classes?.includes(PART_CLASSES.countTag)) &&
      !e.isDot &&
      !e.classes?.includes('plus-count--dot'),
  );

export default {
  id: 'tag-size',
  description: 'Tags are 20 tall with pad-x 4; a count tag is at least 24 wide.',
  severity: 'report',
  source: 'design-system/src/styles/Dimensions.mdx § Building a control and § Size roles',
  judge({ elements }) {
    const findings = [];
    for (const e of elements) {
      if (isTag(e)) {
        if (e.box?.height) {
          const offsetH = round(e.box.height - 20);
          if (Math.abs(offsetH) > TOLERANCE) {
            findings.push({
              selector: e.selector,
              label: e.label,
              expected: 'tag height 20',
              measured: round(e.box.height),
              offset: offsetH,
              at: e.id,
            });
          }
        }
        const padX =
          e.padX !== undefined
            ? e.padX
            : Array.isArray(e.inset) && e.inset.length >= 4
              ? (e.inset[1] + e.inset[3]) / 2
              : null;
        if (padX !== null) {
          const offsetX = round(padX - 4);
          if (Math.abs(offsetX) > TOLERANCE) {
            findings.push({
              selector: e.selector,
              label: e.label,
              expected: 'tag pad-x 4',
              measured: round(padX),
              offset: offsetX,
              at: e.id,
            });
          }
        }
      }

      if (isCountTag(e)) {
        if (e.box?.width) {
          if (e.box.width < 24 - TOLERANCE) {
            findings.push({
              selector: e.selector,
              label: e.label,
              expected: 'count tag at least 24 wide',
              measured: round(e.box.width),
              offset: round(e.box.width - 24),
              at: e.id,
            });
          }
        }
      }
    }
    return findings;
  },
};
