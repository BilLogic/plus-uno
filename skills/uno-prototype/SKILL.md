---
name: uno-prototype
description: >
  Turns a PRD or direction into a design artifact at a chosen fidelity —
  grounds the brief against uno-blueprint, sets the five fidelity dimensions
  (Visual, Interaction, Breadth, Depth, Data/Content), then routes to the
  matching deliverable: flow map, wireframe, concept image, storyboard, canvas
  artifact (Claude Design first), static hi-fi mockup in Figma, interactive
  prompt-spec, or coded build on the design system. Use when the user invokes
  /uno-prototype or has an approved requirement and needs a reviewable artifact. Not for critique (uno-review),
  sharing/handoff (uno-publish), or writing the PRD itself (uno-synthesize).
argument-hint: "[prd, or a sketch idea] [fidelity]"
allowed-tools: Read, Grep, Glob, Write, Edit, Bash, Task, mcp__figma__*, mcp__figma-plus__*, mcp__figma-parsnip__*, mcp__notion-plus__*
embodiment: ide
summary: PRD → design artifact
---

# Prototype

PRD → design artifact. This file routes; the procedures live in the
references below — load them at the moments the load table names.

## Agents it summons

writers/blueprint (grounding reads) · researchers/explorer (prior art) ·
reviewers/ds-lens (exit validation of a screen headed to a pull request) · writers/figma (Figma frames) — defined
in `agents/` (see `agents/README.md`). Summoned by this skill, never by users.

## When to use / when NOT

**Use when** a designer wants to sketch an idea (no PRD needed), or a **PRD is
already available** (usually from uno-synthesize) and needs to become an
artifact. **Building it properly needs a PRD (method §0)**: Notion PRD URL,
local `.md` path, or inline PRD body (user flows + acceptance criteria
minimum). No PRD and it is to be handed off, published or kept → stop and invite
`skills/uno-synthesize`, which also takes a one-sentence ask.

**Not for:** critiquing an artifact (→ `skills/uno-review`) · sharing or
handoff (→ `skills/uno-publish`) · drafting the PRD (→ `skills/uno-synthesize`)
· DS-library component maintenance (→ `skills/uno-maintain`) · hand-crafted
work — the designer's manual path carries no skill; it re-joins at review.

## The workflow

1. **Gate + interview** — eight steps across four questions (`references/intake.md`
   and `.cursor/hooks/uno-prototype/intake-steps.json`): PRD check + PRD paste,
   then Q1 (goal and audience), Q2 (designer's own words), Q3 (the five fidelity
   dials → suggested deliverable), Q4 (won't-include), and brief confirmation.
   Ends in a confirmed **brief card** — the contract for everything after.
2. **Understand** — ground via writers/blueprint + researchers/explorer
   (method §1), check whether the screen already exists in code and which canvas
   surface the runtime has (`references/routing.md`), summarize the PRD back
   with its story set (drafted here when the PRD has none, for the designer to
   mark); recommend nothing yet.
3. **Deliver** — the five fidelity dials select the deliverable and its ONE
   reference doc (table below); plan, produce, validate per that doc.
4. **Exit** — one-line manifest (method §5). A screen headed to a pull request
   also takes the ds-lens pass (`references/deliverables/coded-build.md`) and
   goes to `skills/uno-review`; a sketch skips both. Iteration or a failed review re-enters at the reflection
   (`reflect_learn`), not at "fix the artifact".

Always optimize for **learning, not completeness**: the successful prototype is
the smallest artifact that lets the designer confidently answer their current
design question. Help the designer reduce scope, not grow it.

## Deliverables & routing

The five fidelity dimensions (`Visual`, `Interaction`, `Breadth`, `Depth`,
`Data/Content`) choose the deliverable; UNO routes without gold-plating past the
dials. Two grounding checks change which one **leads** for the same dials, and
`references/routing.md` owns both: whether the screen **already exists in
code**, and which **canvas surface** the runtime has (Claude Design in Claude).
**Rule: only Interaction high or Data/Content high sends
work to a coded build; high Visual with none–low Interaction routes to a canvas
artifact (then the Figma spec; the static mockup alone where there is no Claude
Design), not a coded build.**

| Visual | Interaction | Breadth | Depth | Data | Deliverable, tool | Load |
|---|---|---|---|---|---|---|
| any | none | wide | shallow | none | Flow map (user flow · journey map · data-flow map), FigJam / Stitch | `references/deliverables/flow-map.md` |
| low | none–low | few screens | low | low | ASCII wireframe, in chat | `references/deliverables/wireframe.md` |
| low–mid | none | few screens | low | low–mid | Figma wireframe, Figma MCP | `references/deliverables/wireframe.md` |
| high | none | one moment / a sequence | none | — | Concept image / storyboard, image generation | `references/deliverables/concept-image.md` · `references/deliverables/storyboard.md` |
| mid–high | none–mid | few screens | low–mid | mid–high | **Canvas artifact, Claude Design** (one artboard per screen) | `references/deliverables/canvas-artifact.md` |
| high | none–low | few screens | low | mid–high | Static hi-fi mockup, Figma MCP on DS components (the spec step after a canvas, or alone with no Claude Design) | `references/deliverables/static-mockup.md` |
| low–mid | mid–high | narrow | mid | low–mid | Interactive / functional prototype: a Claude Design canvas artifact with the clickable path, or a prompt-spec for Figma Make / Stitch / v0 | `references/deliverables/canvas-artifact.md` · `references/deliverables/interactive.md` |
| any | high | any | high or Data high | | Coded build on the design system, extending the existing Flow or Screen when one exists, else `prototypes/` (or `@plus-uno/cli`) | `references/deliverables/coded-build.md` |

Prototype ladder: **Claude Design < Figma < code**. WIP ladder inside it: flow
map → ASCII → concept image / storyboard → canvas artifact → Figma spec (the
static mockup, also the start where there is no Claude Design) → interactive →
coded build. Each rung optional; the canvas exit offers the next
(`references/routing.md` § 2).

## Load table

| Moment | Load |
|---|---|
| Always, on invocation | `references/method.md` (the shared core) |
| PRD arrives without a marked story set | `skills/uno-synthesize/references/story-set.md` |
| A prototype run starts | `references/intake.md` + `.cursor/hooks/uno-prototype/intake-steps.json` (the 8-step, 4-question interview + five fidelity dials) |
| Grounding done, before the Q3 deliverable suggestion | `references/routing.md` (already in code? which canvas surface?) |
| Brief card confirmed | the ONE deliverable doc the confirmed deliverable selects (table above) |
| Figma design input or static hi-fi mockup | `design-system/guidelines/figma/registry-load-gate.md` (MANDATORY, registries first) → `design-system/guidelines/figma/mcp-guide.md` |
| Planning or building an interaction | `docs/engineering/ui-sdk-parts.md` (which PLUS component does it); none does → the simplest thing that works (`docs/engineering/ui-sdk.md` § Which job is this) |
| Building UI (components/tokens) | DS agent-views per **AGENTS.md § Progressive loading**; estate conventions per **AGENTS.md § Conventions** |

## Constraints

- **The intake owns its eight steps and four questions** (`references/intake.md`,
  `.cursor/hooks/uno-prototype/intake-steps.json`) — one step per message, never
  skipped, never batched; ends only at the confirmed brief card. The Figma
  file is settled during grounding (method §1); the plan and build read the result.
- **The PRD gate holds for anything built properly** (method §0). A sketch passes
  without one. Exit the hook with `terminate this process` / `skip PRD upload`:
  that releases the workflow, it does not turn a sketch into a build.
- **Grounding is never skipped** (method §1). A sketch does the light version
  in method §0.
- **Generate only after the brief and plan are confirmed** (sketches excepted), and stay within
  the agreed scope — never expand it because the PRD lists more.
- **The deliverable doc is not optional.** Planning, spec-writing or building
  without loading the one the confirmed deliverable selects is a defect — it
  carries rules that exist nowhere else. If you cannot name the doc you loaded,
  stop and load it.
- External-tool routes: the output is the prompt-spec, never the generated
  artifact. Direct production is sanctioned only where UNO holds the medium
  (in-chat ASCII, or a gated MCP writer — Figma, image gen); each deliverable
  doc names its own routes.
- Hi-fi coded builds: `AGENTS.md` § Hard rules apply in full, and
  `check:ds-usage` is their gate at exit (`references/deliverables/coded-build.md`).
- This skill builds; it does not judge (uno-review), share (uno-publish), or
  change the DS library (uno-maintain).
- New packages, Figma writes, and blueprint writes require explicit approval
  or the named writer agent — never direct.
- **Figma MCP unavailable?** On a Figma route the implement-design workflow
  halts — ask for exported frames/screenshots and say why; never approximate a
  Figma design from memory.

## Quality bar

Scored against `docs/evals/rubrics/uno-prototype.md` (grounding-completeness ·
prompt-spec-quality · ds-compliance · fidelity-appropriateness; the two hard
gates are pass/fail). Golden scenarios: `docs/evals/scenarios/uno-prototype.md`.
