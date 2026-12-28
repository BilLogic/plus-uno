---
embodiment: ide
summary: Hi-fi build on the design system — staged build, Container check-in, ds check as the exit gate
---

<!-- ~900 tokens | Load when: the confirmed route is a hi-fi build on the design system -->

# Deliverable — coded build (hi-fi, on the design system)

**Execution mode: UNO builds directly** in `prototypes/`, against
uno-storybook. Direction is settled; the work is execution (method §2).

## Plan first (Step 3)

Generate the prototype plan — **open by restating the confirmed brief card**
(goal · artifact · fidelity dials · won't include) and the snapshot's Figma result
(method §1), then map the screen across
the five stages in `design-system/guidelines/overview.md`
(**Container → Blocks → Pieces → Polish → Motion**): the container shell and slots ·
blocks and governing patterns · components and any local components (method §4) ·
token roles · motion and prototype outputs. An
interaction `docs/engineering/ui-sdk-parts.md` marks not wrapped, or omits, gets
a note (`docs/engineering/ui-sdk.md`) the designer confirms.

## Build (Step 4)

a. **Figma result (the plan's):** ask only what the plan raises.
   - **File** → follow the full implement-design workflow in
     `design-system/guidelines/figma/mcp-guide.md` — no skipped steps; registries load
     first per `design-system/guidelines/figma/registry-load-gate.md` (MANDATORY);
     variables translate to tokens via `design-system/figma/token-registry.json`.
   - **None** → build from the confirmed plan on the design system directly.
b. Scaffold: `bash skills/uno-prototype/scripts/scaffold-prototype.sh <slug>`
   — writes the Vite app with a first page in the default template, names it, picks the next free port
   (`docs/engineering/setup.md`; config: `skills/uno-prototype/examples/vite-config-example.js`).
c. **Follow the staged build** (`design-system/guidelines/overview.md`).
   Look names up with `ds find` / `ds get` / `ds tokens` (or MCP tools),
   the kit's worked example (`ds guide flow <name>`) first. Read a component's
   behavior (`ds get <name> --section behavior`) before building on it.

   An interaction with a note is built with the `ui-sdk` skill, by that doc.
d. **One human check-in after the Container stage.** Once Stage 1 is
   in place — the outer shell (`Frame` with `Sidebar`, `Page`, `Modal`,
   `Panel`, `Popup`) and what fills each slot — pause for one check-in with the
   designer before building Blocks, Pieces, Polish and Motion. Headless runs
   continue through all five stages in one pass.
e. **Reuse ladder (method §4):** take the lowest rung that fits.
f. Playground or WIP pages in Figma → summon **writers/figma**
   (obeys `docs/connectors/figma/overview.md`).

`AGENTS.md` § Hard rules apply in full; `ds check` is their gate in code. Build only what the plan names.

## Outside plus-uno

Without `design-system/` here (not plus-uno) there is no `prototypes/`, barrel or `agent-views/`: build with the registry and the package (ADR-047).

- Lookup: the MCP `plus-ds` (`npx -y @plus-uno/cli mcp`) or `npx @plus-uno/cli find | get | tokens | guide`.
- Install: `npx @plus-uno/cli add <item>` for each component, pattern, container or chart the plan names (`find` names the item). Load `plus-ds/styles/main.scss` once at the entry and paste `plus-ds/head.html` into the HTML head.
- New interaction: `npx @plus-uno/cli guide ui-sdk`, which gives PLUS's rules with ui-sdk's own skill.
- Exit gate: `npx @plus-uno/cli check <paths>` replaces `check:ds-usage`; fix every fail-level finding.
- The snapshot's Figma result and `AGENTS.md` hard rules still apply; the scaffold script and Vite aliases are plus-uno only.

## Validate & exit (method §5)

Hold the build to the brief card (goal, dials, nothing from won't-include):

1. **Re-read for fit**: apply the closing *Before you finish* re-read of
   `design-system/agent-views/components/index.md` to verify container and
   pattern fit.
2. **Exit check**: the post-edit hook catches escapes as you edit; run one exit
   `npm run ds -- check prototypes/{project}` and fix what it reports.

The rest of the check set — a runtime without Storybook MCP or a browser runs
the shape script and records the rest as unavailable, not as failures:

- `bash skills/uno-prototype/scripts/validate-prototype.sh prototypes/{project}`
  — the project's shape (App, export, config, name).
- Stories touched → Storybook MCP `test-run` (a11y included).
- **Sample data against the PRD:** check each row the screens show against the
  PRD's rules and acceptance criteria (windows, thresholds, counts, statuses,
  role scope), e.g. a "2 Stuck notes" flag on students outside the PRD's
  3-week window. Report each breaking row (row · rule), fix it.
- **Press through what goes wrong**, on each screen that saves or edits: press the
  main action twice, make a save fail, leave half-way and come back, use the
  keyboard alone. The rules: the "Saving, editing" row of
  `design-system/guidelines/overview.md`, and `ds guide accessibility` § Focus.
- **Each interaction note**: `docs/engineering/ui-sdk.md` § Done when.
- Open the running preview: pages render, key interactions work, console
  clean; the browser is the check of record for UI. Screenshot after motion
  settles, or read computed opacity: a mid-enter overlay looks washed out.
  To operate it, `window.agent` saves calls (`docs/engineering/ui-sdk.md`
  § Using a running page); it is blind to looks, so keep looking.

**Exit (required):** done means **reviewers/ds-lens** has run and each
finding is fixed or listed with its rule. The report lists both; manifest: fidelity · tools · PRD link · `ds check`
result (`clean` or escapes) · new behaviors (note, unchecked) ·
sample rows that broke a PRD rule · other failures. Then `skills/uno-review` (stage lens).
