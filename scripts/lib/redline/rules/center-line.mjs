/**
 * Items on one row share a vertical center.
 *
 * A row is a flex row that does not wrap; its items are its in-flow
 * children. A breadcrumb beside a toggle, a logo beside its toggle, a title
 * beside its actions: each item's center sits on the line most of them
 * share. An item that is itself a block of rows, or sets more than one line
 * of text, has no single center and is left out, as is a row aligned on its
 * text baseline, which lines up type of different sizes on purpose.
 */

import { TOLERANCE, mode, round } from './shared.mjs';

const center = (box) => box.top + box.height / 2;

export default {
  id: 'center-line',
  description: 'Items on one row share a vertical center; each off it is named.',
  severity: 'report',
  source: 'design-system/src/templates/Frame/Frame.mdx § Default',
  judge({ elements }) {
    const findings = [];
    for (const row of elements) {
      if (row.direction !== 'row' || row.wrap || !row.items) continue;
      if (row.align && /baseline/.test(row.align)) continue;
      const items = row.items.filter((i) => !i.stack && (i.lines ?? 0) <= 1 && i.height > 0);
      if (items.length < 2) continue;
      const line = mode(items.map(center));
      for (const item of items) {
        const offset = round(center(item) - line);
        if (Math.abs(offset) <= TOLERANCE) continue;
        findings.push({
          selector: item.selector ?? row.selector,
          label: item.label ?? row.label,
          expected: `vertical center on the row's center line (${round(line)})`,
          measured: round(center(item)),
          offset,
        });
      }
    }
    return findings;
  },
};
