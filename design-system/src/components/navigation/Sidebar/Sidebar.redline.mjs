/**
 * Sidebar template redline spec.
 *
 * Anchor file beside the Sidebar template declaring its alignment columns,
 * row rhythm, fixed indents, and required row box geometry (all values in px,
 * measured from the template root's own bounding box with a 0.5 px tolerance).
 *
 * Stable data-hook attribute: `data-redline="<part>"`.
 * Never match parts by class names; every part listed below corresponds to a
 * `data-redline` hook rendered on the Sidebar or closed-Sidebar Frame DOM.
 */

/**
 * Open Sidebar template spec (outer/main mode and inner mode, docked or floating).
 *
 * Root hook: `data-redline="sidebar"`.
 */
export const SIDEBAR_SPEC = {
  id: 'sidebar',
  name: 'Sidebar',
  root: 'sidebar',
  source: 'design-system/src/components/navigation/Sidebar/Sidebar.mdx § Parts',
  columns: [
    {
      id: 'icon-center',
      x: 32,
      align: 'center',
      guide: true,
      parts: ['sidebar.icon-slot', 'sidebar.account-avatar', 'sidebar.inner.back-icon'],
    },
    {
      id: 'label',
      x: 48,
      align: 'left',
      guide: true,
      parts: ['sidebar.label', 'sidebar.account-name'],
    },
    {
      id: 'trailing-center',
      x: 208,
      align: 'center',
      guide: true,
      parts: ['sidebar.trailing', 'sidebar.toggle', 'sidebar.bell'],
    },
    {
      id: 'text-edge',
      x: 20,
      align: 'left',
      guide: false,
      parts: ['sidebar.title-text', 'sidebar.mark', 'sidebar.icon-slot'],
    },
    {
      id: 'inner-step-indent',
      x: 20,
      align: 'left',
      guide: false,
      parts: ['sidebar.inner.step-label'],
    },
    {
      id: 'inner-child-indent',
      x: 36,
      align: 'left',
      guide: false,
      parts: ['sidebar.inner.child-label'],
    },
  ],
  parts: [
    { part: 'sidebar', pad: 12 },
    { part: 'sidebar.row', left: 12, right: 228, height: 32, radius: 8 },
    { part: 'sidebar.title', left: 12, right: 228, height: 32, radius: 8 },
    { part: 'sidebar.inner.back', left: 12, right: 228, height: 32, radius: 8 },
    { part: 'sidebar.inner.step-row', left: 12, right: 228, height: 32, radius: 8 },
    { part: 'sidebar.inner.child-row', left: 12, right: 228, height: 28, radius: 8 },
  ],
  gaps: [
    {
      id: 'first-row-offset',
      kind: 'after',
      from: 'sidebar.logo-row',
      to: ['sidebar.row', 'sidebar.title'],
      expected: 12,
      guide: true,
    },
    {
      id: 'inner-back-offset',
      kind: 'after',
      from: 'sidebar.logo-row',
      to: ['sidebar.inner.back'],
      expected: 12,
      guide: true,
    },
    {
      id: 'row-gap',
      kind: 'siblings',
      within: 'sidebar.group',
      parts: ['sidebar.title', 'sidebar.row'],
      expected: 2,
      guide: true,
    },
    {
      id: 'inner-row-gap',
      kind: 'siblings',
      within: 'sidebar.inner',
      parts: ['sidebar.inner.step-row', 'sidebar.inner.child-row'],
      expected: 2,
      guide: true,
    },
    {
      id: 'group-gap',
      kind: 'siblings',
      parts: ['sidebar.group'],
      expected: 16,
      guide: true,
    },
  ],
};

/**
 * Closed Sidebar template spec (Frame header and content edge while the
 * Sidebar is collapsed).
 *
 * Root hook: `data-redline="sidebar.closed"`.
 */
export const SIDEBAR_CLOSED_SPEC = {
  id: 'sidebar-closed',
  name: 'Sidebar (closed)',
  root: 'sidebar.closed',
  source: 'design-system/src/components/navigation/Sidebar/Sidebar.mdx § Parts',
  columns: [
    {
      id: 'closed-toggle',
      x: 32,
      align: 'center',
      guide: true,
      parts: ['sidebar.closed.toggle'],
    },
    {
      id: 'closed-breadcrumb',
      x: 56,
      align: 'left',
      guide: true,
      parts: ['sidebar.closed.breadcrumb'],
    },
    {
      id: 'closed-content',
      x: 24,
      align: 'left',
      guide: true,
      parts: ['sidebar.closed.content'],
    },
  ],
  parts: [],
  gaps: [],
};

export default [SIDEBAR_SPEC, SIDEBAR_CLOSED_SPEC];
