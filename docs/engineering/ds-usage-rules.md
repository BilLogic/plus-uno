---
embodiment: ide
summary: The escape rules `check:ds-usage` holds consumer code to — one section per rule ID, each saying what fails and what to write instead.
---

# Design-system usage rules

An **escape** is one place where code in `prototypes/`, `src/`, a coded Flow (`design-system/src/flows/`) or a coded Screen shelf page (`design-system/src/screens/`) leaves the design system. `npm run check:ds-usage` finds them from the generated manifests (`design-system/agent-views/components.json`, `tokens.json`), so a rule here is only as current as `npm run generate:agent` left those files.

Component and container styles under `design-system/src/` are held to two rules: the color half of `ds/no-raw-literal`, and `ds/no-raw-motion`. Positive MDX code blocks and stories tagged `reference:<kind>` (or the older `reference-screen`) are held to every rule. Every other story file is held to one rule, `ds/frame-sidebar`.

Each finding reads `file:line:col  rule-id  message`, then `->` with what to write instead, then a link to its section below. Fix the escape the line names; the suggestion is the nearest real name in the manifest, and where it lists several tokens that hold the same value, pick the one named for the role.

How it runs:

- `npm run check:ds-usage`: files changed against main, each held to zero.
- `npm run check:ds-usage -- <paths…>`: those files or directories, each held to zero.
- `npm run check:ds-usage -- --all`: everything, against `scripts/baselines/ds-usage.json`. A `<rule> <path>` count may only fall; `-- --update` records a fall.
- `--json` prints the same findings as data.
- `--fix`, with any of these, first swaps each ui-sdk import it can prove a swap for (`ds/use-plus-twin`), then checks.

Rules at level **fail** block; rules at level **warn** print and let the run pass.

## ds/no-unknown-component

**fail.** A name imported from a public barrel (`@/components` or `@/components`) that the barrel does not export, or `<DS.Name>` through a namespace import of one. A real component or container imported from the wrong barrel fails too, and its fix is the import line it belongs on.

A capitalized element the file neither imports nor declares fails as well. When a barrel exports the name, the fix is its import line and its props are then checked; when the name is on the not-here list, the fix is its replacement. A code example on a docs page is a fragment of a file, so it owes no import line, but its props are checked the same way.

Write a component listed in `design-system/agent-views/components/index.md`. When none fits, propose a new component instead of naming one.

## ds/no-deep-import

**fail.** An import that reaches past a barrel: `@/components/<group>/<Name>`, `@/dataviz/…`, or any path into `design-system/src/components` or `design-system/src/`.

Import from the barrel: `import { Button } from '@/components';`. Stylesheets (`@/styles/…`) are their own entry point.

## ds/no-unknown-prop

**fail.** On a design-system component or container (`Card`, `Frame` and the rest), a prop its manifest record does not list, or a literal value for an enum prop outside its list.

Use a prop from the record in `components.json` (or the component's generated doc, or the container's Storybook page). Every component also takes `key`, `ref`, `children`, `className`, `style`, `id`, `role`, `title`, `tabIndex`, `aria-*` and `data-*`. A value written as an expression (`appearance={tone}`) is not judged, and neither is a component whose record has `props: null`. A component that spreads the rest of its props onto another one says so with `@passes-props-to <Component>` in its JSDoc (AiChat to Frame), and its record then lists the props that get through; without the tag, only its own count. For a renamed prop, the fix gives the new name (`scripts/lib/renamed-prop-table.mjs`).

## ds/no-raw-literal

**fail.** A raw color (hex, `rgb()`, `hsl()`, `oklch()`…), a non-zero `px`/`rem`/`em` size, or a font family or weight, written as a value: in a JSX `style={{…}}` object (a bare number counts where React adds `px`), or in a SCSS or CSS declaration.

A named color (`red`, `white`) counts where the property can paint it, including a custom property. `transparent` and `currentColor` follow another color, and a mask reads only opacity, so those pass. A `mix-blend-mode` that mixes colors counts, since no token holds the result. A value that spans lines is read whole.

An object built away from the tag counts the same when this file hands it to a `style`: by name, behind a condition, from a map, spread, in `useMemo`, or returned by a function. An imported one, and a property set afterwards (`card.gap = '8px'`), are not read.

In component and container styles only the color half applies: a component sets its own sizes. A color no token could hold (the ColorPicker's color space) is listed under `check:ds-usage` `kept-colors` in `scripts/exceptions.json` with its reason, and an entry nothing matches fails this rule.

Read a token: `var(--ds-text)`, `var(--stack-md)`, a typography token. `0`, unitless numbers (`line-height`, `z-index`, `opacity`), percentages, and anything inside `var(…)`, including a fallback, are fine. At-rule preludes such as `@media (max-width: 768px)` are not declarations.

## ds/no-raw-motion

**fail.** In component and container CSS/SCSS under `design-system/src/`, a `transition` or `animation` shorthand, duration or timing function with literal times, `ease*` or `cubic-bezier()` fails. Separate stagger delays retain their documented cadence. This rule checks DS implementation styles; the other usage rules check consumer code.

Read the matching `--ds-motion-*` semantic and its `-duration`. Loops use `--ds-motion-loop`; time-following progress uses `--ds-motion-linear`. Under reduced motion the token layer maps every spatial semantic to the appearance fast fade, so a state change fades in its final place and size instead of traveling or cutting; a transform that would still travel opts out with `no-travel` from `styles/_reduced-motion.scss`, and each loop stops in its own reduced-motion block. For React transitions and choreography, import the motion helpers and spring table from `@/components` (`AreaStage`, `DrillStack`, `useDrillStack`, `SlideViews`, `StepStage`, `scrollToSpot`, `callAttention`, `SwapInPlace`, `LoadThenReveal`, `LoadRevealSlot`, `PresenceSlot`, `useMotionReduced`, `SPRINGS`).

## ds/no-unknown-token

**fail.** A `var(--name)` that no token, and no file under `design-system/src`, `prototypes` or `src`, declares; or a retired token name nothing declares any more.

Use the suggested token. A prototype may declare its own custom property (`--my-gap: var(--stack-md);`) and read it.

## ds/no-primitive-read

**fail.** Consumer code reading a primitive-tier token (`--palette-*`, `--space-<n>`, `--radius-<n>`, `--size-<n>`, `--stroke-<n>` and the other primitives in `tokens.json`).

Read the semantic or component token that holds the value; the fix lists the ones that resolve to that primitive. `--radius-full` is a semantic step that keeps the primitive's name, so it reads as semantic.

## ds/fa-free-only

**fail.** A Font Awesome Pro family (`fa-light`, `fa-thin`, `fa-sharp`, `fa-duotone`, `fa-sharp-duotone`), or `fa-regular fa-<name>` for an icon Free draws only solid.

Use `fa-solid`, `fa-regular` or `fa-brands` with an icon Free ships. The Free names are the committed lists `design-system/src/lib/icon-regular.generated.js` and `icon-free.generated.js` (solid and brands), so every run checks all three families, the hosted `ds_check` included.

## ds/no-retired-name

**fail.** A prop the manifest marks deprecated, or a retired token name that is still declared somewhere.

Use the replacement the fix names.

## ds/page-starts-from-pattern

**fail.** A page-level module whose outer element is a hand-styled container: a `<div>`, `<main>` or `<section>` carrying a `className`, or a `style` with layout in it (display, grid, flex, gap, padding, margin, a width or a height), where a container belongs.

A module is page-level by its path, and nothing else is checked:

- an app entry, `src/App.jsx` or `src/App.tsx`;
- a module directly in a `pages/` folder, or a page folder's own module (`pages/Home/Home.jsx`);
- a module named for a page (`SessionsPage.jsx`);
- the local module an app entry renders as its root (`<Reviews />` from `./Reviews`), one hop.

The outer element is what the default-exported component returns last at its shallowest indent; a reference-screen story checks each inline `render`. A fragment and a `*Provider` are stepped through to the child written directly inside; a child behind a condition (`{open && <Fab />}`) is not outermost, and neither is a router or any other component. A bare `<div>` with no class or style carries no layout of its own and passes.

Start the page from a container (`Frame` with the PLUS `Sidebar`; `import { Frame } from '@/components';`, or `Page`, `Card` and the rest from `@/components`), and put the hand-made layout inside it if any is still needed.

## ds/placement

**fail.** A component placed inside a slot or container where a container specifies a different control. Rows derive from slot acceptance metadata (`design-system/agent-views/_slots.json`): a row names the components a slot rejects and the ones it takes instead. That file lists the rows the containers register today: a Section's `filters` slot rejects a bare `Select`, or a `PopupSelect` without a `trigger`. A prop slot's `forwardedBy` names the containers that pass the prop through to its owner, and the row watches the prop on them too: the Table hands its `filters` to the Section it renders, so a bare `Select` in a Table's `filters` fails as it does in a Section's. A `Card` with a `Table`, `DynamicTable`, `StaticTable` or `TreeTable` anywhere inside it is a **warn** row (the fix names the Section): a row fails only once the usage ledger shows the miss repeating.

Hand-kept rows with `before` (`_placements.json`) check direct JSX siblings: a `Banner` before a `PageHeader` belongs in Page's `banner` slot, below its `header` (Notifications). This row remains **warn**.

Use the component the container names and read the guide the fix points to.

## ds/no-raw-control

**fail.** A raw `<button>`, `<input>`, `<select>` or `<textarea>`, outside a file that builds on `@ui-sdk/react` or a `render` prop.

**fail.** Something people press that is not a real button or link, in any file:

- a click handler (`onClick`) on a raw element such as `<div>`, `<span>`, `<li>` or `<tr>`, or on an `<a>` with no `href`;
- `role="button"` or `role="link"` typed on anything but a `Card`;
- a `Card` with `onClick`, no `role="button"` and no control inside it;
- a control inside a `<Card role="button">`, which is one button already.

`<Card role="button" onClick={…}>` draws a native button, so it needs no `tabIndex` or `onKeyDown`. A `Card` or PLUS table row that holds other controls gets one real `Button` or `Link` inside it for its main action, and may keep its own `onClick` as a larger press area. A list or table may catch clicks from the links inside it. A `role` written as an expression is not judged, and neither is a handler that arrives through a spread.

Use the PLUS component the fix names (`Button`, `IconButton`, `CloseButton`, `TextField`, `SearchField`, `Checkbox`, `Radio`, `Switch`, `Range`, `Select`, `PopupSelect`, `FilterButton`, `FilterMenu`, `TextArea`, `Card`), or build new interactive behavior on `@ui-sdk/react` by `docs/engineering/ui-sdk.md`.

## ds/table-head-shape

**fail.** A `DynamicTable` or `TreeTable` whose `head` is a list of columns: an array literal (`head={[...]}`), or a name the same file binds only to an array literal (`const HEAD = [...]` with `head={HEAD}`). The Table container's `tableProps` is held the same way when its `kind` is `dynamic` or `tree`. Both tables read `head.cells`, so a list throws when the page mounts. A value the file does not bind, such as an import, a prop or a call, is not judged.

Write `head={{ cells: [...] }}`: one object whose `cells` hold one cell per column. A list already bound to a name goes inside it: `head={{ cells: HEAD }}`.

## ds/frame-sidebar

**fail.** A design-system `Frame` with no `sidebar`, or with a literal `sidebar={null}`, `{undefined}` or `{false}`: the page renders with no navigation. `surfaceDirect` (a bare column or a full-bleed view) and a `Frame` the file declares or imports from elsewhere are not judged. It is the one rule every story file is held to, tagged or not: a docs demo is where an agent copies a page shell from.

Its reach ends at two places: a `Frame` rendered through a helper in a non-story file under `design-system/src`, which is outside the checker's scope, and a `Frame` whose props come through a spread, which may carry the Sidebar.

One exception is recorded: the Page docs' width stage, `PageStage` in `design-system/src/components/containers/Page/pageDemo.jsx`, stays bare because it measures the Page container's own width. It is held by name, with its reason, in `scripts/check-ds-usage.test.mjs`, which runs this rule over the Page story sources and that helper directly.

Pass `sidebar={<Sidebar user="tutor" activeId="home" />}`: the Sidebar brings the app's navigation itself. See `ds guide frame`.

## ds/use-plus-twin

**fail.** A component imported from `@ui-sdk/react` where PLUS has its own, its **twin**. The twins are the two tables in `docs/engineering/ui-sdk.md` § Use ours instead and `docs/engineering/ui-sdk-parts.md` § What imports can't say; the second wins where they differ. A ui-sdk component those tables mark **not wrapped** for some needs is a **warn**. One marked **not wrapped** outright passes, as do ui-sdk's behaviors, controllers and types: import those directly.

Use the PLUS component the fix names. Where the fix names several, choose by what the person needs.

An `export … from '@ui-sdk/react/…'` and an `import()` of one count too.

`npm run check:ds-usage -- --fix` swaps only what it can prove safe, for the ui-sdk components that are one element on both sides (`button`, `toggle`, `separator`). It rewrites the import and the tags. A prop with no PLUS name stays as written under its ui-sdk name, and `ds/no-unknown-prop` fails on it until a person replaces it.

It leaves the rest in place, and the finding says what to change by hand:

- the ui-sdk name appears anywhere but a tag it can read, or the PLUS name is already a word in the file;
- a spread, a regex in a prop, a `className` that isn't a string, a `style` that isn't an object, or children that are one `{value}`: any of these may hide a function;
- a prop that means something else on the PLUS component, such as `href`;
- a `title` beside `disabled`, which the PLUS button drops;
- a Separator with children.

## ds/no-hand-made-behavior

**fail.** Behavior ui-sdk ships, built from raw elements:

- `role="listbox"` typed on a raw element, in a file that doesn't build on ui-sdk;
- the browser's own drag attributes on a raw element: `draggable`, `onDragStart`, `onDrag`, `onDragEnd`, `onDragEnter`, `onDragOver`, `onDragLeave` and `onDrop`. Turning a drag off passes (`draggable={false}`, or an `onDragStart` that only prevents the default), as does `draggable` on a link or a picture, which the browser drags anyway.

Use `Select`, `PopupSelect` or `SearchField` for a list of options, `SortableList` to put a list in order, and `FileUpload` to take files. For anything else, build on ui-sdk by `docs/engineering/ui-sdk.md`: `listbox` for a list that stays open, `bindDrag` for a drag. A native drag has no keyboard way to do it, and a typed `listbox` role promises arrow keys nobody wrote.

## ds/token-job

**fail.** A color token that exists, doing another token's job:

- a text token (`--ds-text`, `--ds-text-subtle` and the rest) as a `background`, in a `style` or a stylesheet;
- `--ds-background-neutral-subtle` on an empty raw element with no edge: the token is transparent at rest, so nothing shows;
- `--ds-background-neutral-bold` on an `aria-hidden` raw element that sets no `color`: it turns light in dark mode, so it is for controls, not for a picture or a mark.

A value counts where it is one token, or a condition between tokens. A name, a gradient and an element inside another component are not judged.

Give a ground `--ds-background-*`, a picture `--ds-background-accent-gray-bolder`, a mark drawn by hand `--chart-*` and a hairline `--ds-border*`.
