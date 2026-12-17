---
summary: The registry load gate is design-system/guidelines/figma/registry-load-gate.md — MANDATORY, registries first, not restated here
---

<!-- Load when: Figma link provided, implement-design workflow, design-tool integration -->

# Figma MCP Reference Guide

## Before any MCP call or JSX

The registry load gate is **`design-system/guidelines/figma/registry-load-gate.md`** —
MANDATORY, registries first, not restated here. Alignment rules (Figma → code
resolution, code → Figma instance placement, drift prevention) are
`design-system/guidelines/figma/component-alignment.md`. This guide owns what neither
does: the MCP tools themselves and the workflows that chain them.

## The Core library

Components, styles and variables come from one library: **PLUS Design System - Core**, file key `PHmUnivNcuL93FFbW41iQO`, library key `lk-554ccbd191caf8bb99bf79d3e45a66a614b6db1ab43a239864d52535529ac8ef702216dcb9ab00b22a919be32812a732c91de502df0b714d520c80f6b083499c`.

- **Import by the registry key first.** Every Core set and template in `design-system/figma/component-registry.json` carries a published `key` and a `keyType`: call `figma.importComponentSetByKeyAsync(key)` for `COMPONENT_SET`, `figma.importComponentByKeyAsync(key)` for `COMPONENT`. Templates sit under `patterns`, components under `components.<Name>.figma.sets`. No search, no reading an existing screen.
- **Search is the fallback.** For something the registry lacks, pass the library key to `search_design_system` (`includeLibraryKeys`) and import by key. A library missing from `get_libraries` still imports by key.
- **Core only, kept apart from "PLUS Design System - Core (Legacy)".** A search lists Legacy first for variables, with collections such as "colors / neutral". Read the library name on each result and import only Core hits.
- **Bind to semantic, template or component variables.** The `spacing / primitives` collection and any primitive variable are defects, not options. Count only bindings the build set; one inherited from a library component is a Core fix, logged against Core.
- **Replace a slot placeholder.** A component's slot holds a placeholder frame named `Slot / …`, with a dashed outline and a bound fill. Put the content in its place; keeping the placeholder as a wrapper leaves a dashed box on every instance.

Flows live in a second file, **PLUS Design System – Flows**, file key `mLU9M7Pnd8ayx3vu1p0xYK`. It subscribes to Core only and is rebuilt from Storybook, so on a conflict Storybook wins (DS precedence in `AGENTS.md` § Conventions).

## Figma Flows structure

- **Screens pages are by area.** The pages are `Login`, `Home`, `Training`, `Toolkit` and `Admin`. The `App` page is legacy, waiting to move its content to the area pages.
- **Each Screen has a `↳ <Screen>` sub-page** holding:
  - one `state=<StoryExport>` component set, variants in Storybook order; each variant's content is the library `Docs / Browser frame` instance with a PLUS Frame built from library components;
  - the Docs frame beside the set, with its States and Links lists;
  - one `<Screen> · Parts` section with a Crop frame per Part. An area's shared Parts sit in one `<Area> · Shared parts` section.
- **Flow pages are by blueprint phase.** The pages are `Application`, `Onboarding`, `Pre-session`, `In-session`, `Post-session` and `Program Administration`. Each phase page opens with an index frame listing its scenario sub-pages.
- **Each blueprint scenario has a `↳ <scenario>` sub-page** under its phase page, holding one section per Flow.
  - The name is the blueprint scenario text verbatim, including any `› <path>` suffix, with "(proposed)" removed.
  - A Flow with two scenarios goes under the first. A Flow with none goes under `↳ No blueprint scenario`.
  - After adding a Flow, update the phase index frame.
- **A Flow section** uses `Step N` frames separated by `Arrow` frames. Each step instances the Screen-state variant its Flow record names, then a `Parts:` line lists the Parts used, `Parts: none` when empty.
- **A state not yet drawn** shows `State not drawn yet`; replace it once the variant exists.
- **Add a state** by drawing it from its Storybook story export:
  1. Clone the nearest existing state in the set.
  2. Edit the clone to match the story, with library instances only and no detaching.
  3. Add the state to the Docs frame's States list.
  
  Rebuild a stale base before cloning from it; its gaps copy over to every clone.
- **A proposed spec not yet shipped** goes in its own Section beside the set, named as proposed, until it ships.

## Available Tools

| Tool | Purpose | Rate-Limited? |
|------|---------|---------------|
| `get_design_context` | Extract component specs, layout, tokens, structure | Yes |
| `get_screenshot` | Capture visual reference for validation | Yes |
| `get_metadata` | XML overview of node structure (IDs, names, positions) | Yes |
| `get_variable_defs` | Inspect design tokens/variables with semantic context | Yes |
| `search_design_system` | Search connected design systems for existing components | Yes |
| `create_new_file` | Generate Figma designs from code/descriptions (canvas write-back) | No |
| `whoami` | Verify authentication and plan tier | No |

## implement-design Workflow (7 Steps)

When implementing a design from a Figma link, follow all 7 steps:

1. **Extract node identifiers** — Parse the Figma URL for `fileKey` and `nodeId` (format: `node-id=1-2` → `nodeId: "1:2"`)
2. **Fetch design context** — `get_design_context(fileKey, nodeId)` → layout, typography, colors, component structure, spacing
3. **Capture screenshot** — `get_screenshot(fileKey, nodeId)` → visual reference for validation throughout
4. **Download assets** — Retrieve images, icons, SVGs from MCP assets endpoint. DO NOT install new icon packages — all assets come from Figma payload
5. **Translate to PLUS conventions** — Map Figma output to PLUS tokens, components, and patterns. The DS agent-views are law. Resolve components via `component-registry.json`. See token mapping below
6. **Achieve visual parity** — Implement pixel-perfect matching. Use PLUS design tokens, not raw Figma values
7. **Validate against source** — Compare implementation against the captured screenshot. Check: layout, typography, colors, states, spacing, assets, accessibility

## Token Mapping (Figma → PLUS CSS)

| Figma | CSS Token |
|-------|-----------|
| `color.background.brand.bold` | `var(--ds-background-brand-bold)` — every color variable, dots as dashes |
| `Heading/large` | `var(--heading-lg)` — every text style, as the `font` shorthand |
| Spacing (contextual) | Pick by layer: `var(--card-pad-{compact\|default\|spacious})`, `var(--stack-{sm\|md\|lg})`, etc. There is no single `Spacing/N` → one token. |
| Surface tokens | `var(--ds-surface)`, `-sunken`, `-raised`, `-overlay` — a raised or overlay surface pairs with its shadow |

For the full token reference, load `design-system/agent-views/tokens/tokens.md` and `design-system/figma/token-registry.json`.

## When to Use Which Tool

| Scenario | Primary Tool | Also Use |
|----------|-------------|----------|
| Implementing a Figma design | `get_design_context` | `get_screenshot`, `get_variable_defs` |
| Understanding file structure | `get_metadata` | — |
| Verifying token values | `get_variable_defs` | `token-registry.json`, `design-system/src/tokens/*.scss` |
| Finding existing DS components | `component-registry.json` | `search_design_system`, `components-index.json` for unmapped |
| Writing designs back to Figma | `create_new_file` | Requires explicit user approval |

## Canvas Write-Back (create_new_file)

Use `create_new_file` only when:
- A code-first feature needs a corresponding Figma spec
- The user explicitly requests generating a Figma design from code
- Always confirm with the user before writing to Figma (treat like `AGENTS.md` § Hard rules (`never-install-without-approval`) — no unsanctioned writes)

## Round-trip loop (code → Figma → code) — optional, opt-in

For iterating a prototype between the repo and Figma (build here → designer tweaks on canvas → re-import). Never offer it unprompted as a mandatory step; it starts only when the user asks to push work to Figma, and every canvas write goes through **`writers/figma`** (placement, naming, and annotations per `docs/connectors/figma/overview.md`).

1. **Implement in the repo** — the normal hi-fi path (implement-design 7 steps if the source was Figma).
2. **Write-back (gated)** — user opts in and names the target file/page. The **DS write-back hook** activates (`active-writeback-gate.json`). Load `figma-use` before ANY canvas write; place registry component **instances**, never redrawn frames. **`generate_figma_design` is forbidden as the final deliverable** (reference layer only, delete after). Run `validate:figma-writeback` + `audit:figma-writeback` before `writeback:audit-passed`.
3. **Designer tweaks in Figma** — human work; the agent stays out.
4. **Re-import** — treat the updated frame link as a fresh design handoff: run the full implement-design 7 steps again (registries first). No shortcuts because "it came from our own write-back".
5. Repeat 2–4 until the user stops.

**Keep one source of truth per iteration** — either "Figma wins this round" or "code wins"; never blind two-way sync without human review. If MCP write access is unavailable, say so and stay on Figma → code (or screenshots).

## Component resolution fallback

1. **Primary:** `design-system/figma/component-registry.json` — import path, props, Figma set node IDs (generated from each component's MDX `figmaMeta`; read-only — edit MDX to change a mapping)
2. **Secondary:** `search_design_system` MCP — confirm library instance names
3. **Tertiary:** `design-system/guidelines/components-index.json` — unmapped components only

If a node is not in the registry, flag as a gap. Do not invent imports or props.

## Known Limitations

### Cloud vs Desktop MCP
- **`get_screenshot`** and **`get_metadata`** work reliably from the cloud API with just `fileKey` + `nodeId`
- **`get_design_context`** and **`get_variable_defs`** require the **Figma desktop app** to have the file open. If these tools return "nothing selected", tell the user: *"Please open the Figma file in the desktop app and select the target node, then I'll retry."*
- Do NOT silently skip these tools or assume they are unavailable — always ask the user to open the file first, since they likely have it open already
- **Workaround**: If the user cannot open the desktop app, fall back to `get_screenshot` + `get_metadata` for structure, and repo-native token files for values
- **Rate limiting**: MCP tools are rate-limited. Batch operations (e.g., 67+ `search_design_system` calls for drift analysis) should use `get_metadata` for bulk inventory first, then targeted searches

### Bulk fix runs
- Count a page's nodes before a bulk `use_figma` write and after every call. A small rise on re-walk is slots materializing; a drop is a deleted node, so stop and report.
- Save before and after PNGs of every zone touched (`exportAsync` at scale 0.3 to 0.5); without them the change is unverified.
- A "tool call limit" is the per-minute cap: wait 60 seconds and retry.

### Text properties on Core parts with an icon
- Before `setProperties` on a text property, load the fonts of the text layers that property drives (Google Sans Flex or Code), not every font in the instance. Icon glyphs use Font Awesome 6 Free, and its `loadFontAsync` can fail at random in the plugin runtime; a failed load, even one swallowed by `Promise.allSettled`, can make the next `setProperties` refuse with "the component uses a font that isn't available" and roll back the whole script.
- On that error, retry once with only the text fonts loaded. Never write `characters` to an icon glyph layer.

## MCP Fallback

If Figma MCP is unavailable at runtime, state it explicitly and continue with:
- `design-system/figma/component-registry.json` and `token-registry.json`
- Repo-native stories/specs in `design-system/src/`
- Token files in `design-system/src/tokens/`
- Screenshots or exports provided by the user
