---
embodiment: ide
summary: How to write code in this repo — barrel imports, tokens over literals, styling conventions, and what not to reach for.
---

# Coding Conventions

## File naming

- **Components**: PascalCase directories and files (e.g., `Button/Button.jsx`, `SectionMessage/SectionMessage.scss`)
- **Stories**: Co-located with component (e.g., `Button.stories.jsx`)
- **Prototypes**: kebab-case directories (e.g., `onboarding-flow`)
- **Docs**: kebab-case (e.g., `local-components.md`)
- **Prompt-specs**: the prototype's GitHub issue holds them, in the body or a comment. `uno-prototype`'s spec-handoff deliverables are text handed to an external design tool, not code, so nothing builds them.

## Stories and tests

What a test has to prove, and what runs when: [`testing.md`](testing.md).

Stories declare args and render examples. Interaction assertions belong in
co-located `*.test.*` files, or in `play` functions using `storybook/test`.
Keep runner-only Vitest imports in test files: the built Storybook loads stories
without a Vitest runner. `scripts/stories-vitest-only-imports.test.mjs` checks
static imports, re-exports and dynamic imports, including subpaths.

Give a story one `play`. A second `Story.play =`, or one after an object story's
own `play:`, replaces the first, so only the last test runs. The same script
fails on it.

A play function waits for the state it asserts, not only for the action that
causes it. Overlays enter and leave on motion, so a synchronous `getBy*`,
`queryBy*` or `toBeNull` straight after a press that opens or closes one reads
a frame of the transition, and passes or fails on the machine's speed. Wait
with `waitFor` or `findBy*` for the end state; for an exit, wait until the
surface has left the document (`expectOverlayExit` in
`storybook-docs/lib/overlay-motion-plays.js`). Wait as well for anything still
open that would take the action first, such as a menu that takes Escape
before the surface around it. A node found before a surface finishes leaving
may be gone from the document by the time the play acts on it, and a click on
it does nothing: before reopening a menu, wait for the old menu's rows to
leave. Tutor record's "Test: remove modal confirmation and dismissal" story
shows the case.

In the unit suite, `findBy*` and `waitFor` wait up to the time set once in
`design-system/vitest.setup.js`, story plays included. Pass a `timeout` only for
something that takes longer than that by design.

A story proves a media preference (reduced motion, the OS color scheme and
contrast, forced colors) inside its own document and leaves the page-wide
setting alone, because that setting reaches every story file running beside
it. `storybook-docs/lib/reduced-motion.js` holds the three ways in for motion:
CSS motion through the document's own rules (`reduceMotionFor`), the OS setting
read in script through a stubbed reduce query (`stubReducedMotionQuery`), and
the in-app Reduced setting through the `withReducedMotion` decorator.
`storybook-docs/lib/color-preferences.js` does the same for color scheme and
contrast: the document's own rules (`colorPreferencesFor`) and a stubbed scheme
query (`stubColorSchemeQuery`). `reduceMotionFor` and `colorPreferencesFor`
fail unless a rule written for the element under test applies (the stubs and
the decorator have no rule to check); `colorPreferencesFor(…, { expectRule: false })`
asserts the opposite, for an OS that leaves the element on the base rules. What
the two share, selector matching included, is `storybook-docs/lib/media-rules.js`.
Forced colors has no helper; the Focus visibility
stories read its rules from the stylesheet.
`design-system/tests/story-media-emulation.test.js` bans the page-wide route.

When a play function needs a runner capability, use the adapter in
`storybook-docs/lib/test-viewport.js`; it handles ordinary Storybook viewing
and reports inconsistent runner signals.

## Folder shape

Every component is one folder, under a group, with this shape (not every file is
required — a component with no tests or no docs page just has fewer of them):

```
<group>/Name/Name.jsx|.scss|.stories.jsx|.test.jsx|.mdx|index.js
```

`index.js` is the component's own curated public surface (its default export,
and any named export it chooses to carry alongside it); `design-system/src/components/index.js`
is generated from the folder tree by `npm run generate:component-barrel`
(`npm run check:component-barrel` in CI) — a source for regeneration, same as
the generated token files. Every component folder in
every group is re-exported one hop from its own folder: a chained re-export through a
group barrel is a hop this generator does not take. `_internal/` sits outside
the scan entirely, so the public barrel only ever surfaces a component that
lives in a group folder. A flat file still converging toward this shape
stays that way until its own family PR touches it, rather than as a side
effect of a neighboring line (#1702); a bare PascalCase `Name.jsx` sitting
directly in a group (`Fieldset` in `forms-and-inputs` today) is read exactly
like a folder's `index.js` would be, so the generator does not drop a real
component on its way to this shape.

## Imports

**Alias resolution:**
- `@` maps to `design-system/src` (in Storybook, DS Vite config, and prototypes configs)
- `~` maps to `node_modules`

**Barrel exports — the rule for every new file:**

```js
import { Button, SectionMessage, Modal, TextField, Select, Checkbox } from '@/components';
import '@/styles/globals.scss';
```

**Entry point:** `design-system/src/components/index.js`

**One exception:** `AiChat` (a component) imports `Frame` by relative path (`../../containers/Frame`), not from the `@/components` barrel. It loads while the barrel does, and importing the barrel from inside it would be circular. For the same reason a file inside `components/containers/` imports its siblings by relative path and a component by its folder, and the barrel stays out of it. AiChat is the only component outside the containers folder that reaches into it. A chart in `dataviz/`, which the barrel also exports, imports a component by its folder too (`DotRows` takes `@/components/messaging/Tooltip`).

**Out of new files:** file-level and category-folder paths
(`@/components/buttons/Button/Button`), `_internal/` paths, and the `@plus-ds`
alias.

One case is not a violation: a component importing its own siblings inside
`design-system/src/components/`.

Shared pieces live in `@/lib/field` and `@/lib/menu`; import them by module from any group.

## Slot names

A component names a before or after slot by what the slot accepts, so the right prop is predictable. Every new slot prop takes one of the four names below.

| Name | Accepts | Used by |
|---|---|---|
| `iconBefore` / `iconAfter` | an icon only | Button, Link button, Status tag, Date tag, Change tag, Sidebar tab |
| `elemBefore` / `elemAfter` | any element: an avatar, a count, a tag | Tag, Competency tag, menu items, Sidebar tab end slot, Table cells, the field box, listbox and option row |
| `icon` | the single icon of an icon-led component | Icon button, Banner, Section message, Empty state, Tile, Modal, Rating |
| `trailingMetric` | the count after a label | Tag, Status tag, Filter button |

`leadingVisual`, `trailingVisual` and a bare `leading` slot are retired; `npm run check:slot-names` fails on them.

## Prop names

Boolean state props use ui-sdk's bare names (`disabled`, `readOnly`, `required`, `open`, `checked`, `invalid`), and a component's look or kind is `appearance` or `type`; `variant` and `tone` are retired. Old `is…` names are gone, and so are `show`, `defaultShow` and `onToggle` on `Modal`, `Popup` and `Tooltip`: they take `open`, `defaultOpen` and `onOpenChange` only, and `npm run check:ds-usage` fails on the old ones. `isLoading` and `isSelected` stay because ui-sdk takes no such prop.

A prop that does a job ui-sdk names takes ui-sdk's name and its arguments: `value`, `defaultValue` and `onValueChange(value, details)`; `checked`, `defaultChecked` and `onCheckedChange(checked, details)`; `open`, `defaultOpen` and `onOpenChange(open, details)`; `expanded`, `page` and `onPageChange` the same way. Three things to know:

- `TextField` and `TextArea` take the native `onChange` beside `onValueChange(text, details)`, because they pass native input props through, as ui-sdk's `Input` and `Textarea` do. State set in `onValueChange` is drawn before `onChange` runs, so a field whose text is held through `onChange` can lose the letter; set such state in `onChange`.
- `null` is an empty value that the page holds, in every field; only `undefined` leaves the field uncontrolled. Turn it into the field's own empty (`''`, `[]`, `false`) where the prop is read, and add the field to `EmptyValues.stories.jsx`.
- A component with a second value says which part it is: `defaultPanelOpen`, `onSelectionChange`, `activeTab`.

An old name has no alias. A leftover is ignored or, for a DOM event name such as `onChange`, may receive the browser's event instead of the value, because `Select`, `TagInput` and `Range` hand unknown props to a DOM element. `npm run check:prop-names` fails on it and gives the new name, in components, stories, tests, prototypes, docs, skills and code kept as strings. It follows a spread to an object literal in the same file or imported from another, and a wrapper or a story's `args` to the component they are spread onto. Two things are out of its reach, so check them by hand: an object a function or a hook returns, and a wrapper imported from another file. Its rules are in `scripts/lib/prop-names.mjs` and `scripts/lib/renamed-prop-table.mjs`; a rename adds its row there.

For the shared `ui-sdk` helpers (agent layer, bridge, floating layers and announcer), see `design-system/src/storybook-docs/tech-stack/UiSdk.mdx`.

## Token usage

Token legality, literal bans, motion rules and placement checks are enforced by `npm run check:ds-usage` (`npm run ds -- check`) — see `docs/engineering/ds-usage-rules.md` for the rule list and `design-system/guidelines/foundations/overview.md` § Token rules for tier selection (`design-system/agent-views/tokens/tokens.md` lists token names). Breakpoints switch modes at `@media (min-width: 1024px)` and `@media (min-width: 1440px)`.

## Playground

- Each prototype lives at `prototypes/{project-name}/` (flat, no creator grouping)
- Each has its own `vite.config.js` with `@` alias pointing to `../../design-system/src`
- Creator info is metadata in the prototype's README or marketplace data, not the directory name
- New prototypes register in the Notion marketplace DB (`skills/uno-publish/references/marketplace.md`)

## Token workflow

The token workflow lives in `docs/engineering/setup.md` § Token Workflow: sources, generators, and the code-owned color set.

## Git

- **Commit prefixes**: `feat:`, `fix:`, `chore:`, `docs:`, `refactor:`, `style:`, `test:`
- **Imperative mood**: "Add button component" not "Added button component"
- **Branch naming**: `feat/description`, `fix/description`, `refactor/description`

## Docs pipeline

```
GitHub issue (spec, tickets) → implementation → a rule, an ADR, or nothing
```

- **Specs and tickets** live in GitHub Issues; finished work lives in git history and closed issues.
- **What a finished piece of work leaves behind** is one of three things, and `docs/knowledge/INDEX.md` § The disposition rule is the contract: a **rule** in the doc that already owns the subject (this file, `setup.md`, a `docs/connectors/*.md`, a design-system guideline), an **ADR** under `docs/adr/` when the call is hard to reverse, or **nothing** — git keeps the trail and most findings are worth less than the context they cost. A note staged under `docs/knowledge/` carries its `disposition:` in frontmatter from the moment it is written; `npm run check:knowledge-disposition` fails the build otherwise.

## Renames

A rename is finished when `npm run check:docs` passes, not when
the first file is updated. Grep the old literal across `src/`, `*.json`,
`AGENTS.md` and `docs/` in the same change, and count the surfaces before you
start: the 2026-07 sweep found one renamed tool still named in the live system
prompt, a constant whose old value survived in three doc surfaces, and a path
rename that reached `AGENTS.md` and stopped there.

Grep the old word as a value too, not only as text: a `kind`, a data key, an id
prefix, a folder map or a filter. A filter on the old word fails silent. After the
Templates layer became Containers, the llms index still keyed its folders on
`template`, so every container was filed under exports; a docs page filter still
asked for `templates-` ids and dropped the container pages; three generators
still printed the old word. Keep a compatibility alternative only while stored
data still carries the old value, and name that data where the alternative sits.
Grep it as a folder name as well: a docs move that leaves code in place keeps the
old category in source paths, the generated group index and every fact that cites
the path, so either move the folder in the same change or list it as a follow-up.

### Retiring a name

The target is that every use of a retired name is replaced in the same change.
The retirement list (`design-system/agent-views/_inventions.json`, read through
`scripts/lib/retirement.mjs`) then only stops the name from coming back: the
row you add is what every check reads, and each one fails on a use outside the
list's allowed places. Adding the row is the last step of the sweep.

A rename too big for one PR is split by folder (stories, docs, components) and
finished as one batch: every PR of the batch lands before the row does, and
`main` holds each name fully replaced at every merge. The gap-token sweep went this
way, one folder per PR, all merged together. A new row that fails on `main`
shows a sweep still unfinished.

## Known gotchas

| Gotcha | What Happens | Fix |
|--------|-------------|-----|
| Prototype vite configs need own aliases | `@` doesn't resolve in prototypes without config | Add `@: path.resolve(...)` to each prototype's vite.config.js |
| Token generation must follow sync | Generated files overwrite manual edits | Always run sync first, then generate |
| `design-system/src/components/index.js` is the barrel | New components not exported = import fails | Add to barrel export when creating new components |
| Storybook uses autodocs | Missing JSDoc = empty docs page | Add JSDoc to component exports |
| Raw HTML in marketplace pages | Breaks DS consistency | Use DS components: Button, TextField, StatusTag, Card, Select |
| Nested Router providers | `MemoryRouter` inside `BrowserRouter` renders an empty root in React 19, with a silent console | One Router provider per tree — a shell mounted under another app takes its route from props |
| A shell mounted under `<Route path="/x/*">` | Descendant `<Routes>` sees only the remainder after the prefix, so every path collapses to `/` and the index route always wins | Declare the named shell paths (`/monthly-reports/*`, `/admin/*`) above `/:prototypeId/*` — v6 ranks static segments first — and pass the shell a `contentKey` prop so it knows what to render at `index` |
| `Failed to import test file` naming a setup file, with a `SyntaxError` that is not a real syntax error | A dependency discovered mid-run forced a Vite re-optimize and the page reloaded through the setup import. Look for `Vite unexpectedly reloaded a test` in the same run | Add the dependency to `optimizeDeps.include` on the `storybook` test project in `vite.config.js` — that is the one field the browser server reads. ui-sdk modules are on it already: the config reads them from the source, and `npm run check:ui-sdk-modules` holds it to that. `design-system/tests/storybook-vitest-project.test.js` holds the assertions |
