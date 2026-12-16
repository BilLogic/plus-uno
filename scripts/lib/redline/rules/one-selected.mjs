/**
 * One selected item per navigation group.
 *
 * A navigation group is a `nav` (or `role="navigation"`) or a tablist; an
 * item is selected when it carries `aria-current` or `aria-selected="true"`.
 * Each item belongs to its nearest group, so a tablist inside a nav keeps its
 * own selection. With two or more selected in one group, each is named.
 */

import { findAncestor, groupBy, indexById } from './shared.mjs';

const isGroup = (e) => e.tag === 'nav' || e.role === 'navigation' || e.role === 'tablist';

export default {
  id: 'one-selected',
  description: 'At most one selected item per navigation group.',
  severity: 'report',
  source: 'design-system/src/components/navigation/Sidebar/Sidebar.mdx § Mark one selected item at a time.',
  judge({ elements }) {
    const index = indexById(elements);
    const selected = elements.filter((e) => e.selected && !isGroup(e));
    const byGroup = groupBy(selected, (e) => findAncestor(e, index, isGroup));
    const findings = [];
    for (const [group, items] of byGroup) {
      if (items.length < 2) continue;
      for (const e of items) {
        findings.push({
          selector: e.selector,
          label: e.label,
          expected: `one selected item in ${group.selector}; ${items.length} here (${items.map((s) => s.label).join(', ')})`,
          measured: items.length,
          offset: items.length - 1,
          at: e.id,
        });
      }
    }
    return findings;
  },
};
