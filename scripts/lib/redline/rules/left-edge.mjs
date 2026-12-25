/**
 * One left edge, by situation.
 *
 * In navigation, lists, tabs and pills, text and icons share one left edge,
 * and a row's highlight hangs outside it: the Sidebar's section titles, icon
 * slots and text-only labels start on x 20 while its row backgrounds start on
 * x 12. So a list's rows and its headings are compared by where their content
 * starts (`lead`), never by their boxes, at each list depth on its own (a
 * nested list is a deeper level, not an indent). A row of tabs side by side
 * has no shared left edge and is not judged.
 *
 * Static containers (`STATIC_CONTAINERS`: the Card's inner box, the Section
 * message's content column) align by their boxes: the blocks they lay out
 * share their left edge. A block that bleeds out by the same amount on both sides
 * (the Sidebar's account row) is a bleed, not an indent, and a column that
 * centers or end-aligns its children has chosen no left edge.
 *
 * Each outlier is named, with its offset from the edge most of its siblings
 * share.
 */

import { STATIC_CONTAINERS, is } from '../parts.mjs';
import { TOLERANCE, boxOf, groupBy, mode, round, sameLine } from './shared.mjs';

const LEFT_ALIGNED = new Set(['normal', 'stretch', 'flex-start', 'start', 'self-start', 'left']);

function navigation(elements) {
  // A prose bullet list sets its text by the reader's eye, not a row edge.
  const listed = elements.filter((e) => e.nav?.region && e.lead !== null && e.lead !== undefined && !e.bullets);
  const sets = groupBy(listed, (e) => `${e.nav.region}|${e.nav.depth}|${e.inPopup ? 'popup' : ''}`);
  const findings = [];
  const passes = [];
  for (const all of sets.values()) {
    // A member on the line of one that starts before it is trailing (an Undo at a row's end, the next tab of a tab row):
    // it has no left edge to share. Without a trailing member there is nothing to drop.
    const members = all.filter((m) => !all.some((o) => o !== m && sameLine(m.box, o.box) && o.box.left < m.box.left));
    if (members.length < 2) continue;
    const edge = mode(members.map((m) => m.lead));
    for (const m of members) {
      const offset = round(m.lead - edge);
      if (Math.abs(offset) <= TOLERANCE) {
        passes.push({
          at: m.id,
          guide: { axis: 'x', at: round(edge) },
        });
        continue;
      }
      findings.push({
        selector: m.selector,
        label: m.label,
        expected: `text and icons on one left edge with the list's other ${m.nav.part === 'title' ? 'rows' : 'rows and headings'} (${round(edge)}); highlights hang outside it`,
        measured: round(m.lead),
        offset,
        at: m.id,
        guide: { axis: 'x', at: round(edge) },
      });
    }
  }
  return { findings, passes };
}

function containers(elements) {
  const findings = [];
  const passes = [];
  for (const c of elements) {
    if (!STATIC_CONTAINERS.some((part) => is(c, part))) continue;
    if (c.direction !== 'column' || c.wrap || !c.items || c.items.length < 2) continue;
    if (c.align && !LEFT_ALIGNED.has(c.align)) continue;
    const edge = mode(c.items.map((i) => i.left));
    const right = mode(c.items.map((i) => i.left + i.width));
    for (const item of c.items) {
      const offset = round(item.left - edge);
      if (Math.abs(offset) <= TOLERANCE) {
        passes.push({
          at: boxOf(item),
          guide: { axis: 'x', at: round(edge) },
        });
        continue;
      }
      const bleed = offset < 0 && Math.abs(item.left + item.width - right + offset) <= TOLERANCE;
      if (bleed) continue;
      findings.push({
        selector: item.selector ?? c.selector,
        label: item.label ?? c.label,
        expected: `box on the left edge the other blocks in ${c.selector} share (${round(edge)})`,
        measured: round(item.left),
        offset,
        at: boxOf(item),
        guide: { axis: 'x', at: round(edge) },
      });
    }
  }
  return { findings, passes };
}

export default {
  id: 'left-edge',
  description: 'Lists and navigation share one text-and-icon edge with highlights hanging outside; the blocks in a static container share one box edge; outliers named.',
  severity: 'report',
  // Judged from pictures, almost none of its hits were real, so a run includes it only when asked.
  optIn: true,
  source: 'design-system/src/components/navigation/Sidebar/Sidebar.mdx § Parts',
  judge({ elements }) {
    const nav = navigation(elements);
    const cont = containers(elements);
    const findings = [...nav.findings, ...cont.findings];
    const seen = new Set();
    const passes = [];
    for (const p of [...nav.passes, ...cont.passes]) {
      const key = typeof p.at === 'string' ? p.at : `${p.at.left},${p.at.top}`;
      if (seen.has(key)) continue;
      seen.add(key);
      passes.push(p);
    }
    return { findings, passes };
  },
};
