/**
 * The motion registry: one row per container, pattern and component, naming its
 * enter, exit and change motion by semantic token (`MOTION_SEMANTICS` in
 * `plan.mjs`, e.g. `spatial.fast`), plus any per-row rule.
 *
 * Filled from the motion docs' Components, Patterns and Containers tables, one
 * row per PR. `check:motion-registry` holds it:
 * every interactive component is a row here or on the allow-list in
 * `scripts/baselines/motion-registry.json`, and every token a row names exists.
 *
 * Row shape:
 *   { name: 'Popup', tier: 'component',   // 'component' | 'pattern' | 'container'
 *     events: {
 *       enter:  { transition: 'Open', spatial: 'spatial.fast', appearance: 'appearance.fast',
 *                 note: 'optional', sound: { token: 'prompt', at: 'land', when: 'optional' } },
 *       exit:   { transition: 'Close', spatial: 'spatial.exit' },
 *       change: { ... },                  // optional
 *       // further named events: success, milestone, rejected, land, blocked, ...
 *     } }
 * Each event's `spatial` and `appearance` are optional but one is required, and
 * each must be a semantic token (or `linear`). `transition`, `note` and `sound`
 * are not read by `check:motion-registry`; `check:sound-registry` owns `sound`.
 * Only `tier: 'component'` rows must be interactive components in the index.
 *
 * @typedef {{token: string, at?: 'land' | 'start', when?: string}} MotionSound
 * @typedef {{transition?: string, spatial?: string, appearance?: string, note?: string, sound?: MotionSound}} MotionEvent
 * @type {{name: string, tier: 'component' | 'pattern' | 'container', events: Record<string, MotionEvent>}[]}
 */
export const MOTION_REGISTRY = [
  {
    name: 'XYPad',
    tier: 'component',
    events: {
      change: { transition: 'Update a value or state', appearance: 'appearance.fast', note: 'The thumb follows the pointer and the keys at once.' },
    },
  },
  {
    name: 'ThemeControl',
    tier: 'component',
    events: {
      change: { transition: 'Update a value or state', appearance: 'appearance.fast', note: 'The selected segment moves as in SegmentedControl; the page changes mode at once.' },
    },
  },
  {
    name: 'Canvas',
    tier: 'component',
    events: {
      change: { transition: 'Update a value or state', appearance: 'appearance.fast', note: 'The lifted shadow and the target fill fade. Nodes, lines and the view follow the pointer at once.' },
    },
  },
  // Containers: the page-level moves. A container page and a component can share a name
  // (Panel, Popup); the page names its tier in `<MotionSection tier="container">`.
  {
    name: 'Frame',
    tier: 'container',
    events: {
      'sidebar-open': { transition: 'Dock and undock a panel', spatial: 'spatial.default', note: 'The Sidebar opens on spatial.default while the Page narrows on the same clock. The Sidebar never moves when the Page changes.' },
      'sidebar-close': { transition: 'Dock and undock a panel', spatial: 'spatial.fast', note: 'It closes on spatial.fast to its edge and leaves nothing behind: no rail.' },
      'panel-dock': { transition: 'Dock and undock a panel', spatial: 'spatial.slow', appearance: 'appearance.fast', note: 'The AI Panel docks on the right and the Page makes room; its content fades in once the page is about 90% done.' },
      'panel-undock': { transition: 'Dock and undock a panel', spatial: 'spatial.default', note: 'It reverses and stays at the edge.' },
      step: { transition: 'Step to the next or previous', spatial: 'spatial.default', appearance: 'appearance.fast', note: 'The body slides on the same axis as the step list: up with the steps down the left, across with four or fewer across the top. Step states change in place. Placement is set once, when the task opens, by the longest path the flow can take.' },
    },
  },
  {
    name: 'Page',
    tier: 'container',
    events: {
      title: { transition: 'Scroll to a spot on the page', appearance: 'linear', note: 'The header is scroll-linked: the small title fades in at the end of the Breadcrumb row, its opacity mapped to the next 24 px of scroll. No spring, no timer, no snap when scrolling stops.' },
      anchor: { transition: 'Scroll to a spot on the page', appearance: 'linear', note: 'The actions and the tabs ride up with the page and anchor: the actions at the end of the Breadcrumb row, the tabs under it. One copy of every control.' },
      'tabs-shadow': { transition: 'Update a value or state', appearance: 'appearance.fast', note: 'The tabs\' shadow appears when they stick, a single moment. In Reduced mode nothing changes: every movement is the person\'s own scroll.' },
    },
  },
  {
    name: 'Section',
    tier: 'container',
    events: {
      'view-bar': { transition: 'Swap content in place', spatial: 'spatial.fast', appearance: 'appearance.fast', note: 'Title row: nothing moves. The selected pill\'s fill and the format switch\'s indicator glide while the content swaps in place. Search and the Filter count grow to the left.' },
      detail: { transition: 'Expand and collapse', spatial: 'spatial.fast', appearance: 'appearance.fast', note: 'Opens in place inside the Section and pushes the content below it down.' },
      body: { transition: 'Load content', spatial: 'spatial.fast', appearance: 'appearance.fast', note: 'Content loads on arrival; add or remove, reorder and swap content as it changes.' },
      footer: { transition: 'Step to the next or previous', spatial: 'spatial.default', note: 'Paging is Step.' },
    },
  },
  {
    name: 'Card',
    tier: 'container',
    events: {
      change: { transition: 'Update a value or state', appearance: 'appearance.fast', note: 'It changes color on hover and press like a Button. Opening a clickable card is Drill.' },
      milestone: { transition: 'Load content', spatial: 'spatial.default', note: 'The one card in a milestone page entrance is Expressive and leaves by the exit rules.', sound: { token: 'done.milestone', when: 'onboarding complete, first session, goal reached, term start or end, achievement claimed; goal reached is shared, so the student hears it' } },
    },
  },
  {
    name: 'Table',
    tier: 'container',
    events: {
      selection: { transition: 'Update a value or state', appearance: 'appearance.fast', note: 'Ticking a row turns the head row into the bulk bar: labels cross-fade, same row, same height, nothing slides. Selected rows take the selected fill. The view bar above never moves.' },
    },
  },
  {
    name: 'Modal',
    tier: 'container',
    events: {
      enter: { transition: 'Open and close an overlay', spatial: 'spatial.default', appearance: 'appearance.default', note: 'Scales from 96% and fades in; the Blanket dims on appearance.default. It opens only from something the person did, and focus moves to its first control, which is Close, as the motion starts; a confirm starts on its safe choice.' },
      exit: { transition: 'Open and close an overlay', spatial: 'spatial.exit', appearance: 'appearance.fast', note: 'Leaves at 98%, fading; stays mounted until the exit completes.' },
      swap: { transition: 'Swap content in place', appearance: 'appearance.fast', note: 'One Modal at a time: a confirm replaces the content in place, never a second Modal.' },
    },
  },
  {
    name: 'Blanket',
    tier: 'container',
    events: {
      enter: { transition: 'Open and close an overlay', appearance: 'appearance.default', note: 'The Blanket dims on the same fade as the layer it sits under.' },
      exit: { transition: 'Open and close an overlay', appearance: 'appearance.fast', note: 'It fades with the layer; a docked Panel never has one.' },
    },
  },
  {
    name: 'Panel',
    tier: 'container',
    events: {
      'floating-enter': { transition: 'Dock and undock a panel', spatial: 'spatial.default', note: 'Details slides in from its edge over the page. A quick look promoted to its record grows from the Panel itself.' },
      'floating-exit': { transition: 'Dock and undock a panel', spatial: 'spatial.fast', note: 'Reverses.' },
      'start-enter': { transition: 'Open and close an overlay', appearance: 'appearance.fast', note: 'The Inbox, opened from the Sidebar bell, fades in beside the Sidebar with no travel, like a menu. From the keyboard it opens with no animation. In-app Reduced mode shows it with no animation; the system reduced-motion setting keeps the fade.' },
      'start-exit': { transition: 'Open and close an overlay', appearance: 'appearance.fast', note: 'Fades in place, the same as the enter.' },
      'narrow-enter': { transition: 'Open and close an overlay', spatial: 'spatial.slow', note: 'At narrow widths it slides over with no Blanket.' },
      'narrow-exit': { transition: 'Open and close an overlay', spatial: 'spatial.default', note: 'The same way back.' },
      'drawer-enter': { transition: 'Open and close an overlay', spatial: 'spatial.default', note: 'PanelDrawer slides in from its edge on the spatial.default spring as the Blanket dims. From the keyboard and in in-app Reduced mode it arrives at once; the system reduced-motion setting fades it.' },
      'drawer-exit': { transition: 'Open and close an overlay', spatial: 'spatial.default', note: 'The same way back.' },
    },
  },
  {
    name: 'Popup',
    tier: 'container',
    events: {
      enter: { transition: 'Open and close an overlay', appearance: 'appearance.fast', note: 'Fades in place; no clip, no travel. From the keyboard it opens with no animation. In-app Reduced mode shows it with no animation; the system reduced-motion setting keeps the fade.' },
      exit: { transition: 'Open and close an overlay', appearance: 'appearance.fast', note: 'Fades in place, the same as the enter.' },
    },
  },
  // Patterns: how a pattern composes transitions, from 06-patterns. One row per Patterns page; check:motion-registry requires it.
  {
    name: 'Filtering',
    tier: 'pattern',
    events: {
      'menu-open': { transition: 'Open and close an overlay', appearance: 'appearance.fast', note: 'A filter menu fades in place under the Filter icon; nothing travels.' },
      'menu-close': { transition: 'Open and close an overlay', appearance: 'appearance.fast', note: 'A filter menu fades closed.' },
      'count-first': { transition: 'Update a value or state', spatial: 'spatial.fast', appearance: 'appearance.fast', note: 'The first filter widens the Filter button to the left, right edge fixed, and the count fades in. A quick FilterButton\'s count hugs the label the same way. Below 960 a filter side hides with no animation: the Filter icon is back with its count in the same frame.' },
      'count-change': { transition: 'Update a value or state', appearance: 'appearance.fast', note: 'The Filter count grows to the left; a changed number fades to its new value.' },
      reset: { transition: 'Update a value or state', spatial: 'spatial.fast', appearance: 'appearance.fast', note: 'The count fades out, then the icon narrows back.' },
      search: { transition: 'Update a value or state', spatial: 'spatial.fast', note: 'Search grows to the left, right edge fixed, so the pills and the primary never move. Escape, or an empty blur, shrinks it back the same way; fast stays fast on exit.' },
      tag: { transition: 'Add or remove an item', spatial: 'spatial.fast', appearance: 'appearance.fast', note: 'A tag being added or removed is Add or remove.' },
      results: { transition: 'Swap content in place', appearance: 'appearance.fast', note: 'The results swap in place, a clean fade, once per Apply. Typing in Search filters the list the same way.' },
      'results-load': { transition: 'Load content', appearance: 'appearance.fast', note: 'When the fetch is slow, the results are Load.' },
    },
  },
  {
    name: 'Common actions',
    tier: 'pattern',
    events: {
      selection: { transition: 'Update a value or state', appearance: 'appearance.fast', note: 'Ticking a row turns the table\'s head row into the bulk bar: the labels cross-fade, same row, same height, nothing slides. The selected rows take the selected fill and the count fades to each new value. Clearing the rows, or the select-all checkbox, reverses it. The view bar above never moves.' },
      confirm: { transition: 'Open and close an overlay', appearance: 'appearance.fast', note: 'A destructive action opens a Modal. Confirm fades it and carries on: the row\'s status changes color, and a Flag confirms.', sound: { token: 'done.sent', when: 'only a call-off or lead request sent; other confirms stay silent' } },
      cancel: { transition: 'Open and close an overlay', spatial: 'spatial.fast', appearance: 'appearance.fast', note: 'Cancel reverses the Modal\'s entrance one speed faster.' },
      undo: { transition: 'Add or remove an item', spatial: 'spatial.fast', appearance: 'appearance.fast', note: 'Keep and Undo sit beside the change, tinted, until the person moves on. Undo reverses the Add or remove that made the change.' },
    },
  },
  {
    name: 'Forms',
    tier: 'pattern',
    events: {
      focus: { transition: 'Update a value or state', appearance: 'appearance.fast', note: 'Border color on appearance.fast. The focus ring never animates.' },
      error: { transition: 'Call attention', spatial: 'spatial.fast', appearance: 'appearance.fast', note: 'An error on leaving a field makes room on spatial.fast, then fades in; it fades and the room closes once the field is fixed.' },
      blocked: { transition: 'Update a value or state', spatial: 'spatial.fast', appearance: 'appearance.fast', note: 'A blocked submit marks each missing field and moves focus to the first; each message makes room, then fades in. Nothing moves sideways, and the Modal or field stays where it is.' },
      failed: { transition: 'Call attention', spatial: 'spatial.fast', appearance: 'appearance.fast', note: 'When the system failed, a message makes room at the top of the Modal or form, then fades in. The Modal stays still: the person did nothing wrong. A page-level error is a one-line summary that makes room at the top; focus goes to the first error.', sound: { token: 'error', when: 'the person\'s own submit was rejected (a danger SectionMessage)' } },
      steps: { transition: 'Step to the next or previous', appearance: 'appearance.fast', note: 'Step states change in place.' },
      saving: { transition: 'Update a value or state', appearance: 'appearance.fast', note: 'The button keeps its width: its label fades out, a Spinner fades in, and the done label follows in the same button.' },
      success: { transition: 'Update a value or state', appearance: 'appearance.fast', note: 'In the same button, the Spinner fades out and the done label fades in, at the same width. A Flag carries the confirmation.', sound: { token: 'commit', when: 'a sign-up is confirmed: one-time, recurring or fill-in' } },
    },
  },
  {
    name: 'Errors',
    tier: 'pattern',
    events: {
      appear: { transition: 'Call attention', appearance: 'appearance.fast', note: 'Once; the message carries the meaning.' },
      field: { transition: 'Add or remove an item', spatial: 'spatial.fast', appearance: 'appearance.fast', note: 'A field error makes room on spatial.fast, then fades in on appearance.fast; it reverses once fixed.' },
      blocked: { transition: 'Update a value or state', spatial: 'spatial.fast', appearance: 'appearance.fast', note: 'A blocked submit marks each field and moves focus to the first; each message makes room, then fades in. Nothing moves sideways.' },
    },
  },
  {
    name: 'Disabled',
    tier: 'pattern',
    events: {
      change: { transition: 'Update a value or state', appearance: 'appearance.fast', note: 'No motion; the state is color.' },
    },
  },
  {
    name: 'Read-only',
    tier: 'pattern',
    events: {
      change: { transition: 'Update a value or state', appearance: 'appearance.fast', note: 'No motion; the state is color.' },
    },
  },
  {
    name: 'Empty',
    tier: 'pattern',
    events: {
      appear: { transition: 'Go to another area', appearance: 'appearance.default', note: 'Arrives with its page or section in the page\'s entrance; never animates on its own.' },
      filled: { transition: 'Swap content in place', appearance: 'appearance.fast', note: 'The first item swaps the empty state for the list in place.' },
    },
  },
  {
    name: 'Loading',
    tier: 'pattern',
    events: {
      load: { transition: 'Load content', spatial: 'linear', appearance: 'appearance.fast', note: 'The Skeleton shimmers on linear in the real shape; the content fades in over it in load order. The shimmer stops in Reduced mode.' },
      action: { transition: 'Update a value or state', appearance: 'appearance.fast', note: 'A button action keeps the button\'s width: its label fades out and a Spinner fades in.' },
    },
  },
  {
    name: 'Overflow',
    tier: 'pattern',
    events: {
      'fold-open': { transition: 'Open and close an overlay', appearance: 'appearance.fast', note: 'The +n menu is a Popup: it fades in place on appearance.fast.' },
      'fold-close': { transition: 'Open and close an overlay', appearance: 'appearance.fast', note: 'The +n menu fades out on appearance.fast.' },
      truncate: { transition: 'Update a value or state', appearance: 'appearance.fast', note: 'A clipped value\'s Tooltip opens on hover and focus; nothing about the clip itself animates.' },
    },
  },
  {
    name: 'AI suggests, you decide',
    tier: 'pattern',
    events: {
      decide: { transition: 'Update a value or state', appearance: 'appearance.fast', note: 'A decision fades its note in beside the source on appearance.fast; the source never moves.' },
    },
  },
  {
    name: 'Indicators',
    tier: 'pattern',
    events: {
      status: { transition: 'Update a value or state', appearance: 'appearance.default', note: 'A status that changes fades to its new word and fill on appearance.default; nothing bounces.' },
      'count-first': { transition: 'Update a value or state', spatial: 'spatial.fast', appearance: 'appearance.fast', note: 'A count rolls once on first view, downward, and then fades to later values on appearance.fast.' },
      progress: { transition: 'Update a value or state', spatial: 'linear', note: 'Progress fills on linear with the work, never ahead. Nothing bounces.' },
    },
  },
  {
    name: 'Notifications',
    tier: 'pattern',
    events: {
      'flag-enter': { transition: 'Open and close an overlay', spatial: 'spatial.default', appearance: 'appearance.default', note: 'A Flag enters from the top right.' },
      'flag-timeout': { transition: 'Open and close an overlay', spatial: 'spatial.exit', note: 'A Flag that times out exits the way it came.' },
      'flag-dismiss': { transition: 'Open and close an overlay', appearance: 'appearance.fast', note: 'A Flag closed by hand does a quick fade in place.' },
      stack: { transition: 'Add or remove an item', spatial: 'spatial.default', note: 'The stack closes up when a Flag leaves.' },
      message: { transition: 'Add or remove an item', spatial: 'spatial.fast', appearance: 'appearance.fast', note: 'A SectionMessage makes room on spatial.fast, then fades in; it reverses on exit.' },
      banner: { transition: 'Add or remove an item', spatial: 'spatial.default', appearance: 'appearance.fast', note: 'A Banner pushes the page down on spatial.default, then fades in.' },
    },
  },
  {
    name: 'Navigation',
    tier: 'pattern',
    events: {
      area: { transition: 'Go to another area', spatial: 'spatial.fast', appearance: 'appearance.default', note: 'The Sidebar highlight glides on spatial.fast; the page fades through on appearance.default.' },
      'open-item': { transition: 'Add or remove an item', spatial: 'spatial.fast', appearance: 'appearance.fast', note: 'Opening a record adds an open item to the Sidebar; closing one removes it. Picking one is Go to another area.' },
      view: { transition: 'Switch views', spatial: 'spatial.fast', appearance: 'appearance.fast', note: 'Page tabs: the indicator glides and both bodies slide together toward the chosen tab. Pill views: the fill glides and the content swaps in place.' },
      swap: { transition: 'Swap content in place', appearance: 'appearance.fast', note: 'Filters swap the content in place.' },
      drill: { transition: 'Drill into and climb back out', spatial: 'spatial.default', note: 'Drilling into a record moves on spatial.default.' },
      climb: { transition: 'Drill into and climb back out', spatial: 'spatial.fast', note: 'Climbing out moves on spatial.fast. The Breadcrumb never animates on its own.' },
    },
  },
  {
    name: 'Search',
    tier: 'pattern',
    events: {
      grow: { transition: 'Swap content in place', spatial: 'spatial.fast', note: 'The Search icon grows into a field to the left on spatial.fast, its right edge fixed.' },
      narrow: { transition: 'Swap content in place', appearance: 'appearance.fast', note: 'Typing swaps the rows in place as they narrow.' },
      shrink: { transition: 'Swap content in place', spatial: 'spatial.fast', note: 'Escape, or an empty blur, shrinks the field back to the icon on spatial.fast.' },
      panel: { transition: 'Open and close an overlay', appearance: 'appearance.fast', note: 'A focused search opens its panel the way a Popup opens: it fades in place under the field, and closing is the same fade.' },
    },
  },
  {
    name: 'CommandMenu',
    tier: 'component',
    events: {
      enter: { transition: 'Open and close an overlay', spatial: 'spatial.default', appearance: 'appearance.default', note: 'Opens as a Modal does: scales from 96% and fades in while the Blanket dims.' },
      exit: { transition: 'Open and close an overlay', spatial: 'spatial.exit', appearance: 'appearance.fast', note: 'Leaves as a Modal does, at 98%, fading. Results change with no motion as someone types.' },
    },
  },
  {
    name: 'Popup',
    tier: 'component',
    events: {
      enter: {
        transition: 'Open and close an overlay',
        appearance: 'appearance.fast',
        note: 'Fades in place on appearance.fast, with no clip, scale or travel. From the keyboard it opens with no animation. In-app Reduced mode shows it with no animation; the system reduced-motion setting keeps the fade.',
      },
      exit: {
        transition: 'Open and close an overlay',
        appearance: 'appearance.fast',
        note: 'Fades in place on appearance.fast, the same as the enter. In-app Reduced mode shows it with no animation; the system reduced-motion setting keeps the fade.',
      },
    },
  },
  {
    name: 'Button',
    tier: 'component',
    events: {
      change: { transition: 'Update a value or state', appearance: 'appearance.fast', note: 'Hover and press change color, 90% by about 110 ms.' },
    },
  },
  {
    name: 'IconButton',
    tier: 'component',
    events: {
      change: { transition: 'Update a value or state', appearance: 'appearance.fast', note: 'Hover and press change color, 90% by about 110 ms.' },
    },
  },
  {
    name: 'LinkButton',
    tier: 'component',
    events: {
      change: { transition: 'Update a value or state', appearance: 'appearance.fast', note: 'Hover and press change color, 90% by about 110 ms.' },
    },
  },
  {
    name: 'LinkIconButton',
    tier: 'component',
    events: {
      change: { transition: 'Update a value or state', appearance: 'appearance.fast', note: 'Hover and press change color, 90% by about 110 ms.' },
    },
  },
  {
    name: 'CloseButton',
    tier: 'component',
    events: {
      change: { transition: 'Update a value or state', appearance: 'appearance.fast', note: 'Hover and press change color, 90% by about 110 ms.' },
    },
  },
  {
    name: 'Toggle',
    tier: 'component',
    events: {
      change: { transition: 'Update a value or state', appearance: 'appearance.fast', note: 'As Button; pressing swaps to the selected fill on the same fade.' },
    },
  },
  {
    name: 'ToggleGroup',
    tier: 'component',
    events: {
      change: { transition: 'Update a value or state', appearance: 'appearance.fast', note: 'Each Toggle fades to its own fill; nothing moves between them.' },
    },
  },
  {
    name: 'SplitButton',
    tier: 'component',
    events: {
      change: { transition: 'Update a value or state', appearance: 'appearance.fast', note: 'As Button; its menu is a Popup.' },
      enter: { transition: 'Open and close an overlay', appearance: 'appearance.fast', note: 'The menu fades in place.' },
      exit: { transition: 'Open and close an overlay', appearance: 'appearance.fast', note: 'The menu fades in place, the same as the enter.' },
    },
  },
  {
    name: 'Checkbox',
    tier: 'component',
    events: {
      change: { transition: 'Update a value or state', appearance: 'appearance.fast', note: 'Mark and fill change color.' },
      goal: { transition: 'Update a value or state', appearance: 'appearance.fast', note: 'A session goal set or checked off together: the mark and fill change color, like any change.', sound: { token: 'goal', when: 'only the session goal check-in done together, shared with the student; other checkboxes stay silent' } },
    },
  },
  {
    name: 'CheckboxGroup',
    tier: 'component',
    events: {
      change: { transition: 'Update a value or state', appearance: 'appearance.fast', note: 'Mark and fill change color.' },
    },
  },
  {
    name: 'SettingRow',
    tier: 'component',
    events: {
      change: { transition: 'Update a value or state', appearance: 'appearance.fast', note: 'Row state and inline control transitions.' },
    },
  },
  {
    name: 'Radio',
    tier: 'component',
    events: {
      change: { transition: 'Update a value or state', appearance: 'appearance.fast', note: 'Mark and fill change color.' },
    },
  },
  {
    name: 'RadioGroup',
    tier: 'component',
    events: {
      change: { transition: 'Update a value or state', appearance: 'appearance.fast', note: 'Mark and fill change color.' },
    },
  },
  {
    name: 'CellGrid',
    tier: 'component',
    events: {
      change: { transition: 'Update a value or state', appearance: 'appearance.fast', note: 'The selected fill and the focus ring do not ease as the range grows.' },
    },
  },
  {
    name: 'ChoiceGrid',
    tier: 'component',
    events: {
      change: { transition: 'Update a value or state', appearance: 'appearance.fast', note: 'Mark and fill change color.' },
    },
  },
  {
    name: 'Switch',
    tier: 'component',
    events: {
      change: { transition: 'Update a value or state', spatial: 'spatial.fast', appearance: 'appearance.fast', note: 'Color carries the feedback; the thumb follows.' },
    },
  },
  {
    name: 'TextField',
    tier: 'component',
    events: {
      change: { transition: 'Update a value or state', spatial: 'spatial.fast', appearance: 'appearance.fast', note: 'Border color changes on focus and error. An error message makes room, then fades in; it fades, then the room closes, once the field is fixed.' },
    },
  },
  {
    name: 'DateInput',
    tier: 'component',
    events: {
      change: { transition: 'Update a value or state', spatial: 'spatial.fast', appearance: 'appearance.fast', note: 'Border color changes on focus and error; the message makes room, then fades in.' },
    },
  },
  {
    name: 'TimeInput',
    tier: 'component',
    events: {
      change: { transition: 'Update a value or state', spatial: 'spatial.fast', appearance: 'appearance.fast', note: 'As DateInput.' },
    },
  },
  {
    name: 'Listbox',
    tier: 'component',
    events: {
      change: { transition: 'Update a value or state', spatial: 'spatial.fast', appearance: 'appearance.fast', note: 'Row fills change color; the message under the list makes room, then fades in.' },
    },
  },
  {
    name: 'ColorPicker',
    tier: 'component',
    events: {
      change: { transition: 'Update a value or state', spatial: 'spatial.fast', appearance: 'appearance.fast', note: 'The field border changes color on hover, focus and error. An error message makes room, then fades in; it fades, then the room closes, once the color is fixed. The popup fades as every Popup does. The dots follow the pointer and the keys at once, with no easing.' },
    },
  },
  {
    name: 'OneTimeCode',
    tier: 'component',
    events: {
      change: { transition: 'Update a value or state', spatial: 'spatial.fast', appearance: 'appearance.fast', note: 'Border and fill change color on hover, error and checking. An error message makes room, then fades in; it fades, then the room closes, once the code is fixed. The digits and the caret do not move.' },
    },
  },
  {
    name: 'TriggerMenu',
    tier: 'component',
    events: {
      enter: { transition: 'Open and close an overlay', spatial: 'spatial.fast', appearance: 'appearance.fast', note: 'The list opens and closes as PromptInput\'s does.' },
    },
  },
  {
    name: 'Field',
    tier: 'component',
    events: {
      change: { transition: 'Update a value or state', spatial: 'spatial.fast', appearance: 'appearance.fast', note: 'The caption moves as every PLUS field caption does: an error makes room, then fades in.' },
    },
  },
  {
    name: 'TextArea',
    tier: 'component',
    events: {
      change: { transition: 'Update a value or state', spatial: 'spatial.fast', appearance: 'appearance.fast', note: 'Border color changes on focus and error. An error message makes room, then fades in; it fades, then the room closes, once the field is fixed.' },
    },
  },
  {
    name: 'Range',
    tier: 'component',
    events: {
      change: { transition: 'Update a value or state', spatial: 'spatial.fast', appearance: 'linear', note: "The thumb follows the pointer; on release it settles on a spring that starts from the hand's speed." },
    },
  },
  {
    name: 'Link',
    tier: 'component',
    events: {
      change: { transition: 'Update a value or state', appearance: 'appearance.fast', note: 'Color only, on the fast fade.' },
    },
  },
  {
    name: 'Rating',
    tier: 'component',
    events: {
      change: { transition: 'Update a value or state', appearance: 'appearance.fast', note: 'Stars fill with the brand selected color, staggered 20 ms.' },
    },
  },
  {
    name: 'Tabs',
    tier: 'component',
    events: {
      change: { transition: 'Switch views', spatial: 'spatial.fast', note: 'The indicator glides; both tab bodies slide together toward the chosen tab, no fade. Pill views: the fill glides and the content swaps in place.' },
      enter: { transition: 'Open and close an overlay', appearance: 'appearance.fast', note: 'Narrow pill views: the selected pill opens the menu of every view, which fades in place with no clip or travel, as DropdownMenu does. From the keyboard it opens with no animation.' },
      exit: { transition: 'Open and close an overlay', appearance: 'appearance.fast', note: 'Picking a view, Escape or an outside click closes the menu on the same fade; the pill takes the new view\'s name at once.' },
      scroll: { transition: 'Scroll to a spot on the page', spatial: 'spatial.fast', note: 'Narrow page tabs: when the selection moves, the strip scrolls the selected tab wholly into view, clear of the end fade, on the indicator\'s clock. On first draw it is placed at once; under reduced motion it jumps.' },
    },
  },
  {
    name: 'SelectionGrid',
    tier: 'component',
    events: {
      change: { transition: 'Update a value or state', appearance: 'appearance.fast', note: 'The hover and selected fills change on hover and press. The box follows the pointer at once.' },
    },
  },
  {
    name: 'SegmentedControl',
    tier: 'component',
    events: {
      change: { transition: 'Switch views', spatial: 'spatial.fast', note: 'The raised indicator glides to the chosen segment. Under reduced motion it jumps there and fades in.' },
    },
  },
  {
    name: 'SearchField',
    tier: 'component',
    events: {
      enter: { transition: 'Update a value or state', spatial: 'spatial.fast', note: 'A collapsed search grows from its icon into the field, end edge fixed, so it opens to the left; focus moves in. The focused mode\'s panel is a Popup and takes the Popup row\'s open and close.' },
      exit: { transition: 'Update a value or state', appearance: 'appearance.fast', note: 'Left empty, the field narrows back into the icon and fades; Esc twice does the same.' },
    },
  },
  {
    name: 'FilterButton',
    tier: 'component',
    events: {
      change: { transition: 'Update a value or state', spatial: 'spatial.fast', appearance: 'appearance.fast', note: 'The count hugs the label: the button widens, the number fades in.' },
    },
  },
  {
    name: 'DropdownMenu',
    tier: 'component',
    events: {
      enter: { transition: 'Open and close an overlay', appearance: 'appearance.fast', note: 'Fades in place on appearance.fast, with no clip or travel. From the keyboard it opens with no animation.' },
      exit: { transition: 'Open and close an overlay', appearance: 'appearance.fast', note: 'Fades in place on appearance.fast, the same as the enter.' },
    },
  },
  {
    name: 'SplitView',
    tier: 'component',
    events: {
      change: { transition: 'Update a value or state', appearance: 'appearance.fast', note: 'Panes follow the pointer and the keys with no motion of their own.' },
    },
  },
  {
    name: 'Toolbar',
    tier: 'component',
    events: {
      change: { transition: 'Update a value or state', appearance: 'appearance.fast', note: 'Its buttons change color on hover and press; focus moves between them with no motion.' },
    },
  },
  {
    name: 'Preferences',
    tier: 'component',
    events: {
      change: { transition: 'Update a value or state', appearance: 'appearance.fast', note: 'Draws nothing of its own; what reads the attribute changes at once.' },
    },
  },
  {
    name: 'Select',
    tier: 'component',
    events: {
      enter: { transition: 'Open and close an overlay', appearance: 'appearance.fast', note: 'Fades in place on appearance.fast, with no clip or travel. From the keyboard it opens with no animation.' },
      exit: { transition: 'Open and close an overlay', appearance: 'appearance.fast', note: 'Fades in place on appearance.fast, the same as the enter; stays mounted until the exit completes.' },
    },
  },
  {
    name: 'FilterMenu',
    tier: 'component',
    events: {
      enter: { transition: 'Open and close an overlay', appearance: 'appearance.fast', note: 'Fades in place on appearance.fast, with no clip or travel. From the keyboard it opens with no animation.' },
      exit: { transition: 'Open and close an overlay', appearance: 'appearance.fast', note: 'Fades in place on appearance.fast, the same as the enter.' },
    },
  },
  {
    name: 'PopupSelect',
    tier: 'component',
    events: {
      enter: { transition: 'Open and close an overlay', appearance: 'appearance.fast', note: 'Fades in place on appearance.fast, with no clip or travel. From the keyboard it opens with no animation.' },
      exit: { transition: 'Open and close an overlay', appearance: 'appearance.fast', note: 'Fades in place on appearance.fast, the same as the enter.' },
    },
  },
  {
    name: 'Tooltip',
    tier: 'component',
    events: {
      enter: { transition: 'Open and close an overlay', appearance: 'appearance.fast', note: 'Fade only, after 250 ms. A second Tooltip soon after shows at once.' },
      exit: { transition: 'Open and close an overlay', appearance: 'appearance.fast', note: 'Fades 100 ms after the pointer leaves.' },
    },
  },
  {
    name: 'SwipeList',
    tier: 'component',
    events: {
      change: { transition: 'Update a value or state', appearance: 'appearance.fast', note: 'A row follows the pointer at once, then settles with a short slide when let go.' },
    },
  },
  {
    name: 'Sidebar',
    tier: 'component',
    events: {
      enter: { transition: 'Dock and undock a panel', spatial: 'spatial.default', note: 'Slides in from its edge while the Page narrows on the same clock; the Page toggle fades out.' },
      exit: { transition: 'Dock and undock a panel', spatial: 'spatial.fast', note: 'Slides out to its edge and leaves nothing behind; the Page widens and its toggle fades in.' },
      swap: { transition: 'Swap content in place', spatial: 'spatial.fast', appearance: 'appearance.fast', note: 'The Sidebar container stays still and only its content swaps between the main and the inner sidebar. The old content leaves at once; the new enters as one block, no stagger, sliding 12 from the end going in and from the start going back, fading in, with no overshoot. The page does not animate. Reduced motion keeps only the fade.' },
    },
  },
  {
    name: 'NavigationMenu',
    tier: 'component',
    events: {
      enter: { transition: 'Open and close an overlay', appearance: 'appearance.fast', note: 'A panel fades in place under its group, like a Popup. From the keyboard it opens with no animation.' },
      exit: { transition: 'Open and close an overlay', appearance: 'appearance.fast', note: 'Fades in place, the same as the enter.' },
      change: { transition: 'Swap content in place', appearance: 'appearance.fast', note: 'Moving to another group moves the panel at once and fades its links in. In the small menu, groups open and close with no animation.' },
    },
  },
  {
    name: 'Breadcrumb',
    tier: 'component',
    events: {
      enter: { transition: 'Drill into and climb back out', spatial: 'spatial.fast', note: 'Arrives with its page, one level longer; its row opens from its seam once, at Drill depth 1.' },
      exit: { transition: 'Drill into and climb back out', appearance: 'appearance.fast', note: 'Leaves with its page.' },
    },
  },
  {
    name: 'PageHeader',
    tier: 'component',
    events: {
      change: { transition: 'Scroll to a spot on the page', appearance: 'linear', note: 'The small title fades over 24 px of scroll; actions and tabs travel up and pin. It follows the scroll one to one.' },
    },
  },
  {
    name: 'Flag',
    tier: 'component',
    events: {
      enter: { transition: 'Open and close an overlay', spatial: 'spatial.default', appearance: 'appearance.default', note: 'Slides in from the top-right corner.', sound: { token: 'notify', at: 'land', when: 'outside a session; any appearance but error, which plays Error (the failed event); Flags that arrive together play once' } },
      exit: { transition: 'Open and close an overlay', spatial: 'spatial.exit', note: 'Timed out: leaves the way it came, toward the top-right corner, on spatial.exit aimed 3.8× past the edge; the stack then closes up.' },
      dismiss: { transition: 'Open and close an overlay', appearance: 'appearance.fast', note: 'Closed by hand: a quick fade in place.' },
      change: { transition: 'Add or remove an item', spatial: 'spatial.default', note: 'The stack closes up when one leaves.' },
      milestone: { transition: 'Open and close an overlay', spatial: 'spatial.fast', note: 'Finishing a reflection: inside an Expressive container, slides in from the top-right corner with one overshoot; leaves by the exit rules.', sound: { token: 'done.step', when: 'a reflection is complete' } },
      prompt: { transition: 'Open and close an overlay', spatial: 'spatial.default', appearance: 'appearance.default', note: 'A Flag that asks for action now enters like any Flag.', sound: { token: 'prompt', when: 'session link ready, a lead with an empty tutor, wrap-up, few students at 10 min; an app passes sound="prompt"; plays when the tab is hidden' } },
      failed: { transition: 'Open and close an overlay', spatial: 'spatial.default', appearance: 'appearance.default', note: 'A danger Flag for a failed background job enters like any Flag and stays until closed.', sound: { token: 'error', when: 'an error Flag, the default for that appearance: a background job the person started failed' } },
    },
  },
  {
    name: 'SectionMessage',
    tier: 'component',
    events: {
      enter: { transition: 'Add or remove an item', spatial: 'spatial.fast', appearance: 'appearance.fast', note: 'Makes room, then fades in.' },
      exit: { transition: 'Add or remove an item', spatial: 'spatial.fast', appearance: 'appearance.fast', note: 'Fades, then the room closes.' },
    },
  },
  {
    name: 'InlineMessage',
    tier: 'component',
    events: {
      enter: { transition: 'Open and close an overlay', appearance: 'appearance.fast', note: 'Opens as a Popup: a fade in place.' },
      exit: { transition: 'Open and close an overlay', appearance: 'appearance.fast', note: 'Fades.' },
    },
  },
  {
    name: 'Banner',
    tier: 'component',
    events: {
      enter: { transition: 'Add or remove an item', spatial: 'spatial.default', appearance: 'appearance.default', note: 'Pushes the page down, then fades in.' },
      exit: { transition: 'Add or remove an item', spatial: 'spatial.fast', appearance: 'appearance.fast', note: 'Fades, then the page closes the gap.' },
    },
  },
  {
    name: 'Spotlight',
    tier: 'component',
    events: {
      enter: { transition: 'Open and close an overlay', spatial: 'spatial.default', appearance: 'appearance.fast', note: 'Each coachmark step is Step.' },
      exit: { transition: 'Open and close an overlay', appearance: 'appearance.fast', note: 'Fades.' },
    },
  },
  {
    name: 'Accordion',
    tier: 'component',
    events: {
      change: { transition: 'Expand and collapse', spatial: 'spatial.fast', note: 'Height and chevron move together, opening down from the header and collapsing back into it. A section uses spatial.default; closing is one speed faster.' },
    },
  },
  {
    name: 'AiChat',
    tier: 'component',
    events: {
      enter: { transition: 'Open and close an overlay', appearance: 'appearance.fast', note: 'Opens as a Popup: a fade in place.' },
      exit: { transition: 'Open and close an overlay', appearance: 'appearance.fast', note: 'Fades.' },
      'to-newest': { transition: 'Update a value or state', appearance: 'appearance.fast', note: 'The arrow back to the newest message fades in place as the person scrolls up, and fades out at the end.' },
      'docked-enter': { transition: 'Dock and undock a panel', spatial: 'spatial.slow', appearance: 'appearance.fast', note: 'As a Frame panel (`panelKind="ai"`), the AI panel slides in from its edge while the page makes room; its content fades in once the page is about 90% done. A docked panel never has a Blanket.' },
      'docked-exit': { transition: 'Dock and undock a panel', spatial: 'spatial.default', note: 'Reverses and stays at the edge.' },
    },
  },
  {
    name: 'Calendar',
    tier: 'component',
    events: {
      enter: { transition: 'Open and close an overlay', appearance: 'appearance.fast', note: 'Opens as a Popup: a fade in place.' },
      exit: { transition: 'Open and close an overlay', appearance: 'appearance.fast', note: 'Fades.' },
      change: { transition: 'Step to the next or previous', spatial: 'spatial.default', note: 'A month change slides the grid flat.' },
    },
  },
  {
    name: 'DatePicker',
    tier: 'component',
    events: {
      enter: { transition: 'Open and close an overlay', appearance: 'appearance.fast', note: 'Opens as a Popup: a fade in place.' },
      exit: { transition: 'Open and close an overlay', appearance: 'appearance.fast', note: 'Fades.' },
      change: { transition: 'Step to the next or previous', spatial: 'spatial.default', note: 'A month change slides the grid flat.' },
    },
  },
  {
    name: 'DateTimePicker',
    tier: 'component',
    events: {
      enter: { transition: 'Open and close an overlay', appearance: 'appearance.fast', note: 'Opens as a Popup: a fade in place.' },
      exit: { transition: 'Open and close an overlay', appearance: 'appearance.fast', note: 'Fades.' },
      change: { transition: 'Step to the next or previous', spatial: 'spatial.default', note: 'A month change slides the grid flat.' },
    },
  },
  {
    name: 'TimePicker',
    tier: 'component',
    events: {
      enter: { transition: 'Open and close an overlay', appearance: 'appearance.fast', note: 'Opens as a Popup: a fade in place.' },
      exit: { transition: 'Open and close an overlay', appearance: 'appearance.fast', note: 'Fades.' },
    },
  },
  {
    name: 'Cascader',
    tier: 'component',
    events: {
      enter: { transition: 'Open and close an overlay', appearance: 'appearance.fast', note: 'Opens as a Popup: a fade in place.' },
      exit: { transition: 'Open and close an overlay', appearance: 'appearance.fast', note: 'Fades.' },
      change: { transition: 'Expand and collapse', spatial: 'spatial.fast', note: 'Columns and branches expand.' },
    },
  },
  {
    name: 'TreeSelect',
    tier: 'component',
    events: {
      enter: { transition: 'Open and close an overlay', appearance: 'appearance.fast', note: 'Opens as a Popup: a fade in place.' },
      exit: { transition: 'Open and close an overlay', appearance: 'appearance.fast', note: 'Fades in place on appearance.fast, the same as the enter; stays mounted until the exit completes.' },
      change: { transition: 'Expand and collapse', spatial: 'spatial.fast', note: 'Columns and branches expand.' },
    },
  },
  {
    name: 'InlineEdit',
    tier: 'component',
    events: {
      change: { transition: 'Swap content in place', appearance: 'appearance.fast', note: 'Read and edit states swap in place.' },
      rejected: { transition: 'Update a value or state', spatial: 'spatial.fast', appearance: 'appearance.fast', note: 'A refused save keeps the field open; its message makes room under it, then fades in. Nothing moves sideways.' },
    },
  },
  {
    name: 'InlineEditableTextfield',
    tier: 'component',
    events: {
      change: { transition: 'Swap content in place', appearance: 'appearance.fast', note: 'Read and edit states swap in place.' },
      rejected: { transition: 'Update a value or state', spatial: 'spatial.fast', appearance: 'appearance.fast', note: 'A refused save keeps the field open; its message makes room under it, then fades in. Nothing moves sideways.' },
    },
  },
  {
    name: 'Pagination',
    tier: 'component',
    events: {
      change: { transition: 'Update a value or state', appearance: 'appearance.fast', note: 'Page segments change fill and ink in place; the paged body uses Step.' },
    },
  },
  {
    name: 'DynamicTable',
    tier: 'component',
    events: {
      change: { transition: 'Add or remove an item', spatial: 'spatial.fast', appearance: 'appearance.fast', note: 'Rows are added, removed and reordered; sort is Reorder, a filter is Swap content. Ticking rows cross-fades the head row into the bulk bar, same height, nothing slides.' },
      roster: { transition: 'Add or remove an item', spatial: 'spatial.fast', appearance: 'appearance.fast', note: 'A student joins or leaves the session roster: the row is added or removed.', sound: { token: 'roster', when: 'in a session; changes within 2 s play once' } },
    },
  },
  {
    name: 'Tree',
    tier: 'component',
    events: {
      expand: { transition: 'Expand and collapse', spatial: 'spatial.fast', appearance: 'appearance.fast', note: 'Rows open and close under their parent by spring height, as do the loading and failed rows. Reduced motion holds the final size and fades.' },
    },
  },
  {
    name: 'WheelPicker',
    tier: 'component',
    events: {
      change: { transition: 'Update a value or state', appearance: 'appearance.fast', note: 'The browser scrolls and snaps the list.' },
    },
  },
  {
    name: 'Waterfall',
    tier: 'component',
    events: {
      expand: { transition: 'Expand and collapse', spatial: 'spatial.fast', appearance: 'appearance.fast', note: 'Rows open and close under their group by spring height. Bars move to new times at once. Reduced motion holds the final size and fades.' },
    },
  },
  {
    name: 'TimeTracks',
    tier: 'component',
    events: {
      change: { transition: 'Update a value or state', appearance: 'appearance.fast', note: 'The selected border and the lifted shadow fade. A block follows the pointer and the keys at once, with no easing.' },
    },
  },
  {
    name: 'SortableTree',
    tier: 'component',
    events: {
      change: { transition: 'Update a value or state', appearance: 'appearance.fast', note: 'The hover fill and the lifted shadow fade. Rows move at once as the held item passes them.' },
    },
  },
  {
    name: 'TreeTable',
    tier: 'component',
    events: {
      expand: { transition: 'Expand and collapse', spatial: 'spatial.fast', appearance: 'appearance.fast', note: 'Tree rows reveal from their parent by spring height; collapse completes before removal. Reduced motion holds the final size and fades.' },
    },
  },
  {
    name: 'TagInput',
    tier: 'component',
    events: {
      change: { transition: 'Add or remove an item', spatial: 'spatial.fast', appearance: 'appearance.fast', note: 'A tag is added or removed.' },
    },
  },
  {
    name: 'FileUpload',
    tier: 'component',
    events: {
      change: { transition: 'Update a value or state', appearance: 'appearance.fast', note: 'The drag-over highlight.' },
      progress: { transition: 'Load content', appearance: 'linear', note: 'Progress fills with the work.' },
    },
  },
  {
    name: 'FileItem',
    tier: 'component',
    events: {
      change: { transition: 'Update a value or state', appearance: 'appearance.fast', note: 'Row state and action hover transitions.' },
      progress: { transition: 'Load content', appearance: 'linear', note: 'The uploading ProgressRing fills clockwise with the upload.' },
    },
  },
  {
    name: 'NotificationItem',
    tier: 'component',
    events: {
      change: { transition: 'Update a value or state', appearance: 'appearance.fast', note: 'Row fill and Mark as read fade on hover, press and read state changes.' },
    },
  },
  {
    name: 'ImageCropper',
    tier: 'component',
    events: {
      change: { transition: 'Update a value or state', appearance: 'appearance.fast', note: 'Lines in thirds fade in while someone drags and fade out after. The picture, the box and its handles follow the pointer and the keys at once, with no easing.' },
    },
  },
  {
    name: 'Carousel',
    tier: 'component',
    events: {
      change: { transition: 'Step to the next or previous', spatial: 'spatial.default', note: 'Autoplay has a visible pause. Neighbors turn toward the active slide; the row follows a drag and settles on ui-sdk\'s spring.' },
      enter: { transition: 'Update a value or state', appearance: 'appearance.default', note: 'The caption fades in place with no vertical travel.' },
      exit: { transition: 'Update a value or state', appearance: 'appearance.fast', note: 'The caption fades out in place before the next words swap in.' },
    },
  },
  {
    name: 'ChangeTag',
    tier: 'component',
    events: {
      change: { transition: 'Update a value or state', appearance: 'appearance.default', note: 'A new value fades in place while the tag\'s fill and ink move on the same easing; the first render does not animate.' },
    },
  },
  {
    name: 'PromptStarters',
    tier: 'component',
    events: {
      enter: { transition: 'Swap content in place', appearance: 'appearance.fast', note: 'Fade in place, staggered; picking one fills the composer.' },
    },
  },
  {
    name: 'Suggestion',
    tier: 'component',
    events: {
      enter: { transition: 'Swap content in place', appearance: 'appearance.fast', note: 'Fades in place.' },
      exit: { transition: 'Add or remove an item', spatial: 'spatial.fast', appearance: 'appearance.fast', note: 'Accepting folds it away; dismissing fades.' },
    },
  },
  {
    name: 'AiMessage',
    tier: 'component',
    events: {
      change: { transition: 'Load content', appearance: 'appearance.fast', note: 'Sources fade in place 20 ms apart, each tied to real work; the answer streams in chunks with no fade.' },
      ready: { transition: 'Load content', appearance: 'appearance.fast', note: 'Feedback fades in over its Spinner.', sound: { token: 'ai.ready', when: 'the feedback took over 1 s, so a Spinner showed' } },
      strong: { transition: 'Load content', appearance: 'appearance.fast', note: 'Strong feedback fades in over its Spinner.', sound: { token: 'ai.strong', when: 'the feedback took over 1 s, so a Spinner showed' } },
      refine: { transition: 'Load content', appearance: 'appearance.fast', note: 'Refine feedback fades in over its Spinner.', sound: { token: 'ai.refine', when: 'the feedback took over 1 s, so a Spinner showed' } },
    },
  },
  {
    name: 'PromptInput',
    tier: 'component',
    events: {
      change: { transition: 'Update a value or state', appearance: 'appearance.fast', note: 'Send becomes Stop at once while the AI writes.' },
    },
  },
  {
    name: 'AiSourceTrail',
    tier: 'component',
    events: {
      change: { transition: 'Load content', appearance: 'appearance.default', note: 'Each source\'s preview fades in, is swept and skimmed, then its line is marked; the rail fills as a source is finished.' },
    },
  },
  {
    name: 'AiNoteCleanup',
    tier: 'component',
    events: {
      change: { transition: 'Load content', appearance: 'linear', note: 'Light sweeps the field while the AI works; the review fades in place.' },
    },
  },
  {
    name: 'GenerativeBorder',
    tier: 'component',
    events: {
      change: { transition: 'Load content', appearance: 'linear', note: 'Its light travels while the AI drafts and stops when done.' },
      pulse: { transition: 'Load content', appearance: 'loop', note: 'A pulse uses the loop.' },
    },
  },
  {
    name: 'Skeleton',
    tier: 'component',
    events: {
      change: { transition: 'Load content', appearance: 'linear', note: 'Shimmer from top-left to bottom-right; content fades in over it.' },
    },
  },
  {
    name: 'Spinner',
    tier: 'component',
    events: {
      change: { transition: 'Load content', appearance: 'loop', note: 'Swings on the loop spring while work runs and stops the moment it stops. A static label in reduced motion.' },
    },
  },
  {
    name: 'ProgressBar',
    tier: 'component',
    events: {
      change: { transition: 'Load content', appearance: 'linear', note: 'Fills with the work, never ahead of it.' },
      success: { transition: 'Update a value or state', appearance: 'appearance.fast', note: 'The bar reaches its end and its fill changes to done.', sound: { token: 'done.step', when: 'a module or lesson is done' } },
    },
  },
  {
    name: 'ProgressRing',
    tier: 'component',
    events: {
      change: { transition: 'Load content', appearance: 'linear', note: 'Fills clockwise from twelve o\'clock with the work, never ahead of it.' },
    },
  },
  {
    name: 'ProgressTracker',
    tier: 'component',
    events: {
      change: { transition: 'Update a value or state', appearance: 'appearance.fast', note: 'Step states change in place: the step left becomes visited, the next current.' },
      success: { transition: 'Update a value or state', appearance: 'appearance.fast', note: 'The last step changes to done in place.', sound: { token: 'done.step', when: 'a module or lesson is done' } },
    },
  },
  {
    name: 'ProgressIndicator',
    tier: 'component',
    events: {
      change: { transition: 'Update a value or state', appearance: 'appearance.fast', note: 'Step states change in place: the step left becomes visited, the next current.' },
    },
  },
];
