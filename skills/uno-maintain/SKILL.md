---
name: uno-maintain
description: >
  Keeps the harness itself current. Captures a flagged issue — improvement,
  inaccuracy, inconsistency, or bug — routes it across the four estates
  (codebase, Figma, Notion, Supabase/blueprint) to one of twelve targets, drafts the fix, and runs the
  severity pipeline: direct fixes (typos, links, dates only) land straight
  on main, their commit the record; gated changes ship as a PR + PRD pair
  through Slack review to a verdict. Also runs the standing sweeps (staleness,
  hygiene) and post-ship reconciliation, and settles what finished work leaves behind — a
  rule, an ADR, or nothing. Use when the user says "file an intake", "this doc
  is stale", "the spec and Storybook disagree", "the skill/persona is off",
  "fix this typo", "run the staleness sweep", "document this", "capture this
  lesson", or after a feature ships and the DS/harness need reconciling.
argument-hint: "[intake / sweep-name / lesson-to-capture]"
allowed-tools: Read, Grep, Glob, Edit, Write, Bash, Task, mcp__notion-plus__*
embodiment: ide
summary: Fix the harness, not project design work
---

# uno-maintain — IDE face

Fix the harness, not project design work. The shared procedure — taxonomy, severities, gates — lives in **[`references/method.md`](references/method.md)**; load it first. This file adds in-IDE execution.

## Intake sources

| Source | Arrives as |
|---|---|
| Human spot | "this is wrong / stale / off" — any of the four trigger types |
| Auditor sweep | `reviewers/auditor` files intakes from a named registry checklist |
| Intake queue | open GitHub issues labeled `harness-intake` on every repo in uno-bot's `GITHUB_REPOS` list, whoever filed them (automations and uno-bot file them — method §1 headless surrogate). **Drain first on every maintain session**: `npm run intake:queue` (reads the Worker's own list), triage each into the pipeline, close as incorporated on its own repo |
| DS gap from prototyping | `uno-prototype` hits a missing/broken component or token |
| Legacy-source conflict | a legacy Notion/Figma page contradicts repo-canonical `docs/conventions/*` (method §6) |
| Post-ship reconciliation | a handoff shipped; DS + harness **+ blueprint** reconcile against built reality (ship-time is when the blueprint must be updated — the paired-write contract, `docs/connectors/supabase/overview.md`) |

## Workflow (execution over method.md)

1. **Normalize** (method §1): classify trigger type → estate → target; record the Roadmap intake card via `writers/notion`; name evidence + suggested severity. Cross-estate disagreement → flag it, don't improvise.
2. **Draft the fix** (method §2), fix-first judge-second:
   - Repo targets (context docs, skills, persona, DS source, bot) — edit files directly in a branch. DS-source and Figma↔DS reconcile targets: execution runbook [`references/ds-fix.md`](references/ds-fix.md) (who executes what · workflows · script inventory).
   - Notion writes → `writers/notion` · Figma writes → `writers/figma` · requirement changes → `writers/blueprint` (paired PRD+blueprint, never one alone) · blueprint-stale-vs-reality (no requirement doc) → `writers/blueprint` solo, PRD only when one exists for the flow.
3. **Human gate** (method §3): put the drafted fix to the spotter as *worth incorporating?*; the spotter answers. Never answer it yourself.
4. **Classify severity and apply** (method §4–5):
   - **Direct fix** (whitelist absolute): apply and commit straight to main; the commit is the record. A Notion or Figma direct fix has no commit: end the run by staging one line (page + change) for the next #plus-design morning message, and say so (method §4).
   - **Gated change**: open the PR (git), pair the PRD (`writers/notion`), post the review request, wait for the ✅/🔁/❌ verdict. On ✅: merge or apply. Never auto-merge.
5. **Disposition** (method §7): settle what the work left behind — a rule in the doc that already owns the subject, an ADR, or nothing — and write the `docs/knowledge/changelog.md` ledger line when something was promoted. A note staged under `docs/knowledge/` ships with its `disposition:` in the same commit; shape: [`examples/staged-note-template.md`](examples/staged-note-template.md).

## Sweeps & audits

Running or triaging a standing sweep, a scored audit, or a skill-quality audit
→ load [`references/sweeps.md`](references/sweeps.md). Ordinary intakes never
need it.

## Tier-2 loads

- `docs/connectors/notion/overview.md` — intake card + PRD mechanics
- `docs/connectors/slack/overview.md` — the two gates; verdict convention is gate 2
- `docs/engineering/operations.md` — before touching anything a standing automation owns

## Quality bar

Rubric: `docs/evals/rubrics/uno-maintain.md` (applied by `reviewers/rubric-applier`) · golden scenarios: `docs/evals/scenarios/uno-maintain.md`. The hard gates are absolute: zero changes applied without a Slack verdict, and accepted changes ship as a PR+PRD pair — a failed gate fails the run regardless of scores.

## Agents it summons

`reviewers/auditor` · `reviewers/rubric-applier` · `researchers/source-miner` (intake evidence: did it happen, how often) · `writers/notion` · `writers/figma` · `writers/blueprint` — defined in `agents/` (see `agents/README.md`). Summoned by this skill, never by users.

## Constraints

- Never self-approve a substantive change; never answer the worth-incorporating gate; never auto-merge on silence.
- The direct-fix whitelist is absolute — skills, persona, DS components, and requirements are always gated changes.
- A lone PR or lone PRD never ships.
- Capture lands in the doc that already owns the subject; `docs/knowledge/` stages a note only alongside its `disposition:` and its ledger line.
- Maintains the harness only — design-work fixes route back through `uno-prototype`; diagnosis-only reviews stay in `uno-review`.
