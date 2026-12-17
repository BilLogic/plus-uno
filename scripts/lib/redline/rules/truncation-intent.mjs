/**
 * Card and Modal titles wrap; file names truncate in the middle keeping the extension.
 *
 * Card and Modal titles wrap and never end in an ellipsis; file names truncate
 * in the middle keeping the last 4 characters and the extension. (Generic
 * title/name truncation and primary-content wrap sub-rules are omitted because
 * components do not render data hooks or roles for those intents.)
 */

import { is } from '../parts.mjs';

const HAS_EXTENSION = /\.[a-z0-9]+$/i;

export default {
  id: 'truncation-intent',
  description: 'Card and Modal titles wrap; file names truncate in the middle keeping the extension.',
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

      // 2. File names truncate in the middle keeping the extension.
      const isFileName = Boolean(e.fileName || is(e, 'fileItemName'));
      if (!isFileName) continue;

      if (e.fileParts) {
        const { fullName, head, tail, headTruncates, tailWraps } = e.fileParts;
        const hasExt = HAS_EXTENSION.test(fullName ?? `${head ?? ''}${tail ?? ''}`);
        const tailKeepsExt = !hasExt || (Boolean(tail) && HAS_EXTENSION.test(tail));
        if (!headTruncates || !tailKeepsExt || tailWraps) {
          findings.push({
            selector: e.selector,
            label: e.label,
            expected: 'file names truncate in the middle keeping the extension',
            measured: !headTruncates ? 'head does not ellipsize' : !tailKeepsExt ? 'tail drops extension' : 'tail wraps',
            offset: 1,
            at: e.id,
          });
        }
      } else if (!e.middleTruncate) {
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
