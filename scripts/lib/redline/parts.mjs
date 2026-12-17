/**
 * The design-system parts the redline rules recognize, by the class names the
 * components render. Each name is read from its component's source; a rename
 * there has to land here, or the rule that needs the part stops seeing it.
 *
 * The measure step is handed `MEASURE_PARTS` so it measures these boxes, and
 * the judge reads `kindOf` to tell a Card from a Table from a Modal. Nothing
 * here is a number.
 */

/** One class per part; an element is the part when it carries the class. */
export const PART_CLASSES = {
  // templates/Card/Card.jsx: the root and the inner box that carries `--card-pad`.
  card: 'plus-template-card',
  cardInner: 'plus-template-card-inner',
  // templates/Section/Section.jsx: the root, and the columns a table can span.
  section: 'plus-template-section',
  // components/text-and-data-display/Table/TableParts.jsx, and the Table template's wrapper.
  table: 'plus-table',
  tableTemplate: 'plus-table-template',
  // templates/Modal: the Blanket, its docs stand-in, and the Dialog it holds.
  blanket: 'plus-modal-blanket',
  blanketInline: 'plus-modal-blanket-inline',
  modal: 'plus-modal',
  dialog: 'plus-dialog',
  dialogBody: 'plus-dialog-body',
  // The Popup family: the positioners carry the layer, the surfaces are what a reader sees.
  popupPositioner: 'plus-popup-positioner',
  menuPositioner: 'plus-dropdown-menu-positioner',
  tooltipPositioner: 'plus-tooltip-positioner',
  popup: 'plus-popup',
  menu: 'plus-dropdown-menu',
  listbox: 'plus-listbox',
  // components/messaging/Flag/Flag.scss: the container carries the layer.
  flagContainer: 'plus-flag-container',
  // The floating Sidebar and Panels (templates/Frame/Frame.scss, templates/Panel/Panel.scss).
  sidebarRaised: 'plus-frame__sidebar--raised',
  panelOverlay: 'plus-frame__panel--overlay',
  panelPeek: 'plus-frame__panel--peek',
  panelLayer: 'plus-panel-overlay',
  // A Card on the raised surface or being dragged: the floating cards (templates/Card/Card.jsx).
  cardRaised: 'plus-template-card--surface-raised',
  cardDragging: 'plus-template-card--dragging',
  // components/messaging/SectionMessage/SectionMessage.jsx: the column that stacks its title, text and actions.
  sectionMessageContent: 'plus-section-message-content',
  // components/messaging/InlineMessage/InlineMessage.jsx: the compact trigger stays a 24 target.
  inlineMessageTrigger: 'plus-inline-message-trigger',
  // components/forms-and-inputs/Button/Button.jsx and lib/field/FieldBox.jsx.
  button: 'plus-btn',
  field: 'plus-field',
  // components/forms-and-inputs/Range/Range.jsx: the thumb ElevationUsage.mdx names as Raised.
  rangeThumb: 'plus-form-range-thumb',
  // components/images-and-icons/Carousel: the current slide is the one Raised.
  carouselSlideActive: 'plus-carousel-slide--active',
  // An elevated Tag lifts (Tag.mdx § Elevated); a Flag is a Layer 3 overlay even when a story shows it in the flow.
  tagElevated: 'plus-tag--elevated',
  flag: 'plus-flag',
  // components/labels/Tag/Tag.jsx and components/labels/CountTag/CountTag.jsx.
  tag: 'plus-tag',
  tagSpacious: 'plus-tag--spacious',
  tagLabel: 'plus-tag__label',
  tagInitials: 'plus-tag__initials',
  countTag: 'plus-count',
  status: 'plus-status',
  date: 'plus-date-tag',
  // components/images-and-icons/Icon/Icon.jsx, Avatar/Avatar.jsx, AvatarGroup/AvatarGroup.jsx, Tile/Tile.jsx.
  icon: 'plus-icon',
  avatar: 'plus-avatar',
  avatarInitials: 'plus-avatar__initials',
  avatarGroup: 'plus-avatar-group',
  tile: 'plus-tile',
  choiceTile: 'plus-choice-tile',
  // forms-and-inputs: the choice wrappers a group-gap leaves to their own layout.
  checkboxWrapper: 'plus-form-checkbox-wrapper',
  checkboxRow: 'plus-form-checkbox-row',
  radioWrapper: 'plus-form-radio-wrapper',
  radioRow: 'plus-form-radio-row',
  // templates/Section: the filter row of a Section header.
  sectionFilterRow: 'plus-section-row--filters',
  // components/ai/Suggestion/Suggestion.jsx.
  suggestion: 'plus-suggestion',
  // components/forms-and-inputs/FileItem/FileItem.jsx.
  fileItem: 'plus-file-item',
  fileItemName: 'plus-file-item__name',
  // templates/Card/Card.jsx.
  cardTitle: 'plus-template-card-title',
};

/**
 * The Button appearances drawn on a bold fill (Button.scss: each takes a
 * `-bold` background). `default` is a soft neutral fill, and `subtle`, `link`
 * and `danger-link` draw none.
 */
export const FILLED_BUTTON_CLASSES = ['primary', 'warning', 'danger', 'discovery', 'ai'].map((a) => `plus-btn--${a}`);

/**
 * The overlay ladder, bottom to top, and the parts that carry each step. Each
 * step's value is the `--layer-*` token named here, read from the token
 * source (`layerSteps` in tokens.mjs). A carrier sits on its step when its
 * z-index is the step's value, or one of the step's `offsets`. A part named
 * under two steps may sit on either.
 */
export const LAYER_LADDER = [
  // The Frame's offsets inside the navigation step (the hover strips just below it, a peeking or overlay Panel just above it) are accepted there.
  { step: 'overlay', token: '--layer-navigation', carriers: ['sidebarRaised', 'panelOverlay', 'panelPeek', 'panelLayer'], offsets: ['--layer-frame-edge', '--layer-frame-panel-peek'] },
  // A floating Panel and the full-screen AI chat: right on this step on their own, or on the Frame offset inside the Frame.
  { step: 'dialog', token: '--layer-dialog', carriers: ['panelOverlay', 'panelPeek', 'panelLayer'], offsets: [] },
  { step: 'menu', token: '--layer-popup', carriers: ['popupPositioner', 'menuPositioner', 'listbox'] },
  { step: 'Blanket', token: '--layer-blanket', carriers: ['blanket'] },
  { step: 'Modal', token: '--layer-modal', carriers: ['modal'] },
  { step: 'Flag', token: '--layer-flag', carriers: ['flagContainer'] },
  { step: 'Tooltip', token: '--layer-tooltip', carriers: ['tooltipPositioner'] },
];

/**
 * The parts that float over the page: every layer's carrier, the docs'
 * in-place stand-in Blanket, the Popup surfaces and the floating Cards. A box
 * inside one of these may cast a shadow.
 */
export const OVERLAY_PARTS = [...new Set([...LAYER_LADDER.flatMap((s) => s.carriers), 'blanketInline', 'popup', 'menu', 'listbox', 'cardRaised', 'cardDragging'])];

/**
 * The static containers whose blocks align by their boxes: the Card's inner
 * box and the Section message's content column. The read-only record block
 * has no component yet; it joins here when it does.
 */
export const STATIC_CONTAINERS = ['cardInner', 'sectionMessageContent'];

/** The surfaces a Popup rule judges against their trigger. */
export const POPUP_SURFACES = ['popup', 'menu', 'listbox'].map((k) => PART_CLASSES[k]);

/** The Section columns a table spans: the edge its first and last cells meet. */
export const SECTION_EDGES = [
  'plus-template-section-main',
  'plus-template-section-side',
  'plus-template-section-list',
  'plus-template-section-detail-content',
  'plus-template-section-content',
];

/** A selector list of classes, as the measure step matches them in the page. */
const sel = (...classes) => classes.map((c) => `.${c}`).join(', ');
const partSel = (...parts) => sel(...parts.map((p) => PART_CLASSES[p]));

/**
 * The selectors the measure step matches a context by. They are built here from
 * the part classes, so a rename in a component lands in one place; classes with
 * no part of their own (a Section header row, a Flag's action bar) are named in
 * this list and nowhere else.
 */
export const MEASURE_SELECTORS = {
  sidebarArea: sel('plus-template-sidebar'),
  // The Sidebar's rows: Sidebar.scss sets --frame-sidebar-row-radius on exactly these.
  sidebarRows: sel('plus-template-sidebar__row', 'plus-template-sidebar__back', 'plus-template-sidebar__switcher-trigger', 'plus-template-sidebar__title', 'plus-template-sidebar__brand'),
  // Components that set their own radius from their own token: a Tile, a Tag, an Avatar, a Checkbox, a choice.
  ownRadius: [...['tile', 'tag', 'countTag', 'avatar', 'date', 'status'].map((p) => `[class*="${PART_CLASSES[p]}"]`), '[class*="checkbox"]', '[class*="radio"]'].join(', '),
  // The header rows a compact (24) button is right in: Section, Card, Modal and Panel.
  headerRows: sel('plus-template-section-header', 'plus-template-section-title-row', 'plus-template-section-actions', 'plus-template-card-header', PART_CLASSES.dialog + '-header', 'plus-panel-header'),
  // A component's own row or inline action bar and a Card footer, and a list row (Dimensions.mdx § Accessibility).
  actionBars: [sel('plus-flag-actions', 'plus-flag-controls', PART_CLASSES.fileItem, 'plus-file-upload-inline-action', 'plus-calendar-header', 'plus-sidebar-tab', 'plus-ai-feedback', 'plus-inline-message-content', 'plus-feedback-rating', 'plus-template-card-footer', 'plus-template-card-actions'), '[class*="trailing"]', 'li', '[role=listitem]'].join(', '),
  // What clips a ring drawn outside it: a segmented track, a pagination pill, a table head row.
  clipTracks: [sel('plus-segmented-control', 'plus-pagination'), 'th', '[role=columnheader]'].join(', '),
  // The inline Popup (docs: Button § Spacing): not a dropdown menu or a listbox.
  inlinePopups: partSel('popup'),
  // A tag, status, avatar or flag label: the chips a gallery repeats side by side.
  chips: ['tag', 'status', 'avatar', 'flag', 'countTag'].map((p) => `[class*="${PART_CLASSES[p]}"]`).join(', '),
};

/** What the measure step is handed: the classes to measure, the Section edges, the Popup surfaces, the context selectors. */
export const MEASURE_PARTS = {
  pick: [...new Set(Object.values(PART_CLASSES))],
  edges: SECTION_EDGES,
  popups: POPUP_SURFACES,
  selectors: MEASURE_SELECTORS,
};

/** Whether a measured element carries a part's class. */
export const is = (element, part) => Boolean(element.classes?.includes(PART_CLASSES[part]));
