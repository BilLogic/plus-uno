---
embodiment: all
disclosure: reference
summary: How to build a new interaction in PLUS with the ui-sdk skill — which path to take, where the installed docs are, what PLUS does differently, and when it is done.
---

# Building behavior with ui-sdk

**ui-sdk's own skill** is the method for any new interaction: choosing a
behavior, composing parts, building a missing component, making it agent-ready
and testing it. This page holds what PLUS decides for itself, and it wins where
the two differ. The two load together. ADR-055 is the decision behind both.

## Which job is this

| The job | What to do |
|---|---|
| A screen made of PLUS components | Use them through their props (`npm run ds -- get <Name>`). Stop here: nothing else on this page or in ui-sdk applies, except § Using a running page. |
| A prototype that needs something PLUS lacks | The simplest thing that works: a ready-made `@ui-sdk/react` component when one fits and PLUS has none (§ Use ours instead), otherwise plain React with PLUS components and `--ds-*` tokens. Name every control and keep it on a native button or input, so the keyboard works. Skip the interaction note, the agent test and a ui-sdk primitive of your own, and name the gap in the artifact manifest. |
| A piece joining the design system (`design-system/src`) with behavior of its own | The whole of this page and ui-sdk's skill. |

## Pick the path

For a piece joining the design system. Everything a person sees is PLUS (its
look, tokens, names and wording), with ui-sdk underneath wherever it has the
behavior. Take the first that fits:

1. **PLUS has the component.** From a need, `docs/engineering/ui-sdk-parts.md`
   names it, and `npm run ds -- find "<need>"` finds it by words. From a ui-sdk
   component, § Use ours instead names it. Use it through its props.
   `npm run ds -- get <Name> --section behavior` says what it runs on; a few,
   like `Spinner`, are written by hand.
2. **`@ui-sdk/react` has the component and PLUS doesn't.** Build the PLUS
   component on it, following the skill's `references/build-interface.md`.
3. **Neither has it.** Build a ui-sdk primitive from `@ui-sdk/core` behaviors,
   following the skill's `references/create-component.md`. Name the gap in the
   PR.

A prototype's piece stays beside its first user. When a second screen needs it,
propose it; once Bill approves (`docs/engineering/local-components.md`, rung 4),
build it by this path.

When ui-sdk's version is worse than what PLUS has, keep PLUS's for that piece,
record the reason in `docs/engineering/ui-sdk-parts.md` § What PLUS keeps, and
why, and carry on. Read that list before moving a piece of a PLUS component onto
ui-sdk. Worse means a person loses something they can do today, or meets a bug
with no workaround.

## Use ours instead

About to import a ui-sdk component? Import the PLUS component on its row
instead, from `@/components`. When the row names several, or one that does a
narrower job, `docs/engineering/ui-sdk-parts.md` picks by need. "Also inside"
lists the PLUS components that reach it through a shared file. For `field`,
`listbox`, `scroll-area`, `toolbar`, `trigger-menu` and any ui-sdk component with
no row, use what `docs/engineering/ui-sdk-parts.md` § What imports can't say
names instead. `npm run check:ds-usage` fails on an import with a twin; in this
repo, `npm run check:ds-usage -- --fix` swaps the ones it can (`docs/engineering/ds-usage-rules.md`,
`ds/use-plus-twin`).

The table is generated from the imports; `npm run regenerate` refreshes it.

<!-- plus-twins:start -->
| ui-sdk component | Use ours | Also inside |
|---|---|---|
| `accordion` | `Accordion` | |
| `autocomplete` | `SearchField` | |
| `avatar` | `Avatar`, `Tag` | |
| `button` | `Button`, `SectionMessage` | |
| `calendar` | `Calendar`, `DatePicker` | |
| `carousel` | `Carousel` | |
| `checkbox` | `Checkbox`, `CheckboxGroup` | |
| `collapsible` | `AiQuestionBlock`, `AiSources`, `EvidenceBlock`, `NavigationMenu`, `Section`, `Sidebar` | `AiMessage` |
| `color-picker` | `ColorPicker` | |
| `combobox` | `PopupSelect`, `Select`, `TagInput` | `Listbox` |
| `command` | `CommandMenu` | |
| `date-input` | `DateInput` | |
| `date-picker` | `DatePicker` | |
| `dialog` | `AiChat`, `Frame`, `Modal`, `Panel` | |
| `drawer` | `PanelDrawer` | |
| `field` | `Fieldset` | `Cascader`, `Checkbox`, `ColorPicker`, `CommandMenu`, `DateInput`, `DateTimePicker`, `Field`, `FileUpload`, `InlineEdit`, `Listbox`, `OneTimeCode`, `PopupSelect`, `PromptInput`, `Radio`, `Range`, `Rating`, `RichTextEditor`, `SearchField`, `Select`, `SettingRow`, `TagInput`, `TextArea`, `TextField`, `TimeInput`, `TreeSelect` |
| `file-input` | `FileUpload`, `PromptInput` | |
| `hover-card` | `Popup` | |
| `image-cropper` | `ImageCropper` | |
| `input` | `SearchField`, `TextField` | |
| `label` | `AiNoteCleanup`, `Switch` | `Cascader`, `Checkbox`, `ColorPicker`, `CommandMenu`, `DateInput`, `DateTimePicker`, `Field`, `Fieldset`, `FileUpload`, `InlineEdit`, `Listbox`, `OneTimeCode`, `PopupSelect`, `PromptInput`, `Radio`, `Range`, `Rating`, `RichTextEditor`, `SearchField`, `Select`, `SettingRow`, `TagInput`, `TextArea`, `TextField`, `TimeInput`, `TreeSelect` |
| `listbox` | `Cascader`, `Listbox`, `PopupSelect`, `TagInput`, `WheelPicker` | `Select` |
| `menu` | `ContextMenu`, `DropdownMenu` | `AvatarGroup`, `DynamicTable`, `RichTextEditor`, `TableBulkActions`, `Tabs`, `TagGroup` |
| `menubar` | `Menubar` | |
| `meter` | `ProgressBar` | |
| `navigation-menu` | `NavigationMenu` | |
| `number-input` | `TextField` | |
| `otp-input` | `OneTimeCode` | |
| `pagination` | `Pagination` | |
| `password-input` | `TextField` | |
| `popover` | `Popup`, `Spotlight` | `Cascader`, `DatePicker`, `TagInput`, `TreeSelect` |
| `preferences` | `Preferences`, `ThemeControl` | |
| `progress` | `ProgressBar`, `ProgressRing` | |
| `radio` | `ChoiceGrid`, `DatePicker`, `Radio`, `RadioGroup` | |
| `rating` | `Rating` | |
| `resizable` | `SplitView` | |
| `scroll-area` | `AiChat` | `Cascader`, `CellGrid`, `ChoiceGrid`, `ColorPicker`, `CommandMenu`, `DateInput`, `DatePicker`, `Dialog`, `DynamicTable`, `Frame`, `HeadCell`, `PopupSelect`, `PromptInput`, `ScrollBar`, `SearchField`, `Select`, `StaticTable`, `Table`, `TagInput`, `TextArea`, `TextField`, `TimeInput`, `TreeSelect`, `TreeTable` |
| `segmented-control` | `SegmentedControl` | |
| `select` | `Select` | `Listbox`, `PopupSelect`, `TagInput` |
| `separator` | `Separator` | |
| `slider` | `Range` | |
| `stepper` | `ProgressTracker` | |
| `switch` | `Switch` | |
| `tabs` | `Tabs` | |
| `textarea` | `TextArea` | |
| `time-input` | `TimeInput` | |
| `timeline` | `Timeline` | |
| `toast` | `Flag` | |
| `toggle` | `Button`, `Toggle`, `ToggleGroup` | |
| `toolbar` | `Toolbar` | |
| `tooltip` | `Tooltip` | `Checkbox`, `Radio` |
| `tree` | `Tree`, `TreeSelect` | |
| `trigger-menu` | `PromptInput`, `TriggerMenu` | |
| `waterfall` | `Waterfall` | |
<!-- plus-twins:end -->

## The interaction note

For a piece joining the design system: write it in the PR before any code on
path 2 or 3. It is the brief for the build, the list the tests press, and what
review and handoff read.

- **Does:** what the person can do, one line per action, by pointer and by touch.
- **Keys:** each key and its result, for the first version.
- **Focus:** where it lands on open, on close, and when the focused thing leaves (`design-system/src/styles/Accessibility.mdx` § Focus).
- **Heard:** the name, the state and what is announced after a change.
- **Agent:** the control's name, its actions, and any that need a person's yes.
- **Runs on:** the ui-sdk components or behaviors chosen, or what is missing from both.

A line the PRD leaves open is a question for the designer. Build the smallest
version that satisfies the note, try it, then refine one change at a time.

## Where to read

These docs match the installed version. Search the large two by heading.

| Need | File |
|---|---|
| Every part and guide | `node_modules/@ui-sdk/react/docs/llms.txt` |
| One part's composition and props | `node_modules/@ui-sdk/react/docs/components/<part>.md` |
| A behavior: roving focus, listbox, drag, reorder, resize, selection | `node_modules/@ui-sdk/core/docs/core.md` § All Behaviors, then its own heading |
| Rendering a ui-sdk primitive in React | `node_modules/@ui-sdk/react/docs/rendering.md` |
| Roles and keys for common shapes | `.claude/skills/ui-sdk/package/references/patterns.md` |
| Agent names, permissions, undo, WebMCP | `node_modules/@ui-sdk/core/docs/agents.md` |

## What PLUS does differently

| The skill says | In PLUS |
|---|---|
| Install the packages | This repo has both, and takes a new version in a pull request of its own (§ Updating ui-sdk). In another project, `ds add` brings them with the first component that needs them |
| Import `layer.css`, optionally `web.css` | Style each part and its state attributes with `--ds-*` tokens; PLUS loads neither file. `main.scss` names the `ui-sdk` layer first instead, which keeps ui-sdk's own rules under every PLUS style. Icons are Font Awesome Free |
| Place popups in the browser's top layer | The same. Call `useLayer` from `@/lib/overlay` for PLUS's placement and Escape rules; open a Modal with `Modal`, so there is only ever one |
| Let a form's first invalid control take focus | Call `useBlockedSubmit` from `@/components` in the submit handler: it also scrolls the field, its label and its message into view |
| End a primitive with an `agent` key | The same for a ui-sdk primitive. A component whose state lives in React uses `useAgentLayer` from `@/lib/agentLayer` |
| Set up Vitest and Testing Library | Both are set up. A component's story carries its interaction test (`docs/connectors/storybook-mcp.md`) |
| Delete JSDoc on app code | Keep it on a component's export and props: Storybook builds the docs page from it |
| Any value and change prop names | `docs/engineering/coding.md` § Prop names |

React sends a layer's keys and presses up to the component that opened it, though
the layer sits elsewhere on the page. A parent's own handler ignores an event
whose target is outside its element.

`design-system/src/storybook-docs/tech-stack/UiSdk.mdx` documents the shared
helpers in full. `design-system/src/storybook-docs/tech-stack/building-on-ui-sdk/`
is a working example of path 2, with its tests. Working examples of a ui-sdk primitive: `treeTableBehavior.js`
and `tableBehavior.js`, beside their components.

## Done when

For a piece joining the design system only.

- Every key and focus move in the interaction note has a test that presses it, including
  where focus lands after a close or a removal. For a ui-sdk primitive, add
  `checkDirection` from `@ui-sdk/core/testing`, plus `checkPattern` where its
  role is one the installed version covers (`treegrid`, `grid` and `separator`
  are not), and break each key once to see a test fail.
- An agent test lists every new control by a unique name, with its
  state and actions; `check:agent-layer` still asks for it.
- You pressed through it in a real browser: twice quickly, with the key held, two
  copies on one page, inside a Popup, and with Enter finishing a Japanese word.
- `npm run check:ds-usage` has zero failing findings and, for a design-system
  component, so does `npm run check:agent-layer`. That check also needs an
  agent test for every interactive component: a test under
  `design-system/src` that renders it, creates an agent with `createAgent`
  from `@ui-sdk/react/agent`, finds each control by name in `snapshot()` and
  drives one with `act`. An action that did nothing throws, with the reason
  and what to do instead. A component that only displays gets a
  `check:agent-layer` `untested` entry in `scripts/exceptions.json` with its
  reason.
- The report says what you could not check.

## Using a running page

Storybook (`iframe.html`) and scaffolded prototypes have `window.agent`; the
live product leaves it off. For a task of several steps, read
`window.agentTools` once, then send it as one `act()`, naming controls by label.
A popover's content appears after a `press` on its button. The bridge is blind to
text, layout and color, so judge a page by looking.

## Updating ui-sdk

Reviewed against ui-sdk `0.1.0-beta.26`.

`.claude/skills/ui-sdk/package` links to the skill inside the installed
`@ui-sdk/core`, so `npm ci` brings it and an update moves it. The `SKILL.md`
beside the link is generated from this page and `ui-sdk-parts.md`; `npm run
regenerate` refreshes it. `package.json` accepts newer versions, and each
release arrives within a week as its own Dependabot pull request
(`.github/dependabot.yml`, group `ui-sdk`). `npm run check:skill-surfaces`
fails by name when the link is broken, or when an update moves or renames the
skill or a file these pages cite. With another version installed it fails and
prints these steps:

1. Read what changed:
   `npm diff --diff=@ui-sdk/core@<old> --diff=@ui-sdk/core@<new> ./skills ./docs`,
   then the same for `@ui-sdk/react` with `./docs`.
2. Correct this page where it no longer holds, § What PLUS does differently first.
3. Run `node --test scripts/ui-sdk-parts.test.mjs`, and place each new ui-sdk
   component it names in `docs/engineering/ui-sdk-parts.md`.
4. Change "Reviewed against" in `docs/engineering/ui-sdk.md` to `<new>`, then run
   `npm run check:harness` and `cd design-system && npx vitest run`.
