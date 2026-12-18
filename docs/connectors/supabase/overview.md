---
embodiment: all
summary: Two hard rules, every row: never merge two sources into one unattributed answer — surface the conflict instead of blending it — and never fabricate a blueprint citation, the worst
---

# Supabase / uno-blueprint Conventions

## The contract

- **uno-blueprint (Supabase) is the source of truth for the CURRENT service journey.** Ground every current-state product claim in a blueprint read (`search_blueprint` / PostgREST) with lane/actor attribution; cite what you found. Notion is a mixed estate — stale docs *and* legitimate future state — so authority is routed by claim type (§ Two sources, one time axis), not by a single "blueprint always wins" rule.
- **Query at task time, never cache.** `docs/product-and-service/` holds foundation only (identity, pillars, archetypes); live truth — features, requirements, screens — is retrieved fresh per task.
- **Paired writes, never one alone:** any requirement change updates the PRD (Notion) and the blueprint (Supabase) together — Flow 4's requirement/story path. A PRD edit without a blueprint write (or vice versa) is a defect. **Shipped work is caught by the Worker:** its end-of-day `blueprint-shipped` jobs read the Roadmap cards handed off or deployed, read the blueprint path each one changes, and stage a blueprint revision for the card's Contributors or the lead to approve in its Review pop-up (`agents/uno-bot/scheduled-actions/blueprint-upkeep/ACTION.md`). A drift it cannot see — a PRD edited after its card shipped, a cell nobody's card touched — is a human spot, filed as a `uno-maintain` intake.
- Write access, two writers (ADR-034): `writers/blueprint` in the IDE, via `skills/uno-synthesize` (new requirements) and `skills/uno-maintain` (changes); and uno-bot's gated writer, which writes a blueprint revision through the authoring RPCs once a confirmer its card names approves it. All other consumers are read-only.
- Supabase is also the candidate dummy backend for prototypes needing persistence — separate schema, never mixed with blueprint tables.

**Navigating it:** the blueprint's own account — shape, status vocabulary, retrieval modes — is `docs/connectors/supabase/blueprint.md`, vendored from plus-uno-blueprint, its schema disclosed beside it in `docs/connectors/supabase/blueprint-schema.md`; the answering rules (citation shape, confidence, absence) are `docs/connectors/supabase/blueprint-navigation.md`; SQL and PostgREST recipes are `docs/connectors/supabase/blueprint-direct-access.md`. Load the first two before any blueprint read; this file owns access and source routing only.

## Where user stories live

The blueprint has no stories table: the catalog (`blueprint-schema.md`, rendered from the database's own comments) holds no table or column that names a user story. A kept story is therefore written as a **path** under the scenario the PRD touches, because a path is "one route through a scenario" and a story is one route a person takes:

| Story | Blueprint column |
|---|---|
| Story title | `paths.name` |
| The story line ("As a …, I …") | `paths.summary` |
| Main story (`M<n>`) | `paths.kind` = `happy`; an edge story takes `variant` when a condition picks it and `exception` when a rule or failure diverts it |
| Story ID (`M<n>`, `E<n>`) | `paths.note`, so the ID the PRD and the prototype cite stays findable |
| How far along | `paths.status` = `proposed`: no build card stands behind it yet, so the blueprint says "may never happen" until the card ships |

Deferred and cut stories stay in the PRD; only kept stories are written. The writer creates each path with `create_path_at_status`, and the shipped-work job moves its `status` as the card ships. A story that changes a cell of an existing path edits that path's cells instead of adding a second path. The story set's own rules are `skills/uno-synthesize/references/story-set.md`.

## Two sources, one time axis (ADR-021)

**Authority is routed per claim, not per source.** The blueprint owns how the service works *today*; cards and PRDs own what's *planned*. Every agent answering a journey or product question — in-IDE or uno-bot — routes by this table.

| Situation | Authority | Answer shape |
|---|---|---|
| "How does it work **today**?" | Blueprint | Cite `phase › scenario › path › step (lane)`. The chain is containment; the lane in parentheses is the cell's actor row. |
| Conflicting card is **WIP / under review**, change **decided** (Decisions DB or card) | Blueprint = today; card = incoming | "Today: X. This is changing — {card} moves it to Y." Both attributed, never blended. |
| Conflicting card is **WIP / under review**, still **exploratory** | Blueprint = today; card = maybe | "Today: X. {card} is exploring Y — not decided." Match the verb to decision status. |
| Conflicting card is **shipped** (`Dev Status: Deployed`) | Blueprint (still) | Answer from the blueprint — the paired write updates it at ship, so a shipped doc that disagrees is the likely obsolete side. Evidence the blueprint itself is stale → say so and offer a `uno-maintain` intake. Never silently prefer the doc. |
| "What's **planned / coming / changing**?" | Roadmap cards + PRDs, **plus any row with `status <> 'live'`** | Cite card + Design/Dev Status. Check the scenario for paths and cells whose `status` is not `live` and cite them too — they are the design-side plan of record. Use the `live` rows as the today-baseline to explain the delta. |
| Blueprint silent; a **current** doc covers it (Help Center, shipped PRD) | The doc | Cite it and date it. Note the blueprint doesn't cover this yet. |
| Only **aspirational** docs (roadmap PRD, future spec) | Neither, as fact | Report as planned per {doc}. Current behavior stays the blueprint's — or "not in the source". |
| Neither source | Abstain | "Not in the source" + name who should fill the gap. |

Two hard rules, every row: **never merge two sources into one unattributed answer** — surface the conflict instead of blending it — and **never fabricate a blueprint citation**, the worst outcome available here.

Drafting follows the same routing, not just answering: `skills/uno-synthesize` queries the blueprint for the current-state and downstream-effects sections before writing a PRD.

<!-- ide-only -->
## Access & keys

| Path | Credential | Where it lives | Status |
|---|---|---|---|
| Read (Worker `search_blueprint`) | `SUPABASE_ANON_KEY` (read-only anon) | Cloudflare secret (`wrangler secret put`); `SUPABASE_URL` is a non-secret var | ✅ live |
| Read (in-IDE grounding) | Supabase MCP connector | user's Claude Code MCP config | per designer |
| **Write (in-IDE, writers/blueprint)** | **Supabase MCP connector** (decision: Bill, 2026-07-08 — MCP over raw keys; the team sets it up properly). If the MCP is unavailable/unauthorized in a session, the agent **requests access** rather than improvising — never asks for or handles a raw key in chat | user's Claude Code MCP config; no key files in the repo, ever | MCP route |
| Write (Worker — the ✅-gated blueprint write tool) | its own Auth user, `uno-bot@uno-blueprint.local`, `app_metadata.role = rpc_writer`: passes the guard inside every authoring RPC (deletes included) and no write policy, and every row it causes in `authoring_changes` reads `author = uno-bot` (plus-uno-blueprint `20261015120000`). Older RPCs leave the record to the caller, so the Worker follows each with `record_authoring_change`. Signs in with the password grant for a one-hour JWT, so the service-role key stays off the Worker | `SUPABASE_WRITE_EMAIL` in `[vars]`; `SUPABASE_WRITE_PASSWORD` a Cloudflare secret, set by `agents/uno-bot/scripts/blueprint-writer-wizard.sh` | ✅ built — `blueprint_revise`, all or none (ADR-034) |

If a session lacks the authorized MCP, the paired write's blueprint half is flagged `⏳ pending` in the PRD and filed as a uno-maintain intake; the synthesize rubric's schema-valid hard gate activates once the blueprint schema exists.
<!-- /ide-only -->
