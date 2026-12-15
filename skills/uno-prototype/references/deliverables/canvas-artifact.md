---
embodiment: ide
summary: Canvas artifact on the design system — Claude Design first, one artboard per screen, drawn on the existing look
---

<!-- ~450 tokens | Load when: the confirmed deliverable is a canvas artifact (the surface is picked in references/routing.md §2) -->

# Deliverable — canvas artifact

The lead when a screen already exists in code and the question is a look or a
set of options, and the rung between a wireframe and a coded build for new
screens. It answers "does this direction work?" without building state.

**Execution mode: UNO produces it directly in the canvas surface** chosen in
`references/routing.md` § 2 — Claude Design in Claude, the Figma route
(`static-mockup.md`) where the runtime has only Figma MCP, the tool's own
canvas elsewhere.

## Plan first (Step 3)

Open by restating the confirmed brief card, then name:

- The existing Flow and Screen it starts from, when routing found one
  (`references/routing.md` § 1): read its agent view and story file, and draw the
  new element into that page as it renders today.
- One artboard per screen or state in scope (Breadth and Depth dials; the
  story IDs by name, including empty and error).
- Real copy and production-shaped rows (Data/Content dial), from the PRD or the
  Flow's own data.
- DS components and token roles by name, read from `design-system/agent-views/`
  and `ds find` / `ds get` / `ds tokens`: a component absent from the index does
  not exist (AGENTS.md § Hard rules 1–3).
- The won't-include list.

Confirm the plan before producing.

## Produce (Step 4)

In Claude Design, create one design canvas artifact with one artboard per
screen or state, linked screen to screen for the clickable path, and put its
link in the manifest below. Compose the artboards with the system's look: tokens by role, Font Awesome Free
icons, PLUS components. Interaction stays at the dial: static, or the one
clickable path the brief names. Render and look at every artboard, zooming on
focus rings and cut-off text, before showing it.

## Exit

Method §5: DS-lens pass at visual rigor · one-line manifest (dials · surface used
and why · PRD link · stories built and deferred) · hand to `skills/uno-review`.
When the design question is settled and the page exists in code, the next rung
is the coded build on that Flow (`coded-build.md`).
