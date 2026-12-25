/**
 * Line heights, controls, rows and fixed boxes land on a 4 px grid.
 *
 * Every line-height, control, row, label and fixed-height box is a multiple of
 * 4 px (025 rem). Controls that are buttons or fields are held to the stricter
 * allowed-heights list in `control-height`.
 */

import { is } from '../parts.mjs';
import { round, TOLERANCE } from './shared.mjs';

export default {
  id: 'four-grid',
  description: 'Line heights, controls, rows and fixed boxes land on a 4 px grid.',
  severity: 'report',
  // Judged from pictures, almost none of its hits were real, so a run includes it only when asked.
  optIn: true,
  source: 'design-system/src/styles/Dimensions.mdx § Heights snap to 4 px (025)',
  text: true,
  judge({ elements }) {
    const findings = [];
    for (const e of elements) {
      // The initials disc sets its 7 line box on purpose (Tag.scss: the size that fits two letters in the 16 disc).
      if (e.lineHeight > 0 && !e.inline && !is(e, 'tagInitials')) {
        const nearest4 = Math.round(e.lineHeight / 4) * 4;
        const offset = round(e.lineHeight - nearest4);
        if (Math.abs(offset) > TOLERANCE) {
          findings.push({
            selector: e.selector,
            label: e.label,
            expected: `line height a multiple of 4: ${nearest4}`,
            measured: round(e.lineHeight),
            offset,
            at: e.id,
          });
        }
      }

      if (e.textOnly) continue;

      // A pagination page is judged on its 32 pill, not the 30 button inside it.
      const isRow = !e.inPagination && !e.group && Boolean(e.row || e.tag === 'tr' || e.role === 'row' || e.nav?.part === 'row');
      const isOtherControl = Boolean(e.control && e.control !== 'button' && e.control !== 'field');
      const isFixed = Boolean(e.fixed || e.fixedHeight);

      if ((isRow || isOtherControl || isFixed) && e.box?.height > 0) {
        // A divider is drawn inside the row's height or on top of it: either one on the grid will do.
        const onGrid = (v) => Math.abs(v - Math.round(v / 4) * 4) <= TOLERANCE;
        const h = onGrid(e.box.height - (e.divider ?? 0)) ? e.box.height - (e.divider ?? 0) : e.box.height;
        const nearest4 = Math.round(h / 4) * 4;
        const offset = round(h - nearest4);
        if (Math.abs(offset) > TOLERANCE) {
          const kind = isRow ? 'row' : isOtherControl ? 'control' : 'fixed box';
          findings.push({
            selector: e.selector,
            label: e.label,
            expected: `${kind} height a multiple of 4: ${nearest4}`,
            measured: round(h),
            offset,
            at: e.id,
          });
        }
      }
    }
    return findings;
  },
};
