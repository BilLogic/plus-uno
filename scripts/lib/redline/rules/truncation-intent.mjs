/**
 * Names and titles truncate; primary content, Card and Modal titles wrap; file names truncate in the middle.
 *
 * Titles and names truncate to one line with an ellipsis; primary content
 * wraps; Card and Modal titles wrap and never end in an ellipsis; file names
 * truncate in the middle keeping the last 4 characters and the extension.
 */

import { is, PART_CLASSES } from '../parts.mjs';

export default {
  id: 'truncation-intent',
  description:
    'Names and titles truncate; primary content, Card and Modal titles wrap; file names truncate in the middle.',
  severity: 'report',
  source: 'design-system/src/styles/Typography.mdx § Truncate and wrap',
  text: true,
  judge({ elements }) {
    const findings = [];
    for (const e of elements) {
      // 1. Card and Modal titles wrap.
      const isCardOrModalTitle = Boolean(
        e.cardTitle ||
          e.modalTitle ||
          is(e, 'cardTitle') ||
          e.classes?.includes(PART_CLASSES.cardTitle) ||
          (e.place?.dialog && /^h[1-6]$/.test(e.tag ?? '')),
      );
      if (isCardOrModalTitle) {
        if (e.textOverflow === 'ellipsis' || e.whiteSpace === 'nowrap') {
          findings.push({
            selector: e.selector,
            label: e.label,
            expected: 'Card and Modal titles wrap, never end in an ellipsis',
            measured: e.textOverflow === 'ellipsis' ? 'ellipsis' : 'nowrap',
            offset: 1,
            at: e.id,
          });
        }
        continue;
      }

      // 2. Titles and names truncate.
      if (e.titleText || e.personName || e.itemTitle) {
        if (e.textOverflow !== 'ellipsis' && e.whiteSpace !== 'nowrap') {
          findings.push({
            selector: e.selector,
            label: e.label,
            expected: 'titles and names truncate with an ellipsis',
            measured: 'wrap',
            offset: -1,
            at: e.id,
          });
        }
      }

      // 3. Primary content wraps.
      if (e.primaryContent || e.bodyCopy) {
        if (e.textOverflow === 'ellipsis' || e.whiteSpace === 'nowrap') {
          findings.push({
            selector: e.selector,
            label: e.label,
            expected: 'primary content wraps',
            measured: 'nowrap',
            offset: 1,
            at: e.id,
          });
        }
      }

      // 4. File names truncate in the middle.
      const isFileName = Boolean(
        e.fileName ||
          is(e, 'fileItem') ||
          is(e, 'fileItemName') ||
          e.classes?.includes(PART_CLASSES.fileItem) ||
          e.classes?.includes(PART_CLASSES.fileItemName),
      );
      if (isFileName && !e.middleTruncate) {
        findings.push({
          selector: e.selector,
          label: e.label,
          expected: 'file names truncate in the middle keeping the extension',
          measured: 'end truncation or wrap',
          offset: 1,
          at: e.id,
        });
      }
    }
    return findings;
  },
};
