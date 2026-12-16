/**
 * Items on one row share a vertical center.
 *
 * A row is a flex row that does not wrap; its items are its in-flow
 * children. A breadcrumb beside a toggle, a logo beside its toggle, a title
 * beside its actions: each item's center sits on the line most of them
 * share. An item that is itself a block of rows, or sets more than one line
 * of text, has no single center and is left out, as is a row aligned on its
 * text baseline, which lines up type of different sizes on purpose.
 *
 * When no one line wins (as many items on one center as on another), no item
 * is to blame over another: the row is named once, with every item and its
 * center.
 */

import { TOLERANCE, modes, round } from './shared.mjs';

const center = (box) => box.top + box.height / 2;

export default {
  id: 'center-line',
  description: 'Items on one row share a vertical center; each off it is named.',
  severity: 'report',
  source: 'design-system/src/templates/Frame/Frame.mdx § Default',
  judge({ elements }) {
    const findings = [];
    const passes = [];
    for (const row of elements) {
      if (row.direction !== 'row' || row.wrap || !row.items) continue;
      if (row.align && /baseline/.test(row.align)) continue;
      const items = row.items.filter((i) => !i.stack && (i.lines ?? 0) <= 1 && i.height > 0);
      if (items.length < 2) continue;
      const lines = modes(items.map(center));
      if (lines.length > 1) {
        findings.push({
          selector: row.selector,
          label: items.map((i) => i.label).join(' | '),
          expected: `items on one center line; no line holds more of them (${lines.map(round).join(', ')})`,
          measured: items.map((i) => round(center(i))).join(', '),
          offset: round(Math.max(...lines) - Math.min(...lines)),
          at: row.id,
        });
        continue;
      }
      const [line] = lines;
      for (const item of items) {
        const offset = round(center(item) - line);
        if (Math.abs(offset) <= TOLERANCE) {
          passes.push({
            rule: 'center-line',
            at: { left: item.left, top: item.top, width: item.width, height: item.height },
            guide: { axis: 'y', at: round(line) },
          });
          continue;
        }
        findings.push({
          selector: item.selector ?? row.selector,
          label: item.label ?? row.label,
          expected: `vertical center on the row's center line (${round(line)})`,
          measured: round(center(item)),
          offset,
          at: { left: item.left, top: item.top, width: item.width, height: item.height },
          guide: { axis: 'y', at: round(line) },
        });
      }
    }
    findings.passes = passes;
    return findings;
  },
};
