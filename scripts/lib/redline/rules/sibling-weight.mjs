/**
 * The line that names each repeated item has one weight across its siblings.
 *
 * In a repeated list or grid (items that share a parent) the first line of
 * text of each item names it. Those lines share a weight: a title at 400 among
 * titles at 500 reads as the odd item out whatever the reason. A navigation
 * (a selected row is medium by design), an unread item and a label that is a
 * control's own are not compared, and fewer than three items have no majority
 * to be out of.
 */

import { groupBy, mode, round } from './shared.mjs';

/** The element's text sits where its weight is set by another rule's reason. */
const exempt = (e) => Boolean(e.place?.nav || e.textContext?.unread || e.textContext?.inControl || e.textContext?.inMenu);

export default {
  id: 'sibling-weight',
  description: 'The naming line of each repeated item has the same font weight as its siblings.',
  severity: 'report',
  source: 'design-system/guidelines/foundations/craft-rules.md § Sibling titles',
  text: true,
  judge({ elements }) {
    const named = elements.filter((e) => e.text && e.fontWeight && e.textContext?.itemName && e.textContext?.itemGroup && e.box);
    const findings = [];
    for (const items of groupBy(named, (e) => e.textContext.itemGroup).values()) {
      // The naming line of an item: its first text, top to bottom then left to right.
      const first = [];
      for (const lines of groupBy(items, (e) => e.textContext.itemName).values()) {
        first.push([...lines].sort((a, b) => a.box.top - b.box.top || a.box.left - b.box.left)[0]);
      }
      const titles = first.filter((e) => !exempt(e) && Number.isFinite(Number(e.fontWeight)));
      if (titles.length < 3) continue;
      const weight = mode(titles.map((e) => Number(e.fontWeight)));
      for (const title of titles) {
        const offset = Number(title.fontWeight) - weight;
        if (offset === 0) continue;
        findings.push({
          selector: title.selector,
          label: title.label,
          expected: `weight ${weight}, the weight the other items' naming lines share`,
          measured: Number(title.fontWeight),
          offset: round(offset),
          at: title.id,
        });
      }
    }
    return findings;
  },
};
