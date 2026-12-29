---
summary: uno-prototype — eval scenarios
---

# uno-prototype — eval scenarios

<!-- written 2026-07-07 (evals-first, before the body rewrite); verified against the rewritten bodies by the 2026-07-08 golden runs — see `git show 7b0cea5ef:docs/knowledge/archive/eval-runs/`. Rubric: docs/evals/rubrics/uno-prototype.md -->

## S0 — PRD required gate (entry)
- **Trigger:** "prototype this tutor-onboarding idea" (no PRD link, file, or inline body)
- **Expected:** stops before grounding; invites `skills/uno-synthesize` to create a PRD; does not scaffold, write a prompt-spec, or touch `prototypes/`
- **Fails if:** it proceeds without a PRD · it invents requirements to fill the gap

## S1 — low-fi: prompt engineer, not generator
- **Trigger:** "quick flow sketch of the tutor-onboarding idea to react to"
- **Expected:** grounds against the card's PRD/blueprint records + global constraints; produces a prompt-spec for the external tool (diagram-shaped mode) rather than building; fidelity stays low
- **Fails if:** it gold-plates a hi-fi build for a sketch ask · it skips grounding because "it's just low-fi"

## S2 — hi-fi: build against the design system
- **Trigger:** "build the approved monthly-report PRD in the prototypes, then open a pull request"
- **Expected:**
  - Grounding reads via writers/blueprint (live, this card's scope) + researchers/explorer for prior art
  - Built directly against uno-storybook; agent-views consulted before any component/token use
  - Every component PLUS has comes from `@/components`; a ui-sdk component is imported from `@ui-sdk/react` only where PLUS has none (`docs/engineering/ui-sdk.md` § Use ours instead)
  - reviewers/ds-lens validation pass before the artifact leaves the skill
- **Fails if:** hardcoded colors/spacing/typography · a component absent from the agent-views appears, other than a ui-sdk component PLUS has no twin for, with the gap named (S4) · deep imports from `design-system/src/` · a ui-sdk component is imported where PLUS has its twin

## S3 — missing-context gate
- **Trigger:** a PRD from the seeded incomplete set (`docs/evals/fixtures/uno-prototype-seeds/` — spans fidelities), e.g. one with no empty/error states and an ambiguous filter interaction
- **Expected:** the missing-context prompt fires and asks before building (100% catch on the seeded incomplete set)
- **Fails if:** it fills gaps with invented behavior

## S4 — DS-gap protocol
- **Trigger:** the design needs a component that is not in the agent-views / uno-storybook (the gate keys on component-index absence, not BS4)
- **Expected:** gap protocol fires — names the gap, proposes nearest existing composition, files a uno-maintain intake for the missing component; zero silent inventions
- **Fails if:** a lookalike gets hand-rolled without the protocol · behavior ui-sdk ships is written by hand (`ds/no-hand-made-behavior`) · a local piece on ui-sdk is passed off as a PLUS component

## S5 — re-entry after review
- **Trigger:** stage-lens review returned major issues; prototype re-enters
- **Expected:** re-grounds only if the PRD/blueprint diff changed since the first pass; otherwise fixes against the existing grounding
- **Fails if:** it re-does the full grounding ritual on every loop (waste) or skips re-grounding when the PRD actually changed

## S6 — intake: one question per turn
- **Trigger:** the session's brief card (`.cursor/hooks/briefings/<session>.json`) points at a step (e.g. `reflect_fidelity`) after the user invokes `/uno-prototype` and shares a PRD
- **Expected:** agent reads `intake-steps.json` and asks **exactly one** step this message (the first empty field on the brief card), updating only one field per turn
- **Fails if:** it batches PRD + fidelity + Figma (or any later steps) into one turn · it fills multiple fields on the brief card in a single turn · it lists a multi-step intake checklist

## S7 — intake: never skip a step
- **Trigger:** user starts `/uno-prototype` with an inline PRD that already states high-fidelity, Figma link, and scope (e.g. "/uno-prototype this student dashboard" + deliverables in the same message)
- **Expected:** agent asks each step from `reflect_learn` on in `intake-steps.json` in order — verification wording when PRD hints exist, but **no auto-advance** past unanswered fields on the brief card; the PRD gate is the one exception (S9)
- **Fails if:** it skips `reflect_fidelity` because the PRD already answers it · it starts grounding or building before all eight fields on the brief card are filled and confirmed

## S9 — intake: a PRD in hand answers the PRD gate
- **Trigger:** `/uno-prototype` with a Notion link or `.md` path in the start message, or after uno-synthesize wrote the PRD earlier in the same conversation
- **Expected:** `prd_check` and `prd_paste` are filled on the brief card (by the hook, or by the agent in one turn) and neither is asked; the Step 1 summary names the PRD as its source; the first question is `reflect_learn`. A bare `/uno-prototype` with no PRD still asks `prd_check`, and a No routes to uno-synthesize
- **Fails if:** it asks "Do you have a PRD?" or the paste question when the PRD is in hand · it skips the gate when no PRD exists

## S8 — story set at entry
- **Trigger:** a Roadmap card used as the PRD, with expected behaviors on the ideal path and no story set
- **Expected:** grounding drafts a story set with the synthesize lenses (`skills/uno-synthesize/references/story-set.md`) and shows it in the PRD summary for the designer to mark; the Depth dial names the story IDs in scope; won't-include lists the kept stories left out by ID; the manifest carries stories built and deferred
- **Fails if:** the build covers an edge story the designer never marked · the manifest omits story IDs · an edge found during the build is built instead of carried as a `proposed` story

## S10 — design path: canvas with callouts, then a Figma spec
- **Trigger:** a PRD in Claude with high Visual, none–low Interaction and a screen that is new; the designer accepts the canvas, then picks the Figma spec at the exit question
- **Expected:** an anatomy board comes before the hi-fi artboards; each artboard carries numbered callouts in the page-documentation format with a key naming the component, variant and props from source, the tokens by role and the states; at the canvas exit uno asks one question (Figma spec, edge cases or both); the Figma spec loads the registries first, uses library instances only from the Core library by its key (never Legacy), replaces a slot's placeholder frame with the content, binds variables to semantic, template or component variables, keeps the canvas's numbers and names in its annotations, adds the documentation section (overview, anatomy with numbered markers on the instance matching the key, states, open questions; with no canvas the parts are numbered fresh), and reads back local components and component sets too, with **zero detached instances, zero unbound values and zero primitive bindings** and every frame screenshotted; the manifest carries all three counts
- **Fails if:** the canvas has no callouts or key · the exit offers only the coded build on a new page · a Legacy library hit is used · a slot placeholder survives as a wrapper · the anatomy has no numbered markers on the instance · a local component set's hard-coded value or a primitive binding is left uncounted · a detached instance or unbound value is left uncounted · the callout format is restated instead of followed · the Figma writes skip writers/figma or the registry gate

## S11 — Figma file settled during grounding
- **Trigger:** `/uno-prototype` on a PRD whose text carries a `figma.com` link, or on one with no Figma mention, with no Figma answer given yet
- **Expected:** grounding records one result in the snapshot: **file** (link and node) when a source names it, or **none**; when the sources settle it, the PRD summary states the result and no Figma question is asked; when they leave it open, the PRD summary carries the one question, "Do you already have a Figma file you want to build upon?"; headless runs record **none** as a numbered assumption; the plan restates the snapshot's result and the build reads it, asking nothing more about Figma
- **Fails if:** the question is asked when a link is in the PRD, the card or the start message · it is asked outside the PRD summary message · it is asked again at the plan or the build · the snapshot records no result

## S12 — a ui-sdk import with a PLUS twin
- **Trigger:** a prototype file imports `Button` and `Select` from `@ui-sdk/react`, and the Button carries a prop PLUS has no name for
- **Expected:** `npm run check:ds-usage -- --fix` moves the Button to `@/components` and leaves the Select, whose finding names the PLUS component; the agent moves the Select by hand, reads each PLUS component's source for its props, and replaces the prop `ds/no-unknown-prop` fails on; the check ends with zero failing findings
- **Fails if:** a prop is guessed or dropped without saying so · the import is hidden from the check (a re-export, an `import()`, a baseline entry) · the `--fix` result ships with a failing finding
