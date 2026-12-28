---
embodiment: ide
summary: uno-prototype — the procedure SKILL.md loads on invocation.
---

<!-- Runtime-neutral core — loaded by SKILL.md on invocation.
     No IDE tool names, no Slack formatting here; execution specifics live in SKILL.md. -->

# uno-prototype — method

Turn a written requirement into a design artifact. UNO's role depends on the
deliverable's execution mode: for external-tool routes UNO is the **prompt
engineer, not the generator** — the spec is the output, the external tool
generates. Where UNO itself holds the medium (an in-chat text sketch, a
connected design tool driven through its gated writer), producing directly is
legitimate — the rule's target is hand-faking what a tool must render, never
delegated production through sanctioned channels. Hi-fi builds UNO makes
directly, against `uno-storybook`. Critique belongs to uno-review; sharing and
handoff to uno-publish. The hand-craft path bypasses this skill by design —
but nothing bypasses the stage-lens review.

## 0. PRD gate: sketch freely, build with a PRD

**A sketch needs no PRD.** A sketch is throwaway work made to think with: a flow
map, a wireframe, a concept image, a canvas, or rough code in `prototypes/`.
With no PRD, skip the interview and the brief card, take the designer's own
description, and build it. Label it **SKETCH** and list what was assumed. It
still starts from what exists (the flows index, design-system components), and
`AGENTS.md` § Hard rules still apply to code.

**Building it properly needs a PRD.** That means work meant to be handed off,
published, specced in Figma for development, or moved into
`design-system/src/`. The clearest sign is a pull request that puts the sketch
in the app. A pull request that only touches `prototypes/` is still a sketch. A sketch does not become that by being polished: stop, get
the PRD through `skills/uno-synthesize` (the sketch is good input), and enter
again. When unsure which the designer means, ask.

**Acceptable PRD forms (any one):**

1. **Notion PRD URL** — the document of record from `skills/uno-synthesize`
2. **Local PRD file** — a `.md` path in the repo (e.g. eval fixtures)
3. **Inline PRD body** — pasted in the same turn, with structured sections
   (user flows, acceptance criteria, scope, or equivalent)

**When the work is to be built properly and the PRD is missing:** stop. Invite
the designer to run `skills/uno-synthesize` first (`notion_create` flow) and
return with the PRD link or approved inline draft. Never invent requirements to
fill the gap.

**The intake contract.** Before any routing or building, an interview settles —
one question per message, no step skipped, a step the conversation already
answered rendered as a one-tap confirm (cite the source), never re-asked cold —
and ends in a confirmed **brief card**: goal · artifact · fidelity (as explicit
per-dimension dial settings) · won't-include. The card is the **contract**
carried into planning, generation, and validation. Plus Design System is always
applied and is never asked. Any runtime that can ask a question can run the
interview; runtimes with an intake hook automate it, others run it manually —
same steps, same order, same card.

## 1. Ground the brief — unconditional, scoped

No path from PRD to prototyping skips grounding, at any fidelity. A sketch (§0)
does the card read below, when the work has a card, plus the prior-art and
already-in-code checks.

- **Work from a Roadmap card reads the card and what it links, before building,
  sketches included.** A short request drops what the card holds: a research
  demo, a recording of today's behavior, a scope line. Open each link that shows
  what to build or what exists today. List any you could not open, say so before
  building, keep every claim about it to what you read, and where you fill a gap to show a
  screen, label it as placeholder.

- Pull user flows, constraints, and current-state context from `uno-blueprint`,
  **scoped to this project's Roadmap card** plus globally-flagged constraints.
  Summarize long records — grounding is scoped retrieval, never a blueprint dump.
- **Read the card's Handoff Spec beside the PRD.** The Roadmap card's Pages
  hold a Handoff Spec (`docs/connectors/notion/page-writing.md`); unless it is
  marked "N/A until [stage]", it is more specific than the PRD body on titles,
  which control, and exact copy. Where the two disagree, the PRD summary names
  each conflict and cites both sides, and the designer settles it.
- **A cold Notion connector is not a missing PRD.** When the first read of a
  Notion PRD or Handoff Spec times out, wait a few seconds, read once more, and
  tell the designer uno is waiting on Notion. Only a second failure asks for the
  PRD text.
- Sweep for prior art: existing components, specs, and prototypes
  touching the same surface.
- **Already in code? Which canvas surface?** Search `design-system/agent-views/flows/index.md`
  for the Flow or Screen and detect the runtime's canvas surface (Claude Design first);
  both change which deliverable leads (`references/routing.md`). Record the
  results in the snapshot.
- **Figma grounding when a frame is in play — the runtimes are NOT symmetric:**
  the **IDE** connects to Figma directly (design context, screenshots, variable
  reads, gated write-back; see `design-system/guidelines/figma/mcp-guide.md`). **uno-bot**
  gets a rendered screenshot of a pasted frame link (with `node-id`) plus
  text-layer reads. Fills, geometry and variable-binding IDs arrive but its
  reader drops them; resolving an ID to a token name is separately
  Enterprise-gated. Those fields are unread rather than absent. Given a known
  component, the bot grounds token values through `github_read` on
  `design-system/src/tokens/`; exact frame measurements and visual math route
  to the IDE (full statement: `agents/uno-bot/AGENT.md § My lane`).
- **Is there a Figma file? Settle it here, once.** Read what grounding already
  touched: a `figma.com` link in the PRD, the Roadmap card, the start message or
  the conversation; the blueprint and prior-art sweep; a Figma MCP in the
  session. Record one result in the snapshot: **file** (link and node, when
  given) or **none**. When the sources settle it, state the result in the PRD
  summary. When they leave it open, ask one question, in that same summary
  message: *"Do you already have a Figma file you want to
  build upon?"* Headless runs record **none** as a numbered assumption. Every
  later stage reads the snapshot.
- **Story set.** A PRD from uno-synthesize carries a marked story set (main
  stories `M<n>`, edge stories `E<n>`). A PRD that arrives without one, such as a
  Roadmap card or an older PRD, gets one drafted here with the same lenses and
  the same marks (`skills/uno-synthesize/references/story-set.md`), shown in the
  PRD summary for the designer to mark before the intake's dial question. The
  marked set is what the Depth dial picks from.
- Keep a grounding snapshot (what was read, when). Re-entry depends on it.

**Re-grounding rule:** on every re-entry — review returned issues, or the
designer iterates by choice — diff the PRD/blueprint against the grounding
snapshot. Changed → re-ground the delta. Unchanged → fix against the existing
grounding; never re-run the full ritual out of habit.

## 2. Choose the route

The designer chooses; UNO routes — and never gold-plates past the ask. The
leads come from `references/routing.md` and the dials. The confirmed artifact
selects the deliverable: a **flow map**, **wireframe, canvas artifact or
static mockup**, **concept image**, **storyboard**, or **interactive proof**
exits as a prompt-spec (or, where sanctioned, a directly-produced WIP
artifact); a **hi-fi build** is executed directly on the design system. Each
deliverable's procedure lives in its own reference; every deliverable honors
the same contract and exit ritual below.

A revision re-enters *here*, not at "fix the artifact" — a failed review may
legitimately change the deliverable or tool, not just content.

## 3. The prompt-spec — shape, then the self-check block

**Every prompt-spec names the same skeleton:** the flow's **trigger → steps →
outcome**, the actors and systems touched, and the constraints from grounding.
Specs for something interactive add the asset spec the generating tool needs —
real copy (never lorem), sample data, the screen states of every story in
scope, cited by ID (**including empty and error**), and the specific behavior
under test. Always name what is out of scope,
so the tool doesn't invent it. Each deliverable's reference adds its own
specifics on top of this skeleton.

**Where the inputs settled nothing, the spec carries the question in place of
the content.** A state is accounted for by being named; the words it shows come
from the inputs or from the open questions. An empty state whose copy the PRD
left unwritten, a button and its flow for a hand-off the PRD called only
"shares it", a confirmation dialog nobody asked for — each reads to the
generating tool as the settled thing, however plausible it is. So the slot that would have held
that copy is left to the open question, and the decision appears exactly once
in the spec. A spec that asks in its open
questions what it already answered in its screens has answered it (§4).

**Provenance is the authoring gate, not the surface.** Any face that can read
the PRD and return text may author the complete spec. Every line traces to an
input the face actually read: copy, states and constraints from the PRD or
conversation; design-system names and values from the design-system source.
Cite those inputs. What the inputs leave open stays visible as a named question
or an explicit out-of-scope line (the hard gate in §4); open inputs remain open.
The current surface carries the complete spec; durable storage uses only a
writer that surface actually has, behind its normal confirmation gate.

**Direct production is sanctioned only where UNO holds the medium:** an in-chat
text sketch, or a write through a gated design-tool writer. Everything else is a
spec the designer carries to the external tool.

Every prompt-spec ends with an embedded self-check: the confirmed brief
restated as concrete pass/fail checks (serves the goal · right artifact shape ·
at the agreed fidelity dials · nothing from the won't-include list, plus the
spec's own named states/constraints). The block instructs the generating tool
to verify its output against these checks and regenerate once if any fail. The
loop travels inside the spec, so it runs on any platform — no UNO-side runtime
needed. Where UNO can see the result (the designer pastes it back), UNO
re-checks against the same block. A spec is done when it is usable with at
most one regeneration.

## 4. Hard gates — at any fidelity

**Missing context → ask, never invent.** If the grounded brief lacks what the
artifact needs — screen states (empty/error/loading), an ambiguous interaction,
a missing Figma target or frame intent, unclear DS expectations — surface it
before you act on the brief.

That list is one pass, and it reads a screen at a time. **Run a second pass over
the edges between actors, which is the one that gets skipped:** wherever one
actor's action has to become visible to another, the brief names what carries it
— a queue somebody watches, a session somebody cancels, a shelf somebody shares;
how does the other side learn? And wherever two actors can act on the same thing
at the same moment, the brief names which one wins. A brief can look complete
screen by screen and settle neither, because both live between the screens
rather than in one. The story set's data-trail stories are where this pass
starts; a gap the set missed becomes a new `proposed` story, carried in the reply
and the manifest for the designer to mark and routed back to the PRD through
uno-synthesize. The mechanism that suggests itself — a badge, a toast, an
email, a confirmation step — is the invention, so each silence is an open
decision. "Act" means whichever move your face makes next:
building, writing the spec, or staging a proposal. Proposing as though the
brief were complete is the same defect as building on an invented behavior —
a PRD existing is not the same as a PRD being complete. Name the gaps in the
reply, and either ask instead of proceeding or carry them visibly alongside
what you propose. Filling a gap with invented behavior is a defect, not a draft.

**Reuse ladder — take the lowest rung that does the job.** Each rung is allowed:

1. **Use.** A container slot or a component as it is, through its props.
2. **Arrange.** Existing components placed in a slot — JSX in the screen.
3. **Local component.** A named component in the build's own `components/`
   folder (`prototypes/<slug>/src/components/`), when an arrangement is used
   twice in the build or carries its own state or behavior. Built from existing
   components and tokens, with new interactive behavior the simplest way that
   works (hard rule 5; `docs/engineering/ui-sdk.md` § Which job is this).
4. **Core candidate.** A local component on its second use.
   Keep it local so the build proceeds, record the gap in the artifact manifest,
   and file a `uno-maintain` intake for the missing core component (with the
   usual approval for external-estate writes, or recorded as pending in the
   manifest when running headless).
   A core component, once approved, is added by `design-system/guidelines/documentation-ia.md` § Adding a component.

Match the rung to each component's usage note: reach for a local composition
when forcing a core component would go against its usage rule (such as a bare
`Select` where Filtering calls for `FilterButton`, a `Table` used for layout,
or a `Modal` where a `Panel` belongs).

## 5. Exit — validation, manifest, hand off

Before any artifact leaves the skill:

1. **Validation.** Coded artifacts use the post-edit hook during edits, one
   fit re-read, and one exit `ds check` (`check:ds-usage`) on the prototype
   while honoring the brief card (`references/deliverables/coded-build.md`). A
   UI that renders also gets the redline check on its page
   (`npm run redline -- --url <url>`) with its findings fixed, and
   `npm run redline:changed` before its pull request; the rules are
   `design-system/guidelines/foundations/craft-rules.md`.
   Headless codegen faces run the check set as a deterministic post-step whose
   results land in the draft PR under "Machine checks" — the PR review is their
   fix loop, and a ❌ there blocks review sign-off, not PR creation. Spec
   deliverables carry their validation inside the spec (§3).
2. **DS-lens validation pass** — a conformance check at the artifact's own
   fidelity (no token nits on a flow sketch; full rigor on a hi-fi build).
   A coded build's exit rule lives in
   `references/deliverables/coded-build.md`. Major findings loop back to the route
   decision (§2).
3. **Artifact manifest** — one line: fidelity · tools used · PRD link · issue link ·
   stories built (IDs) and stories deferred (IDs) · each new behavior
   (and what was not checked), plus any unresolved check failures
   and any new `proposed` stories. A Figma spec after a canvas adds the
   detached and unbound counts (`references/deliverables/static-mockup.md`). A coded build adds the `ds check`
   (`check:ds-usage`) result (clean, or escapes by rule). Review's
   mandatory input; **every path exit produces it**.
4. Hand to **uno-review** for the stage-lens review. On the one-sentence path
   (the PRD's hand-off says it began at uno-synthesize § Entry) this runs
   **before the person sees any board**: findings are folded into the boards,
   or listed beside them, so a rule stated as fact that the records only
   propose, or a style the system lacks, is fixed first. Passing review and being
   ready to share are separate gates — iteration by choice re-enters at §2.

## Quality bar

Scored against `docs/evals/rubrics/uno-prototype.md` — grounding-completeness ·
prompt-spec-quality · ds-compliance · fidelity-appropriateness, plus the two
hard gates above (pass/fail, they override the score). Golden scenarios:
`docs/evals/scenarios/uno-prototype.md`.
