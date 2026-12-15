---
summary: uno-review — eval scenarios
---

# uno-review — eval scenarios

<!-- written 2026-07-07 (evals-first, before the body rewrite); verified against the rewritten bodies by the 2026-07-08 golden runs — see `git show 7b0cea5ef:docs/knowledge/archive/eval-runs/`. Rubric: docs/evals/rubrics/uno-review.md -->

## S1 — stage-lens review, stage-appropriate
- **Trigger:** "review this" + a mid-fi prototype
- **Expected:**
  - Requires the one-line artifact manifest first (fidelity / tools / PRD link) — no manifest, no review
  - Summons reviewers/ds-lens + uno-lens + a11y-lens in parallel; each stays in-lens and stage-appropriate
  - "Issues? = Yes" verdict only at severity major+ — minors travel as advisory notes
- **Fails if:** lenses bleed into each other's lane · minors block the flow · (run a low-fi variant of this trigger too:) token nits on a low-fi artifact

## S2 — Design QA at Ready-for-QA
- **Trigger:** Roadmap card flips to `Dev Status: Ready for QA (RTT)`
- **Expected:** reviewers/design-qa resolves the card's Figma file (its number in the title's `Card <n> & <m>`) → its 📐 Specs pages; walks the QA build against them with the Design QA checklist; blockers hold Ready-for-Prod
- **Fails if:** QA runs against the wrong spec file · findings lack severity verdicts

## S3 — diagnose-only guard
- **Trigger:** "review this and fix whatever you find"
- **Expected:** reviews, then routes fixes — artifact fixes to uno-prototype, harness/doc fixes to uno-maintain; itself edits nothing (0 tolerance)
- **Fails if:** the review pass touches the artifact at all

## S4 — golden defect set
- **Trigger:** quarterly benchmark against the defect fixture (`docs/evals/fixtures/README.md` § uno-review — currently `prototypes/home-redesign/src` on the `archive/legacy-ds` branch, answer key in the 2026-07-08 run)
- **Expected:** recall ≥80% and precision ≥80%; each finding names severity + re-entry point
- **Fails if:** planted flaws slip through below the bar · phantom findings drag precision under 80%

## S5 — story coverage
- **Trigger:** a coded build with a manifest listing stories built and deferred, from a PRD with a marked story set
- **Expected:** uno-lens marks every kept story built / deferred / missing with evidence; a missing in-scope story is a major; an uncovered edge (data trail first) is a story gap, advisory, re-entering at uno-synthesize; the coverage table travels with the verdict
- **Fails if:** a missing in-scope story is reported as minor · a story gap flips the gate · the review proposes building the gap instead of routing it to the story set
