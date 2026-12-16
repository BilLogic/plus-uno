---
name: uno-synthesize
description: >
  Distills gathered context — Slack thread exports, interview transcripts,
  meeting notes, analytics pulls, docs — into a documented Findings & Takeaways
  doc and, on the designer's explicit go, a checked story set (main and edge
  user stories) and a PRD with its paired uno-blueprint write. Also the front
  door for one fuzzy sentence ("tutors should get a reminder before a lesson"):
  it grounds the ask in the Flows, Storybook, blueprint and Roadmap itself. Use when the user says "synthesize this", "summarize the findings",
  "what are the takeaways", "what did people say", "what would we build",
  "draft the PRD", "write the user stories", "what are the edge cases",
  "write the update summary", or has collected raw context
  that needs distilling toward a build/no-build decision. Ingests existing
  context only — running new queries against raw data is uno-research.
argument-hint: '[sources-to-distill | "draft the PRD"]'
allowed-tools: Read, Grep, Glob, Write, Task, mcp__notion-plus__*
embodiment: ide
summary: The procedure lives in references/method.md (always load): ingest → findings toll gate → STOP at the designer's two gates → story set → PRD → paired
---

# uno-synthesize — IDE face

The procedure lives in [`references/method.md`](references/method.md) (always load):
ingest → findings toll gate → STOP at the designer's two gates → story set
(the third gate) → PRD → paired blueprint write. This file adds only IDE execution — sources, tools, and the agents
this skill summons.

## When to use / when NOT

- **Use** for a one-sentence ask from someone who is not a designer: it starts
  at method § Entry and no other skill is needed first.
- **Use** when context already exists — a pasted thread, transcript, notes, a prior
  analysis, referenced docs — and needs distilling: a scoped summary, a findings
  doc, a PRD, or a shipped-change update summary. Match depth to the ask
  (method § Scope): a quick "what did people say?" gets a summary with
  attributions, not the full pipeline.
- **NOT** for generating new evidence — new data queries, user studies, SME
  sourcing, codebase exploration → `skills/uno-research`. Not for building from an
  accepted PRD → `skills/uno-prototype`.
- Boundary test: does the context exist yet? For data: ingesting a prior analysis
  is synthesize; running new queries is research.

## Sources — how context arrives here

Connected MCPs and their tools are listed in `docs/connectors/overview.md`; sources
without a connector here arrive as pasted text or an exported file/query result.
Say so — never claim a connection that isn't there.

| Source | Path in |
|---|---|
| Notion pages | `mcp__notion-plus__*` or paste |
| Figma frames | Figma MCP or link/paste |
| Slack · Zoom · Gmail · Box · Clarity · Metabase | paste / export only |
| Local files, repo, research briefs | `Read` / `Grep` / `Glob` |

## Execution — method steps → IDE actions

| Method step | In the IDE |
|---|---|
| Entry · Ground, check the ask against today's rules | `Read` the Flows index and agent views and `design-system/agent-views/`; Storybook MCP when connected; blueprint read (`docs/connectors/supabase/overview.md`); Roadmap cards and PRDs via `mcp__notion-plus__*`; show the rule findings in chat |
| 1 · Ingest | `Read`/`Grep`/`Glob` local material; pull referenced Notion pages via `mcp__notion-plus__*` |
| 2 · Findings doc | summon **writers/notion** → Findings & Takeaways on the project hub's Research subpage |
| 3 · STOP | present findings + recommendation; ask "enough context?" then "worth pursuing?"; wait for the designer |
| 4a · Story set | **query uno-blueprint first** (Supabase MCP read, `docs/connectors/supabase/overview.md`) for the scenarios/paths/steps the PRD touches — its lanes and cells supply the roles and the data trail, and the PRD's current-state section cites the same rows, not memory; load `references/story-set.md`; draft main and edge stories inline; ask the designer to mark each keep / defer / cut; wait |
| 4b · PRD | draft from the findings and the marked set inline for refinement; on approval, summon **writers/notion** → instantiate from the PRD template |
| Draft-only | no Notion or Supabase write tool, or the designer declines: keep findings and PRD in chat, label `draft-only`, continue to the prototype hand-off |
| 5 · Paired write | on acceptance, summon **writers/blueprint** → the kept stories, flows and screens to uno-blueprint **in the same action** as the PRD write; Roadmap card → `Design Status: Ready for Design` |

No-go and not-sure outcomes at step 3 are deliverables too — see method § 3.

## Agents it summons

`writers/notion` · `writers/blueprint` — defined in `agents/` (see
`agents/README.md`). Per the interaction contract they are summoned by this skill,
never by users. writers/blueprint enforces the paired-write contract; writers/notion
enforces convention surfaces and exact-match selects.

## Tier-2 loads

| When | Load |
|---|---|
| always | `references/method.md` |
| step 4a, the story set | `references/story-set.md` |
| any Notion write | `docs/connectors/notion/overview.md` |
| any blueprint read or write | `docs/connectors/supabase/overview.md` + `docs/connectors/supabase/blueprint.md` + `docs/connectors/supabase/blueprint-navigation.md` |
| a findings page | `docs/conventions/writing.md` § Findings pages |

## Quality bar

`docs/evals/rubrics/uno-synthesize.md` scores every run — one hallucinated finding
is an automatic fail; PRD + blueprint updating together is a hard gate. Golden
scenarios: `docs/evals/scenarios/uno-synthesize.md`.

## Constraints

- Distills, drafts, and recommends; never makes the go/no-go call and never
  implements code.
- Stays scoped to the provided context — expanding into adjacent evidence-gathering
  is uno-research's job.
- All external writes go through the writers; follow `docs/connectors/notion/overview.md` (never invent select options).

## Hand-offs

- PRD accepted (paired write done, or draft-only in chat) → `skills/uno-prototype`
  (Flow 2 entry); the story IDs travel with the PRD, and the prototype's Depth
  dial picks from them. A run that began at method § Entry says so in the hand-off,
  because its review runs before any board is shown (`skills/uno-prototype`
  method §5).
- Not worth pursuing → the documented sunset/postpone evidence closes the flow.
- Not sure / thin evidence → more gathering, or `skills/uno-research` for new
  evidence.
- Learning surfaced → `skills/uno-maintain` (knowledge capture).
