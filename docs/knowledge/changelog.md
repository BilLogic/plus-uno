<!-- Tier 2 (on demand) — the rule-adoption ledger for this folder. Append; do not rewrite history. -->
# Disposition ledger

One line per note that became a rule or an ADR. The
2026-04-19 harness audit's own P2 finding was that no such trail existed —
"the knowledge layer captures lessons well, but there is no visible
lesson-to-rule adoption trail" — so promotions happened invisibly or not at all.
This is that trail. The contract it serves is `INDEX.md`.

## 2026-08-26 — the knowledge sweep (#172)

15 live files reached a disposition; `archive/` (30 files) was ruled out of
scope and left untouched. Four promotions, two conversions, nine deletions.

**Promoted to rules**

- `lessons/ui-patterns.md` → `docs/engineering/coding.md` § Known gotchas — one Router provider per tree, and how a shell mounted under a prefixed route finds its content.
- `lessons/2026-07-10-harness-consistency-sweep.md` → `docs/engineering/coding.md` § Renames — a rename is finished when `validate-doc-links.sh` passes.
- `lessons/2026-08-25-storybook-vitest-setup-import-race.md` → `docs/engineering/coding.md` § Known gotchas — a setup-file import failure with a bogus `SyntaxError` is a mid-run Vite re-optimize; pin the dependency in `optimizeDeps.include`.
- `preferences.md` → `docs/engineering/setup.md` § Prototype conventions — the pinned Font Awesome jsdelivr URL. Its other six entries were already AGENTS.md hard rules or ADRs 002/003/004/009, and the capitalization rule already lived in `design-system/guidelines/foundations/content/language.md` § Mechanics.

**Converted to ADRs**

- `lessons/2026-08-06-slack-app-token-and-cli-setup.md` → ADR-024, Slack app configuration is a one-way door.
- `research/2026-05-20-cloud-hosting-options.md` → ADR-014's **Why**, which had said "rationale not recorded in-repo" while the rationale sat unread in this folder.

**Deleted**

`ideations.md` · `lessons/ds-compliance.md` · `lessons/integration.md` ·
`lessons/agent-patterns.md` · `lessons/2026-07-16-claude-vertex-cron-first-run.md`
— every entry either shipped, was superseded by ADR-013/016's harness rewrite, or
was a postmortem whose fix is now permanent in code. The old `changelog.md` and
`INDEX.md` contents went with them; both files were repurposed rather than deleted
because the folder needs a contract and a ledger.

**Archived** — moved to `archive/`, which is itself a disposition

`archive/2026-04-19-harness-audit.md` — its own closing note asks that it not be
deleted and prescribes a counter-lesson instead; that instruction is honored. It
is archived rather than kept live because all three things it audits (`.agent/skills/`,
`docs/rubrics/`, `hd-config.md`) are absent from the repo, so every finding resolves
to nothing.

`archive/2026-05-20-user-flow-friction-audit.md` — an authored deliverable with a
named author and audience, not accumulated sediment. Its three high-leverage fixes
shipped in v2; it produced no standing rule and no decision needing an ADR, so it is
kept as a record rather than promoted.

**Enforced by** `npm run check:knowledge-disposition` (`scripts/check-knowledge-disposition.mjs`).

## 2026-10-14 — the history cleanup

The archive rule changed: `archive/` holds a superseded doc only while something
live cites it as its decision trail. Nothing did, so all 32 archived files were
deleted — `bot-v1`, `mode-era`, `uno-compound`, `uno-review`,
`figma-vendor-notes`, the agent persona, the v2 Figma sync workflow, and both
audits above. The harness audit's request to be kept is overruled by that rule;
its P2 finding survives as the quote that opens this ledger. Git keeps every
file. `archive/eval-runs/`, archived the same week, stays: `docs/evals/` and
the blueprint integration cite it.

## 2026-11-05 — the old component language is a hard ban

`check:ads-language` stopped being a ratchet: its baseline record is deleted and
every rule allows zero. The last rows cleared at the source — `size` props now
take pixel values or `spacing` (Table, Object, LoadingGif, StatusIndicators,
UserAvatar, TrainingProgressCard, the tutor-revamp kit), the screen overlay is
the Blanket everywhere it was called a scrim, and the stale Rovo and surface
container wording is gone. One named carve-out remains: the two token files that
define `--color-scrim` may keep the word until token removal is decided.

## 2026-11-12 — Figma Core clipping and layout audit

The audit of Figma Core's docs pages (clipping, section hugging, absolute layout, unbound spacing, hand-built blocks) landed with the fix runs. Its one durable lesson, how to run a bulk Figma fix safely (node-count guard, saved before and after shots, per-minute limit), went to `design-system/guidelines/figma/mcp-guide.md` § Bulk fix runs. The findings file stays only as the receipt; the next sweep deletes it.

## 2026-11-13 — touched-file debt at review

`skills/uno-review/references/method.md` now makes recorded escapes in edited files review blockers until the build pays them down. Review still diagnoses; the artifact workflow repairs. Stale examples and the blueprint instance count were corrected at their sources.

## 2026-11-13 — DS vocabulary loads on demand

Design-system terms moved from GLOSSARY.md to `docs/conventions/design-system-glossary.md`, disclosed through read_reference for uno-bot and pointed to by the root glossary and DS entry guide. The root keeps product, estate and harness terms; existing component definitions are retained and missing foundation vocabulary is sourced to its owning pages.

## 2026-11-13 — existing DS decisions in the ADR trail

The harness round records the merged Panel, Radius and drag decisions in ADR-044 through ADR-046. ADR-036 points to the Bootstrap removal; ADR-038 marks its historical pattern and radius names as corrected. No component behavior or ruling changes.

## 2026-11-13 — routing and authoring conventions

The animation load points to the generated event-to-token library, and rule 5 names the drag exception recorded in ADR-046. Setup owns the fresh-origin/main branch rule. Page documentation and the illustration kit carry the existing soft skeleton-bar convention; the component overview drops the vendor-name map.

## 2026-11-26 — plans, todos and the archive retired

`docs/plans/`, `todos/` and `docs/knowledge/archive/` (including `eval-runs/`) were deleted; the `archive` disposition went with them, leaving rule, ADR, or nothing. Deleted work lives in git history, and specs and tickets live in GitHub Issues. A citation to a deleted file reads `git show 7b0cea5ef:<path>`; the Review pop-up's shared anatomy moved to `docs/connectors/slack/shapes.md` § The Review pop-up.

## 2026-12-08 — Storybook gate: a hang and two flakes, two not reproduced

The gate's one hang left a story file unnamed at the job's time limit; the stall watchdog in `scripts/lib/storybook-watchdog.mjs` now ends such a run and names the file (rule in `docs/engineering/setup.md` § The Storybook gate). Frame's "Floating Sidebar Escape At 768" failed every local run and is fixed in its story (rule in `docs/engineering/coding.md` § Stories and tests). Two findings stay open, recorded here rather than guessed at:

- **NotificationItem stall, not reproduced.** Tried: `NotificationItem.stories.jsx` alone, 20 runs in a row, all passing. Not tried: a full parallel run in the CI container, with that file in order after `MotionStageNeverBlank.stories.jsx`, which is where it stalled.
- **TutorRecord "Test: remove modal confirmation and dismissal" (dialog not found), not reproduced.** Tried: the file alone, 20 of 20 passing, and the test under CPU throttling (8x, 12x and 18x, all passing; at 25x the whole test times out instead). The story is unchanged.

## 2026-12-09 — Storybook gate: the Tutor record remove-modal flake, reproduced and fixed

The TutorRecord "Test: remove modal confirmation and dismissal" failure left open above is reproduced and fixed in its story; the rule went to `docs/engineering/coding.md` § Stories and tests (wait for the old menu to leave before reopening). Reproduced by running the test as 200 copies across eight story files in one run, so the pages load each other: 6 failures in 800 before the fix, 0 in 1,200 after, and the story file passed 20 runs in a row. What an instrumented copy of the play observed in each failure: the More actions button was clicked while the last menu was still leaving (`data-closed`, `data-ending-style`); the query returned that menu's Remove row; that menu then left the document, and only afterwards did the trigger report `aria-expanded="true"` and a new menu mount. The row the play clicked was no longer in the document, so nothing opened. In the passing runs the trigger reported open before the old menu left, and the same menu reopened in place. The trigger button stayed the same node throughout, so nothing above the menu remounted, and a person cannot click the leaving menu's rows (`pointer-events: none` while it leaves). SupervisorHome's Kind filter test reopened its menu the same way and now waits too.

## 2026-12-09 — Storybook: reduced motion stays inside each story

Seven story files set the reduced-motion preference for the whole test page, which reached every story file running beside them: Progress indicator's "Timed" story failed once in three local full runs, and every time with the preference set around it. Those stories now prove reduced motion inside their own document, and the page-wide command is gone (rule in `docs/engineering/coding.md` § Stories and tests). `check:storybook -- --update` now refuses to lower the suite-size floor. One finding stays open:

- **MotionTransitions drag stories, not reproduced.** Tried: the file alone, 20 of 20 passing; three full `check:storybook -- --update` runs, all three drag stories passing; ten runs of the file beside the 72 other story files in `design-system/src/styles/` and `design-system/src/components/forms-and-inputs/`, 10 of 10 passing. The local install trailed the lockfile (Vitest 5.1.0 against 5.1.2, Playwright 1.65.0 against 1.65.1, Storybook 10.6.7 against 10.6.9). Known since: those stories read the preference once, when they render (`useReducedMotion` from `motion/react`), so a leaked setting only sends them down the reduced path, which passes. The cause is still open, and the stories are unchanged.

## 2026-12-09 — Storybook: the Colors stories prove color scheme and contrast inside their own document

The Color "Modes" and "FromToolbar" stories were the last to emulate a media preference for the whole test page, which reached every story file running beside them. They now apply the stylesheet's own `prefers-color-scheme` and `prefers-contrast` rules to the story's document and stub that window's scheme query (`storybook-docs/lib/color-preferences.js`), and `colorPreferencesFor` fails unless a rule written for `<html>` applies (rule in `docs/engineering/coding.md` § Stories and tests), as `reduceMotionFor` already did. The `emulateColorPreferences` runner command and its helper are deleted, and the story-media test (renamed from the story-motion one) bans page-wide color-scheme, contrast and forced-colors emulation as it did reduced motion. Each new assertion was seen to fail with the stylesheet rule or the resolver broken.
