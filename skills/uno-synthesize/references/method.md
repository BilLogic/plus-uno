---
embodiment: ide
summary: uno-synthesize — the procedure SKILL.md loads on invocation.
---

# uno-synthesize — method

<!-- Runtime-neutral core, loaded by SKILL.md on invocation.
     Golden scenarios: docs/evals/scenarios/uno-synthesize.md · rubric: docs/evals/rubrics/uno-synthesize.md -->

Distill context that already exists into documented findings, then — only on the
designer's explicit go — a checked story set and a PRD with its paired uno-blueprint
write. Two exits, both successes: a drafted PRD, or documented evidence to sunset or postpone.

## Scope — distill, don't generate

- Synthesize owns ingesting/condensing **existing** context and everything from the
  findings doc onward. Generating **new** evidence — new data queries, user studies,
  SME conversations — is uno-research. Boundary test: does the context exist yet?
- Data rule: ingesting a prior analysis or report is synthesize; running new queries
  against raw data is research, regardless of whether the data existed.
- **Match depth to the ask.** "What did people say in this thread?" gets a scoped
  summary with attributions — no findings doc, no PRD ceremony. The full pipeline
  below is for synthesis aimed at a build/no-build decision.

## Entry — one fuzzy sentence

Someone who is not a designer can start here with one sentence ("tutors should
get a reminder before a lesson"). Synthesize is the front door for it, and it
gathers before it asks. The estate's own records are existing context, so
reading them is ingestion; new queries, studies and interviews stay research.

1. **Ground the ask.** Read what today's estate holds on it: the Flows and Screens
   (`design-system/agent-views/flows/index.md`, then the matching Flow and the Screens it crosses), the
   Storybook components, the blueprint rows for the path, and the Roadmap cards
   and PRDs near it. Done when the grounding note names each of the four with
   what it held, or "nothing found".
2. **Check the ask against today's rules.** Set the sentence beside the
   limits, deadlines, validations and actions those records already carry (a
   24-hour due rule, an existing Remind action). Show the person each finding:
   what the ask says, what today's rule says, the cite. A conflict is a decision
   (§ Asking). A rule the records only propose is labeled `proposed`, as a
   question rather than a fact.
3. **Carry the grounding note into §1 as a source**, then run the pipeline.
   Match depth to the ask.

## Asking — decisions say so

Each question the designer decides (enough context, worth pursuing, goal and
audience, a story mark, a conflict with today's rules) opens with **Your call:**
and offers a recommended answer with its one-line reason, so a person who
is not a designer can accept it in one reply. A question of fact goes to the
sources first and to the person second.

## Drafts stay in chat when writes can't land

**Draft-only** runs when writes are declined or unavailable (no connector, the
designer says no). The findings doc and the PRD stay in chat, labeled
`draft-only`, and the run continues through every step; the PRD in the
conversation is a PRD for the prototype hand-off. Say once what was not
written. The paired write (§5) is listed as pending with its payload, so
neither half lands alone.

## 1 · Ingest

Sources arrive as threads, transcripts, meeting notes, docs, analytics pulls, and
designs — via a connector where one exists, pasted or exported text otherwise. Never
claim a connection that isn't there; work from what the designer provides. From every
source, extract: notes, goals, constraints, designs, timeline — what was actually
said or measured, never what you assume.

## 2 · Findings & Takeaways — the toll gate

Every gathering path (thread summary, ingested docs, data analysis, interview raw
material) converges on a documented **Findings & Takeaways** doc — Notion, Research
& notes DB — before any judgment. Documentation is the toll gate, not an afterthought;
it is what makes multi-pass gathering additive instead of circular.

Structure: key points · decisions (with who, when known) · action items · user flows ·
screen list · open questions · people/SMEs involved · recommendation.

Traceability discipline — the faithfulness spine:

- Every claim cites its source (thread, page, file, speaker, query result). No source,
  no claim. One invented finding fails the whole run.
- Every provided source appears in coverage. If a source contributed nothing, say so —
  never let one silently drop out.
- A designer-asserted claim the sources don't support is **not a finding**. Flag it as
  unsupported and park it in open questions as a uno-research candidate — never
  launder an assertion into evidence.
- Genuine unknowns go to open questions, never guessed. Attribute decisions only when
  the source makes the owner clear.

## 3 · STOP — the designer's two gates

After the findings doc, **stop**. Two sequential judgments follow; both are the
designer's calls, never the agent's:

1. **Enough context?** No → name exactly what's missing and loop back to gathering
   (more ingestion here, or hand to uno-research for new evidence). Findings
   accumulate across passes.
2. **Worth pursuing?** Three outcomes — never default to yes:
   - **Yes** (explicit) → draft the story set, then the PRD (§4).
   - **No** → the findings doc plus its reasoning IS the deliverable: documented
     evidence to sunset or postpone, reusable when the idea resurfaces.
   - **Not sure** → a context deficit, not a soft no — loop back to gathering.
     Never force a call on thin evidence.

The agent recommends (the findings doc's recommendation section) and asks the gate
questions as decisions (§ Asking); it never answers them. Drafting a PRD on anything short of an explicit
yes is a scenario failure.

## 4 · Story set, then PRD

**Query `uno-blueprint` first (ADR-021).** The current-state section, every
downstream-effects claim and every role in the story set cite blueprint rows, not
memory — a PRD that describes today's journey from priors is the failure ADR-021
exists to prevent. Routing when a card and the blueprint disagree:
`docs/connectors/supabase/overview.md` § Two sources, one time axis.

**4a · Story set — the designer's third gate.** Load
[`story-set.md`](story-set.md) and draft the set: main stories from the documented
user flows, then edge stories from walking each main story through the six lenses,
the data trail across roles included. This is the one place synthesize proposes
rather than distills: a story no source states is marked `proposed` and stays a
question until the designer marks it. The step is done when every main story ×
lens cell holds a story or a reason, and every story carries the designer's mark. Offer **keep the recommendations** as
the default, so a long set takes one reply (`story-set.md` § The designer's check).

**4b · PRD.** Draft from the documented findings and the checked set — reuse,
don't re-derive: findings → summary / problem / goals; kept stories → user stories;
kept stories and action items → acceptance criteria; user flows + screen list → requirements & scope; deferred
stories and open questions carry over; cut stories go under scope. Every key PRD
claim traces to a documented finding or a kept story (target: 100%).

Instantiate from the Notion PRD template (see `docs/connectors/notion/page-writing.md` —
templates are referenced, never duplicated). Draft first and let the designer
refine; instantiate/file only on approval.

## 5 · Acceptance — the paired write

On PRD acceptance, **in the same action**:

1. Write the structured distillation — the kept stories, user flows, screen
   list — to uno-blueprint, each kept story as a path
   (`docs/connectors/supabase/overview.md` § Where user stories live).
2. **PRD and blueprint update together.** A lone write to either is a defect and a
   rubric hard-gate failure.
3. Move the project's Roadmap card to `Design Status: Ready for Design` —
   exact-match existing select options; never create options, pillars, features, or
   OKR relations (`docs/connectors/notion/overview.md`).

Blueprint writes in an accepted-PRD context are pre-authorized; any other blueprint
edit routes through uno-maintain. A draft-only run does steps 1 and 3 as pending.

## Variant — update summary (retrospective)

When a shipped change (e.g. a DS component update) needs distilling, produce an
**update summary** — a retrospective, not a PRD: what changed · why (link the PRD /
driving frame) · visual & behavioral impact · migration/usage notes · where to see
it. Report only changes the PRD / PR / Figma actually show — never invent change
items. Same faithfulness rules as §2.

## Quality bar

- `docs/evals/rubrics/uno-synthesize.md` — faithfulness (one hallucination =
  automatic fail) · coverage · template conformance · traceability; paired write and
  schema validity are hard gates.
- `docs/evals/scenarios/uno-synthesize.md` — the four golden scenarios every change
  to this skill must keep passing.
