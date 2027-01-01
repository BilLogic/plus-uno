---
embodiment: all
disclosure: reference
summary: Design-system vocabulary — load for component, pattern, token, motion and sound terms
---

# Design-system glossary

## Language

### Design system: structure

**Pattern**:
Code-free guidance for a situation, shown on annotated **Container**s used as they are or tweaked: when to use a choice, which choice fits, and the words. A pattern holds a rule that applies across two or more containers and has no anatomy and no code. A **Component** is one piece with props; a **Container** arranges components; a pattern guides.
_Avoid_: "layout component", "practice"

**Component category**:
The group a component is filed under in Storybook and in `design-system/src/components/<category>/`, picked by the part's main job: Containers (hold and arrange other components in named areas, with rules about what goes inside), Buttons (a pressable control that runs an action, or takes people somewhere, styled as a button), Forms and inputs (let a person enter, choose or change a value), Images and icons (show a picture that stands for a person, thing or idea), Tags (name or classify a thing in a short tag beside it), Progress and loading (show how far something has got, or that it's still working), Messaging (tells a person something: an update, a warning, or a hint), Navigation (move a person to another place, view or step), Text and data display (present text, records or data for reading) and Utilities (help other parts look or read right, with no content job of their own). A part that changes stored data is an input; one that only reorders or reveals is display. The list's source is `storybook.taxonomy.json` `categoryJobs` (ADR-056). AI components stay under AI UI and charts under Data visualizations.
_Avoid_: "Labels", "Layout and structure", "Overlays and layering", "Status indicators" and "Loading" as categories (retired)

**Container**:
A component whose main job is holding and arranging other components, with rules about what goes inside: **Frame**, **Page**, **Section**, **Card**, **Modal**, **Panel** and **Popup**. The check: a container draws its own box (background, padding, rounded corners or shadow) and takes different kinds of things inside it; a group of one kind of part (Button group, Tag group, Checkbox group) stays with that part. Its main props are areas for other components (`children`, `header`, `footer`, `actions`), not items, rows or a label, so **Table** (its job is showing data), Carousel and Fieldset are components. Modal, Panel and Popup are the overlays. A container carries two kinds of rules: the nesting order (Frame holds Page, Page holds Section, Section holds Card; Modal, Panel and Popup open on top of the page, outside any Card) and each **Slot**'s accepts list. A form is a `Fieldset` of fields in one of these hosts. How pieces sit in one container goes on that container's page; a rule that holds across two or more containers is a **Pattern**. Containers are the first category under Components in Storybook. The code folder is `design-system/src/components/containers/` and the import is `@/components`.
_Avoid_: "template" for this layer (most systems mean a whole-page layout by it), "starter", "page template" for the **Frame** alone

**Frame**:
The container for the app's outer shell: the **Sidebar** and **Panel** that stay put while the **Page** inside changes. Frame has two types: **Frame default** and **Frame bare**. A multi-step task runs in the **Sidebar**'s inner mode on a default Frame. The browser window is drawn around it in examples only. "App shell" is an informal alias for talk; code and docs say Frame.
_Avoid_: "surface container", bare "shell"

**Frame default**:
The **Frame** type for pages people move among: the **Sidebar**, the **Page** and the slot for the AI **Panel**.
_Avoid_: "main frame"

**Frame bare**:
The **Frame** type with no **Sidebar** and one centered column, such as sign-in.
_Avoid_: "blank frame"

**Screen**:
A **Frame** with its **Slot**s filled for one page. The empty Frame is the **Container**; a filled Frame is a Screen. Screens are filed by app area, are shown in a **Flow**, in Storybook and in Figma, and stay apart from the containers. One Screen can serve Flows in several phases.
_Avoid_: "page" for the whole filled Frame, "mockup"

**Flow**:
A sequence of **Screen**s that fulfills one user story, built from Core. It has a code face (Storybook Flows, clickable on fictional data) and a Figma face (its **Flow spec** in Figma Flows), and replaces the retired Specs set. Flows are filed by the blueprint phase the goal belongs to, and stay apart from the containers. A Flow is named for the user's goal as a verb phrase completing "I want to…" ("Call off a session"); the full naming standard is in `design-system/guidelines/documentation-ia.md`.
_Avoid_: "journey" for a Flow (the blueprint's journey is a different thing), "wizard", "Specs", "Product screen", "Coded flow"

**Sidebar**:
The full-height area at the left of the **Frame**, holding navigation. From 1024 it is **docked**; below it is collapsed, where a hover **peek**s it and the toggle opens it as an **overlay**. A peek and an overlay look the same; they differ in how they open and close.
_Avoid_: "left nav", "side nav", "side navigation"

**Panel**:
The full-height layer at the right of the **Frame**, with no **Blanket**. Details is 320 to 640 wide (400 by default) and floats over the **Page** on the overlay surface and shadow at every width while the **Page** and **Sidebar** keep their full width. Details and Notifications are its two types; the AI panel is its own region of the Frame and is the only panel that **docks** beside the **Page** (from a Frame 1168 wide). The Panel parts (`PanelContainer` and its header, body and footer) fill it.
_Avoid_: "right sidebar", "side panel", "inspector", "Card" for the area

**Docked / overlay**:
The two states of the **Sidebar** and the **Panel**. Docked sits beside the **Page** and moves it; overlay opens over the **Page**, and a **Panel** that overlays it floats with no **Blanket**.
_Avoid_: "inline", "pinned"

**Peek**:
A collapsed **Sidebar**, or a closed **Panel** whose `panelPeek` option is on, shown over the **Page** while a pointer rests on its toggle or edge. It has no **Blanket**, does not move the **Page**, and closes on an outside click or Escape.
_Avoid_: "flyout" as our word, "hover menu"

**Splitter**:
The draggable edge of a right-hand **Panel** (from 1024 up), a vertical separator that resizes it from 320 to 640 and leaves the **Sidebar** as it is. It resists past its limit and springs back; the arrow keys move it by 16, with Shift by 64.
_Avoid_: "resize handle", "drag bar"

**Page**:
The container for the main content area inside a **Frame**: it carries the page title and a body.
_Avoid_: "surface" as a name

**Section**:
The container for a span of the page grid that groups content, including **Card**s, under one heading with a `_Section header`. It can carry an optional `detail`, a sunken **Card** that expands inline inside the Section and pushes the content below it down. A queue page does not use it: it opens a floating **Panel** over the list. A bare "Section" always means this template.
_Avoid_: "block" as a name, "region" as a name; "section" for a **Figma section** or a **Menu section**

**Card**:
The container for one object, sunken at rest with a transparent 1px border (`default` and `raised` surfaces are the alternatives). Related cards group in a **Section**, one card level deep.
_Avoid_: "tile" (Tile is its own component), "panel" (Panel is the Frame's right area)

**Blanket**:
The layer within the **Modal** container that dims what sits behind it and holds and sizes the **Dialog**. It is part of the Modal container, not exported on its own; a **Panel** floats with none.
_Avoid_: "backdrop", "overlay" for the Blanket (the word is a **Panel** and **Sidebar** state), "scrim"

**Dialog**:
The component (`@/components`) for the dialog panel itself: header (title, close), body and footer slots, widths on the screen grid, rendered inline with no **Blanket** and no modal behavior.
_Avoid_: "PatternModal"

**Modal**:
The container (`@/components`) for content that takes over the screen until it is closed: a **Dialog** on the **Blanket** with modal behavior on ui-sdk (portal, focus trap, Escape, scroll lock). A Modal that asks a question is a confirm (`type="confirm"`), with an alert dialog's role and rules. A follow-up decision turns the open Modal into its own confirm, and one Modal is open at a time.
_Avoid_: "Modal dialog" for the container, "ModalDialog", "PatternModal", "popup" for a blocking dialog

**Part**:
A named piece of a component or of a Screen. A component's parts are the pieces you can see, such as a Button's container, label and icons, listed under Parts on its Usage tab. A Screen's part is a named building block reading like a component name in sentence case `<subject> <kind>` with its kind last, where the display name equals the export name. An internal piece only its parent uses is a `_`-prefixed part living inside its parent.
_Avoid_: "sub-component" for a part, "element"

**Slot**:
A named drop zone in a container or component where your own content goes: empty and tinted in the source component, filled with realistic placeholder content in examples and the **Playground**.
_Avoid_: "children area", "placeholder" for the slot itself

### Design system: components

**Category**:
A component group name, identical in Figma pages, Storybook and code folders, such as Forms and inputs or Text and data display; the component index lists them.
_Avoid_: "Actions", "group" for a category

**Table**:
The container (`@/components`) for how a table sits on a page: a **Section** whose header carries the title and toolbar, then one of the three table kinds, the footer (range, page size, Pagination) and the empty state box when there are no rows. It takes a `kind` (`static`, `dynamic` or `tree`) or the table itself, and holds the type guidance as its chooser. There is one Table container and three table components; the base table and its parts (`TableRow`, `TableCell`, `HeadCell`, `TableFooter`, `TableMessageRow`, `TableSummaryRow`, `TableBulkActions`) are shared by all three.
_Avoid_: "Table component" for the container, "table pattern"

**Static table**:
A fixed grid people read, with nothing to act on: a link in a cell is fine, and rows rest or are highlighted. Which table type to use is `design-system/src/components/text-and-data-display/Table/index.md` § Type guidance.
_Avoid_: "basic table", bare "table" for this type

**Dynamic table**:
Any table people act on: sorting, filtering, selection, paging, row expansion or row actions.
_Avoid_: "data table", "interactive table"

**Row action**:
The one short word a row says when it waits for the person, such as "Write", and the "…" menu beside it for everything else: `RowAction`, in a table's last cell or at the end of a list row. The row itself opens by its name, a `RowLink`; a row outside a table is a `ListRow`.
_Avoid_: "row button", "View button"

**Tree table**:
A table whose rows nest under parent rows.
_Avoid_: "table tree", "nested table"

**Popup**:
A floating layer anchored to its trigger, closed by clicking outside: a menu, a select list, a filter menu or content, with no **Blanket**.
_Avoid_: "popover", "inline dialog"

**Menu**:
The item primitive behind **Dropdown menu** and **Popup select**: menu groups, **Menu section**s and items. Reach for those two; Menu is not a component of its own.
_Avoid_: "dropdown" for a menu, "list group"

**Menu section**:
A titled or separated group of items inside a **Menu**.
_Avoid_: bare "section"

**Dropdown menu**:
A button trigger that opens a **Menu** of actions in a **Popup**.
_Avoid_: bare "dropdown"

**Popup select**:
One list in a **Popup**, applied the moment a row is picked; its labeled trigger ("Status: Upcoming") is the toolbar filter for a second-level view.
_Avoid_: a second tab strip

**Filter menu**:
Several filter categories in a **Popup**, held until Apply. `FilterMenu` in code.
_Avoid_: "filter dropdown"

**SearchField**:
A search field with three modes: `active` filters held rows as you type, `basic` runs on Enter, and `focused` opens a Popup panel with recent searches, grouped matches and See all. Source: `design-system/src/components/forms-and-inputs/SearchField/index.md`.

**Select**:
A form field for picking a value from a list of options. A list loaded from a server is the `loadOptions` property of Select.
_Avoid_: "dropdown", "Dropdown menu" for a value picker, "async select"

**Close / Dismiss**:
Close ends a blocking layer (**Modal**); Dismiss removes a message (the default Flag, Banner, Section message).

**Flag**:
A short message at the screen corner; `appearance` alone decides its kind. `normal` is the default flag, with the dismiss × and actions as links. Every other appearance is bold: no ×, collapsed to its title, actions as buttons, and it leaves when its action resolves.
_Avoid_: "toast", "snackbar"

**Section message**:
A message that sits in the page flow inside a **Section** or form, colored by its meaning.
_Avoid_: "alert", "callout"

**Switch**:
A track and thumb that turns one setting on or off and applies at once.
_Avoid_: "toggle" for an on/off setting

**Toggle**:
A button that stays pressed until it is pressed again.
_Avoid_: "switch" for a pressed button

**Status tag**:
A label that shows the state of one thing, with a color for its meaning.
_Avoid_: "pill" as a name, "lozenge"

**Count tag**:
A label that shows a number.
_Avoid_: "counter", "badge" for a count

**Tag**:
A label a person can attach, filter by or remove: it names a category rather than a state. No color square unless `swatchBefore` opts in; `elemBefore` is its leading slot.
_Avoid_: "chip", `SelectChips`

**Tag group**:
A set of **Tag**s laid out together.
_Avoid_: "tag list"

**Change tag**:
A label for change over time, such as "▲ 3 vs last week": a caret says up or down, and which way is good sets the tone. No change is a dash; a missing number says "No data".
_Avoid_: "delta tag", "trend indicator"

**Date tag**:
A label that shows a date or due date, colored by how close it is.
_Avoid_: "date pill"

**Competency tag**:
A label for one of the **SMART** competency areas, in its curriculum color.
_Avoid_: "skill tag"

**Suggestion**:
A label that offers something the AI proposes, which a person accepts or dismisses.
_Avoid_: "AI chip"

**Fieldset**:
A legend plus the fields it groups: one `fieldset` and `legend`, built on ui-sdk. The base `RadioGroup` and a Checkbox group compose on top of.
_Avoid_: "field group"

**Radio group**:
One question and its radio answers: a `Fieldset` holding `Radio`s, pick one.
_Avoid_: "multiple choice", "radio list"

**Choice grid**:
A PLUS-only pattern: the same question asked of several rows, as a table: one **Radio group** per row, built from `Radio`.
_Avoid_: "matrix question"

**Linear scale**:
A PLUS pattern on **Radio group**: an inline row of options with a label at either end, used for a reflection form's five-point scale. The answers stay on one row and the words at the ends wrap.
_Avoid_: "scale", bare "slider" for this pattern

**appearance**:
The prop that picks how a component looks within its role, such as `default`, `subtle` or `primary`.
_Avoid_: `style`, `fill`, `variant` for this axis

**spacing**:
The prop that sets a component's density in words: `default`, `compact` or `spacious`.
_Avoid_: "density", "small/medium/large"

**size**:
The prop that scales the whole component in pixels bound to a token, such as `size=32`.
_Avoid_: "small", "medium", "large" as sizes

**Options**:
What you set to shape a component, which stays as you set it, such as a Button's `appearance`. With **State**, **Event** and **Part**, one of the four words component docs group by; a value the component reports or the screen changes is **State**.
_Avoid_: "variant" for an option, "settings", "config"

**State**:
How something is (such as `open`, `disabled` or `selected`). Docs, glossary and agent descriptions use state and **Event** instead of "variant".
_Avoid_: "variant" for a behavioral state

**Event**:
What changes a **State** (a press, Escape or an agent action).

**PLUS component**:
A component or container `@/components` exports, with the PLUS look and names.

**ui-sdk component**:
An unstyled component from `@ui-sdk/react`, always named with "ui-sdk" in front, such as the ui-sdk Select.
_Avoid_: "ui-sdk part" (a **Part** builds one Screen), bare "primitive" (the token tier)

**Twin**:
The **PLUS component** built on a **ui-sdk component**: `Select` is the twin of the ui-sdk Select.
_Avoid_: bare "wrapper"

**ui-sdk behavior**:
Logic ui-sdk provides, such as keyboard focus, shortcuts, undo or drag.

**PLUS behavior**:
What PLUS adds on top of a **ui-sdk behavior**, which stays as it is, such as one Modal open at a time.
_Avoid_: "screen-level behavior"

**ui-sdk primitive**:
A control built here from **ui-sdk behavior**s with `definePrimitive`, where neither PLUS nor ui-sdk has the component. The word alone means the token tier, **Primitive**.

**Boolean state prop**:
The name for an on or off **State**: ui-sdk's bare `disabled`, `readOnly`, `required`, `open`, `checked` or `invalid`. `isLoading` and `isSelected` stay for now, and so does `loading` on Dialog and Modal: ui-sdk reports `loading` and `selected` but takes neither as a prop, so the last migration stage picks one spelling.
_Avoid_: `is…` names like `isDisabled`, `isOpen` or `isChecked`

**ui-sdk**:
The behavior, drag and agent layer (`@ui-sdk/react`, `@ui-sdk/core`) that interactive **PLUS component**s and drag build on, used directly where no **PLUS component** exists (ADR-055).
_Avoid_: Bootstrap or React-Bootstrap as a precedent; PLUS ships neither (ADR-042)

**Base UI**:
The previous behavior layer, retired once every component moved to **ui-sdk** (ADR-037, superseded by ADR-055).

**FieldBox / FieldFrame**:
FieldBox is an input's box (leading and trailing slots, density, radius); FieldFrame carries its label, caption and error, and is the only piece choice controls share.
_Avoid_: "input wrapper", "form group"

**Overlay module**:
The shared layer code for everything that floats: the portal and the rules PLUS adds to ui-sdk's top layer, such as one Modal at a time.
_Avoid_: "overlay" for the **Blanket**

**State mixin**:
The one shared source of hover, pressed, selected and focus styling, reading **Named state token**s.
_Avoid_: "state layer"

**Focus ring**:
The ring that shows keyboard focus, drawn in the focused border color rather than as a fill.
_Avoid_: "focus outline", "focus state color"

**Icon**:
The component that draws one Font Awesome Free glyph at a token size and an icon color, with an accessible name or marked decorative. Components that take an icon name render it. Its **style** is regular or solid (`iconStyle` in code, `style` in Figma); regular is the default where Font Awesome Free has one. Brand logos are a separate family, chosen by name. **Iconography** is the foundation page with the guidance; Icon is the component.
_Avoid_: "glyph" for the component, a bare `<i>` with Font Awesome classes

**Illustration**:
The component that draws one PLUS scene, a drawn moment of online tutoring, at a size. **Illustrations** is the foundation page that says which scene to use and when; Illustration is the component.
_Avoid_: "mascot", "avatar" for a scene

**Progress indicator**:
A row of dots that shows the current step of a sequence. With `progress`, the current dot stretches into a bar that fills over the step's time, as in a **Carousel**; without a clock (autoplay off, or reduced motion) the stretched dot shows full.
_Avoid_: "dots", "slide marker", `CarouselDots`

### Design system: tokens

**Dimension**:
The foundation of every length on a page: the dimension primitives (one rem ladder named in basis points, where `100` is 1 rem) and the rules every gap, size, radius and stroke shares. Dimensions is the Foundations page that owns the ladder (ADR-052).
_Avoid_: "size scale" and "spacing scale" for it, as if they were two ladders

**Core size**:
One of the five box sizes, 16 · 24 · 32 · 40 · 48, that Control, Row and Media take. A Label's 16 and 20 are the one-line exception.
_Avoid_: 28 as a size

**Spacing** (the foundation):
Empty space read from the dimension primitives: pad, stack, inline and gutter. It names a job, where a size names how big a thing is. The `spacing` prop is a different word: it sets a component's density.
_Avoid_: "margin", "padding" as token words

**Token**:
A design value: color, spacing, typography, elevation, radius.

**Foundation**:
A fundamental design primitive (color palette, type scale, grid), and the Figma and Storybook pages that document one. A docs word: the token collections say semantics.

**Token tier**:
The three levels every spacing token sits on, one collection each in code (`spacing / primitives` → `spacing / semantics` → `spacing / components`), read as **Primitive** → **Semantic** → **Component token**. Color mirrors it with `color / primitives`, `color / semantics` and `color / opacity`; the fallback rule for picking a tier is in `design-system/guidelines/foundations/overview.md` § Token rules.
_Avoid_: "token layer", "level", "foundations" for a collection

**Primitive**:
A raw value on the PLUS ×16 ladder, where `space-100` is 16px.
_Avoid_: "base token", "core token"

**Semantic**:
A token named by its job, the safety net every value falls back to: Pad, Stack, Inline and Radius sit directly in `spacing / semantics`, named by steps (Radius reads sm to xxl, plus full) with no density words; Radius / Control is a group beside them, sm, md and lg, one per control height (radius = height ÷ 4).
_Avoid_: "element token", "foundation token"

**Component token**:
A token owned by one component or container (such as Button's radius, Card's padding, or Modal's width), used when no shared semantic step fits and keyed to `spacing` (default, compact, spacious) where the component has one.
_Avoid_: "local variable"

**Private variable**:
A `--_<name>-*` custom property inside one component's SCSS that wires its states or sums and only points at tokens. It is not a token.
_Avoid_: "component token" for it

**Named state token**:
A color token that names the state it paints, such as `--ds-background-brand-bold-hovered` or `--ds-background-selected`, so a hover, press or selection reads from its name.
_Avoid_: "state layer", "08/12/16"

**Elevation**:
Six levels, lowest first: Sunken, Default, Raised, Overlay, Blocking and Overflow; a surface and its shadow travel together, while Overflow is shadow only. Layer tokens name z-index, not elevation; `design-system/src/styles/ElevationUsage.mdx` opens the Elevation folder.
_Avoid_: "surface" for a layout box

**Radius**:
A corner chosen by role and nesting, following the ordered rules in `design-system/src/styles/Radius.mdx`: container radii, control height ÷ 4, and inner radius = outer radius − padding are distinct roles. Buttons use the field radius minus the slot inset.

### Design system: motion

**Motion demo**:
A kit `MotionDemo` with paths drawn before the motion, a dashed landing ghost, a speed control and a reduced still; a real-component recording is a "product example", not a demo (ADR-049).
_Avoid_: "demo" for a real-component story, "recording" for a kit figure

**Motion registry**:
The per-container, pattern and component event-to-token table for enter, exit and change, with semantic transitions and optional sound cells; `design-system/agent-views/motion/library.md` is its generated view. Motion tokens follow primitives, semantics and components (ADR-041).

**Productive**:
The default motion mode: springs at damping ratio 1 everywhere, so nothing overshoots. Controls, fields and anything done dozens of times a day stay Productive.
_Avoid_: "Standard" motion, "normal" motion

**Expressive**:
The motion mode one container opts into with `data-motion="expressive"`, for the end of something worth finishing: a completed reflection or a milestone. Only the spatial tokens change, with a small overshoot; page transitions and data marks stay **Productive**.
_Avoid_: "Playful" motion, "bouncy" for the mode

**Go to**:
The transition between unrelated areas, such as Toolkit to Admin: nothing on the new Page relates to where the person was.
_Avoid_: "navigate" for any move

**Drill in**:
The transition that makes the Breadcrumb longer: a list item or card grows into its detail.
_Avoid_: "open" for a deeper level

**Climb out**:
The transition that makes the Breadcrumb shorter: the detail returns to the place it came from, the reverse of **Drill in**.
_Avoid_: "go back", "close"

**Switch transition**:
The transition between Tabs or views of one place, with the Breadcrumb unchanged.
_Avoid_: "toggle" for a view change

**Step**:
The transition to the next or previous item of an ordered set, such as a ProgressTracker step; the Breadcrumb keeps its length.
_Avoid_: "next page" for the transition

**Swap**:
The transition that replaces content in place, with the container unchanged.
_Avoid_: "crossfade" for any replacement

**Add or remove**:
The transition for one item entering or leaving a collection, with its neighbors making or closing the gap.
_Avoid_: "insert", "delete" for the motion

**Reorder**:
The transition for items changing position, by drag or keyboard: the carried item follows the hand and its neighbors move aside.
_Avoid_: "sort animation"

**Expand**:
The transition that opens and closes content in place, such as an accordion panel or a row's detail.
_Avoid_: "collapse" as a separate transition

**Load**:
The transition for content that arrives after a wait: a placeholder, then the content.
_Avoid_: "spinner" for the transition

**Open**:
The transition of an overlay appearing and leaving: Popup, Modal, floating Panel or Flag.
_Avoid_: "show", "hide" for the motion

**Dock**:
The transition of a Panel attaching to or detaching from the **Frame**.
_Avoid_: "slide in" for a Panel

**Update**:
The transition that marks a value or state changing in place, such as a count, a ChangeTag or a validation state.
_Avoid_: "flash"

**Call attention**:
The transition that draws the eye to something the person did not ask for: a highlight on a field that needs fixing, a pulse for new content.
_Avoid_: "alert animation"

### Design system: sound

**Sound switch**:
The single persisted setting that turns all sound off, on by default and independent of reduced motion; device volume still applies. `design-system/src/styles/SoundWhenToPlay.mdx` owns the setting.

**Always silent**:
Moments that carry no sound: Banners, field errors, blocked submits, empty states and load failures, AI generation, saves, live counts, navigation, search and filtering; also revisions, goal updates, copying, strikes, Tutor Coach flags, TIP/PIP, escalations and any concern a student can hear. `design-system/src/styles/SoundWhenToPlay.mdx` and its generated table own the list.

**Notify sound**:
`sound.notify`, G4 then C5 + E5: something arrived that the person has not seen, such as a Flag outside a session.
_Avoid_: "ping", "ding"

**Prompt sound**:
`sound.prompt`, C5 E5 D5 then A5 over C5: something asks the person to act now, such as a session link ready.
_Avoid_: "alert sound"

**Roster sound**:
`sound.roster`, A4 + E5 struck twice: the tutor's student list changed, such as a new student or a lead assigned.
_Avoid_: "assignment ding"

**Goal sound**:
`sound.goal`, G4 and G5 gliding to C5 then C6: a goal was reached, heard by the tutor and the student together.
_Avoid_: "win sound", "achievement"

**Commit sound**:
`sound.commit`, C5 then G5: the person committed to something, such as a completed signup or a submitted form.
_Avoid_: "save sound"

**Done sent**:
`sound.done.sent`, a soft C6 dot: a message or small action went out.
_Avoid_: "send whoosh"

**Done step**:
`sound.done.step`, C5 E5 G5: a step, lesson or reflection finished. An Expressive finish plays it.
_Avoid_: "success sound"

**Done milestone**:
`sound.done.milestone`, G4 rising to B5 in five notes, the fullest sound in the set: onboarding complete, a first session, a goal reached, a term start or end, an achievement claimed. An Expressive milestone plays it.
_Avoid_: "fanfare", "celebration sound"

**Concern sound**:
`sound.error`, E5 then D5: something needs a second look, such as a rejected submit or a failed background job.
_Avoid_: "error buzz", "failure sound"

