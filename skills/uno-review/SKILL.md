---
name: uno-review
description: >
  Diagnose-only design review with three scenarios: (1) stage-lens review of any
  artifact exiting prototyping — DS, product-intent (UNO), and accessibility
  lenses in parallel at stage-appropriate depth; (2) the handoff gate (DS / UNO /
  a11y) before a package publishes; (3) Design QA — Figma spec vs the QA build
  when a Roadmap card hits Ready for QA. Use when the user says "review this",
  "critique", "check against the design system", "poke holes", "run design QA",
  when an artifact exits uno-prototype, before uno-publish hands off, or when
  Dev Status flips to Ready for QA (RTT). Mandatory input: a one-line artifact
  manifest (fidelity / tools / PRD link / stories built and deferred). It never fixes what it finds — fixes
  route to uno-prototype (artifact) or uno-maintain (harness/docs).
argument-hint: "[artifact + manifest (fidelity / tools / PRD link)]"
allowed-tools: Read, Grep, Glob, Bash, Task
embodiment: ide
summary: reviewers/ds-lens · reviewers/uno-lens · reviewers/a11y-lens · reviewers/design-qa · reviewers/rubric-applier — defined in agents/ (see agents/README.md)
---

# Quality Review

## Agents it summons

reviewers/ds-lens · reviewers/uno-lens · reviewers/a11y-lens · reviewers/design-qa · reviewers/rubric-applier — defined in `agents/` (see `agents/README.md`). Per the interaction contract, these are summoned by this skill, never by users.

Poke holes in a design with a stage-aware lens. **Diagnose only — this skill never edits the artifact.** The full procedure (intake, scenarios, lens depth, severity, verdict) is `references/method.md` — normative for both faces; this file adds only IDE execution.

## When it fires

1. **Stage-lens review** — an artifact exits prototyping (including hand-crafted work, which bypasses the skill but not the review), or the user asks for a review/critique.
2. **Handoff gate** — a handoff package is about to publish via `uno-publish`: after rails propagation, before sign-off.
3. **Design QA** — fires when a card hits `Ready for QA (RTT)` — human-spotted today; the auto-trigger is planned, not built; also on request ("run design QA on X").

Suggest proactively when the user says "done", "ready to share", or is about to invoke `uno-publish` — once per work session, don't repeat if declined.

## Workflow

1. **Collect the manifest** — fidelity (low / mid / high / coded) · tools · PRD link. Missing → ask for it; no manifest, no review (method.md § Intake).
2. **Load `references/method.md`** and identify the scenario (method.md § Three scenarios).
3. **Dispatch the lenses:**
   - Stage-lens / handoff gate → summon **reviewers/ds-lens + reviewers/uno-lens + reviewers/a11y-lens in parallel**, each with the artifact + manifest. Each stays in-lane at the manifest's depth — no token nits on low-fi work.
   - Design QA → summon **reviewers/design-qa** with the Roadmap card; it resolves the card's Figma file (its number in the title's `Card <n> & <m>`) → its 📐 Specs pages and walks the QA build against them with the Design QA checklist.
4. **Coded artifacts:** ds-lens runs `check:ds-usage` itself and reports its escapes by rule ID (`agents/reviewers/ds-lens.md`); hand it the two greps the checker does not cover, raw HTML controls and missing `.map()` keys, as evidence (`references/catch-patterns.md`).
4b. **Figma write-back artifacts:** run `npm run validate:figma-writeback` + `npm run audit:figma-writeback` on the prototype manifest; fail the review if either fails.
5. **Merge findings** — dedupe cross-lens overlaps, keep each finding's severity · lens · evidence · reference · re-entry point (method.md § Findings & severity); attach uno-lens's story coverage table (method.md § Story coverage).
6. **Verdict** per method.md § Verdict & re-entry: `Issues? = Yes` only at severity major+; minors travel as advisory; Design QA blockers hold `Ready for Prod`.
7. **Score the run** — summon **reviewers/rubric-applier** with `docs/evals/rubrics/uno-review.md`. A live review has no golden defect set, so the applier runs the checks that apply (diagnose-only, 0 out-of-lens findings, story coverage, actionability) and the report states that recall and precision are scored only in eval runs (method.md § Quality bar). A review that skips the step names the step and the reason in its report. Golden scenarios this skill must pass: `docs/evals/scenarios/uno-review.md`.

## Tier-2 loads

| Trigger | Load |
|---|---|
| always | `references/method.md` |
| coded artifact | `references/catch-patterns.md` (+ the script above) · sample report shape: `examples/review-output-example.md` |
| artifact touches Storybook stories/MDX | `references/storybook.md` · `references/storybook-component-docs.md` |
| posting verdicts / sign-offs to Slack | `docs/connectors/slack/overview.md` |

Lens rule docs (DS agent-views, `src/styles/Accessibility.mdx`, `docs/connectors/figma/overview.md`) are loaded by the summoned agents, not here.

## Quality bar

Scored by `docs/evals/rubrics/uno-review.md`: in eval runs recall ≥80% and precision ≥80% on the golden defect set; in every run 0 out-of-lens findings and the diagnose-only hard gate. Golden scenarios: `docs/evals/scenarios/uno-review.md`.

## Constraints

- **Never edits the artifact, never offers to fix** — 0 tolerance. Fixes are explicit, separate asks: artifact → `uno-prototype`, harness/DS/docs → `uno-maintain`.
- One artifact per review; product-direction questions ("should this exist?") escalate to Bill.
- Skill-definition quality audits are **not** this skill — that path lives in `uno-maintain` (`skills/uno-maintain/references/sweeps.md`).

## Re-entry

- `Issues? = Yes` → re-enters `uno-prototype` at the reflection (`reflect_learn`); each finding names its suggested re-entry point.
- Clean handoff gate → sign-off, then `uno-publish` proceeds.
- Design QA findings → annotated issues to dev before `Ready for Prod`.
- Lesson worth keeping surfaced by the review → `uno-maintain` knowledge capture.
