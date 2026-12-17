---
embodiment: ide
summary: Static hi-fi mockup on the design system — Figma MCP with DS components and tokens, no coded build
---

<!-- ~700 tokens | Load when: the confirmed deliverable is a static hi-fi mockup (high Visual, none–low Interaction, mid–high Data/Content) -->

# Deliverable — static hi-fi mockup

High Visual with none–low Interaction routes here, rather than to a coded build
in `prototypes/`. The goal is to evaluate visual direction, hierarchy, or
realistic content on the design system without building working state.

**Where this applies:** in Claude, this doc is the **spec step** after the
canvas passes its exit and the designer picks Figma (§ Spec step after a
canvas); the brief starts at `canvas-artifact.md` (`references/routing.md`
§ 2). Runtimes without Claude Design start here.

**Execution mode: MCP-direct on the design system.** UNO composes static frames
in Figma using bound DS components and variables via **writers/figma**
(`docs/connectors/figma/overview.md` — file placement, page sections,
annotations).

## 1. Load the Figma registries first

Follow `design-system/guidelines/figma/registry-load-gate.md`:

- Load `design-system/figma/component-registry.json` and
  `design-system/figma/token-registry.json` before touching Figma.
- Follow `design-system/guidelines/figma/component-alignment.md` so every
  component instance and variable binding matches `uno-storybook`.
- Take components and variables from the Core library only, found by its
  library key and kept apart from the Legacy library
  (`design-system/guidelines/figma/mcp-guide.md` § The Core library).

## 2. Plan against the brief card (Step 3)

Open the plan by restating the confirmed brief card (goal & audience ·
designer's words · the five fidelity dials · deliverable · won't include). Name:

- The screens in scope (matching the **Breadth** and **Depth** dials).
- The template and pattern structure (`design-system/guidelines/overview.md`).
- The DS components from `component-registry.json` and token roles from
  `token-registry.json`.
- Realistic copy and production-shaped sample data (matching the **Data/Content**
  dial — real labels and representative rows, zero placeholder lorem).
- The explicit exclusions from the brief card.

Confirm the plan with the designer before writing to Figma.

## 3. Produce on the Figma canvas (Step 4)

Summon **writers/figma** to assemble the static screens from DS component
instances and bound variables. Keep interactions static — no prototype noodles,
no coded scaffold in `prototypes/`. If Figma MCP is unavailable in the current
session, halt and ask for the target file or hand off a static screen spec
rather than escalating to a coded build.

## Exit

Method §5: DS-lens pass at visual/token/component rigor · one-line artifact
manifest (fidelity dials · tools · PRD link) · hand to `skills/uno-review`.

## Spec step after a canvas

The canvas stays the exploration; this build is the spec on the library. It
reuses the canvas's confirmed brief card and plan (no second confirmation). Writes
go through **writers/figma** (`agents/writers/figma.md`), registries first (§ 1,
`registry-load-gate.md`).

- **Library instances only**: from the Core library, by its key
  (`mcp-guide.md` § The Core library); every one linked and drawn by the
  library. A slot's placeholder frame is replaced by the content.
- **Variables for every value**: color, spacing, type and radius bind to
  semantic, template or component variables.
- **Annotations** are native Figma annotations on the layer they describe, in
  the category `docs/connectors/figma/annotations.md` names. Each text leads
  with the bold number and part name (`**7 Flag row** · …`), carrying over the
  canvas's numbers and names; format per
  `design-system/guidelines/figma/page-documentation.md` § Annotations. The
  frames hold no badge or marker instances.
- **One Section per spec**, the frames left and the documentation right.
- **Place work on the Flows file using the canonical layout** in
  `design-system/guidelines/figma/mcp-guide.md` § Figma Flows structure
  (canonical):
  - Screen or Part changes go on the area's `↳ <Screen>` sub-page and
    `<Screen> · Parts` section.
  - Flow or scenario changes go on the phase's `↳ <scenario>` sub-page (or
    `↳ No blueprint scenario` when none is defined), with one section per Flow.
- **A documentation section beside the frames**: overview (PRD link, stories
  built and deferred), anatomy with its key, states, and open questions. Exports
  render no annotations, so the anatomy keeps numbered markers on the live
  instance plus the text key, laid out in the PartPage format
  (`canvas-artifact.md` § The anatomy board and the callouts); the canvas's
  numbers carry over, and with no canvas the step numbers the parts fresh.

**Read back before showing.** Walk frames, instances, and local components and
component sets. Count detached instances, unbound values (a hard-coded radius
or spacing on a local component set counts) and bindings to primitive
variables; each must read zero before showing. Screenshot every frame, zooming
on focus rings and cut-off text. A fourth count: the annotations on frame
layers equal the callouts in the key. It must match before showing. All four
counts go in the manifest.
