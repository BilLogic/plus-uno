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
  // components/forms-and-inputs/Button/Button.jsx and lib/field/FieldBox.jsx.
  button: 'plus-btn',
  field: 'plus-field',
  // components/forms-and-inputs/Range/Range.jsx: the thumb ElevationUsage.mdx names as Raised.
  rangeThumb: 'plus-form-range-thumb',
  // components/images-and-icons/Carousel: the current slide is the one Raised.
  carouselSlideActive: 'plus-carousel-slide--active',
  // The Carousel raises every card in its cover-flow row, not only the current one (Carousel.scss).
  carouselCard: 'plus-carousel-card',
  // An elevated Tag lifts (Tag.mdx § Elevated); a Flag is a Layer 3 overlay even when a story shows it in the flow.
  tagElevated: 'plus-tag--elevated',
  flag: 'plus-flag',
  // components/labels/Tag/Tag.jsx and components/labels/CountTag/CountTag.jsx.
  tag: 'plus-tag',
  tagLabel: 'plus-tag__label',
  tagInitials: 'plus-tag__initials',
  countTag: 'plus-count',
  // components/images-and-icons/Icon/Icon.jsx, Avatar/Avatar.jsx, AvatarGroup/AvatarGroup.jsx, Tile/Tile.jsx.
  icon: 'plus-icon',
  avatar: 'plus-avatar',
  avatarInitials: 'plus-avatar__initials',
  avatarGroup: 'plus-avatar-group',
  tile: 'plus-tile',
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

/** What the measure step is handed: the classes to measure, the Section edges, the Popup surfaces. */
export const MEASURE_PARTS = {
  pick: [...new Set(Object.values(PART_CLASSES))],
  edges: SECTION_EDGES,
  popups: POPUP_SURFACES,
};

/** Whether a measured element carries a part's class. */
export const is = (element, part) => Boolean(element.classes?.includes(PART_CLASSES[part]));
