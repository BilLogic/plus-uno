---
embodiment: ide
summary: uno-review — the procedure SKILL.md loads on invocation.
---

<!-- The procedure, loaded by SKILL.md on invocation. Runtime-neutral: no tool calls, no surface formatting. -->

# uno-review — method

Poke holes in a design at the right depth for its stage. **Diagnose only — this skill never edits the artifact** (rubric hard gate, 0 tolerance). Fixes are separate asks the designer makes explicitly: artifact fixes route to `skills/uno-prototype`, harness/DS/doc fixes to `skills/uno-maintain`.

## Intake — the artifact manifest (mandatory)

Every designer-initiated review starts from a one-line manifest: **fidelity (low / mid / high / coded) · tools used · PRD link · issue link** (the prototype's GitHub issue, which holds any prompt-spec) **· stories built and deferred, by ID** (from the PRD's story set; a manifest without them still gets reviewed, and the missing IDs become the first finding). Every prototyping path exit produces one; for hand-crafted work the designer supplies it. The manifest may also carry unresolved check failures (the prototype method §5.3 sends them forward — treat them as pre-flagged findings, not surprises). Fidelity arrives from prototyping as dial settings, which collapse to the low / mid / high / coded label used here. No manifest → ask for it before reviewing — the manifest is what makes the review stage-appropriate. **Exemption:** the auto-triggered Design QA path (Ready-for-QA) derives its context from the Roadmap card + its file's 📐 Specs pages instead of a manifest. One artifact per review; no side-by-side comparisons.

## Three scenarios

| Scenario | Fires when | Lenses |
|---|---|---|
| **Stage-lens review** (Flow 2, step 4) | a screen headed to a pull request exits prototyping, hand-crafted work included, or the user asks for a review/critique (§ When it is required) | ds-lens + uno-lens + a11y-lens, in parallel |
| **Handoff gate** (Flow 3, H4) | a handoff package is about to publish — after rails propagation, before sign-off | same three lenses in parallel; uno-lens additionally checks the spec against what was just propagated to uno-storybook / uno-blueprint |
| **Design QA** (Flow 3, H7) | the Roadmap card hits `Dev Status: Ready for QA (RTT)` — spotted by a human today; the auto-trigger is not built (`docs/engineering/operations.md`) | design-qa solo: resolve the card's Figma file (its number in the title's `Card <n> & <m>`) → its 📐 Specs pages, walk the QA build against them with the Design QA checklist |

## When it is required

A review is required for a screen headed to a pull request, and at the two later
gates above (handoff, Design QA). Sketches and other prototypes exit on their
manifest line; review one when the designer asks.

## What a review judges

The workspace is a prototype estate: judge design-system fidelity, flows, accessibility, and whether a prototype communicates its intent. Auth, SSR and API hardening sit outside the frame.

## Lens dispatch — parallel, in-lane, stage-appropriate

Lenses run **in parallel** and stay in-lane — no lens comments outside its own scope. Each lens confirms the manifest's fidelity tier first and reviews at that depth:

| Fidelity | In scope | Exempt |
|---|---|---|
| low (FigJam flows, sketches, paper) | flow logic, structure, product intent, structural a11y (reading order, labeled steps) | tokens, components, visual polish |
| mid (interactive drafts) | the above + layout patterns, interaction behavior, terminology, content voice | token-level fidelity, prop correctness |
| high / coded | everything: tokens vs hardcoded values, real DS components with verified props, computed contrast, focus behavior, the hard rules | — |

What each lens applies (the rules live in the docs, not here):

- `reviewers/ds-lens` — coded artifacts: `check:ds-usage` escapes first, reported by rule ID as the checker gives them; then the redline check on the rendered page (`design-system/guidelines/foundations/craft-rules.md`); then components, layout and hierarchy vs the DS agent-views and `AGENTS.md` § Hard rules, for what no checker sees.
- `reviewers/uno-lens` — artifact vs PRD, its story set, and uno-blueprint constraints, queried live at review time (§ Story coverage). It also names sample data that contradicts the PRD: a row that breaks a stated rule or acceptance criterion (a flag for "2 Stuck notes" on students last seen outside the PRD's 3-week window) is a finding, with the row, the rule and the PRD line as evidence.
- `reviewers/a11y-lens` — `design-system/src/styles/Accessibility.mdx`: WCAG AA contrast, 44×44 targets, keyboard reach, focus order + visibility, semantic HTML / screen readers, color-not-alone, reduced motion. A design-system piece with behavior of its own is also judged against its interaction note (in the PR) and `docs/engineering/ui-sdk.md` § Done when; a missing note is a finding.
- `reviewers/design-qa` — the 📐 Specs pages' Dev Mode annotations (`docs/connectors/figma/overview.md`) + the Design QA checklist (Notion 🧩 Templates): components, tokens, spacing, typography, states, interaction behavior.

## Story coverage

uno-lens walks the PRD's story set against the artifact and marks every kept
story **built**, **deferred** (the manifest says so, and the dials explain it)
or **missing** (in scope by the manifest, absent from the artifact). A missing
story is a **major**: a required state the artifact skipped.

While walking, it reads with the six lenses
(`skills/uno-synthesize/references/story-set.md`), the data trail across roles
first. An edge it finds that no story in the set covers is a **story gap**: a new
`proposed` story, reported as an advisory with its re-entry point at
`uno-synthesize` (the story set and the PRD), not at the artifact. A story gap
stays advisory; the designer decides whether the set grows.

The coverage table (story · mark · evidence) travels with the verdict, so the
handoff can see which stories are still unanswered.

## Findings & severity

Every finding carries **severity · lens · evidence (what's in the artifact) · reference (the doc/rule it violates) · suggested re-entry point**. A `check:ds-usage` escape at level fail is a **blocker** (each of its rules is a hard rule broken); one at level warn is a **minor**. No evidence, no finding; low-confidence findings are omitted, not hedged — 3 strong findings beat 7 mushy ones. "What's working" is mandatory: 1–3 specific strengths with citations, so designers know what to keep. Zero findings is a valid result.

| Severity | Meaning | Effect |
|---|---|---|
| **blocker** | a hard rule broken, WCAG AA break, non-existent component or prop, spec contradiction | flips the gate; in Design QA, holds `Ready for Prod` |
| **major** | unjustified divergence from PRD / DS patterns, hierarchy skipping, missing required state, a kept story in scope and missing | flips the gate |
| **minor** | terminology drift, copy-case, polish, a story gap (re-enters at uno-synthesize) | advisory — travels with the artifact, never blocks |

**Touched-file debt.** A coded build that edits a file carrying recorded `check:ds-usage` debt fixes the escapes in that file before review passes. Compare the touched files with the recorded baseline; report remaining fail-level escapes as blockers and route their repair through the artifact workflow. The review remains diagnose-only.

## Verdict & re-entry

- **Stage-lens:** `Issues? = Yes` **only when at least one finding is major or above.** Yes → re-enter `uno-prototype` at the reflection (`reflect_learn`) — a failed review can invalidate the approach, not just the artifact; each finding's re-entry point says which (re-choose fidelity vs. content fix). No → "Ready to share?" stays the designer's call; review passing is necessary, not sufficient.
- **Handoff gate:** any major+ finding holds the publish; clean or minors-only → proceed to dev / PM / stakeholder sign-off.
- **Design QA:** findings go to dev as annotated issues *before* `Ready for Prod`; blockers hold it.
- Verdicts and sign-offs posted in Slack follow `docs/connectors/slack/overview.md` (channels + the two gates — never conflate them).
- Pushback on a finding → re-read the cited doc; concede or stand by it with reasoning. Never dig in on thin evidence.

## Quality bar

`reviewers/rubric-applier` scores each run against `docs/evals/rubrics/uno-review.md`.

| Check | Live review | Eval run |
|---|---|---|
| Diagnose-only hard gate | runs | runs |
| 0 out-of-lens findings | runs | runs |
| Actionability (severity + re-entry point) | runs | runs |
| Story coverage | runs | runs |
| Recall and precision ≥80% on the golden defect set | **eval only**: a live artifact has no planted flaws | runs |

In a live review the scoring step runs the first four rows and the report says recall and precision are scored only in eval runs. A review that skips the step says so in the report, with the reason.

Design QA target: ≥80% of spec-vs-implementation drift caught at Ready-for-QA rather than post-ship.
