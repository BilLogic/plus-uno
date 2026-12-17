/**
 * Tags are 20 tall with pad-x 4, or spacious 32 with pad-x 12; a count tag is at least 24 wide.
 *
 * A Tag is a 16 line plus 2 above and below, with 4 at each side: 20 tall.
 * A numeric Count tag is 16 high and at least 24 wide (status dots are 8 × 8).
 */

import { is } from '../parts.mjs';
import { padOf, round, TOLERANCE } from './shared.mjs';

const isTag = (e) => Boolean(e.tagType === 'tag' || is(e, 'tag'));

const isCountTag = (e) =>
  Boolean(
    (e.tagType === 'count' || is(e, 'countTag')) &&
      !e.isDot &&
      !e.classes?.includes('plus-count--dot'),
  );

export default {
  id: 'tag-size',
  description: 'Tags are 20 tall with pad-x 4, or spacious 32 with pad-x 12; a count tag is at least 24 wide.',
  severity: 'report',
  source: 'design-system/src/styles/Dimensions.mdx § Building a control and § Size roles',
  judge({ elements }) {
    const findings = [];
    for (const e of elements) {
      if (isTag(e)) {
        // The spacious tag (beside a page, panel or module title) is 32 with pad-x 12.
        const spacious = Boolean(e.classes?.some((c) => /spacious/.test(c)) || (e.box?.height && Math.abs(e.box.height - 32) <= TOLERANCE));
        const height = spacious ? 32 : 20;
        const pad = spacious ? 12 : 4;
        if (e.box?.height) {
          const offsetH = round(e.box.height - height);
          if (Math.abs(offsetH) > TOLERANCE) {
            findings.push({
              selector: e.selector,
              label: e.label,
              expected: `tag height ${height}`,
              measured: round(e.box.height),
              offset: offsetH,
              at: e.id,
            });
          }
        }
        const padX = e.padX !== undefined ? e.padX : (padOf(e)?.padX ?? null);
        if (padX !== null) {
          const offsetX = round(padX - pad);
          if (Math.abs(offsetX) > TOLERANCE) {
            findings.push({
              selector: e.selector,
              label: e.label,
              expected: `tag pad-x ${pad}`,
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
