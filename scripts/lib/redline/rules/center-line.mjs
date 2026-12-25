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
 * A Card header whose title block and action are not one flex row (the title
 * is a heading in one block, the action sits in another) is read across its
 * regions: the measure step names the action beside each heading
 * (`headerAction`), and the action's center is compared with the heading's.
 *
 * When no one line wins (as many items on one center as on another), no item
 * is to blame over another: the row is named once, with every item and its
 * center.
 */

import { TOLERANCE, boxOf, modes, round } from './shared.mjs';

const center = (box) => box.top + box.height / 2;


export default {
  id: 'center-line',
  description: 'Items on one row, and a Card header\'s action and title line, share a vertical center; each off it is named.',
  severity: 'report',
  source: 'design-system/src/components/containers/Frame/Frame.mdx § Default',
  judge({ elements }) {
    const findings = [];
    const passes = [];
    for (const row of elements) {
      if (row.direction !== 'row' || row.wrap || !row.items) continue;
      if (row.align && /baseline/.test(row.align)) continue;
      // A leading avatar or dot beside multi-line text sits at the top of it by design, so it has no center line to share.
      const tall = row.items.some((i) => i.stack || (i.lines ?? 0) > 1);
      // An icon's box can sit off its drawing; icon-beside-text reads the drawing.
      const items = row.items.filter((i, at) => !i.icon && !i.stack && (i.lines ?? 0) <= 1 && i.height > 0 && !(tall && at === 0));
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
            at: boxOf(item),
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
          at: boxOf(item),
          guide: { axis: 'y', at: round(line) },
        });
      }
    }
    for (const heading of elements) {
      const act = heading.headerAction;
      if (!act || !heading.box) continue;
      const line = center(heading.box);
      const offset = round(center(act) - line);
      if (Math.abs(offset) <= TOLERANCE) {
        passes.push({ at: boxOf(act), guide: { axis: 'y', at: round(line) } });
        continue;
      }
      findings.push({
        selector: heading.selector,
        label: act.label ?? heading.label,
        expected: `header action on the title's center line (${round(line)})`,
        measured: round(center(act)),
        offset,
        at: boxOf(act),
        guide: { axis: 'y', at: round(line) },
      });
    }
    return { findings, passes };
  },
};
