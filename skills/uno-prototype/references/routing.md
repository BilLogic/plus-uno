---
embodiment: ide
summary: Two checks that run during grounding and decide which deliverable leads — does the screen already exist in code, and which canvas surface does this runtime have
---

<!-- ~700 tokens | Load when: grounding (method §1) finishes and before the dials suggest a deliverable -->

# uno-prototype — routing checks

The five dials (Visual, Interaction, Breadth, Depth, Data/Content) stay the
input that picks a deliverable (`SKILL.md` § Deliverables & routing). Two facts
about the world change which deliverable *leads* for the same dials. Settle both
during grounding, name them in the grounding snapshot, and carry them into the
Q3 suggestion.

## 1. Does the screen already exist in code?

Search before suggesting anything:

- `design-system/agent-views/flows/index.md` — the existence list of Flows,
  Screens and Parts. Find a goal as a Flow and a page as a Screen
  (`design-system/guidelines/documentation-ia.md` § Finding one), and open its
  agent view for the Screens, states, Parts and source it names.
- The source folders it names, under `design-system/src/flows/` and
  `design-system/src/screens/`.

Record one of three results in the snapshot: **exists** (Flow or Screen, and path),
**partly** (the Flow or Screen exists, the Screen, state or Part the PRD adds does not) or **new**.

| Result | What leads |
|---|---|
| **exists** or **partly** | The page is real, so the lead is a **coded build on that Flow or Screen**: extend it, reuse its Frame, Screens, states and stories (`deliverables/coded-build.md`). A **canvas artifact** leads instead when the dials ask for options to compare or a look to settle before any code (Interaction none–mid, many variants). The repo already renders the page, so the lead builds on that render. |
| **new** | The dials choose, per the table in `SKILL.md`. |

A Flow or Screen can be extended in place only when it exists; if the index and the folder
disagree, the generated index wins (`npm run check:harness` names the stale one).

## 2. Which canvas surface does this runtime have?

The prototype ladder is **Claude Design < Figma < code**: pick the cheapest rung
that answers the design question, and climb when it falls short. A design path
runs canvas artifact with numbered callouts, then a Figma spec on the library
(`deliverables/static-mockup.md` § Spec step after a canvas), then code when the
page exists in code and the design is settled. The canvas exit owns the offer
(`deliverables/canvas-artifact.md`).

**Claude is the primary runtime.** Where the session offers **Claude Design**,
that is the canvas surface, and it is the default for every canvas deliverable:
the canvas artifact (`deliverables/canvas-artifact.md`) and the interactive
prototype; the static hi-fi mockup is the Figma spec rung after the canvas. Detect it from the session's tools and
skills; when unsure, ask once during grounding. Say which surface you
picked and why in the snapshot and in the Q3 suggestion.

**Other runtimes (Cursor, Codex, Gemini CLI and the rest)** have no Claude
Design. Use the Figma MCP when it is connected (`deliverables/static-mockup.md`),
otherwise the tool's own design or canvas option. Claim only tools the
session lists.
