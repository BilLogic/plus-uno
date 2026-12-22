---
embodiment: ide
summary: The design-system lookup — the `ds` command, the local `plus-ds` MCP run from the checkout, and the hosted read-only `/mcp/ds` door, five tools over the DS facts module.
---

# Design-system lookup: `ds` and the `plus-ds` MCP

One lookup with two doors. `npm run ds -- <tool> …` answers in a shell; the `plus-ds` MCP server answers the same five tools over stdio. It is registered in `.mcp.json` beside `storybook`, so Claude Code and Cursor start it on demand from the checkout, and it always matches the branch being edited. Both are thin adapters on `scripts/lib/ds-lookup.mjs`, which reads the DS facts module (`scripts/lib/ds-facts.mjs`). uno-bot asks the hosted door below first and falls back to the same facts built into its bundle (§ uno-bot).

## The order

Start with `ds_find`, finish with `ds_check`. Each answer ends with the tool to call next, and a miss names the tool to call instead.

| Tool | `ds` subcommand | Returns |
|---|---|---|
| `ds_find(query)` | `find <query…>` | Ranked matches for a task in words, a name or an alias: patterns, components, tokens, Font Awesome Free icons. Figma component names resolve to their code name; a not-here name (`Dialog`, `Card`, a Pro icon) arrives with its replacement, and a miss on one word that is a slip from a name (`Buton`) arrives with the nearest names as the calls that read them. A need PLUS has no component for (`resizable split pane`) arrives with the ui-sdk part to build on, from the rows `docs/engineering/ui-sdk-parts.md` marks **not wrapped**. |
| `ds_get(names, section?)` | `get <Name…> [--section s]` | Full records: import line and props with values (facts), usage, best practices with their rule ids, accessibility (the component's Storybook page), Figma mapping (`design-system/figma/component-registry.json`). `section` is `props`, `usage`, `practices`, `a11y`, `behavior` or `figma`; `behavior` adds the keys, states and events of each ui-sdk part underneath, generated from the installed ui-sdk's docs, with their version; `examples`, the old name for `practices`, still works. A retired name returns its replacement; a misspelled name, prop (`Button.apearance`) or value returns the nearest one. |
| `ds_tokens(role)` | `tokens <role>` | The steps for a role, each with tier, value and intent. Primitives are left out. |
| `ds_guide(topic?)` | `guide [topic \| rule id \| flow <name> \| screen <area>[/<tab>]/<page>]` | A guideline under `design-system/guidelines/`, or a rule's section of `docs/engineering/ds-usage-rules.md`. `flow <name>` returns a phase Flow's agent view (`design-system/agent-views/flows/`) and `flows` lists them; `screen <area>[/<tab>]/<page>` returns a Screen's view with its Parts and `screens` lists them by area and tab, the `<area>/` required when two areas share a name; `flows` lists Flows by phase and scenario. An unknown name is answered as not existing, with the names that do. When to reach for which: `design-system/guidelines/documentation-ia.md` § Finding one. `ui-sdk` returns how to build behavior no PLUS component has: the installed ui-sdk version, PLUS's rules, then ui-sdk's own skill; `ui-sdk <name>` returns one of the skill's files (`ui-sdk testing`). With no argument, the orientation the server sends at connection. The orientation and the tool descriptions are built from the index, so a tree without a layer (no template or pattern pages, no Flows) is not pointed at it. |
| `ds_check(code \| paths)` | `check <paths…>` or `check --code '<jsx>' [--path f.jsx]` | `check:ds-usage`, in-process: each escape with its rule id, line and fix. |

`--json` prints any answer as data. `ds check` exits 1 on a fail-level escape.

## How `ds_find` ranks

It scores each component and pattern on its name first, then its aliases, the first sentence of its summary and the Usage text of its page, so a task in words lands on the part whose docs say it. An exact name or alias comes first. Other kinds appear when the query asks for them: a token when it speaks token vocabulary (`--ds-text`, a property such as color or border, or a hue; an everyday word such as fill or brand alone does not), a Font Awesome Free icon when it names an icon (a Pro family arrives with its Free neighbor), a constant on its exact name, and a guideline pointer last when a word names a topic (`layout`, `color`, `typography`; an everyday word such as copy or grid only beside guideline, rule or another topic word). Rows carry a summary cut to 90 characters.

A brief-shaped query (or three or more named components) returns the screen kit before the result rows:
- **Container:** the starting container and its guide call, with its slots by name directly under it (`Slots: ...`).
- **Patterns:** the governing patterns and their guide calls; under each of the first three patterns, its Best practices headings are printed inline. A pattern the brief names leads, in any form of the word (filters finds Filtering), ahead of one that only shares words with it. Remaining patterns keep the pointer alone, and any pattern page without a Best practices section degrades to the pointer alone.
- **Components:** the components to fill the container.
- **Token roles:** the styling token roles and their `ds_tokens` calls.
- **Worked example:** the phase Flow nearest the brief, with the parts they share and its `ds_guide("flow <name>")` call; Screens are reached by `ds_guide("screen <area>[/<tab>]/<page>")`, not matched here. A Flow must pass two readings, multiplied: the share of the brief's weight (above 1 when a Flow's name answers several of its words) the Flow's area, name, purpose, Screens and parts answer, and the kit against what the Flow is built from (components, templates, and patterns a flow declares). The words choose: only Flows whose words come close to the best stay candidates, and among those the two readings together pick. A pick that answers three or more of the brief's words and most of its weight stands on its words alone (`FLOW_WORDS_ALONE`); any other pick below the bar leaves the brief with the kit alone (`FLOW_FIT` in `scripts/lib/flows.mjs`).

A word people use that the docs leave unsaid belongs in `design-system/agent-views/_aliases.json`, reviewed like code. `node scripts/bench-ds-find.mjs` is the gate: it scores real queries against labeled targets and labeled briefs against the Flow each should get, and `test:scripts` fails when a count falls below `scripts/bench/ds-find/ratchet.json`.

## ui-sdk's skill

`ds_guide("ui-sdk")` reads ui-sdk's skill where it is installed (`scripts/lib/ui-sdk-skill.mjs`), so no copy is committed. The hosted function bundles it through `netlify.toml`, and the packaged `ds` carries it, with its Apache 2.0 license, in `dist/ui-sdk-core/`.

## Keeping it

The lookup stays while the usage eval's `lookup` arm leaves fewer fail-level escapes than `current`, or, at zero escapes on both sides, cuts input tokens by 20% or turns by 3; when `node scripts/eval-ds-usage.mjs compare` reads delete on any model, both adapters are deleted (`docs/evals/ds-usage.md` § Does the lookup pay off?). It was kept on 2026-11-07: 0 escapes against 17, at 10% more input. Its only package is `@modelcontextprotocol/sdk`, which the harness CI job installs in its own scoped step from the root lock (`scripts/lock-closure.mjs --lock`), so the spawn test in `test:scripts` runs there too.

## Hosted

For people without the checkout, the same five tools are served over HTTPS by the Netlify function `netlify/functions/ds-mcp`, at `/mcp/ds` on the site (`https://plus-uno.netlify.app/mcp/ds`). It is `scripts/lib/ds-mcp-server.mjs` on the SDK's Streamable HTTP transport, stateless: every request is answered on its own, with no session.

- **It serves the released design system.** The function bundles the facts, guidelines and Storybook pages from the same commit the Storybook of that deploy is built from, and production deploys only on a release, so a client of the production URL sees the released system and a deploy preview serves its own branch.
- **Read-only, behind a shared key.** Send the key as `Authorization: Bearer <key>` or as `x-ds-mcp-key: <key>`. A request without the right key gets 401, and so does every request while the key is not set. The key is the Netlify environment variable `DS_MCP_KEY` (`docs/engineering/setup.md`); ask the design-system owner for it. It is a team key, not a credential for anything else.
- **The key is read on every request.** Rotate `DS_MCP_KEY` in Netlify and the next request uses it; no redeploy of the function's code is needed.
- **`ds_check` takes code only.** The hosted server has no files of yours, so `paths` is not offered and a call that passes it is refused with a message saying so. Pass `code` and the `path` it would have (for its language and page rules). To check files, run the local server or `npm run check:ds-usage`.

Add it to an MCP client (Claude Code reads `.mcp.json`; Cursor reads `.cursor/mcp.json`) with the key from an environment variable rather than written into the file:

```json
{
  "mcpServers": {
    "plus-ds-hosted": {
      "type": "http",
      "url": "https://plus-uno.netlify.app/mcp/ds",
      "headers": { "Authorization": "Bearer ${DS_MCP_KEY}" }
    }
  }
}
```

In the checkout, keep using the local `plus-ds`: it matches the branch being edited, and the hosted copy does not.

## uno-bot

uno-bot's `github_read` `lookup` asks the hosted door at the production URL first, so Slack answers from the released design system, the one designers see in the production Storybook. IDE agents read `main`, so Slack lags the repo between releases by design.

- **One subrequest a question.** A name (`Modal`, `card`, `Button.appearance`, `--stack-md`) is one `tools/call` of `ds_get`, with `section` when the model passes one; a task in words is one `tools/call` of `ds_find`. The function is stateless, so no `initialize` round trip comes first; the request's `Accept` lists both `application/json` and `text/event-stream`, which the transport requires (406 otherwise). `ui-sdk`, or `ui-sdk <name>`, is one `tools/call` of `ds_guide`. A token role (`stack`) answers from the built-in facts with no call. ui-sdk's keys, states and events, and the ui-sdk part for a need PLUS has no component for, come from the hosted door alone: they would not fit the built-in facts' byte budget. Of the Worker's 50 subrequests a turn on Workers Free, a DS question spends at most one.
- **Falls back to the built-in facts** on a missing key, a non-2xx answer (401 for a wrong key), a JSON-RPC or tool error, a timeout (8 s, the Worker's repo-read timeout) or a turn with no subrequest left, which sends nothing. The answer says `source: built-in` and the reason, and those facts follow `main` at the Worker's deploy. They match names only, so a task in words that falls back is told to read the component index by path.
- **For ui-sdk it falls back to PLUS's rules**, built into the Worker with the ui-sdk version they were reviewed against. ui-sdk's own text is not in the repo, so that answer links to it at that version.
- **The key is the Worker secret `DS_MCP_KEY`**, the same value as the Netlify variable, declared in `agents/uno-bot/scripts/secrets.mjs`. Unset, every lookup answers from the built-in facts.
- **The built-in facts have a byte budget**, `DS_FACTS_BYTE_BUDGET` in `agents/uno-bot/scripts/generate-ds-facts.mjs`: the bake fails over it, and `test:bundle` holds the committed copy to it.
