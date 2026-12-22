---
embodiment: ide
summary: How to build a new interaction in PLUS with the ui-sdk skill — which path to take, where the installed docs are, what PLUS does differently, and when it is done.
---

# Building behavior with ui-sdk

The **`ui-sdk` skill** (`.claude/skills/ui-sdk/SKILL.md`) is the method for any
new interaction: choosing a behavior, composing parts, building a missing
component, making it agent-ready and testing it. This page holds what PLUS
decides for itself, and it wins where the two differ. ADR-055 is the decision
behind both.

## Pick the path

Everything a person sees is PLUS: its look, tokens, names and wording. ui-sdk is
the foundation underneath wherever it has the behavior. That holds for a
component, a pattern, a Part, a Screen, a Flow and a prototype. Take the first
that fits:

1. **PLUS has the component.** `docs/engineering/ui-sdk-parts.md` maps each need
   and each ui-sdk part to it, and `npm run ds -- find "<need>"` finds it by
   words. Use it through its props. `npm run ds -- get <Name> --section behavior`
   says what it runs on; a few, like `Pagination`, are written by hand.
2. **`@ui-sdk/react` ships the part and PLUS does not wrap it.** Build a local
   component on that part (`docs/engineering/local-components.md`, rung 3),
   following the skill's `references/build-interface.md`.
3. **Neither has it.** Build a primitive from `@ui-sdk/core` behaviors,
   following the skill's `references/create-component.md`. Name the gap in the
   PR or the artifact manifest.

A piece built on path 2 or 3 stays beside its first user. On its second use,
propose it for the design system; Bill approves the move
(`docs/engineering/local-components.md`, rung 4).

When ui-sdk's version is worse than what PLUS has, keep PLUS's for that piece,
record the reason in the PR and carry on. Worse means a person loses something
they can do today, or meets a bug with no workaround.

## The interaction note

Write one before any code on path 2 or 3. It is the brief for the build, the
list the tests press, and what review and handoff read. In a prototype it lives
in `prototypes/<slug>/INTERACTIONS.md`, linked from the manifest; for a
design-system component, in the PR.

- **Does:** what the person can do, one line per action, by pointer and by touch.
- **Keys:** each key and its result, for the first version.
- **Focus:** where it lands on open, on close, and when the focused thing leaves.
- **Heard:** the name, the state and what is announced after a change.
- **Agent:** the control's name, its actions, and any that need a person's yes.
- **Runs on:** the ui-sdk parts or behaviors chosen, or what is missing from both.

A line the PRD leaves open is a question for the designer. Build the smallest
version that satisfies the note, try it, then refine one change at a time.

## Where to read

The docs in `node_modules` match the pinned version, so read them there. Search
the two large files by heading.

| Need | File |
|---|---|
| Every part and guide | `node_modules/@ui-sdk/react/docs/llms.txt` |
| One part's composition and props | `node_modules/@ui-sdk/react/docs/components/<part>.md` |
| A behavior: roving focus, listbox, drag, reorder, resize, selection | `node_modules/@ui-sdk/core/docs/core.md` § All Behaviors, then its own heading |
| Rendering a primitive in React | `node_modules/@ui-sdk/react/docs/rendering.md` |
| Roles and keys for common shapes | `.claude/skills/ui-sdk/references/patterns.md` |
| Agent names, permissions, undo, WebMCP | `node_modules/@ui-sdk/core/docs/agents.md` |

## What PLUS does differently

| The skill says | In PLUS |
|---|---|
| Install the packages | Both are installed and pinned to one version (ADR-055) |
| Import `layer.css`, optionally `web.css` | Style each part and its state attributes with `--ds-*` tokens; PLUS loads neither file. Icons are Font Awesome Free |
| Place popups in the browser's top layer | Call `useLayer` from `@/lib/overlay`, which keeps the surface on the `--layer-*` scale |
| Call `createAgent()` | Call `startAgentBridge()` from `@/lib/agentBridge`, in Storybook and prototypes only. The prototype scaffold already does |
| End a primitive with an `agent` key | The same for a `definePrimitive`. A component whose state lives in React uses `useAgentLayer` from `@/lib/agentLayer` |
| Set up Vitest and Testing Library | Both are set up. A component's story carries its interaction test (`docs/connectors/storybook-mcp.md`) |
| Any value and change prop names | `docs/engineering/coding.md` § Prop names |

`design-system/src/storybook-docs/tech-stack/UiSdk.mdx` lists which PLUS
component wraps which part and documents the shared helpers in full. Working
examples of a primitive: `treeTableBehavior.js` and `tableBehavior.js`, beside
their components.

## Done when

- Every key and focus move in the interaction note has a test that presses it, including
  where focus lands after a close or a removal. For a primitive, add
  `checkDirection` from `@ui-sdk/core/testing`, plus `checkPattern` where its
  role is one the installed version covers (`treegrid`, `grid` and `separator`
  are not), and break each key once to see a test fail. A prototype has no test
  setup: press each line in the running preview and record the result beside it
  in the note.
- `window.agent.snapshot()` lists every new control by a unique name, with its
  state and actions. An action that affects someone else in a way they would
  notice, or that can't be undone, carries `data-agent-confirm`: sending a
  message, deciding a request, removing a tutor, a call-off, a fill-in. Saving
  your own draft or clearing a filter runs without it. With nobody there to
  answer, a marked action is refused.
- You pressed through it in a real browser.
- `npm run check:ds-usage` has zero failing findings and, for a design-system
  component, so does `npm run check:agent-layer`.
- The report says what you could not check.

## Updating ui-sdk

Reviewed against ui-sdk `0.1.0-beta.26`.

`.claude/skills/ui-sdk` links to the skill inside the installed `@ui-sdk/core`, so
`npm ci` brings it and an update moves it. After a version change, read what
changed in ui-sdk's skill and docs against the table above, update this page,
then the line above: `npm run check:skill-surfaces` fails until it names the
installed version. `scripts/ui-sdk-parts.test.mjs` names any new part
`docs/engineering/ui-sdk-parts.md` has still to place.

Run `design-system/src/lib/agentConfirm.test.jsx` before accepting a new version:
it proves an agent is still refused every action marked `data-agent-confirm`.
The marks inside a component rest on ui-sdk's keyed parts (`kind: "key"`).
