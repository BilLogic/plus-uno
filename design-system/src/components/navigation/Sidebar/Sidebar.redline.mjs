/**
 * Sidebar redline spec.
 *
 * Anchor file beside the Sidebar declaring its alignment columns,
 * row rhythm, fixed indents, and required row box geometry (all values in px,
 * measured from the Sidebar root's own bounding box with a 0.5 px tolerance).
 *
 * Stable data-hook attribute: `data-redline="<part>"`.
 * Never match parts by class names; every part listed below corresponds to a
 * `data-redline` hook rendered on the Sidebar or closed-Sidebar Frame DOM.
 */

/**
 * Open Sidebar spec (outer/main mode, docked or floating).
 *
 * Root hook: `data-redline="sidebar"` (when `sidebar.inner` is absent).
 */
export const SIDEBAR_SPEC = {
  id: 'sidebar',
  name: 'Sidebar',
  root: 'sidebar',
  whenAbsent: 'sidebar.inner',
  source: 'design-system/src/components/navigation/Sidebar/Sidebar.mdx § Parts',
  columns: [
    {
      id: 'icon-center',
      x: 32,
      align: 'center',
      guide: true,
      parts: ['sidebar.icon-slot', 'sidebar.account-avatar'],
    },
    // Account row is not on the label column: the spec fixes an 8 px gap from
    // the account avatar's right edge to the account name's left edge (`gaps` below).
    {
      id: 'label',
      x: 48,
      align: 'left',
      guide: true,
      parts: ['sidebar.label'],
    },
    {
      id: 'trailing-center',
      x: 208,
      align: 'center',
      guide: true,
      parts: [
        'sidebar.trailing',
        'sidebar.toggle',
        // Inbox bell renders only when `onInbox` is passed to Sidebar.
        { part: 'sidebar.bell', required: false },
      ],
    },
    {
      id: 'text-edge',
      x: 20,
      align: 'left',
      guide: false,
      parts: ['sidebar.title-text', 'sidebar.mark'],
    },
  ],
  parts: [
    { part: 'sidebar', pad: 12 },
    { part: 'sidebar.row', left: 12, right: 228, height: 32, radius: 8 },
    { part: 'sidebar.title', left: 12, right: 228, height: 32, radius: 8 },
    // The line under a locked group's title: as wide as a row, as tall as its text.
    { part: 'sidebar.lock-line', left: 12, right: 228, required: false },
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
      id: 'row-gap',
      kind: 'siblings',
      within: 'sidebar.group',
      // A section title sits on its list like one more row, so it joins this 2px rhythm.
      // So does the line under a locked group's title.
      parts: ['sidebar.title', { part: 'sidebar.lock-line', required: false }, 'sidebar.row'],
      expected: 2,
      guide: true,
    },
    {
      id: 'group-gap',
      kind: 'siblings',
      parts: ['sidebar.group'],
      expected: 20,
      guide: true,
    },
    // Fixed gap: account avatar right edge sits 8 px before account name left edge.
    {
      id: 'account-avatar-name-gap',
      kind: 'after',
      axis: 'x',
      from: 'sidebar.account-avatar',
      to: ['sidebar.account-name'],
      expected: 8,
      guide: false,
    },
  ],
};

/**
 * Inner Sidebar spec (Back button, step rows, and optional child rows).
 *
 * Root hook: `data-redline="sidebar"` (when `sidebar.inner` is present).
 */
export const SIDEBAR_INNER_SPEC = {
  id: 'sidebar-inner',
  name: 'Sidebar (inner)',
  root: 'sidebar',
  when: 'sidebar.inner',
  source: 'design-system/src/components/navigation/Sidebar/Sidebar.mdx § Parts',
  columns: [
    {
      id: 'icon-center',
      x: 32,
      align: 'center',
      guide: true,
      parts: ['sidebar.inner.back-icon'],
    },
    {
      id: 'trailing-center',
      x: 208,
      align: 'center',
      guide: true,
      parts: [
        'sidebar.toggle',
        // Trailing slot renders on inner rows only when a step has a dot, count, or done mark.
        { part: 'sidebar.trailing', required: false },
      ],
    },
    {
      id: 'text-edge',
      x: 20,
      align: 'left',
      guide: false,
      parts: ['sidebar.mark'],
    },
    {
      id: 'inner-step-indent',
      x: 20,
      align: 'left',
      guide: false,
      parts: ['sidebar.inner.step-label'],
    },
    // Sidebar renders no child rows yet.
    {
      id: 'inner-child-indent',
      x: 36,
      align: 'left',
      guide: false,
      required: false,
      parts: ['sidebar.inner.child-label'],
    },
  ],
  parts: [
    { part: 'sidebar', pad: 12 },
    { part: 'sidebar.inner.back', left: 12, right: 228, height: 32, radius: 8 },
    { part: 'sidebar.inner.step-row', left: 12, right: 228, height: 32, radius: 8 },
    // Sidebar renders no child rows yet.
    { part: 'sidebar.inner.child-row', left: 12, right: 228, height: 28, radius: 8, required: false },
  ],
  gaps: [
    {
      id: 'inner-back-offset',
      kind: 'after',
      from: 'sidebar.logo-row',
      to: ['sidebar.inner.back'],
      expected: 12,
      guide: true,
    },
    {
      id: 'inner-row-gap',
      kind: 'siblings',
      within: 'sidebar.inner',
      parts: [
        'sidebar.inner.step-row',
        // Sidebar renders no child rows yet.
        { part: 'sidebar.inner.child-row', required: false },
      ],
      expected: 2,
      guide: true,
    },
  ],
};

/**
 * Closed Sidebar spec (Frame header and content edge while the
 * Sidebar is collapsed).
 *
 * Root hook: `data-redline="sidebar.closed"`.
 */
export const SIDEBAR_CLOSED_SPEC = {
  id: 'sidebar-closed',
  name: 'Sidebar (closed)',
  root: 'sidebar.closed',
  // The head and content center in `--content-max-width`, so on a frame wider than the content column the
  // columns start where the column does: the content part's left less its own x.
  origin: { part: 'sidebar.closed.content', x: 24 },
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
      // Frame renders the breadcrumb only when its header is a Breadcrumb.
      required: false,
      parts: ['sidebar.closed.breadcrumb'],
    },
    {
      id: 'closed-content',
      x: 24,
      align: 'left',
      guide: true,
      // Frame renders the content part only with a Content wrapper (a page may draw its own main).
      required: false,
      parts: ['sidebar.closed.content'],
    },
  ],
  parts: [],
  gaps: [],
};

export default [SIDEBAR_SPEC, SIDEBAR_INNER_SPEC, SIDEBAR_CLOSED_SPEC];
