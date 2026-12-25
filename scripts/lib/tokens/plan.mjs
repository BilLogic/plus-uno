/**
 * The token plan (ADR-038): the three-tier ladder (semantics, components,
 * layers) and motion, as one file this repo owns, the way
 * `scripts/lib/color/plans/` owns color (ADR-035). `scripts/generate-design-tokens.mjs`
 * renders it into SCSS and one Figma variables payload; nothing here reads
 * Figma or the network.
 *
 * NUMBERING. Every value here is a reference to the existing `--space-*` /
 * `--radius-*` / `--size-*` primitive ladder in `design-system/src/tokens/_scales.scss`
 * (PLUS ×16 numbering: `--space-100` is 16px, per Bill 2026-11-03). This plan
 * does not re-declare that ladder; it only spends it on tier names.
 *
 * ONE VOCABULARY. A row's `old` names the retired token it replaced; the old
 * declaration is gone from the token files and the generator that wrote it
 * drops it (`RETIRED_TOKENS`). Nothing in the repo reads an `old` name.
 */

/**
 * Motion springs (ADR-041). Primitives are raw springs, mass 1, named by
 * stiffness with the damping ratio appended as `-r<percent>` only when it is
 * not 1. Components never read a primitive; they read a semantic below. The
 * numbers are the motion table in the motion docs, fixed.
 *
 * `kind: 'exit'` aims 3.8x past the edge and is cut where it reaches it;
 * `kind: 'loop'` has no damping and alternates over half its period.
 */
export const SPRING_PRIMITIVES = [
  { name: '880', stiffness: 880, ratio: 1 },
  { name: '440', stiffness: 440, ratio: 1 },
  { name: '190', stiffness: 190, ratio: 1 },
  { name: '3800', stiffness: 3800, ratio: 1 },
  { name: '1600', stiffness: 1600, ratio: 1 },
  { name: '800', stiffness: 800, ratio: 1 },
  { name: '800-r60', stiffness: 800, ratio: 0.6 },
  { name: '380-r80', stiffness: 380, ratio: 0.8 },
  { name: '200-r80', stiffness: 200, ratio: 0.8 },
  { name: '25', stiffness: 25, ratio: 1, kind: 'exit', aim: 3.8 },
  { name: '27-r0', stiffness: 27.4, ratio: 0, kind: 'loop' },
];

/**
 * Motion semantics: `motion.<family>.<speed>`, written `--ds-motion-<family>-<speed>`
 * (an easing) with `-duration` beside it (its settle time). `productive` and
 * `expressive` name a primitive each; Expressive is re-declared under the
 * `expressive` container attribute, and only where it differs. Reduced turns
 * every spatial semantic into `appearance.fast` (`REDUCED_FADE`).
 */
export const MOTION_SEMANTICS = [
  { name: 'spatial.fast', productive: '880', expressive: '800-r60', use: 'Small things over short distances: a switch thumb, a Popup, a row, a tab indicator.' },
  { name: 'spatial.default', productive: '440', expressive: '380-r80', use: 'Mid-size layers over short travel: a Modal, a Flag, the Sidebar opening, content changing in place.' },
  { name: 'spatial.slow', productive: '190', expressive: '200-r80', use: 'Large layers and long travel: a floating Panel, a docking Panel, a whole page that slides.' },
  { name: 'appearance.fast', productive: '3800', use: 'The quickest fade and color change; also what every spatial token becomes in Reduced motion.' },
  { name: 'appearance.default', productive: '1600', use: 'A fade or color change at default weight.' },
  { name: 'appearance.slow', productive: '800', use: 'A deliberate fade, such as a large surface appearing.' },
  { name: 'spatial.exit', productive: '25', use: 'A thing that is gone for good, leaving on the system\'s say, or thrown by the hand.' },
  { name: 'loop', productive: '27-r0', use: 'Work in progress: loading, thinking, typing. Alternating, one cycle every 1.2 s.' },
];

/** The semantic every spatial token becomes under `prefers-reduced-motion`. */
export const REDUCED_FADE = 'appearance.fast';

/**
 * THE THREE-TIER LADDER (Bill 2026-11-04: "clean up both token on figma
 * and in code and fully align the two"). One plan, one row per token, most
 * general tier to most specific: primitives -> semantics -> components. Figma
 * collection on the left of each tier's row group, code name on the right. Each
 * `components` row names its Storybook category as `group` and its component
 * as `subgroup`.
 *
 * Every row owns its value: `ref` is the full CSS value (a `var()` of a
 * primitive, or a literal where no primitive exists), `value` on a net-new row
 * is the primitive's name, and `at` holds the responsive overrides, each keyed
 * by the media query it applies under. `old` documents the retired name a row
 * replaced (null for a net-new token); `type` is the Figma variable type when
 * it is not FLOAT, `codeOnly` keeps a row out of the Figma payload, and
 * `primitive` keeps it out of the SCSS (its code name is a primitive).
 * `figma` names the Figma variable when its folder is deeper than the code
 * name implies (`Radius/Control/sm`); `use` is the row's intent: one line naming the place or situation the
 * token is for, in the component language. The token agent views carry it
 * (`tokens.json`, `tokens.md`) and `check:token-intent` fails a row without one.
 *
 * A row with `old === new` is not a rename — it is a tier the token was
 * already correctly named for (the Size dimension roles, most of Templates'
 * bare `Collection/property` names). It is still listed, so the name-map doc
 * is every token, not just the ones that moved, and excluded from SCSS/payload
 * generation below (declaring a name twice is a no-op).
 *
 * SCOPE CALLS RECORDED HERE, so a family PR doesn't have to re-derive them:
 *  - Only `--control-*` is added to the size roles: `_scales.scss` already
 *    carries Icon, Image, Item, Label, Row and Field.
 *  - `color / foundations` -> `color / semantics` and `opacity` -> `color /
 *    opacity`, and Figma's `Element/opacity-disabled` moving into the latter,
 *    are Figma-collection-membership changes only: code already names the one
 *    token involved `--ds-opacity-disabled`, outside this ladder's prefix,
 *    so there is no code row for it — recorded in the payload's collection
 *    rename list instead (`build.mjs`'s `COLLECTION_RENAMES`).
 */
export const TOKEN_LADDER = [
  // ─── Semantics / Pad ──────────────────────────────────────────────────
  { tier: 'semantics', group: 'Pad', new: '--pad-x-xs', old: '--element-pad-x-xs', ref: 'var(--space-025)', use: 'Horizontal padding inside the tightest controls: a CountTag, StatusTag or DateTag.' },
  { tier: 'semantics', group: 'Pad', new: '--pad-x-sm', old: '--element-pad-x-sm', ref: 'var(--space-050)', use: 'Horizontal padding inside a compact control, such as a Button with compact spacing.' },
  { tier: 'semantics', group: 'Pad', new: '--pad-x-md', old: '--element-pad-x-md', ref: 'var(--space-075)', use: 'Horizontal padding inside a default control: a Button, a field, a menu item.' },
  { tier: 'semantics', group: 'Pad', new: '--pad-x-lg', old: null, value: '--space-100', note: 'new step, 16px', use: 'Horizontal padding inside a large control or a roomy row.' },
  { tier: 'semantics', group: 'Pad', new: '--pad-y-sm', old: '--element-pad-y-sm', ref: 'var(--space-0125)', use: 'Vertical padding inside a compact control, such as a compact Button or a Sidebar tab.' },
  { tier: 'semantics', group: 'Pad', new: '--pad-y-md', old: '--element-pad-y-md', ref: 'var(--space-0375)', use: 'Vertical padding inside a default control: a Button, a field, a menu item.' },
  { tier: 'semantics', group: 'Pad', new: '--pad-y-lg', old: null, value: '--space-050', note: 'new step, 8px', use: 'Vertical padding inside a large control or a roomy row.' },

  // ─── Semantics / Stack ────────────────────────────────────────────────
  { tier: 'semantics', group: 'Stack', new: '--stack-sm', old: '--element-stack-sm', ref: 'var(--space-025)', use: 'Vertical gap between tightly related items, such as a label and its control.' },
  { tier: 'semantics', group: 'Stack', new: '--stack-md', old: '--element-stack-md', ref: 'var(--space-050)', use: 'Vertical gap between items in a list or a group of fields.' },
  { tier: 'semantics', group: 'Stack', new: '--stack-lg', old: '--element-stack-lg', ref: 'var(--space-075)', use: 'Vertical gap between groups inside one control or component.' },
  { tier: 'semantics', group: 'Stack', new: '--stack-xl', old: null, value: '--space-100', use: 'Vertical gap between related groups or blocks inside one container.' },
  { tier: 'semantics', group: 'Stack', new: '--stack-2xl', old: null, value: '--space-150', use: 'Vertical gap between major groups inside one container.' },
  { tier: 'semantics', group: 'Stack', new: '--stack-3xl', old: null, value: '--space-200', use: 'Vertical gap between distinct areas inside a large container.' },

  // ─── Semantics / Inline ───────────────────────────────────────────────
  { tier: 'semantics', group: 'Inline', new: '--inline-sm', old: '--element-inline-sm', ref: 'var(--space-025)', use: 'Horizontal gap between an icon and its label inside a control.' },
  { tier: 'semantics', group: 'Inline', new: '--inline-md', old: '--element-inline-md', ref: 'var(--space-050)', use: 'Horizontal gap between items in a row, such as buttons in a ButtonGroup.' },
  { tier: 'semantics', group: 'Inline', new: '--inline-lg', old: '--element-inline-lg', ref: 'var(--space-075)', use: 'Horizontal gap between loosely related items in a row.' },
  { tier: 'semantics', group: 'Inline', new: '--inline-xl', old: null, value: '--space-100', use: 'Horizontal gap between distinct groups or columns in a row.' },
  { tier: 'semantics', group: 'Inline', new: '--inline-2xl', old: null, value: '--space-150', use: 'Horizontal gap between wide groups or panels in a row.' },
  { tier: 'semantics', group: 'Inline', new: '--inline-3xl', old: null, value: '--space-200', use: 'Horizontal gap between major regions in a row.' },

  // ─── Semantics / Radius (non-control, + control-by-height) ───────────
  { tier: 'semantics', group: 'Radius', new: '--radius-sm', old: '--element-radius-sm', ref: 'var(--space-0125)', use: 'Corner rounding for small marks: a checkbox, a small tag.' },
  { tier: 'semantics', group: 'Radius', new: '--radius-md', old: '--element-radius-md', ref: 'var(--space-025)', use: 'Corner rounding for controls and small containers.' },
  { tier: 'semantics', group: 'Radius', new: '--radius-lg', old: '--element-radius-lg', ref: 'var(--space-050)', use: 'Corner rounding for larger surfaces that are not a container, such as a tile or image.' },
  { tier: 'semantics', group: 'Radius', new: '--radius-xl', old: null, ref: 'var(--space-075)', use: 'Corner rounding for a floating or compact surface, such as a Popup or a compact card.' },
  { tier: 'semantics', group: 'Radius', new: '--radius-xxl', old: null, ref: 'var(--space-100)', use: 'Corner rounding for a top-level surface, such as a Section or a card.' },
  { tier: 'semantics', group: 'Radius', new: '--radius-full', old: '--element-radius-full', ref: 'var(--radius-full)', primitive: true, note: 'Figma Radius/full; the code name is the --radius-full primitive, so no second declaration', use: 'Fully rounded ends: an avatar, a pill-shaped tag, a toggle track.' },

  // ─── Semantics / Radius / Control (radius = control height ÷ 4) ──────
  { tier: 'semantics', group: 'Radius / Control', new: '--radius-control-sm', old: '--element-radius-item-sm', figma: 'Radius/Control/sm', ref: 'var(--space-0375)', note: 'pairs with --control-sm; height 24, 24÷4 = 6', use: 'Corner rounding for a control 24px high: a compact field, a Tooltip.' },
  { tier: 'semantics', group: 'Radius / Control', new: '--radius-control-md', old: '--element-radius-item-md', figma: 'Radius/Control/md', ref: 'var(--space-050)', note: 'pairs with --control-md; height 32, 32÷4 = 8', use: 'Corner rounding for a control 32px high: a compact field, a tab, a menu row, a Sidebar row.' },
  { tier: 'semantics', group: 'Radius / Control', new: '--radius-control-lg', old: null, figma: 'Radius/Control/lg', ref: 'var(--space-0625)', note: 'pairs with --control-lg; height 40, 40÷4 = 10', use: 'Corner rounding for a control 40px high: a default field.' },

  // ─── Semantics / Border (reclassified, unchanged names) ──────────────
  { tier: 'semantics', group: 'Border', new: '--border-width-default', old: '--border-width-default', use: 'Width of an ordinary border or divider line.' },
  { tier: 'semantics', group: 'Border', new: '--border-width-selected', old: '--border-width-selected', use: 'Width of the border that marks a selected item.' },
  { tier: 'semantics', group: 'Border', new: '--border-width-focused', old: '--border-width-focused', use: 'Width of the border on a field that has focus.' },

  // ─── Semantics / Focus (net new) ──────────────────────────────────────
  { tier: 'semantics', group: 'Focus', new: '--focus-ring-width', old: '--size-element-stroke-lg', ref: 'var(--stroke-2)', note: 'matches the outline width repeated across Tag, DateTag, Suggestion and Tabs; reads the 2px stroke primitive', use: 'Width of the keyboard focus ring; also its offset unless the offset must differ.' },
  { tier: 'semantics', group: 'Focus', new: '--focus-ring-offset', old: '--size-element-stroke-lg', ref: 'var(--stroke-2)', note: 'defined for a caller whose ring offset genuinely needs to move independently of its width; every current caller reads --focus-ring-width for both', use: 'Gap between an element and its focus ring, when it must differ from the ring width.' },

  // ─── Semantics / Grid (dissolved from spacing / layout) ──────────────
  { tier: 'semantics', group: 'Grid', new: '--grid-gutter', old: '--layout-gutter', ref: 'var(--space-100)', use: 'Gap between columns of the page grid.' },
  { tier: 'semantics', group: 'Grid', new: '--grid-columns', old: '--layout-columns', ref: '12', use: 'Column count of the page grid.' },
  { tier: 'semantics', group: 'Grid', new: '--grid-width-column', old: '--layout-width-column', ref: '45.33px', at: { '(min-width: 1024px)': '46.67px', '(min-width: 1440px)': '81.33px' }, use: 'Width of one column of the content grid at the current breakpoint.' },
  { tier: 'semantics', group: 'Grid', new: '--grid-width-column-screen', old: '--layout-width-column-screen', ref: '45.33px', at: { '(min-width: 1024px)': '66.67px', '(min-width: 1440px)': '88px' }, use: 'Width of one column of the full-screen grid at the current breakpoint.' },

  // ─── Semantics / Screen (dissolved from spacing / layout) ────────────
  { tier: 'semantics', group: 'Screen', new: '--screen-width', old: '--layout-width-screen', ref: '768px', at: { '(min-width: 1024px)': '1024px', '(min-width: 1440px)': '1440px' }, use: 'Width of the screen frame at the current breakpoint.' },
  { tier: 'semantics', group: 'Screen', new: '--screen-min-width', old: '--layout-min-width-screen', ref: '768px', at: { '(min-width: 1024px)': '1024px', '(min-width: 1440px)': '1440px' }, use: 'Narrowest the screen frame gets at the current breakpoint.' },
  { tier: 'semantics', group: 'Screen', new: '--screen-max-width', old: '--layout-max-width-screen', ref: '1023px', at: { '(min-width: 1024px)': '1439px', '(min-width: 1440px)': 'none' }, use: 'Widest the screen frame gets at the current breakpoint.' },
  { tier: 'semantics', group: 'Screen', new: '--screen-pad-x', old: '--layout-pad-x-screen', ref: 'var(--space-150)', at: { '(min-width: 1440px)': 'var(--space-200)' }, use: 'Horizontal padding between the screen edge and the page content.' },

  // ─── Semantics / Content (dissolved from spacing / layout) ───────────
  { tier: 'semantics', group: 'Content', new: '--content-max-width', old: '--layout-max-width-content', ref: 'var(--size-7700)', use: 'Widest a page\'s main content column may grow.' },
  { tier: 'semantics', group: 'Content', new: '--content-max-width-reading', old: '--layout-max-width-reading', ref: 'var(--size-5400)', use: 'Widest a column of running text may grow, to keep lines readable.' },
  { tier: 'semantics', group: 'Content', new: '--content-min-width', old: '--layout-min-width-content', ref: 'var(--size-4500)', use: 'Narrowest a page\'s main content column may shrink.' },
  { tier: 'semantics', group: 'Content', new: '--content-width', old: '--layout-width-content', ref: '720px', at: { '(min-width: 1024px)': '736px', '(min-width: 1440px)': '1152px' }, use: 'Width of the main content column at the current breakpoint.' },
  { tier: 'semantics', group: 'Content', new: '--content-prose-stack', old: null, ref: 'var(--space-100)', use: 'Bottom margin on prose blocks (paragraphs, lists, blockquotes and preformatted blocks).' },
  { tier: 'semantics', group: 'Content', new: '--content-list-indent', old: null, ref: 'var(--space-200)', use: 'Left padding on ordered and unordered lists.' },

  // ─── Semantics / Size (dimension roles; mostly reclassified, + Control) ─
  { tier: 'semantics', group: 'Size', new: '--icon-sm', old: '--icon-sm', use: 'Size of a small icon, such as one inside a compact control.' },
  { tier: 'semantics', group: 'Size', new: '--icon-md', old: '--icon-md', use: 'Size of a default icon beside body text or in a control.' },
  { tier: 'semantics', group: 'Size', new: '--icon-lg', old: '--icon-lg', use: 'The glyph Tile 40 and 48 and Avatar draw; never a plain icon.' },
  { tier: 'semantics', group: 'Size', new: '--image-xxs', old: '--image-xxs', use: 'Size of the smallest image or avatar, such as one inline with text.' },
  { tier: 'semantics', group: 'Size', new: '--image-xs', old: '--image-xs', use: 'Size of an extra-small image or avatar, such as one in a dense row.' },
  { tier: 'semantics', group: 'Size', new: '--image-sm', old: '--image-sm', use: 'Size of a small image or avatar, such as one in a list row.' },
  { tier: 'semantics', group: 'Size', new: '--image-md', old: '--image-md', use: 'Size of a default image or avatar.' },
  { tier: 'semantics', group: 'Size', new: '--image-lg', old: '--image-lg', use: 'Size of a large image or avatar, such as one in a profile header.' },
  { tier: 'semantics', group: 'Size', new: '--image-xl', old: '--image-xl', use: 'Size of the largest image or avatar, such as an Illustration.' },
  { tier: 'semantics', group: 'Size', new: '--label-height-sm', old: '--label-height-sm', use: 'Height of a compact label row, such as a small tag.' },
  { tier: 'semantics', group: 'Size', new: '--label-height-md', old: '--label-height-md', use: 'Height of a default label row, such as a tag.' },
  { tier: 'semantics', group: 'Size', new: '--label-max-width', old: '--label-max-width', use: 'Widest a single-line label may grow before it truncates.' },
  { tier: 'semantics', group: 'Size', new: '--row-height-sm', old: '--row-height-sm', use: 'Height of a compact table or list row.' },
  { tier: 'semantics', group: 'Size', new: '--row-height-md', old: '--row-height-md', use: 'Height of a default table or list row.' },
  { tier: 'semantics', group: 'Size', new: '--row-height-lg', old: '--row-height-lg', use: 'Height of a roomy table or list row.' },
  { tier: 'semantics', group: 'Size', new: '--field-width-xs', old: '--field-width-xs', use: 'Width of a field for a very short value, such as a number or a time.' },
  { tier: 'semantics', group: 'Size', new: '--field-width-sm', old: '--field-width-sm', use: 'Width of a field for a short value, such as a date.' },
  { tier: 'semantics', group: 'Size', new: '--field-width-md', old: '--field-width-md', use: 'Width of a field for a typical value, such as a name.' },
  { tier: 'semantics', group: 'Size', new: '--field-width-lg', old: '--field-width-lg', use: 'Width of a field for a long value, such as an email address.' },
  { tier: 'semantics', group: 'Size', new: '--field-width-xl', old: '--field-width-xl', use: 'Width of a field for the longest single-line values.' },
  { tier: 'semantics', group: 'Size', new: '--field-min-height-sm', old: '--field-min-height-sm', use: 'Shortest a multi-line field may be in its compact form.' },
  { tier: 'semantics', group: 'Size', new: '--field-min-height-lg', old: '--field-min-height-lg', use: 'Shortest a multi-line field may be by default, such as a TextArea.' },
  { tier: 'semantics', group: 'Size', new: '--control-sm', old: '--size-control-sm', ref: 'var(--size-150)', note: 'new role; Control was missing from the Icon/Image/Item/Label/Row/Field set', use: 'Height of a small control: 24px high.' },
  { tier: 'semantics', group: 'Size', new: '--control-md', old: '--size-control-md', ref: 'var(--size-200)', use: 'Height of a default control: 32px high.' },
  { tier: 'semantics', group: 'Size', new: '--control-lg', old: '--size-control-lg', ref: 'var(--size-250)', use: 'Height of a large control: 40px high.' },
  { tier: 'semantics', group: 'Size', new: '--control-xl', old: null, ref: 'var(--size-300)', use: 'Height of an extra-large control: 48px high.' },
  { tier: 'semantics', group: 'Size', new: '--footer-height', old: null, ref: 'var(--control-xl)', use: 'Height of a Modal or Panel footer: 48px, one spacious button with no padding of its own.' },

  // ─── Components / Containers / Frame (with the Sidebar) ─────────────────
  { tier: 'components', group: 'Containers', subgroup: 'Frame', new: '--frame-head-band', old: null, ref: 'var(--type-line-height-225)', note: '36: the top band the Sidebar logo row and the page\'s first line share', use: 'Height of the top band: the Sidebar logo row and the page header\'s first line fill it, starting at the page pad.' },
  { tier: 'components', group: 'Containers', subgroup: 'Frame', new: '--frame-sidebar-width', old: '--layout-width-sidebar', ref: 'var(--width-1500)', use: 'Width of the Frame\'s Sidebar at the current breakpoint.' },
  { tier: 'components', group: 'Containers', subgroup: 'Frame', new: '--frame-sidebar-pad', old: null, value: '--space-075', note: 'the Sidebar pads 12 on every side', use: 'Padding on every side inside the Sidebar.' },
  { tier: 'components', group: 'Containers', subgroup: 'Frame', new: '--frame-sidebar-row-gap', old: null, value: '--space-0125', note: 'two Sidebar rows sit 2 apart', use: 'Vertical gap between two rows in the Sidebar.' },
  { tier: 'components', group: 'Containers', subgroup: 'Frame', new: '--frame-sidebar-title-gap', old: null, value: '--space-0125', note: 'a section title sits on its list like a row, 2 above it', use: 'Gap under a Sidebar section title: the row gap, since the title is a full row of its list; the group gap above it does the separating.' },
  { tier: 'components', group: 'Containers', subgroup: 'Frame', new: '--frame-sidebar-group-gap', old: null, value: '--space-125', note: 'two Sidebar groups sit 20 apart', use: 'Vertical gap between two groups of rows in the Sidebar.' },
  { tier: 'components', group: 'Containers', subgroup: 'Frame', new: '--frame-sidebar-row-radius', old: null, ref: 'var(--radius-control-md)', note: 'the rounding of a Sidebar row (8)', use: 'Corner rounding of a Sidebar row.' },
  { tier: 'components', group: 'Containers', subgroup: 'Frame', new: '--frame-footer-height', old: null, ref: 'calc(var(--frame-sidebar-pad) + var(--stack-md) + var(--control-md))', note: '52: the multi-step footer under its hairline', use: 'Height of the Frame footer under its hairline: one 32-high button.' },

  // ─── Components / Containers / Page ──────────────────────────────────
  { tier: 'components', group: 'Containers', subgroup: 'Page', new: '--page-pad', old: '--page-pad', use: 'Padding around a Page\'s content at the current breakpoint.' },
  { tier: 'components', group: 'Containers', subgroup: 'Page', new: '--page-pad-x-compact', old: null, value: '--space-150', use: 'Horizontal padding around a compact Page\'s content.' },
  { tier: 'components', group: 'Containers', subgroup: 'Page', new: '--page-pad-y-default', old: null, value: '--space-150', use: 'Vertical padding around a default Page\'s content.' },
  { tier: 'components', group: 'Containers', subgroup: 'Page', new: '--page-stack-sm', old: '--page-stack-sm', use: 'Vertical gap between closely related blocks on a Page, such as a header and its subtitle.' },
  { tier: 'components', group: 'Containers', subgroup: 'Page', new: '--page-stack-md', old: '--page-stack-md', use: 'Vertical gap between sections on a Page.' },
  { tier: 'components', group: 'Containers', subgroup: 'Page', new: '--page-stack-lg', old: '--page-stack-lg', use: 'Vertical gap between major regions of a Page.' },
  { tier: 'components', group: 'Containers', subgroup: 'Page', new: '--page-border-width', old: null, ref: 'var(--stroke-2)', use: 'Width of the edge drawn around a Page frame.' },
  { tier: 'components', group: 'Containers', subgroup: 'Page', new: '--page-text-line', old: null, ref: 'var(--type-line-height-150)', use: 'Line height the page body gives text that sets no text style of its own.' },
  { tier: 'components', group: 'Containers', subgroup: 'Page', new: '--page-header-stack', old: null, ref: 'var(--space-100)', use: 'Vertical gap between a PageHeader breadcrumbs row, title row and bottom bar.' },
  { tier: 'components', group: 'Containers', subgroup: 'Page', new: '--page-header-gap', old: null, ref: 'var(--space-150)', use: 'Horizontal gap between a PageHeader title and its actions.' },

  // ─── Components / Containers / Panel (the Frame's right-hand area) ─────
  { tier: 'components', group: 'Containers', subgroup: 'Panel', new: '--panel-min-width', old: null, ref: 'var(--width-2000)', note: 'the narrowest the splitter allows (320)', use: 'Narrowest the Panel may be dragged.' },
  { tier: 'components', group: 'Containers', subgroup: 'Panel', new: '--panel-width-default', old: null, ref: 'var(--width-2500)', note: 'the width a Panel opens at (400)', use: 'Width the Panel opens at.' },
  { tier: 'components', group: 'Containers', subgroup: 'Panel', new: '--panel-max-width', old: null, ref: 'var(--size-4000)', note: 'the widest the splitter allows (640)', use: 'Widest the Panel may be dragged.' },
  { tier: 'components', group: 'Containers', subgroup: 'Panel', new: '--panel-pad', old: null, ref: 'var(--space-150)', use: 'Padding inside a Panel body and horizontal padding of its header, subheader and footer.' },
  { tier: 'components', group: 'Containers', subgroup: 'Panel', new: '--panel-pad-y', old: null, ref: 'var(--space-100)', use: 'Vertical padding of a Panel header and footer.' },
  { tier: 'components', group: 'Containers', subgroup: 'Panel', new: '--panel-subheader-pad-y', old: null, ref: 'var(--space-075)', use: 'Vertical padding of a Panel subheader.' },
  { tier: 'components', group: 'Containers', subgroup: 'Panel', new: '--panel-inline-sm', old: null, ref: 'var(--space-025)', use: 'Horizontal gap between actions in a Panel header action group.' },
  { tier: 'components', group: 'Containers', subgroup: 'Panel', new: '--panel-inline-md', old: null, ref: 'var(--space-075)', use: 'Horizontal gap between parts of a Panel header.' },
  { tier: 'components', group: 'Containers', subgroup: 'Panel', new: '--panel-inline-lg', old: null, ref: 'var(--space-100)', use: 'Horizontal gap between a Panel footer disclaimer and its actions.' },
  { tier: 'components', group: 'Containers', subgroup: 'Panel', new: '--panel-hang-sm', old: null, ref: 'var(--space-0375)', use: 'Hang of Panel header actions, so × sits on the edge.' },
  { tier: 'components', group: 'Containers', subgroup: 'Panel', new: '--panel-hang-md', old: null, ref: 'var(--space-0625)', use: 'Hang of a Panel footer arrow pair, onto the edge.' },
  { tier: 'components', group: 'Containers', subgroup: 'Panel', new: '--inbox-width', old: null, ref: 'calc(var(--width-2000) + var(--space-250))', note: '360px', use: 'Width of the Inbox Panel when it opens beside the Sidebar.' },

  // ─── Components / Containers / Section ───────────────────────────────
  { tier: 'components', group: 'Containers', subgroup: 'Section', new: '--section-stack-sm', old: '--section-stack-sm', use: 'Vertical gap between a section header and its content.' },
  { tier: 'components', group: 'Containers', subgroup: 'Section', new: '--section-stack-md', old: '--section-stack-md', use: 'Vertical gap between blocks inside a Section.' },
  { tier: 'components', group: 'Containers', subgroup: 'Section', new: '--section-stack-lg', old: '--section-stack-lg', use: 'Vertical gap between groups of blocks inside a Section.' },
  { tier: 'components', group: 'Containers', subgroup: 'Section', new: '--section-min-width-main', old: '--section-min-width-main', use: 'Narrowest the main column of a two-column Section may shrink.' },
  { tier: 'components', group: 'Containers', subgroup: 'Section', new: '--section-min-width-side', old: '--section-min-width-side', use: 'Narrowest the side column of a two-column Section may shrink.' },

  // ─── Components / Containers / Card ──────────────────────────────────
  { tier: 'components', group: 'Containers', subgroup: 'Card', new: '--card-pad', old: null, value: '--space-100', use: 'Padding inside a Card at every size.' },
  { tier: 'components', group: 'Containers', subgroup: 'Card', new: '--card-stack-sm', old: '--card-stack-sm', use: 'Vertical gap between tightly related lines in a Card, such as a title and its meta.' },
  { tier: 'components', group: 'Containers', subgroup: 'Card', new: '--card-stack-md', old: '--card-stack-md', use: 'Vertical gap between blocks in a Card.' },
  { tier: 'components', group: 'Containers', subgroup: 'Card', new: '--card-stack-lg', old: '--card-stack-lg', use: 'Vertical gap between a Card\'s header, body and footer.' },
  { tier: 'components', group: 'Containers', subgroup: 'Card', new: '--card-inline-sm', old: '--card-inline-sm', use: 'Horizontal gap between small items in a Card row, such as tags.' },
  { tier: 'components', group: 'Containers', subgroup: 'Card', new: '--card-inline-md', old: '--card-inline-md', use: 'Horizontal gap between items in a Card row, such as actions.' },
  { tier: 'components', group: 'Containers', subgroup: 'Card', new: '--card-inline-lg', old: '--card-inline-lg', use: 'Horizontal gap between columns inside a Card.' },
  { tier: 'components', group: 'Containers', subgroup: 'Card', new: '--card-min-width-sm', old: '--card-min-width-sm', use: 'Narrowest a small Card may shrink in a grid.' },
  { tier: 'components', group: 'Containers', subgroup: 'Card', new: '--card-min-width-md', old: '--card-min-width-md', use: 'Narrowest a default Card may shrink in a grid.' },
  { tier: 'components', group: 'Containers', subgroup: 'Card', new: '--card-min-width-lg', old: '--card-min-width-lg', use: 'Narrowest a large Card may shrink in a grid.' },
  { tier: 'components', group: 'Containers', subgroup: 'Card', new: '--card-heading-min-width', old: null, ref: 'var(--width-1000)', codeOnly: true, use: 'Least room a Card\'s title keeps beside its actions on a screen under 768; with less, the actions drop under it.' },
  { tier: 'components', group: 'Containers', subgroup: 'Card', new: '--card-radius', old: null, ref: 'var(--radius-xxl)', use: 'Corner rounding of a Card.' },
  { tier: 'components', group: 'Containers', subgroup: 'Card', new: '--card-surface-sunken', old: null, ref: 'var(--ds-surface-sunken)', codeOnly: true, use: 'Surface fill of a sunken Card (the default).' },
  { tier: 'components', group: 'Containers', subgroup: 'Card', new: '--card-surface-default', old: null, ref: 'var(--ds-surface)', codeOnly: true, use: 'Surface fill of a default Card.' },
  { tier: 'components', group: 'Containers', subgroup: 'Card', new: '--card-surface-raised', old: null, ref: 'var(--ds-surface-raised)', codeOnly: true, use: 'Surface fill of a raised Card, and of a clickable card on hover.' },
  { tier: 'components', group: 'Containers', subgroup: 'Card', new: '--card-surface-raised-hovered', old: null, ref: 'var(--ds-surface-raised-hovered)', codeOnly: true, use: 'Surface fill of a clickable raised Card while hovered.' },
  { tier: 'components', group: 'Containers', subgroup: 'Card', new: '--card-surface-raised-pressed', old: null, ref: 'var(--ds-surface-raised-pressed)', codeOnly: true, use: 'Surface fill of a clickable Card while pressed.' },
  { tier: 'components', group: 'Containers', subgroup: 'Card', new: '--card-surface-overlay', old: null, ref: 'var(--ds-surface-overlay)', codeOnly: true, use: 'Surface fill of a Card while dragged.' },
  { tier: 'components', group: 'Containers', subgroup: 'Card', new: '--card-border-default', old: null, ref: 'var(--ds-border)', codeOnly: true, use: 'Border color of a default Card.' },
  { tier: 'components', group: 'Containers', subgroup: 'Card', new: '--card-border-width', old: null, ref: 'var(--border-width-default)', codeOnly: true, use: 'Border width on every Card (transparent on sunken and raised so forced colors draw an edge).' },
  { tier: 'components', group: 'Containers', subgroup: 'Card', new: '--card-shadow-raised', old: null, ref: 'var(--ds-shadow-raised)', codeOnly: true, use: 'Shadow of a raised Card, of a clickable sunken or default card on hover, and when pressed.' },
  { tier: 'components', group: 'Containers', subgroup: 'Card', new: '--card-shadow-overlay', old: null, ref: 'var(--ds-shadow-overlay)', codeOnly: true, use: 'Shadow of a dragged Card, and of a clickable raised card on hover.' },
  { tier: 'components', group: 'Containers', subgroup: 'Card', new: '--card-text', old: null, ref: 'var(--ds-text)', codeOnly: true, use: 'Primary text color inside a Card.' },
  { tier: 'components', group: 'Containers', subgroup: 'Card', new: '--card-text-subtle', old: null, ref: 'var(--ds-text-subtle)', codeOnly: true, use: 'Secondary description text color inside a Card.' },
  { tier: 'components', group: 'Containers', subgroup: 'Card', new: '--card-title-font-lg', old: null, ref: 'var(--heading-md)', codeOnly: true, use: 'Title font of a Card with a half-width side image.' },
  { tier: 'components', group: 'Containers', subgroup: 'Card', new: '--card-description-font', old: null, ref: 'var(--body-default)', codeOnly: true, use: 'Description font of a Card.' },

  // ─── Components / Containers / Blanket (renamed from Overlay) ────────
  { tier: 'components', group: 'Containers', subgroup: 'Blanket', new: '--blanket-pad-x', old: '--overlay-pad-x', ref: 'var(--space-100)', use: 'Horizontal space between the screen edge and a Modal on its Blanket.' },
  { tier: 'components', group: 'Containers', subgroup: 'Blanket', new: '--blanket-pad-y', old: '--overlay-pad-y', ref: 'var(--space-400)', at: { '(max-height: 639.98px)': 'var(--space-150)' }, use: 'Vertical space between the screen edge and a Modal on its Blanket; shrinks on short screens.' },
  { tier: 'components', group: 'Containers', subgroup: 'Blanket', new: '--blanket-fill', old: null, type: 'COLOR', ref: 'var(--ds-blanket)', use: 'Fill of the Blanket behind a Modal; follows the blanket color in light and dark.' },
  { tier: 'components', group: 'Containers', subgroup: 'Blanket', new: '--blanket-max-height-modal', old: '--layout-max-height-modal', ref: 'calc(100dvh - 2 * var(--blanket-pad-y))', codeOnly: true, note: 'a calc() of the pad above: code only, no Figma variable', use: 'Tallest a Modal may grow inside its Blanket.' },

  // ─── Components / Containers / Modal (with Dialog) ───────────────────
  { tier: 'components', group: 'Containers', subgroup: 'Modal', new: '--modal-pad', old: null, value: '--space-125', use: 'Padding on every side of a Modal.' },
  { tier: 'components', group: 'Containers', subgroup: 'Modal', new: '--modal-stack-sm', old: '--modal-stack-sm', use: 'Vertical gap between a Modal\'s title and its description.' },
  { tier: 'components', group: 'Containers', subgroup: 'Modal', new: '--modal-stack-md', old: '--modal-stack-md', use: 'Vertical gap between a Modal\'s header, body and footer, and between related fields in its body.' },
  { tier: 'components', group: 'Containers', subgroup: 'Modal', new: '--modal-stack-lg', old: '--modal-stack-lg', use: 'Vertical gap between groups of fields in a Modal\'s body.' },
  { tier: 'components', group: 'Containers', subgroup: 'Modal', new: '--modal-inline-sm', old: '--modal-inline-sm', use: 'Horizontal gap between small items in a Modal row.' },
  { tier: 'components', group: 'Containers', subgroup: 'Modal', new: '--modal-inline-md', old: '--modal-inline-md', use: 'Horizontal gap between groups of items in a Modal row. Header and footer actions take `--modal-inline-sm`.' },
  { tier: 'components', group: 'Containers', subgroup: 'Modal', new: '--modal-inline-lg', old: '--modal-inline-lg', use: 'Horizontal gap between columns in a Modal.' },
  { tier: 'components', group: 'Containers', subgroup: 'Modal', new: '--modal-radius', old: null, ref: 'var(--radius-xxl)', use: 'Corner rounding of a Modal.' },
  { tier: 'components', group: 'Containers', subgroup: 'Modal', new: '--modal-width-4-col', old: null, ref: '269px', at: { '(min-width: 1024px)': '355px', '(min-width: 1440px)': '440px' }, note: '4 screen-grid columns plus 2 × 20 modal pad at 768 · 1024 · 1440', use: 'Width of a compact Modal: a one-line notice, or a question an agent asks on its own.' },
  { tier: 'components', group: 'Containers', subgroup: 'Modal', new: '--modal-width-6-col', old: null, ref: '392px', at: { '(min-width: 1024px)': '520px', '(min-width: 1440px)': '648px' }, note: 'lifted out of spacing / layout, beside the container’s pad/stack tokens', use: 'Width of a small Modal, such as a single question or a one-field form.' },
  { tier: 'components', group: 'Containers', subgroup: 'Modal', new: '--modal-width-8-col', old: null, ref: '515px', at: { '(min-width: 1024px)': '685px', '(min-width: 1440px)': '856px' }, use: 'Width of a default Modal, such as a short form.' },
  { tier: 'components', group: 'Containers', subgroup: 'Modal', new: '--modal-width-10-col', old: null, ref: '637px', at: { '(min-width: 1024px)': '851px', '(min-width: 1440px)': '1064px' }, use: 'Width of a large Modal, such as a table or a long form.' },
  { tier: 'components', group: 'Containers', subgroup: 'Modal', new: '--modal-body-min-height', old: null, ref: 'var(--height-500)', use: 'Minimum height of a Modal\'s body, so a short body does not collapse the dialog.' },
  { tier: 'components', group: 'Containers', subgroup: 'Modal', new: '--modal-shadow', old: null, ref: 'var(--ds-shadow-blocking)', codeOnly: true, use: 'Shadow of a Modal on its Blanket.' },

  // ─── Components / Containers / Popup ─────────────────────────────────
  { tier: 'components', group: 'Containers', subgroup: 'Popup', new: '--popup-pad', old: '--popup-pad', use: 'Padding inside a Popup.' },
  { tier: 'components', group: 'Containers', subgroup: 'Popup', new: '--flag-width', old: '--flag-width', use: 'Width of a Flag.' },
  { tier: 'components', group: 'Containers', subgroup: 'Popup', new: '--flag-stack', old: '--flag-stack', use: 'Vertical gap between stacked Flags.' },
  { tier: 'components', group: 'Containers', subgroup: 'Popup', new: '--popup-radius', old: null, ref: 'var(--radius-xl)', use: 'Corner rounding of a Popup.' },
  { tier: 'components', group: 'Containers', subgroup: 'Popup', new: '--popup-width-3-col', old: null, ref: '200px', at: { '(min-width: 1024px)': '264px', '(min-width: 1440px)': '328px' }, note: '3 · 4 screen-grid columns plus 2 × 16 popup pad at 768 · 1024 · 1440', use: 'Width of a 3-column Popup: a filter menu or the profile menu.' },
  { tier: 'components', group: 'Containers', subgroup: 'Popup', new: '--popup-width-4-col', old: null, ref: '261px', at: { '(min-width: 1024px)': '347px', '(min-width: 1440px)': '432px' }, use: 'Width of a 4-column Popup: content, or a stacked filter menu. The widest a Popup goes.' },
  { tier: 'components', group: 'Containers', subgroup: 'Popup', new: '--popup-min-width', old: null, ref: 'var(--width-1000)', use: 'Narrowest an auto-width Popup gets, unless its trigger is wider.' },
  { tier: 'components', group: 'Containers', subgroup: 'Popup', new: '--popup-max-width', old: null, ref: 'var(--width-2000)', use: 'Widest an auto-width Popup grows to fit its content, unless its trigger is wider.' },
  { tier: 'components', group: 'Containers', subgroup: 'Popup', new: '--popup-clip-reach', old: null, ref: 'var(--space-300)', use: 'Gutter around a Popup or menu in a story stage, so its shadow and the menu are never cut.' },
  { tier: 'components', group: 'Containers', subgroup: 'Popup', new: '--dropdown-menu-pad', old: '--dropdown-menu-pad', use: 'Padding inside a DropdownMenu or listbox.' },
  { tier: 'components', group: 'Containers', subgroup: 'Popup', new: '--dropdown-menu-min-width', old: '--dropdown-menu-min-width', use: 'Narrowest a DropdownMenu or listbox may shrink.' },
  { tier: 'components', group: 'Containers', subgroup: 'Popup', new: '--dropdown-menu-max-width', old: '--dropdown-menu-max-width', use: 'Widest a DropdownMenu or listbox may grow.' },
  { tier: 'components', group: 'Containers', subgroup: 'Popup', new: '--dropdown-menu-max-height', old: '--dropdown-menu-max-height', use: 'Tallest a DropdownMenu or listbox may grow before it scrolls.' },
  { tier: 'components', group: 'Containers', subgroup: 'Popup', new: '--tooltip-pad-y', old: '--tooltip-pad-y', use: 'Vertical padding inside a Tooltip.' },
  { tier: 'components', group: 'Containers', subgroup: 'Popup', new: '--tooltip-max-width', old: '--tooltip-max-width', use: 'Widest a Tooltip may grow before its text wraps.' },
  { tier: 'components', group: 'Containers', subgroup: 'Popup', new: '--popup-gap-screen', old: '--popup-gap-screen', use: 'Space a floating layer keeps from the screen edge, such as a Flag or a listbox.' },
  { tier: 'components', group: 'Containers', subgroup: 'Popup', new: '--popup-offset', old: '--popup-offset', use: 'Gap between a Popup, menu or Tooltip and the element that opened it.' },

  // ─── Components / Containers / Checklist ───
  { tier: 'components', group: 'Containers', subgroup: 'Checklist', new: '--checklist-action-width', old: null, ref: 'calc(var(--space-400) * 2)', note: '128px; 96px remains for the ProgressBar when a 32px dismiss IconButton takes the end', use: 'Width of the trailing action column in a checklist card, and of its header progress slot.' },
  { tier: 'components', group: 'Containers', subgroup: 'Checklist', new: '--checklist-action-min-width', old: null, ref: 'var(--size-750)', note: '120px floor', use: 'Narrowest a checklist card\'s trailing action column may shrink.' },

  // ─── Components / Buttons / Button ────────────────────────────────────
  { tier: 'components', group: 'Buttons', subgroup: 'Button', new: '--button-radius-default', old: '--element-radius-item-sm', ref: 'calc(var(--radius-control-lg) - var(--pad-x-xs))', note: 'nests in a 40-high field: its radius 10 minus the 4 slot inset = 6', use: 'Corner rounding of a Button with default spacing.' },
  { tier: 'components', group: 'Buttons', subgroup: 'Button', new: '--button-radius-compact', old: '--element-radius-md', ref: 'calc(var(--radius-control-md) - var(--pad-x-xs))', note: 'nests in a 32-high field: its radius 8 minus the 4 slot inset = 4', use: 'Corner rounding of a Button with compact spacing.' },
  { tier: 'components', group: 'Buttons', subgroup: 'Button', new: '--button-radius-spacious', old: null, ref: 'var(--radius-control-lg)', note: '48-high footer button; pairs with --control-xl', use: 'Corner rounding of a Button with spacious spacing.' },

  // ─── Components / Buttons / Menu group ───
  { tier: 'components', group: 'Buttons', subgroup: 'Menu group', new: '--menu-group-min-width', old: null, ref: 'var(--size-1400)', use: 'Minimum width of a menu group.' },

  // ─── Components / Forms and inputs / Calendar ─────────────────────────
  { tier: 'components', group: 'Forms and inputs', subgroup: 'Calendar', new: '--calendar-day-sm', old: '--layout-calendar-day-sm', ref: 'var(--control-sm)', use: 'Size of a day cell in a compact Calendar.' },
  { tier: 'components', group: 'Forms and inputs', subgroup: 'Calendar', new: '--calendar-day-md', old: '--layout-calendar-day-md', ref: 'var(--control-md)', use: 'Size of a day cell in a default Calendar.' },
  { tier: 'components', group: 'Forms and inputs', subgroup: 'Calendar', new: '--calendar-day-lg', old: '--layout-calendar-day-lg', ref: 'var(--control-lg)', use: 'Size of a day cell in a large Calendar.' },
  { tier: 'components', group: 'Forms and inputs', subgroup: 'Calendar', new: '--calendar-cell-sm', old: null, ref: 'calc(var(--calendar-day-sm) + var(--space-0125) * 2)', use: 'Width of a day cell in a compact Calendar: the day marker with 2 padding each side, so a range fill joins across columns.' },

  // ─── Components / Forms and inputs / Checkbox, Radio ──────────────────
  { tier: 'components', group: 'Forms and inputs', subgroup: 'Checkbox', new: '--choice-control-size', old: null, ref: '16px', use: 'Size of a choice control: the Checkbox box and the Radio circle.' },
  { tier: 'components', group: 'Forms and inputs', subgroup: 'Checkbox', new: '--checkbox-control-size', old: '--layout-control-checkbox', ref: 'var(--choice-control-size)', use: 'Size of the Checkbox box.' },

  // ─── Components / Forms and inputs / Choice tile ───
  { tier: 'components', group: 'Forms and inputs', subgroup: 'Choice tile', new: '--choice-tile-width', old: null, ref: 'var(--size-1400)', use: 'Width of a choice tile in a Radio, RadioGroup, Checkbox or CheckboxGroup with tile appearance.' },

  // ─── Components / Forms and inputs / File item ───
  { tier: 'components', group: 'Forms and inputs', subgroup: 'File item', new: '--file-item-height', old: null, ref: 'calc(var(--space-300) + var(--space-050))', use: 'Fixed height of a FileItem row across queued, uploading, done and error states.' },

  // The `size` prop's px values (Radio group, Choice grid, Range, Switch) are rows too, so the
  // components read a named token and never a literal. Each name ends in the `size` step it serves.
  { tier: 'components', group: 'Forms and inputs', subgroup: 'Radio', new: '--radio-control-size', old: '--layout-control-radio', ref: 'var(--choice-control-size)', use: 'Size of the Radio circle.' },
  { tier: 'components', group: 'Forms and inputs', subgroup: 'Radio', new: '--radio-dot-size', old: null, ref: '8px', use: 'Size of the dot in a selected radio, in a form or a menu: half of the circle.' },
  { tier: 'components', group: 'Forms and inputs', subgroup: 'Radio', new: '--radio-control-size-10', old: null, ref: '10px', note: 'RadioGroup size 10', use: 'Size of the circle in a RadioGroup with size 10.' },
  { tier: 'components', group: 'Forms and inputs', subgroup: 'Radio', new: '--radio-control-size-14', old: null, ref: '14px', note: 'RadioGroup size 14', use: 'Size of the circle in a RadioGroup with size 14.' },

  // ─── Components / Forms and inputs / Choice grid ───
  { tier: 'components', group: 'Forms and inputs', subgroup: 'Choice grid', new: '--choice-grid-control-size-10', old: null, ref: '10px', note: 'ChoiceGrid size 12', use: 'Size of the control in a ChoiceGrid with size 12.' },
  { tier: 'components', group: 'Forms and inputs', subgroup: 'Choice grid', new: '--choice-grid-control-size-12', old: null, ref: '12px', note: 'ChoiceGrid size 14 and 16', use: 'Size of the control in a ChoiceGrid with size 14 or 16.' },
  { tier: 'components', group: 'Forms and inputs', subgroup: 'Choice grid', new: '--choice-grid-dot-size-10', old: null, ref: '4px', note: 'in the 10 circle', use: 'Size of the dot in a selected radio of a ChoiceGrid with size 12.' },
  { tier: 'components', group: 'Forms and inputs', subgroup: 'Choice grid', new: '--choice-grid-dot-size-12', old: null, ref: '6px', note: 'in the 12 circle', use: 'Size of the dot in a selected radio of a ChoiceGrid with size 14 or 16.' },

  // ─── Components / Forms and inputs / Range ───
  { tier: 'components', group: 'Forms and inputs', subgroup: 'Range', new: '--range-dot-size-8', old: null, ref: '8px', note: 'Range size 8', use: 'Thumb size of a Range with size 8.' },
  { tier: 'components', group: 'Forms and inputs', subgroup: 'Range', new: '--range-dot-size-12', old: null, ref: '12px', note: 'Range size 12', use: 'Thumb size of a Range with size 12.' },
  { tier: 'components', group: 'Forms and inputs', subgroup: 'Range', new: '--range-dot-size-16', old: null, ref: '16px', note: 'Range size 16', use: 'Thumb size of a Range with size 16.' },
  { tier: 'components', group: 'Forms and inputs', subgroup: 'Range', new: '--range-dot-size-default', old: null, ref: '20px', note: 'Range with no size', use: 'Thumb size of a Range with no size set.' },
  { tier: 'components', group: 'Forms and inputs', subgroup: 'Range', new: '--range-track-height-4', old: null, ref: '4px', note: 'Range size 8, and the default', use: 'Track height of a Range with size 8 or no size set.' },
  { tier: 'components', group: 'Forms and inputs', subgroup: 'Range', new: '--range-track-height-6', old: null, ref: '6px', note: 'Range size 12', use: 'Track height of a Range with size 12.' },
  { tier: 'components', group: 'Forms and inputs', subgroup: 'Range', new: '--range-track-height-8', old: null, ref: '8px', note: 'Range size 16', use: 'Track height of a Range with size 16.' },

  // ─── Components / Forms and inputs / Toggle ───
  { tier: 'components', group: 'Forms and inputs', subgroup: 'Toggle', new: '--toggle-track-height-16', old: null, ref: '16px', note: 'Switch size 16', use: 'Track height of a Switch with size 16.' },
  { tier: 'components', group: 'Forms and inputs', subgroup: 'Toggle', new: '--toggle-track-height-20', old: null, ref: '20px', note: 'Switch size 20', use: 'Track height of a Switch with size 20.' },
  { tier: 'components', group: 'Forms and inputs', subgroup: 'Toggle', new: '--toggle-track-width-16', old: null, ref: '32px', note: 'Switch size 16', use: 'Track width of a Switch with size 16.' },
  { tier: 'components', group: 'Forms and inputs', subgroup: 'Toggle', new: '--toggle-track-width-20', old: null, ref: '40px', note: 'Switch size 20', use: 'Track width of a Switch with size 20.' },
  { tier: 'components', group: 'Forms and inputs', subgroup: 'Toggle', new: '--toggle-pad', old: null, ref: 'var(--space-0125)', note: 'both sizes', use: 'Gap between a Switch\'s track and its thumb, at both sizes.' },

  // ─── Components / Forms and inputs / Setting row ───
  { tier: 'components', group: 'Forms and inputs', subgroup: 'Setting row', new: '--setting-row-pad-y', old: null, ref: 'var(--space-075)', use: 'Vertical padding of a SettingRow.' },
  { tier: 'components', group: 'Forms and inputs', subgroup: 'Setting row', new: '--setting-row-end-min-height', old: null, ref: 'var(--type-line-height-125)', use: 'Minimum height of a SettingRow end slot so compact controls align with the first line of the label.' },
  { tier: 'components', group: 'Forms and inputs', subgroup: 'Setting row', new: '--setting-row-select-min-width', old: null, ref: 'var(--size-1000)', use: 'Minimum width of a compact Select inside a SettingRow end slot.' },

  // ─── Components / Forms and inputs / Listbox ──────────────────────────
  { tier: 'components', group: 'Forms and inputs', subgroup: 'Listbox', new: '--listbox-max-width', old: '--layout-max-width-listbox', ref: '320px', use: 'Widest a Select or Cascader listbox may grow.' },
  { tier: 'components', group: 'Forms and inputs', subgroup: 'Listbox', new: '--listbox-min-height', old: '--layout-min-height-listbox', ref: '140px', use: 'Shortest a Select or Cascader listbox may be.' },
  { tier: 'components', group: 'Forms and inputs', subgroup: 'Listbox', new: '--listbox-max-height', old: '--layout-max-height-listbox', ref: '300px', use: 'Tallest a Select or Cascader listbox may grow before it scrolls.' },

  // ─── Components / Forms and inputs / Option menu ───
  { tier: 'components', group: 'Forms and inputs', subgroup: 'Option menu', new: '--option-menu-width', old: '--layout-width-option-menu', ref: '240px', use: 'Width of a fixed-width option menu.' },

  // ─── Components / sizes once written with primitives ─────────────────
  { tier: 'components', group: 'Forms and inputs', subgroup: 'Option row', new: '--option-row-indent-step', old: null, ref: 'var(--space-125)', use: 'Indent added for each level of a nested option row.' },
  { tier: 'components', group: 'Forms and inputs', subgroup: 'Option row', new: '--option-row-control-gap', old: null, ref: 'var(--space-0625)', use: 'Horizontal gap between an option row\'s control and its label.' },
  { tier: 'components', group: 'Forms and inputs', subgroup: 'Option row', new: '--option-row-dot-size', old: null, ref: 'var(--radio-dot-size)', note: 'kept while Figma still names it', use: 'Do not use. The dot of a radio in a row is --radio-dot-size.' },

  // ─── Components / Forms and inputs / Field ───
  { tier: 'components', group: 'Forms and inputs', subgroup: 'Field', new: '--field-gap', old: null, ref: 'var(--space-0625)', use: 'Horizontal gap between slots inside a field.' },

  // ─── Components / Forms and inputs / Radio group ───
  { tier: 'components', group: 'Forms and inputs', subgroup: 'Radio group', new: '--radio-group-inline-gap', old: null, ref: 'var(--inline-xl)', use: 'Horizontal gap between inline options in a RadioGroup, twice the gap between a choice and its label (--inline-xl).' },

  // ─── Components / Forms and inputs / Rating ───
  { tier: 'components', group: 'Forms and inputs', subgroup: 'Rating', new: '--rating-gap', old: null, ref: 'var(--space-0625)', use: 'Horizontal gap between rating items in a Rating.' },

  // ─── Components / Forms and inputs / Rich text editor ───
  { tier: 'components', group: 'Forms and inputs', subgroup: 'Rich text editor', new: '--rich-text-editor-max-width', old: null, ref: '56rem', use: 'Maximum width of a RichTextEditor unless fullWidth is set.' },

  // ─── Components / Forms and inputs / Comment ───
  { tier: 'components', group: 'Forms and inputs', subgroup: 'Comment', new: '--comment-pad', old: null, ref: 'var(--space-100)', use: 'Padding around a Comment.' },
  { tier: 'components', group: 'Forms and inputs', subgroup: 'Comment', new: '--comment-gap', old: null, ref: 'var(--space-100)', use: 'Horizontal gap between a Comment avatar and body, and between its actions.' },
  { tier: 'components', group: 'Forms and inputs', subgroup: 'Comment', new: '--comment-replies-stack', old: null, ref: 'var(--space-100)', use: 'Vertical gap above nested replies in a Comment.' },
  { tier: 'components', group: 'Forms and inputs', subgroup: 'Comment', new: '--comment-replies-indent', old: null, ref: 'var(--space-150)', use: 'Indentation and inner padding of nested replies in a Comment.' },

  // ─── Components / Forms and inputs / Color picker ───
  { tier: 'components', group: 'Forms and inputs', subgroup: 'Color picker', new: '--picker-area-height', old: null, ref: 'calc(var(--space-400) * 2)', use: 'Height of the area people drag in to choose a color in a Color picker.' },
  { tier: 'components', group: 'Forms and inputs', subgroup: 'Color picker', new: '--picker-track-height', old: null, ref: 'var(--space-075)', use: 'Height of the hue slider in a Color picker.' },
  { tier: 'components', group: 'Forms and inputs', subgroup: 'Color picker', new: '--picker-chip-radius', old: null, ref: 'var(--radius-sm)', use: 'Corner rounding of the small square that shows the chosen color in a Color picker.' },
  { tier: 'components', group: 'Forms and inputs', subgroup: 'Color picker', new: '--picker-thumb-size', old: null, ref: 'var(--space-100)', use: 'Diameter of the dot that marks the color in a Color picker\'s area and hue slider.' },

  // ─── Components / Forms and inputs / Select ───
  { tier: 'components', group: 'Forms and inputs', subgroup: 'Select', new: '--select-check-size', old: null, codeOnly: true, ref: 'var(--choice-control-size)', note: 'kept while Figma still names it', use: 'Do not use. The box in a Select option is --choice-control-size.' },

  // ─── Components / Images and icons / Image cropper ───
  { tier: 'components', group: 'Images and icons', subgroup: 'Image cropper', new: '--cropper-edge', old: null, ref: 'var(--space-075)', use: 'Room around the picture in an Image cropper, so a handle at its edge shows whole.' },
  { tier: 'components', group: 'Images and icons', subgroup: 'Image cropper', new: '--cropper-frame-pad', old: null, ref: 'var(--space-125)', use: 'Room around the still circle or box in an Image cropper whose picture moves.' },
  { tier: 'components', group: 'Images and icons', subgroup: 'Image cropper', new: '--cropper-handle-radius', old: null, ref: 'var(--radius-md)', use: 'Corner rounding of a resize handle in an Image cropper.' },
  { tier: 'components', group: 'Images and icons', subgroup: 'Image cropper', new: '--cropper-handle-size', old: null, ref: 'var(--space-100)', use: 'Width and height of a resize handle in an Image cropper.' },
  { tier: 'components', group: 'Images and icons', subgroup: 'Image cropper', new: '--cropper-max-height', old: null, ref: 'var(--size-2500)', use: 'Tallest a picture is drawn in an Image cropper.' },
  { tier: 'components', group: 'Images and icons', subgroup: 'Image cropper', new: '--cropper-radius', old: null, ref: 'var(--radius-lg)', use: 'Corner rounding of the picture area in an Image cropper.' },

  // ─── Components / Images and icons / Avatar ───
  { tier: 'components', group: 'Images and icons', subgroup: 'Avatar', new: '--avatar-size-96', old: null, ref: 'calc(var(--space-300) * 2)', use: 'Size of an extra-large UserAvatar, such as in a profile header.' },
  { tier: 'components', group: 'Images and icons', subgroup: 'Avatar', new: '--avatar-size-128', old: null, ref: 'calc(var(--space-400) * 2)', use: 'Size of the largest UserAvatar, such as on a profile page.' },

  // ─── Components / Progress and loading / Progress indicator ───────────
  { tier: 'components', group: 'Progress and loading', subgroup: 'Progress indicator', new: '--progress-indicator-dot-size-8', old: null, ref: 'var(--space-050)', note: 'ProgressIndicator size 8', use: 'Dot size of a ProgressIndicator with size 8.' },
  { tier: 'components', group: 'Progress and loading', subgroup: 'Progress indicator', new: '--progress-indicator-dot-size-12', old: null, ref: 'var(--size-075)', note: 'ProgressIndicator size 12', use: 'Dot size of a ProgressIndicator with size 12.' },

  // ─── Components / Progress and loading / Skeleton ───
  { tier: 'components', group: 'Progress and loading', subgroup: 'Skeleton', new: '--skeleton-height', old: null, ref: 'var(--space-400)', use: 'Height of a block Skeleton.' },
  { tier: 'components', group: 'Progress and loading', subgroup: 'Skeleton', new: '--skeleton-circle-size', old: null, ref: 'var(--space-200)', use: 'Size of a round Skeleton, such as an avatar placeholder.' },
  { tier: 'components', group: 'Progress and loading', subgroup: 'Skeleton', new: '--skeleton-text-height', old: null, ref: 'var(--space-100)', use: 'Height of a Skeleton standing in for one line of text.' },
  { tier: 'components', group: 'Progress and loading', subgroup: 'Skeleton', new: '--skeleton-status-width', old: null, ref: 'var(--space-400)', use: 'Width of a Skeleton standing in for a status tag.' },
  { tier: 'components', group: 'Progress and loading', subgroup: 'Skeleton', new: '--skeleton-status-width-spacious', old: null, ref: 'calc(var(--space-500) + var(--space-050))', use: 'Width of a Skeleton standing in for a status tag with spacious spacing.' },
  { tier: 'components', group: 'Progress and loading', subgroup: 'Skeleton', new: '--skeleton-tag-width', old: null, ref: 'calc(var(--space-400) + var(--space-050))', use: 'Width of a Skeleton standing in for a tag.' },
  { tier: 'components', group: 'Progress and loading', subgroup: 'Skeleton', new: '--skeleton-tag-width-person', old: null, ref: 'var(--space-500)', use: 'Width of a Skeleton standing in for a person tag.' },
  { tier: 'components', group: 'Progress and loading', subgroup: 'Skeleton', new: '--skeleton-tag-width-narrow', old: null, ref: 'calc(var(--space-250) + var(--space-100))', use: 'Width of a Skeleton standing in for a short tag.' },
  { tier: 'components', group: 'Progress and loading', subgroup: 'Skeleton', new: '--skeleton-tag-width-widest', old: null, ref: 'calc(var(--space-500) + var(--space-050))', use: 'Width of a Skeleton standing in for the longest tag.' },

  // ─── Components / Progress and loading / Progress tracker ───
  { tier: 'components', group: 'Progress and loading', subgroup: 'Progress tracker', new: '--progress-tracker-connector-width', old: null, ref: 'var(--space-150)', use: 'Width of the connecting line between steps in a horizontal ProgressTracker.' },
  { tier: 'components', group: 'Progress and loading', subgroup: 'Progress tracker', new: '--progress-tracker-dot-size', old: null, ref: 'var(--space-050)', use: 'Diameter of an unvisited step dot in a ProgressTracker.' },

  // ─── Components / Tile (reclassified, unchanged names) ───────────────

  // ─── Components / Spinner, Progress bar (Bill 2026-11-04: one component
  // each, so they move out of SIZE_ROLES in generate-all-tokens.js straight to
  // this tier, not through Semantics' size roles) ───────────────────────
  { tier: 'components', group: 'Progress and loading', subgroup: 'Spinner', new: '--spinner-size-sm', old: null, value: '--size-100', use: 'Size of a small Spinner, such as one inside a Button.' },
  { tier: 'components', group: 'Progress and loading', subgroup: 'Spinner', new: '--spinner-size-md', old: null, value: '--size-150', use: 'Size of a default Spinner.' },
  { tier: 'components', group: 'Progress and loading', subgroup: 'Spinner', new: '--spinner-size-lg', old: null, value: '--size-300', use: 'Size of a large Spinner, such as one loading a whole section.' },

  // ─── Components / Progress and loading / Progress bar ───
  { tier: 'components', group: 'Progress and loading', subgroup: 'Progress bar', new: '--progress-bar-height', old: null, value: '--space-050', use: 'Height of a ProgressBar track.' },

  // ─── Components / Progress and loading / Progress ring ───
  { tier: 'components', group: 'Progress and loading', subgroup: 'Progress ring', new: '--progress-ring-stroke', old: null, value: '--stroke-2', use: 'Stroke width of a ProgressRing track and fill.' },

  // ─── Components / Messaging / Flag ───
  { tier: 'components', group: 'Messaging', subgroup: 'Flag', new: '--flag-min-height', old: null, ref: 'calc(var(--size-1000) + var(--size-750))', use: 'Minimum height of a Flag.' },
  { tier: 'components', group: 'Messaging', subgroup: 'Flag', new: '--flag-pad', old: null, ref: 'var(--space-125)', use: 'Padding inside a Flag.' },
  { tier: 'components', group: 'Messaging', subgroup: 'Flag', new: '--flag-offset', old: null, ref: 'var(--space-125)', use: 'Distance between a Flag and the edge of the screen.' },
  { tier: 'components', group: 'Messaging', subgroup: 'Flag', new: '--flag-radius-timer', old: null, ref: 'var(--space-025)', use: 'Corner radius of a Flag with a countdown bar: stepped down from the popup radius to match the bar height.' },
  { tier: 'components', group: 'Messaging', subgroup: 'Flag', new: '--flag-timer-height', old: null, ref: 'var(--space-025)', use: 'Height of the countdown bar on a Flag.' },

  // ─── Components / Messaging / Spotlight ───
  { tier: 'components', group: 'Messaging', subgroup: 'Spotlight', new: '--spotlight-width', old: null, ref: 'var(--width-2500)', use: 'Width of a Spotlight.' },
  { tier: 'components', group: 'Messaging', subgroup: 'Spotlight', new: '--spotlight-media-height', old: null, ref: 'calc(var(--size-750) + var(--space-150))', use: 'Height of the media area in a Spotlight.' },
  { tier: 'components', group: 'Messaging', subgroup: 'Spotlight', new: '--spotlight-screen-pad', old: null, ref: 'var(--space-100)', use: 'Minimum clearance between a Spotlight and the viewport edges.' },
  { tier: 'components', group: 'Messaging', subgroup: 'Spotlight', new: '--spotlight-pad', old: null, ref: 'var(--space-150)', use: 'Padding inside a Spotlight.' },
  { tier: 'components', group: 'Messaging', subgroup: 'Spotlight', new: '--spotlight-gap', old: null, ref: 'var(--space-100)', use: 'Gap between blocks inside a Spotlight (header, media, body and footer).' },
  { tier: 'components', group: 'Messaging', subgroup: 'Spotlight', new: '--spotlight-footer-stack', old: null, ref: 'var(--space-150)', use: 'Vertical gap above a Spotlight footer.' },

  // ─── Components / Tags / Count tag ───
  { tier: 'components', group: 'Tags', subgroup: 'Count tag', new: '--count-tag-dot-size', old: null, ref: 'var(--space-050)', use: 'Size of the dot in a CountTag.' },
  { tier: 'components', group: 'Tags', subgroup: 'Count tag', new: '--count-tag-ring-width', old: null, ref: 'var(--stroke-2)', use: 'Cutout ring width around a CountTag pinned to an icon or avatar.' },

  // ─── Components / Tags / Tag ───
  { tier: 'components', group: 'Tags', subgroup: 'Tag', new: '--tag-dot-size', old: null, ref: 'var(--space-0625)', use: 'Size of the dot in a Tag.' },
  { tier: 'components', group: 'Tags', subgroup: 'Tag', new: '--tag-pad-x-end-compact', old: null, ref: 'var(--space-0125)', use: 'Padding at the end of a Tag with compact spacing.' },
  { tier: 'components', group: 'Tags', subgroup: 'Tag', new: '--tag-gap-compact', old: null, ref: 'var(--space-0125)', use: 'Horizontal gap between a Tag\'s parts with compact spacing.' },
  { tier: 'components', group: 'Tags', subgroup: 'Tag', new: '--tag-pad-x-end', old: null, ref: 'var(--space-0375)', use: 'Padding at the end of a Tag with default spacing.' },
  { tier: 'components', group: 'Tags', subgroup: 'Tag', new: '--tag-gap', old: null, ref: 'var(--space-0375)', use: 'Horizontal gap between a Tag\'s parts with default spacing.' },

  // ─── Components / Text and data display / Table ───────────────────────
  { tier: 'components', group: 'Text and data display', subgroup: 'Table', new: '--table-pad-x-cell', old: '--table-pad-x-cell', use: 'Horizontal padding inside a table cell.' },
  { tier: 'components', group: 'Text and data display', subgroup: 'Table', new: '--table-pad-y-cell', old: '--table-pad-y-cell', use: 'Vertical padding inside a table cell.' },
  { tier: 'components', group: 'Text and data display', subgroup: 'Table', new: '--table-indent', old: '--table-indent', use: 'Indent of each nested level in a tree table.' },
  { tier: 'components', group: 'Text and data display', subgroup: 'Table', new: '--table-radius', old: null, ref: 'var(--radius-xl)', use: 'Corner rounding of a table.' },
  { tier: 'components', group: 'Text and data display', subgroup: 'Table', new: '--table-pad-x-footer', old: '--table-pad-x-footer', use: 'Horizontal padding of a table footer, such as its Pagination row.' },
  { tier: 'components', group: 'Text and data display', subgroup: 'Table', new: '--table-inline', old: null, ref: 'var(--inline-md)', use: 'Horizontal gap between controls in a table footer.' },
  { tier: 'components', group: 'Text and data display', subgroup: 'Table', new: '--table-stack', old: null, value: '--space-050', use: 'Vertical gap between the stacked parts of a table.' },
  { tier: 'components', group: 'Text and data display', subgroup: 'Table', new: '--table-footer-height', old: null, ref: 'var(--height-300)', use: 'Height of a table footer row: the range, the page-size Select and Pagination on one line.' },
  { tier: 'components', group: 'Text and data display', subgroup: 'Table', new: '--table-min-width-title', old: '--table-min-width-title', use: 'Narrowest a table\'s title column may shrink.' },
  { tier: 'components', group: 'Text and data display', subgroup: 'Table', new: '--table-empty-surface', old: null, type: 'COLOR', ref: 'var(--ds-surface-sunken)', use: 'Surface of the empty state box that replaces an empty table.' },
  { tier: 'components', group: 'Text and data display', subgroup: 'Table', new: '--table-empty-radius', old: null, ref: 'var(--radius-xxl)', use: 'Corner rounding of the empty state box that replaces an empty table.' },
  { tier: 'components', group: 'Text and data display', subgroup: 'Table', new: '--table-overflow-reach', old: null, ref: 'var(--space-150)', use: 'How far a table lets a row\'s overflow, such as a focus ring, reach past its clip.' },
  { tier: 'components', group: 'Text and data display', subgroup: 'Table', new: '--table-cell-max-width', old: null, ref: 'var(--size-300)', use: 'Maximum width of a table cell before its text truncates.' },
  { tier: 'components', group: 'Text and data display', subgroup: 'Table', new: '--table-fit-cell-max-width', old: null, ref: 'var(--size-750)', use: 'Maximum width of a Dynamic or Tree table cell in a column sized to its content before its text truncates.' },
  { tier: 'components', group: 'Text and data display', subgroup: 'Table', new: '--table-fill-cell-min-width', old: null, ref: 'var(--size-750)', use: 'Narrowest the first column of a Dynamic or Tree table gets while the other columns size to their content, and a long row label in a Choice grid.' },
  { tier: 'components', group: 'Text and data display', subgroup: 'Table', new: '--table-row-action-width', old: null, ref: 'var(--width-500)', use: 'Width of the box around the one word a row says, in a table or a list.' },
  { tier: 'components', group: 'Text and data display', subgroup: 'Table', new: '--table-row-action-width-narrow', old: null, ref: 'var(--space-400)', use: 'Width of the box around a row\'s one word where a menu sits beside it.' },
  { tier: 'components', group: 'Text and data display', subgroup: 'Table', new: '--table-message-gap', old: null, ref: 'var(--space-0625)', use: 'Vertical gap between parts of a Table empty or error message row.' },

  // ─── Components / Text and data display / Carousel ───
  { tier: 'components', group: 'Text and data display', subgroup: 'Carousel', new: '--carousel-control-offset', old: null, ref: 'var(--space-0625)', use: 'Distance between a Carousel\'s previous and next controls and its edge.' },
  { tier: 'components', group: 'Text and data display', subgroup: 'Carousel', new: '--carousel-control-pad', old: null, ref: 'var(--space-100)', use: 'Padding inside a Carousel\'s previous and next controls.' },
  { tier: 'components', group: 'Text and data display', subgroup: 'Carousel', new: '--carousel-control-size', old: null, ref: 'var(--space-300)', use: 'Size of a Carousel\'s previous and next controls.' },
  { tier: 'components', group: 'Text and data display', subgroup: 'Carousel', new: '--carousel-slide-min-height-compact', old: null, ref: 'var(--size-1000)', use: 'Minimum height of a Carousel slide with compact spacing.' },
  { tier: 'components', group: 'Text and data display', subgroup: 'Carousel', new: '--carousel-slide-min-height', old: null, ref: 'var(--size-1400)', use: 'Minimum height of a Carousel slide with default spacing.' },
  { tier: 'components', group: 'Text and data display', subgroup: 'Carousel', new: '--carousel-slide-min-height-spacious', old: null, ref: 'var(--size-2500)', use: 'Minimum height of a Carousel slide with spacious spacing.' },
  { tier: 'components', group: 'Text and data display', subgroup: 'Carousel', new: '--carousel-indicator-width-compact', old: null, ref: 'var(--size-300)', use: 'Width of a Carousel\'s slide indicator with compact spacing.' },
  { tier: 'components', group: 'Text and data display', subgroup: 'Carousel', new: '--carousel-indicator-width', old: null, ref: 'var(--size-750)', use: 'Width of a Carousel\'s slide indicator with default spacing.' },
  { tier: 'components', group: 'Text and data display', subgroup: 'Carousel', new: '--carousel-indicator-height-compact', old: null, ref: 'var(--space-025)', use: 'Height of a Carousel\'s slide indicator with compact spacing.' },
  { tier: 'components', group: 'Text and data display', subgroup: 'Carousel', new: '--carousel-indicator-height', old: null, ref: 'var(--space-0375)', use: 'Height of a Carousel\'s slide indicator with default spacing.' },
  { tier: 'components', group: 'Text and data display', subgroup: 'Carousel', new: '--carousel-indicator-height-spacious', old: null, ref: 'var(--space-050)', use: 'Height of a Carousel\'s slide indicator with spacious spacing.' },
  { tier: 'components', group: 'Text and data display', subgroup: 'Carousel', new: '--carousel-slide-max-width', old: null, ref: '1000px', use: 'Maximum width of a Carousel slide on wide stages.' },

  // ─── Components / Text and data display / Timeline ───
  { tier: 'components', group: 'Text and data display', subgroup: 'Timeline', new: '--timeline-dot-size', old: null, ref: 'var(--space-0625)', use: 'Diameter of the dot beside an event in a Timeline.' },
  { tier: 'components', group: 'Text and data display', subgroup: 'Timeline', new: '--timeline-event-radius', old: null, ref: 'var(--radius-sm)', use: 'Rounding of the focus ring around an event in a Timeline.' },
  { tier: 'components', group: 'Text and data display', subgroup: 'Timeline', new: '--timeline-gap', old: null, ref: 'var(--space-125)', use: 'Vertical gap between two events in a Timeline.' },

  // ─── Components / Text and data display / Waterfall ───
  { tier: 'components', group: 'Text and data display', subgroup: 'Waterfall', new: '--waterfall-bar-height', old: null, ref: 'var(--size-075)', use: 'Height of a step\'s bar in a Waterfall.' },
  { tier: 'components', group: 'Text and data display', subgroup: 'Waterfall', new: '--waterfall-bar-label-width', old: null, ref: 'var(--space-400)', use: 'Room kept after the time axis in a Waterfall, for the time beside the last bar.' },
  { tier: 'components', group: 'Text and data display', subgroup: 'Waterfall', new: '--waterfall-bar-min-width', old: null, ref: 'var(--space-025)', use: 'Narrowest a bar is drawn in a Waterfall, so a very short step still shows.' },
  { tier: 'components', group: 'Text and data display', subgroup: 'Waterfall', new: '--waterfall-bar-radius', old: null, ref: 'var(--radius-sm)', use: 'Corner rounding of a bar in a Waterfall.' },

  // ─── Components / Utilities / Scroll bar ───
  { tier: 'components', group: 'Utilities', subgroup: 'Scroll bar', new: '--scroll-bar-size', old: null, ref: 'var(--space-0375)', use: 'Thickness of a scroll bar.' },
  { tier: 'components', group: 'Utilities', subgroup: 'Scroll bar', new: '--scroll-bar-max-height', old: null, ref: 'calc(var(--size-1000) * 2)', use: 'Maximum height of a scrolling area that shows a scroll bar.' },

  // ─── Components / AI UI / AI message ───
  { tier: 'components', group: 'AI UI', subgroup: 'AI message', new: '--ai-message-caret-width', old: null, ref: 'var(--space-0125)', use: 'Width and leading gap of the streaming caret in an AiMessage.' },

  // ─── Components / AI UI / AI source trail ───
  { tier: 'components', group: 'AI UI', subgroup: 'AI source trail', new: '--ai-source-trail-column-width', old: null, ref: 'var(--width-1500)', use: 'Width of the list of sources in an AiSourceTrail.' },
  { tier: 'components', group: 'AI UI', subgroup: 'AI source trail', new: '--ai-source-trail-node-size', old: null, ref: 'var(--size-150)', use: 'Diameter of a source\'s mark in an AiSourceTrail.' },
  { tier: 'components', group: 'AI UI', subgroup: 'AI source trail', new: '--ai-source-trail-line-height', old: null, ref: 'var(--size-150)', use: 'Height of one line in an AiSourceTrail preview.' },
  { tier: 'components', group: 'AI UI', subgroup: 'AI source trail', new: '--ai-source-trail-time-width', old: null, ref: 'var(--size-300)', use: 'Width of the date or time column in an AiSourceTrail preview.' },
  { tier: 'components', group: 'AI UI', subgroup: 'AI source trail', new: '--ai-source-trail-wave-height', old: null, ref: 'var(--size-250)', use: 'Height of the recording\'s waveform in an AiSourceTrail.' },

  // ─── Components / AI UI / AI note cleanup ───
  { tier: 'components', group: 'AI UI', subgroup: 'AI note cleanup', new: '--ai-note-cleanup-dot-size', old: null, ref: 'var(--space-0375)', use: 'Diameter of a waiting step\'s dot in an AiNoteCleanup.' },

  // ─── Components / AI UI / AI chat ───
  { tier: 'components', group: 'AI UI', subgroup: 'AI chat', new: '--ai-chat-width', old: null, ref: 'var(--width-2500)', use: 'Width of the AI chat when it opens as a popup or floats beside the page.' },
  { tier: 'components', group: 'AI UI', subgroup: 'AI chat', new: '--ai-chat-height', old: null, ref: 'calc(var(--height-2000) * 2)', note: '640px', use: 'Height of the AI chat popup, before the window caps it.' },
  { tier: 'components', group: 'AI UI', subgroup: 'AI chat', new: '--ai-chat-fab-size', old: null, ref: 'var(--height-300)', use: 'Width and height of the floating button that opens the AI chat.' },

  // ─── Components / AI UI / Prompt input ───
  { tier: 'components', group: 'AI UI', subgroup: 'Prompt input', new: '--prompt-input-min-height', old: null, ref: 'var(--height-250)', use: 'Shortest a PromptInput text area gets, one line plus its padding.' },
  { tier: 'components', group: 'AI UI', subgroup: 'Prompt input', new: '--prompt-input-line', old: null, ref: 'var(--type-line-height-125)', use: 'One line of PromptInput text; the text area grows to five of these.' },

  // ─── Components / Join row, Option menu, Checklist ────────────────────
  { tier: 'components', group: 'Screens', subgroup: 'Join row', new: '--join-row-width', old: '--layout-width-join-row', ref: '520px', use: 'Width of the Home page join row: the Join button with its session Select beside it.' },

  // ─── Layers (own non-spacing family, code only) ───────────────────────
  { tier: 'layers', group: 'Layer', new: '--layer-card', old: '--layout-z-index-card', ref: '100', use: 'Stacking order of a card raised above page content, such as a sticky table part.' },
  { tier: 'layers', group: 'Layer', new: '--layer-navigation', old: '--layout-z-index-navigation', ref: '200', use: 'Stacking order of the Frame\'s Sidebar and Panel.' },
  { tier: 'layers', group: 'Layer', new: '--layer-dialog', old: '--layout-z-index-dialog', ref: '300', use: 'Stacking order of a non-modal dialog over the page, below popups.' },
  { tier: 'layers', group: 'Layer', new: '--layer-popup', old: '--layout-z-index-popup', ref: '400', use: 'Stacking order of a popup held inside a container, and of a chart tooltip.' },
  { tier: 'layers', group: 'Layer', new: '--layer-blanket', old: '--layout-z-index-scrim', ref: '500', note: "the Blanket's z-index; the old declaration's value, written directly so this file carries no old-language word", use: 'Stacking order of a Modal placed inside part of the page.' },
  { tier: 'layers', group: 'Layer', new: '--layer-flag', old: '--layout-z-index-flag', ref: '600', use: 'Stacking order of a Flag group placed inside part of the page.' },
];

/**
 * Retired names with no ladder row of their own, and what each reads now.
 * Every replacement resolves to the same pixels the retired name did, so a
 * caller moving over changes a name, never a size.
 *  - `--size-element-*`: the old Figma element vocabulary, split by property
 *    onto the semantics Pad / Stack / Radius / Border steps. A 4px vertical
 *    pad takes the nearest role with the same value, a 10px gap has none
 *    (`RETIRED_NO_STEP`), and its 1.5px and 3px strokes take the 2px stroke.
 *    No target is a primitive (`plan.test.mjs`).
 *  - `--element-{pad|gap|radius}-{default|compact}`: the role tokens this
 *    plan's first pass wrote; no "roles" concept survives (Bill, 2026-11-04).
 *  - `--dialog-*`: a Dialog draws on the Modal tokens, so its own set, equal
 *    to theirs in every value, is gone.
 */
export const RETIRED_RENAMES = {
  '--size-element-pad-x-lg': '--pad-x-lg',
  '--size-element-pad-x-md': '--pad-x-md',
  '--size-element-pad-x-sm': '--pad-x-sm',
  '--size-element-pad-x-xs': '--pad-x-xs',
  '--size-element-pad-y-lg': '--pad-y-lg',
  '--size-element-pad-y-md': '--pad-y-md',
  // No 4px pad step exists; the nearest same-value role is used.
  '--size-element-pad-y-sm': '--stack-sm',
  '--size-element-gap-xs': '--stack-sm',
  '--size-element-gap-sm': '--stack-md',
  '--size-element-gap-lg': '--stack-lg',
  '--size-element-radius-sm': '--radius-md',
  '--size-element-radius-md': '--radius-md',
  '--size-element-radius-lg': '--radius-lg',
  '--size-element-radius-full': '--radius-full',
  '--size-element-stroke-sm': '--border-width-default',
  '--size-element-stroke-md': '--border-width-selected',
  '--size-element-stroke-lg': '--border-width-selected',
  '--size-element-stroke-xl': '--border-width-selected',
  '--size-element-border': '--border-width-default',
  '--element-radius-full': '--radius-full',
  '--element-pad-default': '--pad-x-md',
  '--element-pad-compact': '--pad-x-sm',
  '--element-gap-default': '--stack-md',
  '--element-gap-compact': '--stack-sm',
  '--element-radius-default': '--radius-md',
  '--element-radius-compact': '--radius-sm',
  '--radius-h24': '--radius-control-sm',
  '--radius-h32': '--radius-control-md',
  '--radius-h40': '--radius-control-lg',
  '--focus-ring-radius': '--radius-sm',
  '--popup-radius-menu-sm': '--popup-radius',
  '--popup-radius-menu-md': '--popup-radius',
  '--tooltip-radius': '--radius-control-sm',
  '--page-radius': '--radius-lg',
  '--page-radius-md': '--radius-xl',
  // No tile radius exists; the nearest same-value role is used.
  '--tile-radius-sm': '--radius-control-sm',
  '--tile-radius-lg': '--radius-control-lg',
  '--card-pad-sm': '--card-pad',
  '--card-pad-md': '--card-pad',
  '--card-pad-lg': '--card-pad',
  '--layout-sidebar-width': '--frame-sidebar-width',
  '--card-radius-sm': '--card-radius',
  '--layout-calendar-nav': '--control-sm',
  '--popup-width-sm': '--popup-width-3-col',
  '--popup-width-md': '--popup-width-4-col',
  '--popup-width-lg': '--popup-width-4-col',
  '--dialog-pad': '--modal-pad',
  '--dialog-stack-sm': '--modal-stack-sm',
  '--dialog-stack-md': '--modal-stack-md',
  '--dialog-stack-lg': '--modal-stack-lg',
  '--dialog-inline-sm': '--modal-inline-sm',
  '--dialog-inline-md': '--modal-inline-md',
  '--dialog-inline-lg': '--modal-inline-lg',
  '--dialog-radius': '--modal-radius',
  '--dialog-body-min-height': '--modal-body-min-height',
  '--dialog-shadow': '--modal-shadow',
};

/**
 * Retired names whose value no semantic step holds, so they map to nothing.
 * `retiredRenames()` leaves them out; `RETIRED_TOKENS` still bans them.
 */
export const RETIRED_NO_STEP = new Set([
  /* token gap: 10px column gap, no role token */
  '--size-element-gap-md',
  /* the Section toolbar is gone */
  '--section-toolbar-min-width',
  '--section-toolbar-count-min-width',
  /* Card height follows its content; a top image follows its ratio */
  '--card-max-height-sm',
  '--card-max-height-md',
  '--card-max-height-lg',
  /* Date and time sections use --stack-xl. The old 10px gap has no role token. */
  '--date-time-picker-section-gap',
  /* Modals, Spotlights and Tooltips open in the browser's top layer, where no z-index counts */
  '--layer-modal',
  '--layer-spotlight',
  '--layer-tooltip',
  '--layout-z-index-modal',
  '--layout-z-index-spotlight',
  '--layout-z-index-tooltip',
]);

/** Retired name -> its replacement: the explicit table above, then each ladder row's `old` (first row wins). */
export function retiredRenames() {
  const map = new Map(Object.entries(RETIRED_RENAMES));
  for (const row of TOKEN_LADDER) {
    if (row.old && row.old !== row.new && !map.has(row.old)) map.set(row.old, row.new);
  }
  return map;
}

/** Every retired name. The generators drop them and `check:old-system` bans their uses. */
export const RETIRED_TOKENS = new Set([...retiredRenames().keys(), ...RETIRED_NO_STEP]);
