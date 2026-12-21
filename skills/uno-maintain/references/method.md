---
embodiment: ide
summary: uno-maintain — the procedure SKILL.md loads on invocation.
---

<!-- The procedure, loaded by SKILL.md on invocation. Runtime-neutral: no IDE tool names, no Slack mechanics; where a role is named (writers/*, auditor) SKILL.md owns HOW it's dispatched. -->
<!-- Source flows: Flow 4 (intake & proposal) + Flow 5 (review & approval), PLUS UNO Workflow board. -->

# uno-maintain — method

Keep the harness itself current. One pass per issue: **capture → route → draft → human gate → classify → apply or propose.** Separation of powers is the design: humans observe and *decide*, the agent drafts and *executes*, the bot packages and *routes*. No step self-approves.

## 1 · Intake — normalize the observation

Every intake is one of four **trigger types** — improvement (could be better) · inaccuracy (says something wrong) · inconsistency (two sources disagree) · bug (behaves wrongly) — routed to one of **12 targets across 4 estates**:

| Estate | Target | Fix action |
|---|---|---|
| Codebase | product context / stories | fix `docs/product-and-service/*` + `GLOSSARY.md` |
| Codebase | harness doc stale / wrong | fix `docs/product-and-service/*` (non-product) + `docs/conventions/*` — repo-canonical, ADR-017 |
| Codebase | a skill isn't useful | refine the skill (`skills/*`) |
| Codebase | UNO off-role / personality | tune persona / instructions (AGENTS.md, embodiment deltas) |
| Codebase | Storybook inconsistent / bug | fix the design system (`design-system/src/**`) |
| Codebase | uno-bot misbehaving | fix uno-bot (`agents/uno-bot/**`, its bot skills) |
| Figma | spec out of date | update the Figma spec pages |
| Figma | components out of date | update the Figma component library |
| Notion | requirement / story changed | update PRD **+ blueprint together** — paired, never one alone |
| Notion | behavior / spec wrong | correct the doc **+ flag its owner** — fixing the artifact alone isn't enough |
| Notion | doc stale or missing | author / refresh the doc |
| Supabase | blueprint stale vs operational reality (journey changed, no requirement doc involved) | update the blueprint via `writers/blueprint` — pair a PRD only when a requirement doc exists for that flow (`docs/connectors/supabase/overview.md` § Two sources) |

The taxonomy is the harness map — when a new component joins the harness, this table must grow. A new design-system component follows `design-system/guidelines/documentation-ia.md` § Adding a component.

**Record:** an intake lives as a **Roadmap DB card** — `Product Pillar: Universal`, lifecycle in the `Intake Status` property (card mechanics: `docs/connectors/notion/overview.md`). Every intake names its **evidence** (file / frame / message link) in the card body and a **suggested severity**. Separate from Decisions DB **Evidence** (URL property on durable design/product decisions).

**Headless surrogate:** automations that run without Notion access file
their intakes as GitHub issues labeled `harness-intake` (transport contract:
`scripts/prompts/references/headless-intake.md`). The queue covers every repo
in uno-bot's `GITHUB_REPOS` list, whoever filed the intake. That multi-repo
queue feeds THIS pipeline: every maintain session's intake step starts by
draining it — `npm run intake:queue` reads every listed repo —
triaging each open `harness-intake` issue into a Roadmap card (or straight
into §2–§4 when acted on immediately), then closing it as incorporated. An
unwatched surrogate queue silently defeats every sweep that files into it.

**Cross-estate inconsistencies are a known open area.** When two estates disagree, decide which side is believed wrong (DS precedence: uno-storybook > Core library > Figma spec pages), route there, and **flag the intake as cross-estate** — don't improvise a routing convention.

## 2 · Draft first, judge second

Draft the concrete fix on every path *before* worth is judged. Drafting is cheap; it buys the human a concrete evaluation instead of a speculative one. Never reorder these steps.

**When the fix edits harness prose — this constitution, a skill, a convention, an
agent doc — load the `writing-for-agents` skill and review the draft against it
before the gate.** Two questions carry most of the weight. *Is this a no-op?* — an
instruction the model already obeys by default pays context to say nothing, and
the test is whether behavior changes versus the default, settled by running it
rather than by debate. *Is this a ban that could be a target?* — a prohibition
makes the forbidden behavior more available, so state what to do and let the
banned thing go unspoken. `npm run check:negation` counts the bans mechanically;
the no-op test is judgment and lives here.

## 3 · The human gate — "worth incorporating?"

Answered by the **spotter** (fallback: the designated maintainer) — never by the agent. Present the drafted fix and ask it.

- **No** → end: no change needed. Discard the draft; keep the intake card trail.
- **Yes** → classify its severity (§4).

## 4 · Severity classification

- **Direct fix — trivial. The whitelist is absolute:** typos · broken links · stale dates · pure formatting — nothing else. A direct fix may **never** touch skill definitions, the persona, DS components, or requirements, no matter how small the diff. Apply directly — no PR/PRD, no verdict — as a commit on main whose message names the target and the change; the commit is the record. A direct fix to Notion or Figma has no commit, so it is recorded as one line in the next #plus-design morning message, naming the page and the change; it rides in that message's fixes section (`docs/connectors/slack/overview.md`), and there is no separate digest.
- **Gated change — substantive:** everything else → the pipeline in §5.

## 5 · Gated change — PR + PRD → verdict

1. **Pair, never one alone.** Open the PR *and* pair it with a PRD carrying the rationale — reviewers see *why*, not just *what*. A lone PR or lone PRD never ships.
2. **Review post** to the design review channel (`docs/connectors/slack/overview.md`): self-sufficient — one-line summary, PR + PRD links, suggested reviewers. Assume the reviewer never opens the PR.
3. **Verdict** from a routed reviewer, machine-parseable per `docs/connectors/slack/overview.md` gate 2 (approve / request-changes / reject — the emoji vocabulary lives there, not here). One approve applies any change, persona and DS components included. No verdict in 2 working days → re-ping the suggested reviewers once; 4 working days → escalate to the design lead. **Never auto-merge on silence.**
4. **Execute on approve only.** Merge the PR or apply the update, then reply in the review thread with what was applied — a non-code apply has no merge commit, so that reply is its record.
5. **🔁** → revise and re-enter at drafting (§2); each round gets a fresh, complete post. **❌** → record why in the thread so the idea isn't silently re-raised.

## 6 · Standing intake paths

- **Handoff rails propagation (from uno-publish):** arrives **pre-authorized** — the designer-confirmed handoff plus its three sign-offs replace the worth-incorporating gate and the verdict. Execute the paired PRD + blueprint write per `docs/connectors/supabase/overview.md` and reply in the handoff thread with what was applied. This is the only intake that skips §3/§5.

- **Conventions are repo-canonical** (decision 2026-07-07, ADR-017): `docs/conventions/` wins every conflict. A legacy Notion playbook page that contradicts a conventions file is the stale artifact — file an intake to banner it as superseded (the faces route the Notion write); never "re-sync" the repo to match it, never fix the drift silently.
- **Standing sweeps:** Figma hygiene · conventions integrity (agents↔docs cross-references both ways, path rot; run by hand from `skills/uno-maintain/references/staleness-sweep.md`) · Notion comment sweep; `docs/engineering/operations.md` registers the automated ones. Each sweep files one intake per finding into this same pipeline.
- **Post-ship reconciliation:** every shipped handoff triggers a reconcile of DS + harness + blueprint against built reality — routine, not exceptional. Three repo checks are maintain duties, run per shipped card in the session that handles the ship:
  - `design-system/` stories/MDX reflect the shipped surface where they reference it;
  - harness docs (`docs/product-and-service/*`, conventions, skill references) describe post-ship behavior as current;
  - deployment/marketplace references (per uno-publish's references) resolve to live URLs.

  The **blueprint** reflecting the shipped change (`docs/connectors/supabase/overview.md` § Two sources — ship-time is when "blueprint wins vs shipped docs" becomes true) is uno-bot's job, `blueprint-shipped` (`agents/uno-bot/src/blueprint-upkeep/`): each end of day it weighs the cards that reached `Dev Status: Deployed`, and a card that changes the service gets a **blueprint revision** card in the next morning's sweep at the card's place, written `live` when a Contributor or Bill approves it in its Review pop-up. A shipped change the job stays silent on — no confident scenario match, or a step or lane only a person adds — goes through `writers/blueprint`. Grow the check set here.

## 7 · What the work leaves behind

Significant work — a non-trivial fix, a gotcha, a decision worth preserving — leaves **a rule, an ADR, or nothing**; `AGENTS.md` § Conventions is the contract and `docs/knowledge/INDEX.md` its detail. This step answers it in the same change as the fix.

1. **Name the disposition.** A **rule** when an agent would behave differently knowing it — the line lands in the doc that already owns the subject, where the next agent is reading anyway. An **ADR** when the call is hard to reverse *and* surprising without its context *and* a real trade-off, all three. Otherwise **nothing**: git keeps the trail, and dropping a finding worth less than the context it costs is the ordinary outcome.
2. **A note staged under `docs/knowledge/` declares `disposition:` and `disposition-target:` from the moment it is written** (`npm run check:knowledge-disposition`). It is a receipt for content that already landed, so the next sweep clears it.
3. **Write the ledger line** in `docs/knowledge/changelog.md` — one per promotion, so adoption is visible rather than implied.
4. A disposition that edits `AGENTS.md` or the persona is a gated change — the gate in §5 applies.

A learning that survives only in the chat transcript is a capture failure.
