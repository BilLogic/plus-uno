/**
 * One selected item per navigation group.
 *
 * A navigation group is a `nav` (or `role="navigation"`) or a tablist; an
 * item is selected when it carries `aria-current` or `aria-selected="true"`.
 * Each item belongs to its nearest group, so a tablist inside a nav keeps its
 * own selection. With two or more selected in one group, each is named.
 */

import { ancestors, byId } from './shared.mjs';

const isGroup = (e) => e.tag === 'nav' || e.role === 'navigation' || e.role === 'tablist';

export default {
  id: 'one-selected',
  description: 'At most one selected item per navigation group.',
  severity: 'report',
  source: 'design-system/src/components/navigation/Sidebar/Sidebar.mdx § Mark one selected item at a time.',
  judge({ elements }) {
    const index = byId(elements);
    const byGroup = new Map();
    for (const e of elements) {
      if (!e.selected || isGroup(e)) continue;
      const group = [...ancestors(e, index)].find(isGroup);
      if (!group) continue;
      if (!byGroup.has(group)) byGroup.set(group, []);
      byGroup.get(group).push(e);
    }
    const findings = [];
    for (const [group, selected] of byGroup) {
      if (selected.length < 2) continue;
      for (const e of selected) {
        findings.push({
          selector: e.selector,
          label: e.label,
          expected: `one selected item in ${group.selector}; ${selected.length} here (${selected.map((s) => s.label).join(', ')})`,
          measured: selected.length,
          offset: selected.length - 1,
        });
      }
    }
    return findings;
  },
};
