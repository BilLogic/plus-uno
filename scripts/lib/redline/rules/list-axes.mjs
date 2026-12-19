/**
 * The rows of a list share three axes down it.
 *
 * In a repeated list (rows that share a parent and stack in one column) the
 * leading mark's center, the title's start and the trailing control's end each
 * sit on one axis, the way the Sidebar's icon slots and labels do. A row with
 * a bigger leading box or a ring that is not the icon's size moves its mark and
 * its title off the others; each row off an axis is named, with how far.
 *
 * Rows are compared with the rows that have the same parts: a title is held to
 * the title axis of the rows that have a mark when it has one, and to that of
 * the rows without when it has none (a menu with icons on some rows), and only
 * rows with a trailing control are held to the trailing axis. When no one axis
 * wins (as many rows on one line as on another) the list is named once, unless
 * the rows end in plain text: words end where they end, not on a column.
 *
 * Rows are also compared only with rows of the same kind of leading mark (an
 * icon row is not held to an avatar row's axis). A list of code lines, and a
 * list whose rows hold controls of different sizes (a size demo), is not read.
 */

import { TOLERANCE, boxOf, listsOf, modes, round } from './shared.mjs';

const AXES = [
  { key: 'mark', name: 'icon center', set: (r) => r.axes.kind ?? 'all' },
  { key: 'title', name: 'title start', set: (r) => `${r.axes.mark === null ? 'bare' : 'marked'}:${r.axes.kind ?? ''}` },
  { key: 'trail', name: 'trailing end', set: () => 'all' },
];

export default {
  id: 'list-axes',
  description: 'The rows of a repeated list share one icon axis, one title axis and one trailing axis; each row off an axis is named.',
  severity: 'report',
  source: 'design-system/guidelines/foundations/craft-rules.md § List axes',
  judge({ elements }) {
    const findings = [];
    const passes = [];
    for (const rows of listsOf(elements)) {
      for (const axis of AXES) {
        const sets = new Map();
        for (const row of rows) {
          if (row.axes[axis.key] === null || row.axes[axis.key] === undefined) continue;
          const key = axis.set(row);
          if (!sets.has(key)) sets.set(key, []);
          sets.get(key).push(row);
        }
        for (const members of sets.values()) {
          if (members.length < 3) continue;
          const lines = modes(members.map((r) => r.axes[axis.key]));
          // Text that ends where its words end is ragged by nature: with no line most rows end on, it was never a column.
          if (axis.key === 'trail' && lines.length > 1 && members.every((r) => r.axes.trailText)) continue;
          if (lines.length > 1) {
            findings.push({
              selector: members[0].selector,
              label: members.map((r) => r.label).join(' | '),
              expected: `${axis.name} on one axis down the list; no axis holds more of the rows (${lines.map(round).join(', ')})`,
              measured: members.map((r) => round(r.axes[axis.key])).join(', '),
              offset: round(Math.max(...lines) - Math.min(...lines)),
              at: members[0].id,
            });
            continue;
          }
          const [line] = lines;
          for (const row of members) {
            const offset = round(row.axes[axis.key] - line);
            if (Math.abs(offset) <= TOLERANCE) {
              passes.push({ at: boxOf(row.box), guide: { axis: 'x', at: round(line) } });
              continue;
            }
            findings.push({
              selector: row.selector,
              label: row.label,
              expected: `${axis.name} on the list's axis (${round(line)})`,
              measured: round(row.axes[axis.key]),
              offset,
              at: boxOf(row.box),
              guide: { axis: 'x', at: round(line) },
            });
          }
        }
      }
    }
    return { findings, passes };
  },
};
