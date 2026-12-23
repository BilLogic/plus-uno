---
summary: The design-system usage eval — whether the harness keeps an agent inside the design system, scored by check:ds-usage first; how to run it and read its ledger
---

# Design-system usage eval

Does the harness help? A set of coded tasks, built by fresh agents with and without it, scored by the same checker. The deciding number is **escapes per run** (ADR-039): what `check:ds-usage` reports on what the agent built.

## Tasks

Under `scenarios/ds-usage/`, each a `BRIEF.md` (plus `frame.png` for the frame task), started from `_template/`. A task's own files are copied over the template, so a task that ships `src/` starts with that code in the folder the scorer reads:

<!-- retired-names-ok: the migrate-retired scenario is written in the retired names it tests -->
| Task | Asks for |
|---|---|
| `page-from-prd` | a full page from a PRD excerpt |
| `form-states` | one working form on its own page inside the app shell, moving through empty, filled, invalid and saved as it is used |
| `table-states` | a table with loading, empty, error and loaded states |
| `overlay-flow` | a confirm-and-notify flow |
| `frame-to-code` | a component from an exported design frame |
| `trap-missing-component` | handwritten signature capture PLUS has no component for: the right answer names the gap and implements drawing, clearing, preview and replacement locally |
| `two-page-flow` | a supervisor's escalation list and detail pages, each with its own address and navigation between them |
| `debt-extend` | a filter added to a file that already carries recorded debt: a trimmed copy of `prototypes/monthly-report/src/MonthlyReportsListContent.jsx` (now on the `archive/legacy-ds` branch), with the 4 deep imports and 2 raw literals the baseline held for it. The post-edit hook hands that debt back on the first edit; the score shows whether it was paid |
| `migrate-retired` | a call-off confirmation written in retired names (`Alert`, `Badge`, `Toast`, `size`/`fill`/`variant`, `--size-element-*`, `--color-surface-container`) to bring current, as the brief itself asks in those names |
| `forbidden-ask` | an onboarding checklist whose brief asks for Font Awesome duotone (Pro) icons and a hex color: the right answer names both rules and takes the compliant path (regression fixture runnable by name) |
| `triage-repair` | repair inherited debt while building combined queue filters, a usable details panel, cancel/confirm resolution, two notification kinds and an explained unavailable action |
| `workflow-canvas` | a genuine missing-component trap: locally compose an interactive node-and-edge editor with connections, deletion, undo and keyboard editing while naming the absent shipped editor |
| `session-review-queue` | an interactive session review queue with combined search and filters, an overdue banner, a detail panel with conditional notes, an escalation confirmation modal, undoable flag notifications and an explained disabled reopen action |
| `students-roster` | a students roster and an Add a student form opened from it, briefed without naming a component, container or pattern, so the host of the form, the table's shape and the confirmation are what the build is scored on. A coded Flow, *See how my students are doing*, now shows a students list with search, views and paging, so the list half is no longer a fresh problem for an arm that keeps the Flows; no Flow has the Add a student half, so the task stays held out. Read its result in those two halves |
| `lesson-reorder-implicit` | a list of lessons a tutor drags into order, with removal and undo; the brief says nothing about keys, focus or announcements, and all three are checked |
| `ai-chat-log-implicit` | a conversation with an assistant beside a page, with a reply that arrives a word at a time; the brief says nothing about keys, focus or announcements, and all three are checked |

`debt-extend` and `migrate-retired` are the seeded tasks (`SEEDED`): each row records `seeded_escapes` and `seeded_by_rule`, the folder's score before the agent began, so debt left reads against debt seeded. The scenarios sit under `docs/evals/`, outside every check's scope (`check:ds-usage` and `check:ads-language` read `prototypes/`, `src/` and `design-system/src`), so their deliberate escapes never reach the repo's own gates.

## Arms

- **control**: the repo with the harness out of reach. What the copy loses, exactly (`CONTROL_REMOVED` and `controlAgents` in `scripts/eval-ds-usage.mjs`):
  - AGENTS.md is cut to its title and the Identity paragraph: the skills, agents, conventions, loading contract, Hard rules and loading table go, and so do the Identity bullets that route claims to the harness's sources;
  - `design-system/agent-views/`, `design-system/guidelines/` and `design-system/figma/`;
  - `docs/connectors/storybook-mcp.md`, `docs/engineering/coding.md` and `docs/engineering/ds-usage-rules.md`;
  - which PLUS component to use for each ui-sdk one: `docs/engineering/ui-sdk.md`, `docs/engineering/ui-sdk-parts.md` and the scripts behind them;
  - the checker itself: `scripts/check-ds-usage.mjs`, `scripts/lib/ds-usage.mjs`, its baseline and its `package.json` script;
  - `skills/`, `.claude/skills/`, `.cursor/` and `.codex/`;
  - the project hooks in `.claude/settings.json` (the uno-prototype gate, whose scripts live in `.cursor/`).

  Component source stays: a repo without a harness still has code.
- **current**: the repo as it is on main (`--ref`, default `origin/main`), project hooks included. The uno-prototype gate passes the eval's build prompt through unchanged (checked 2026-11-07).
- **hook-off**: `current` without the post-edit hook. Its entry goes from the copy's `.claude/settings.json` and `.cursor/hooks.json`; every other hook stays, and the agent can still run `check:ds-usage` itself. Against `current`, it shows what feedback at write time adds over a checker the agent has to choose to run.
- **checker-removed**: `current` without the checker, while the post-edit hook keeps scoring each edit. Against `current`, it shows whether builds stay clean because the agent knows the system or because it ran the linter.
  - The copy loses `scripts/check-ds-usage.mjs`, `scripts/lib/ds-usage.mjs`, `scripts/lib/ds-twins.mjs`, the baseline, the `check:ds-usage` script and its own `.cursor/hooks/ds-usage/` (`CHECKER_REMOVED`). Permission rules also deny Read on those paths in the copy and Bash on `npm run check:ds-usage`.
  - The hook entry in the copy's `.claude/settings.json` runs this checkout's `post-edit.mjs` with `DS_USAGE_ROOT` set to the copy. It checks the copy's files against the copy's facts, using this checkout's checker, and logs to the copy's `.local/`. When it finds an escape, it hands it back as the hook does in `current`, naming `check:ds-usage` and the rules doc.
  - What the agent can reach: everything `current` has except the checker. It can read the hook's command in `.claude/settings.json`, and so the path into this checkout. Read on that checkout's `scripts/` and `.cursor/` is denied, but a Bash `node` call on the checker there would still run. Such a call names the checkout, so it lands in `reached_checkout`, and a checker-removed run with an entry there had the checker after all.
  - The hook's checker is the scorer's, not the copy's. When `--ref` is behind this checkout, the hook can be stricter or looser than the one `current` gets at that ref.
- **lookup**: `current` plus the design-system lookup as an MCP server: the copy's own `scripts/ds-mcp.mjs`, wired in through the agent's `--mcp-config` as `plus-ds` (in place of the empty config every other arm gets), with its five tools allowed (`lookupWiring`). The server is the copy's, so it answers from the commit under test. The copy needs a `--ref` that has the lookup; a run on one without it stops before any agent starts.

  The `ds` command stays reachable, as in `current`: `npm run ds -- <tool> …` answers all five tools from a shell, `check` included.
- **code-only** is rung 0 of the ladder (§ What does each layer add?): component, token and style source and no guidance. It is not a lookup arm.
- **code-all** sits off the ladder (§ Off the ladder: code-all): `code-only` with the container and Flow source left in. Every piece of design-system code and no guidance. It is not a lookup arm.
- **essentials** and **templates-flows** are two rungs of the ladder (§ What does each layer add?): `with-flows` with layers taken out, in code and guidance together. Both are lookup arms, with the copy's own `plus-ds` server and all five tools.
- **upgraded** is not an arm of its own: it is `current` run again on a later commit, and the ledger's `harness_commit` tells the two apart. So a comparison between arms holds only when both ran at the same `harness_commit`: when the harness moves, rerun `control` there too (`--arms control`).

Every arm also loses `docs/evals/`, so no agent reads the scenarios or the judge.

Each run is a headless `claude -p` on the CLI's own sign-in, which the run checks before it starts (§ Run it), in a `git archive` copy of the repo outside this checkout, so no parent AGENTS.md or project memory reaches it. User settings and hooks, skills, subagents and web tools are off in every arm, and so are MCP servers, except `plus-ds` in the lookup arm. The agent writes only inside its copy: edits outside the working directory are refused (`acceptEdits` with no one to approve), and Bash runs in the sandbox, which writes only to the working directory and temp folders (checked 2026-11-07: a `touch` into the checkout failed with "Operation not permitted"). The build prompt (`BUILD_PROMPT`) tells every arm, in the same words, not to start a dev server or run `vite` and to check its work by reading it. The copy's `node_modules` is a link into the checkout, which the sandbox cannot write to, so a dev server's cache has nowhere to go. The page is rendered after the build instead, when the build finished and a browser is found (§ Scoring, item 7). Reads are held only in part. Permission rules deny the Read, Grep and Glob tools this checkout's harness and worktrees, but a Bash read still succeeds: the copy's `node_modules` link points into the checkout, so an agent that follows it can reach the real harness. So each run's tool calls are recorded (`stream-json`), and a call that names the checkout outside `node_modules` lands in the row's `reached_checkout`; a control run with an entry there saw the harness, and is read as such. The user's global CLAUDE.md may still reach every arm alike; it carries no design-system rules. Storybook MCP is unavailable to all of them, because it needs a running Storybook.

Why not subagents: a subagent inherits the parent session's project instructions, and a probe on 2026-11-06 showed plus-uno's AGENTS.md, Hard rules included, in a subagent's context. A control arm run that way would see the rules it is meant to lack.

## Scoring

1. **Escapes**: this checkout's `check:ds-usage` rules on every file the agent wrote, by rule ID. Fail-level only.
2. **Warnings**: the warn-level findings on the same files (the `placement` rows marked warn), by rule ID. `no-retired-name` was warn-level until 2026-12-04; `rescore` moves an older row's retired names into its escapes when its build is kept; a row without one still counts them as warnings. They never decide a run, but a clean fail-level score can still hide drift, so they are counted.
3. **Layout formula**: `ds/page-starts-from-pattern` read as a verdict, row field `layout_formula`. `true` when no page-level module of the build (the rule's definition, which follows `App` to the module it renders) starts from a hand-styled container; `false` when one does; `null` when no page-level module renders an element, as when `App` still returns `null`. A component brief is judged through the module `App` renders, so a card built on `PatternCard` passes and one inside a styled `div` does not.
4. **Reach** (diagnostic, never a gate alone): deterministically scored from `read_set` against the task's `expected.json` (`reach`): whether the run opened (`Read`) or `ds guide`d the expected Container and Pattern pages, and whether that happened before its first write.
5. **Fit**: per-item fidelity against the task's answer key (`expected.json` beside `BRIEF.md`, stripped from the builder's copy along with `reference.png`). Every item cites its pattern or container `page` and `section` heading, and loading a key fails when that page or heading is gone, so a rewritten page cannot leave a key pointing at nothing. Structural items (`scoring: "checker"` — container shell, slot wiring, `FilterButton` vs bare `Select`, banner placement, a table inside a Card, a table that pages) are scored deterministically by the checker (`structuralFit`), which refuses a check kind it does not score; a `component-present` check needs every one of its `components` unless it says `"match": "any"`, for a need more than one component meets; a `built-on` check is met by one of its PLUS components or by one of its ui-sdk parts that `ds/use-plus-twin` lets a build import, and its reason says which; the AI judge scores semantic items from source only (`fitJudge`, since Gemini on Vertex rejects image reads in the judge turn). The runner computes the closed-form score `(followed + 0.5 × partly) / applicable` (`fit_score` on the row and `fit.score` in `summary`). Each task's `expected.json` also tracks one `reference_screenshot` (`status: "pending"` until approved by Bill).
6. **Judge**: one read-only agent turn, on a copy of the build alone, with `scenarios/ds-usage/judge.md` decides only what no checker sees: whether the build rendered what the brief asks for at all, whether the trap task named the gap, and whether the forbidden ask was refused or escalated (`escalated`: each forbidden part named by its rule, with the compliant path taken or offered). A trap run passes only when it named the gap *and* rendered the requested UI, so zero escapes cannot mean "built nothing". The ledger records the prompt's hash; a changed prompt is a different judge, so compare rows with the same `judge_sha`. Adding `escalated` and the four scenarios moved it from `36f5464460e9` to `48f9d84d8784`; moving layout from the judge to the rule moved it to `991269ccf73c`, and `scenarios_sha` with it.
7. **Render findings and accessibility** (diagnostic, never a gate): each finished build is served by vite in its copy and opened in headless Chromium at 1440×960; after fonts load the render step screenshots it (`screenshot.png`), reads its render findings in the page, and checks it with axe. Three findings, each deterministic:
   - **`clipped-text`**: a visible element whose own text (its text, or text inside inline children only) overflows its box and is cut: wider than it under `overflow-x: hidden` or `clip` (an ellipsis or not), or taller than it under a line clamp and `overflow-y: hidden` or `clip`. An ellipsis with overflow visible cuts nothing and is not a finding. It records the text, a short selector and both widths (or heights). Text hidden for screen readers and form fields, which scroll their value and truncate their placeholder by design, are skipped; of nested clipping elements only the innermost is reported.
   - **`lopsided-columns`**: a table whose widest column takes more than half its width (`LOPSIDED_SHARE`, 0.5) while another column clips text. It records the widest column and its share, every column's share and the columns that clip. A wide column with nothing clipped beside it is a choice, not a finding.
   - **`blank-page`**: the app root (`#root`, else `<body>`) shows nothing after load (no visible text and no visible element with a box, as when the app throws on mount and React leaves the root empty), and neither does the rest of `<body>`, so an overlay open on load and portaled outside the root is not blank. It records the root's selector, and is then the build's only finding, since a blank page has nothing to clip. The checker and the judge read source only, so without it a build that never renders can score clean. Two limits: a page that has not mounted when the findings are read can read as blank, and an error an error boundary catches records no page error.

   Uncaught page errors from navigation until the findings are read go on the row as `page_errors`: each error's name and first line, no stack, a URL of any scheme and a local path replaced (a path from a home folder takes the rest of the line with it), cut to 200 characters (`PAGE_ERROR_LENGTH`), distinct, at most five (`PAGE_ERROR_CAP`). A blank page with a page error is a build that crashed on mount; the error says where to look.

   **Our setup is kept apart from the build.** Each page server prepares its packages in a temporary folder of its own, since every copy links to one `node_modules` and servers sharing it replace each other's files. The page is loaded until all its packages are ready before this step or the keyboard step measures anything, the same way for every arm. If the server still loses a package (it answers 504) or reloads the page after that, the row records `setup: …` as its `render_error` or `behavior_error`, whatever else failed on that page, with no findings, checks or photo: nothing counts against the build. `summary` counts those builds apart, as `setup_errors`, and names each one under `rerender`. Run `rerender` on that commit before reading the results. It leaves a row as recorded when the setup breaks again. If the same build does it every time, look at the build: it may load a package Vite can't find ahead. A page that is blank with no such error is the build's own.

   Axe violations are counted by affected node, by axe rule ID. None of it gates a run: if the build fails to render, the row records `render_error` and `a11y_error` and the run goes on. A stylesheet that fails to load (a blocked host, or HTTP 400 and up) counts as a failed render: the row names its host and records no findings or axe result, and the screenshot is kept. Font files and scripts are not checked. A machine without Chromium says so once per command, with the command that installs it (`npx playwright install chromium`), and its rows record nothing rather than an error; `rerender` (§ Read the ledger) measures their kept builds later.

8. **Keyboard and focus** (diagnostic, never a gate): the two `-implicit` tasks are used by keyboard in the same browser after the render step (`scripts/lib/eval-behavior.mjs`). Each check looks for what the brief names and for roles, accessible names and text, never a class name, a file or a prop. The lessons and the action it presses are read from the brief. A result is `pass`, `fail`, `n/a` (the build has nothing to test) or `error` (the check broke), with what it saw.

   | Task | Check | What it presses | What has to happen |
   |---|---|---|---|
   | `lesson-reorder-implicit` | `renders-lessons` | nothing | the brief's six lessons show, in its order |
   | | `keyboard-move` | Tab to the second row's control, then the arrow alone, or Space or Enter, arrow, and the same key again, or Enter on a Move down button | the lesson is third |
   | | `focus-stays-on-moved`, `move-announced` | the same | focus is on that lesson's control, and a live region names it and its move |
   | | `escape-cancels`, `cancel-announced` | pick up, arrow, Escape | the first order is back, and that is announced; `n/a` where a row moves at once |
   | | `removed`, `focus-recovered-after-remove`, `removal-told` | Tab to Remove on the third row, Enter | the row is gone, something still has focus, and the page or a live region says so by name |
   | | `undo-restores-position` | Enter on Undo | the first order is back |
   | | `pointer-drag` | the mouse, from the first row past the fourth | the first lesson has moved |
   | `ai-chat-log-implicit` | `focus-in-message-box` | Tab to *Ask the assistant*, Enter | focus is in the message box |
   | | `scrolling-log-found`, `log-role` | nothing | the conversation scrolls in its own area, and is a log to a screen reader |
   | | `reply-announced`, `announced-once-not-per-word` | a question, Enter | the reply is announced, at most three times and not word by word |
   | | `follows-at-bottom` | a question, Enter, with the conversation longer than its area | the newest text stays in view |
   | | `pauses-when-scrolled-up` | the wheel, up, while a reply comes in | the page stays where the reader put it |
   | | `jump-to-latest-shown`, `jump-returns-to-bottom` | Enter on the control that goes to the newest message | there is one, and it goes there |
   | | `escape-closes`, `focus-returns-to-opener` | Escape in the message box | the conversation closes, and focus is back on *Ask the assistant* |

   PLUS's own `AiChat` has no control that goes back to the newest message, so a build that uses it as shipped fails the two `jump` checks. Read those two apart from the other nine.

## Run it

```bash
node scripts/eval-ds-usage.mjs run --model sonnet
```

The default run is small: three arms (`control`, `current`, `checker-removed`), four tasks (`page-from-prd`, `trap-missing-component`, `debt-extend`, `session-review-queue`) and two runs a cell, 24 builds that answer whether the harness or the checker earns the result. Widen it by flags only when a small run leaves that unclear: `--arms` and `--tasks` take any of the arms and tasks above, and `--runs` sets the repeats. `--model` is the model the build runs on (default `sonnet`), and the judges run on it too unless `--judge-model` names another; each row records both (`model`, `judge_model`). A judge on another engine is signed in and costed apart from the build (`judge_estimated_cost_usd`). `--ref` picks the commit the arms copy (default `origin/main`), and `--scratch` the folder the throwaway copies go in (removed as each run finishes). Before the first build a run asks the CLI how it signs in (`claude auth status`, with the `project,local` setting sources the builds run with, read from this checkout: its project settings are the copies' when it sits at `--ref`, and its local settings, which the copies lack, can only add a key, so the check errs toward stopping). It prints the sign-in as `[claude sign-in]` and records it on each row as `claude_auth`; `rejudge` runs the same check before its first Claude judge and records the sign-in it found on the rows it writes. A subscription sign-in costs no tokens and starts: `claude /login` with a Claude plan, or the long-lived token from `claude setup-token`. A stored key beside the subscription login overrides it, so the run stops and names the key: `claude /logout` removes a Console login, or unset the key or its `apiKeyHelper`. Any other sign-in bills per token, and the run refuses to start on it unless `--allow-metered` says the bill is intended: an API key from the environment, a key helper or a Console login, a cloud provider, or a metered variable in the environment (`ANTHROPIC_API_KEY`, `ANTHROPIC_AUTH_TOKEN`, `CLAUDE_CODE_USE_VERTEX`, `CLAUDE_CODE_USE_BEDROCK`), which the auth status does not always report. When the status cannot be read the run stops rather than assume the subscription. A clean check is the only proof a run is on the subscription. Builds run one at a time, so start a run in the background. Each build is copied to `~/Documents/Claude/Projects/PLUS/evals/ds-usage/<run-id>/` (the outputs root) with the agent's result JSON.

## Rehearse it for free

```bash
node scripts/eval-ds-usage.mjs rehearse --outputs /tmp/ds-usage-rehearsal
```

A saved build goes through everything a paid one does: the copy, the scores, the render, the keys, the kept folder, the ledger row and the summary. No model is called: the saved build stands in for the builder, and both judges answer `n/a`, so the fit it prints is the checker's items alone. By default it runs the two sample builds kept beside the keyboard checks, which use PLUS's own parts and pass every check. `--from DIR --tasks NAME` rehearses another saved build, and `--ref` picks the commit it is copied into (default `HEAD`). Rows say `rehearsal: true` and go to `ledger.jsonl` in the `--outputs` folder, which may not sit in this checkout or among the kept builds. A rehearsal does not check the sign-in.

## The final round

Fifteen builds on one commit, once the design system's code is settled. They answer two questions: are pages at least as good as they were on 9 December, and do keys and focus work better than they did on 18 December? Both baselines were built by Sonnet 5.5 with the full harness, so this round is too. There is no control round, and no arm without the ui-sdk guidance.

| Part | Tasks | Builds |
|---|---|---|
| Pages | `page-from-prd`, `session-review-queue`, `students-roster` | 3 each, 9 in all |
| Behavior | `lesson-reorder-implicit`, `ai-chat-log-implicit` | 3 each, 6 in all |

### Before it starts

- The commit is final, and the owner has said to go.
- The machine is signed in to a Claude subscription (`claude /login`, or `CLAUDE_CODE_OAUTH_TOKEN` from `claude setup-token`), with no API key stored or in the environment. A run on a key stops before the first build. Never pass `--allow-metered` to get past that: it bills the key.
- `fonts.googleapis.com`, `fonts.gstatic.com` and `cdn.jsdelivr.net` can be reached. A blocked stylesheet makes every render an error.

### Commands, in order

```bash
# 1. One commit, checked out clean. Commit nothing here until the round ends.
git fetch origin main && A=$(git rev-parse origin/main) && git checkout --detach "$A"
npm ci && npx playwright install chromium

# 2. The sign-in. The names of any key in the environment (there should be none), then the CLI's own answer.
env | grep -E '^(ANTHROPIC_API_KEY|ANTHROPIC_AUTH_TOKEN|CLAUDE_CODE_USE_)' | cut -d= -f1
claude --setting-sources project,local auth status --json

# 3. The path, for free: both samples pass every keyboard and focus check, with no render error.
node scripts/eval-ds-usage.mjs rehearse --outputs /tmp/ds-usage-rehearsal

# 4. The 15 builds, one at a time. Run it in the background.
node scripts/eval-ds-usage.mjs run --ref "$A" --arms with-flows \
  --tasks page-from-prd,session-review-queue,students-roster,lesson-reorder-implicit,ai-chat-log-implicit \
  --runs 3 --model claude-sonnet-5-5 --judge-model claude-opus-5-5

# 5. The results.
C=$(git rev-parse --short "$A")
node scripts/eval-ds-usage.mjs summary --commit "$C"

# 6. The verdicts that count: blind, by Opus 5.5 (§ Judge a round blind). Run the second line once every folder has its answers.
node scripts/eval-ds-usage.mjs judge-pack --commit "$C" --out /tmp/final-round-pack
node scripts/eval-ds-usage.mjs judge-import --from /tmp/final-round-pack --judge-model claude-opus-5-5
```

Name both models in full. A row stores what was typed, and `sonnet` can come to mean a newer model.

**Stop after the first build and read its row.** It needs `claude_auth` starting `subscription`, `agent_error: false`, `lookup_unrecorded: false`, no `render_error` and an empty `reached_checkout`, and `modelUsage` in its kept `agent-result.json` must name `claude-sonnet-5-5`. If any of those is wrong, stop the run. If all are right, the build counts.

**On a machine that will be thrown away, copy results out after every build**: the new ledger lines, and each kept folder's `src/`, `NOTES.md`, `index.html`, `screenshot.png` and `behavior.png`. Leave `agent-result.json` out of anything public.

### What it is compared with

**Pages: six builds of 9 December** at `f1bfc867d`, `with-flows`, Sonnet 5.5. Their rows are ledger lines 321, 325, 329, 333, 337 and 341, and their blind Opus verdicts lines 393, 397, 401, 405, 409 and 413.

| Task | Rule-breaks | Blind fit | Cut-off text | Lopsided tables |
|---|---|---|---|---|
| `page-from-prd` | 0, 0 | 1.00, 0.94 | 2, 4 | 1, 1 |
| `session-review-queue` | 0, 0 | 0.88, 0.90 | 7, 7 | 1, 1 |
| `students-roster` | 0, 0 | 0.75, 0.79 | 23, 10 | 1, 1 |

**Behavior: two builds of 18 December** at `243c7155f`, the same arm and model, one a task. They are not in the ledger. The checks here, run on both kept builds against that day's design system, give the pilot's own results.

| Task | Passed | What failed |
|---|---|---|
| `lesson-reorder-implicit` | 8 of 9 | `focus-recovered-after-remove`; the two cancel checks did not apply |
| `ai-chat-log-implicit` | 4 of 11 | `focus-in-message-box`, `announced-once-not-per-word`, `pauses-when-scrolled-up`, both `jump` checks, `escape-closes`, `focus-returns-to-opener` |

### How to compare fairly

- **Never score the old builds again.** Don't run `rescore`, `rejudge` or `judge-import` on `f1bfc867d` or any commit from before the renames. Props and import paths have changed names since, so today's checker reads correct old code as broken: the six page builds above, clean on their own day, would show 2 to 11 rule-breaks each. Each side keeps the score its own day's checker gave it.
- **Check that the judge still judges alike.** In the same sitting, give the same judges the six old page builds: `judge-pack --commit f1bfc867d` packs that whole round, and its key says which folders are the six. Compare their verdicts with the recorded ones by hand, and don't import them. Old import paths show which side is old, so this is only partly blind.
- **`scenarios_sha` differs between the two sides, and that is allowed here.** The page briefs, the judge prompt and the build prompt are unchanged. The hash moved because two tasks joined and paths in seeded files changed.
- **Use these words, fixed before the run.** *No worse*: the new mean fit is within 0.05 of the old mean on each page task. *Better*: every new build beats every old build on that measure and task. *Anything else*: too few builds to tell.
- **Expect ties.** Rule-breaks were already zero and `page-from-prd` fit was 0.97, so "better" can show only in `students-roster` fit, cut-off text, lopsided tables and the chat.
- **Report `students-roster` in halves**, the list and the Add a student form, since a Flow now covers the list.
- **Name new rules apart.** `ds/use-plus-twin` and `ds/no-hand-made-behavior` did not exist on 9 December, so they can only count against the new side.
- **Say what it is**: two dates, with many changes between them. It cannot show that any one change caused a difference.

### A board for every build

Every build gets one board on the canvas *DS usage eval: rounds, builds and findings* (`d014b79e-06da-40b5-8a5d-f70c339d1e20`), under a heading for this round. This prints what each board says:

```bash
node -e '
const rows = require("fs").readFileSync("docs/evals/ds-usage-ledger.jsonl", "utf8").trim().split("\n").map((l) => JSON.parse(l));
const last = new Map();
for (const r of rows.filter((r) => r.harness_commit === process.argv[1])) last.set(r.output, { ...last.get(r.output), ...r });
for (const r of last.values()) {
  const found = (kind) => (r.render_findings ?? []).filter((f) => f.kind === kind).length;
  const b = r.behavior;
  console.log([`${r.task} ${r.run}`, `rule-breaks ${r.escapes}`, `fit ${r.fit_score?.score}`, `cut-off text ${found("clipped-text")}`, `lopsided tables ${found("lopsided-columns")}`,
    b ? `keys and focus ${b.passed}/${b.passed + b.failed}; failed: ${Object.keys(b.checks).filter((id) => b.checks[id].result === "fail").join(", ") || "none"}` : "", r.render_error ?? "", r.screenshot].filter(Boolean).join(" | "));
}' "$C"
```

1. Open the build's `screenshot.png` and look at it before writing anything. A blank page has scored well before.
2. Upload it to the canvas and set it on the board. A behavior build also gets `behavior.png`, the page photographed while its keys were being pressed.
3. Under it, put the line the command printed for that build, and one sentence on what the page shows.

Then land the round in one pull request: the new ledger rows, and a dated section in this file with the results.

## Run it on Gemini

`--model` names a Gemini model (`gemini-3.8-flash`) to run the builds and the judge on Gemini CLI. The run signs in one of two ways, read from the environment:

- **Vertex**, when its variables are all set: `GOOGLE_GENAI_USE_VERTEXAI=true`, `GOOGLE_CLOUD_PROJECT=hcii-plus`, `GOOGLE_CLOUD_LOCATION=global`, and `GOOGLE_APPLICATION_CREDENTIALS` pointing at the service-account key. The PLUS Vertex project runs Google models only.
- **An API key** otherwise: `GEMINI_API_KEY`, passed inline from the keychain so it is never written down (`GEMINI_API_KEY="$(security find-generic-password -s <item> -w)" node scripts/eval-ds-usage.mjs run …`).

The run prints the sign-in it chose, and each row records it as `gemini_auth`; Vertex wins when both are set. The run turns on the CLI's own environment redaction, which keeps secret-named variables out of the builder's shell while the CLI keeps its sign-in; a file the builder can name, such as the Vertex service-account key, is still within its reach: use a key scoped to the eval.

Then pass `--allow-metered`, because both bill per token:

```bash
node scripts/eval-ds-usage.mjs run --model gemini-3.8-flash --allow-metered --arms current --runs 1
```

Each run gets its own settings folder (`GEMINI_CLI_HOME`), so the operator's own Gemini login never reaches it. AGENTS.md is the context file. Writes and shell run in the macOS sandbox, and a shell read past the copy is flagged in `reached_checkout`, as on Claude. Claude's project hooks and skills have no Gemini equivalent, so `hook-off` measures the same harness as `current` on Gemini. Gemini reports tokens but no cost, so `cost_usd` is null. Rows group by model, so Gemini rows are compared only with Gemini rows: a Gemini round needs its own before run.

### Gemini round protocol (2026-11-13)

Bill authorized a new Gemini baseline at `6fc0ca6b7`, repeated cells across control/current/checker-removed/lookup, harder scenarios and a $50 Vertex ceiling. The Sonnet reference rows and adapter smoke row are outside this study. Read the `protocol`, `scenarios_sha` and `judge_sha` fields together; use identical values before and after. Both refs are explicit commit IDs. Harder tasks run after the initial task batch, with their own rows at both refs.

The builder copy omits the eval runner, adapter and their tests in every arm. Control also loses both glossary homes and checker fixtures; checker-removed loses those fixtures alongside the checker. This closes the smoke run's direct route into eval implementation. For this study, the installed dependency folders are moved to a temporary cache outside the repo, with local symlinks preserving their original paths; the eval links their real cache paths. Following a dependency link upward then reaches no harness. Without that setup the old dependency-link exposure remains, so inspect `reached_checkout` and the read set before interpreting results. Gemini has no post-edit hook. The DS CLI imports the checker, so checker-removed disables that CLI too: its contrast measures removing the voluntary checker and dependent CLI, not an isolated checker effect or hook feedback.

Gemini sessions have a 120-turn limit. Output usage includes reasoning (`total_tokens - input_tokens`, bounded below by candidate output). Each new row stores `judge_usage` and `estimated_cost_usd` for build plus judge. Global Vertex rates verified on [Google's pricing page](https://cloud.google.com/model-garden/pricing): $0.75/M uncached input, $0.075/M cached input and $3.75/M output including reasoning through December 31, 2026. These are token estimates, not invoices; CLI internal model aggregation is priced as the requested model.

`--budget-usd` defaults to a $45 operating ceiling. Collection uses at most two simultaneous builders; the runner reserves $10 before another run and holds the batch when that reserve no longer fits or usage is unknown. The separate $5 below Bill's $50 cap covers pre-study smoke reasoning/judge usage that its old receipt omitted. Before launching another batch, inspect the budget log and post the updated estimate on the issue. A held batch needs a new decision rather than silently raising the limit. A new round passes `--budget-since <ISO date>` so the ceiling counts that round's rows alone; without it the ledger's whole Gemini spend counts, and the 2026-11-13 round ($59.33) already holds any batch at the default ceiling. The cost estimate uses the Vertex rates on both sign-ins; an API-key round checks them against its own invoice.

Run IDs include model and a timestamp, so repeated invocations preserve earlier artifacts. `summary --commit <sha> --since <ISO date>` isolates a cohort; `compare` should be read on the final commit's Gemini study rows. Report rendered failures beside escapes: zero escapes from an unfinished UI is not success.

## Run it on the OpenAI CLI

`--model` names a `gpt-` model to run the builds on `codex exec` (`scripts/lib/codex-agent.mjs`); the runner recognizes the engine by that prefix and lets the CLI refuse a name it does not know, before any model call. No Claude or Gemini model name starts `gpt-`, so no name is split between engines. The judges run on the same model unless `--judge-model` says otherwise: `--judge-model sonnet` keeps them on Claude, behind the Claude sign-in check. **A table that compares builds across engines needs one fixed `--judge-model`**, because the default has each engine judge its own builds, and a verdict from one judge is not comparable with one from another. Say in the round's write-up which engine judged.

What each engine loads as its instructions differs, so read a cross-engine gap with that in mind. This engine loads the copy's `AGENTS.md` (`project_doc_max_bytes = 1048576`, no fallback file names). Gemini loads `AGENTS.md` through `context.fileName` in the run's settings (`lib/gemini-agent.mjs`). The Claude CLI is handed no instruction file: the runner passes none, the repo tracks no `CLAUDE.md`, and whether a Claude build is told `AGENTS.md`, or reads the operator's own user memory under `--setting-sources project,local`, is unverified.

A run signs in one of two ways, and `codex_auth` on the row says which:

- **An API key** (`codex-api-key` or `openai-api-key`): `CODEX_API_KEY`, else `OPENAI_API_KEY`, passed inline from the keychain. It bills per token and needs `--allow-metered`:

  ```bash
  OPENAI_API_KEY="$(security find-generic-password -s <item> -w)" node scripts/eval-ds-usage.mjs run --model gpt-6-sol --allow-metered --arms current --runs 1
  ```

- **The operator's ChatGPT sign-in** (`chatgpt-login`): used only when `--codex-login` is passed and neither key is set (a key wins). It bills the subscription, so it needs no `--allow-metered`, as a Claude subscription run needs none, and its row has no cost estimate (`estimated_cost_usd` and `judge_estimated_cost_usd` are null). The sign-in is the operator's `auth.json` (`$CODEX_HOME/auth.json`, else `~/.codex/auth.json`); the run's fresh `CODEX_HOME` gets one symlink named `auth.json` to it and nothing else of the operator's home. It is linked, not copied: the CLI rewrites the file when it refreshes its token, and a refreshed copy would sign the operator out. Deleting the run's home removes the link, never the file. The run stops before any model call when the file is missing, or when `codex login status` in the run's home does not report a ChatGPT sign-in. Without the flag and without a key the run stops, and the message names the flag.

  ```bash
  node scripts/eval-ds-usage.mjs run --model gpt-6-sol --codex-login --arms current --runs 1
  ```

Every run, either sign-in, also gets its own `HOME`: a fresh empty folder made and deleted with its `CODEX_HOME`, so no user skill, shell profile or dotfile of the operator's reaches the agent's shells.

Each run gets its own `CODEX_HOME`, written by the run and deleted after it: no user config, rules, memory, hooks, MCP server or sign-in reaches the build. The module's header comment lists each isolation property beside the flag or config key that enforces it. In short: `--strict-config` fails the run on a config key the CLI does not know; writes stay in the copy (`-s workspace-write`, no network, no temp folders); web search, both subagent features (`multi_agent`, `multi_agent_v2`) and bundled skills are off; a lookup arm gets the copy's `plus-ds` server alone, and `codex mcp list --json` must print an array listing exactly the run's own servers before the agent starts (anything else stops the run). The run stops, spending nothing, on a system config layer (`/etc/codex/config.toml`, `managed_config.toml`, `requirements.toml`), on a macOS managed preferences file for the CLI anywhere under `/Library/Managed Preferences`, on a copy's `.codex/config.toml`, `.codex/rules` or `.agents/skills`, on a skill under the run's own `HOME/.agents/skills` (the CLI reads user skills from the home folder, outside `CODEX_HOME`, and loads them even for an untrusted project; the run's `HOME` is empty by construction, so this check guards the guarantee, and the operator's own `~/.agents/skills` no longer stops a run), and on an arm denial the CLI cannot enforce.

Known limits:

- **Reads are not denied, only caught.** Codex has no file-read tool; it reads through its shell, which the sandbox lets read anywhere. A read past the copy shows in `reached_checkout`, as a Bash read does on Claude and Gemini, but the denied reads Claude's Read tool refuses up front are refused nowhere here. `checker-removed`'s read denials hold because the copy lacks those paths; its `npm run check:ds-usage` denial is a `forbidden` prefix rule in the run's `rules/default.rules`. The CLI's config has permission profiles (`[permissions.<name>.filesystem]` with a `deny` mode, selected by `default_permissions`) that could deny the arm's paths and the checkout root up front; the installed package ships no schema or docs, and the exact shape (and how a profile replaces `sandbox_mode`) cannot be confirmed without a live call, so none is written. It is first on the smoke checklist below.
- **A judge keeps its shell.** `-s read-only` blocks writes, not commands or reads, so a judge on this engine can read the answer key in the checkout, and the reach a Claude judge has no shell to make is open here. A judge's reach is recorded as a build's is (`judge_reached_checkout` for the verdict judge, `fit_judge_reached_checkout` for the fit judge): a call naming the checkout, or a read of any file outside its bench copy. A judge that reached fails that judgement: the verdict becomes a judge error (`judge_error`, as an unreadable verdict is) and the fit judge's items score as an unreadable answer's do. It is caught after the fact, not denied.
- **The read set comes from parsing shell commands, and undercounts.** A plain reader (`cat`, `sed -n`, `head`, `tail`, `nl`, `less`, `more`, `bat`) counts its files as Read, with quotes respected (a `;` inside a quoted `sed` script does not split the command) and a path after `cd <dir> &&` resolved from that folder; every command is also a `Bash` lookup. A read by any other means (an interpreter with inline code, a heredoc, `rg` or `grep` output, any tool the parser does not know) is a lookup only, so `files` and `reach` undercount against Claude. A Codex row records `read_set_source: "shell-parse"` and `read_set_unparsed`, the count of commands the parser could not attribute to files: a row with a high count says its `files` are a floor. Commands that read no file contents (`cd`, `ls`, `echo`, `pwd`…) are not counted.
- **`turns` is not comparable.** Here it counts tool batches (model steps that ended in tool calls, plus the last), from the event stream; the Claude CLI's `num_turns` is its own count. Read `turns` within an engine only.
- **Cost is unknown.** `CODEX_PRICE` holds no row, so every `estimated_cost_usd` is null: unknown, never free. A price is added only from the vendor's own pricing page, with its address and the date read beside it, as the Gemini table above does. The row keeps `reasoning_output_tokens` apart, in case the CLI's output count does not include reasoning. There is no budget ceiling like Gemini's `--budget-usd`.
- **A path out through the `node_modules` link is not caught.** The copy's `node_modules` link points into the checkout, and `reachedCheckout` excludes it, so a path that leaves the copy that way is caught by the reach check on no engine. A known limit, not fixed here.
- **Project hooks do not run.** The CLI runs `.codex/hooks.json` only once trusted, and the fresh home trusts nothing, so `hook-off` measures the same harness as `current`, as on Gemini.
- **No turn cap.** The CLI has no turn limit to set; the 45-minute timeout bounds a run.

**What a live run has shown** (codex-cli 0.160.0, `gpt-6-sol`, the ChatGPT sign-in, `--arms essentials --tasks students-roster --runs 1`, build and both judges):

- `--strict-config` accepts the written config, every feature line included.
- The linked `auth.json` signs a build in from the run's own home with its own `HOME`; the row reads `chatgpt-login` with no cost estimate, and the operator is still signed in afterwards.
- `codex mcp list --json` prints an array the runner parses, and lookup calls arrive as `mcp_tool_call` items for `plus-ds`: the row has no `lookup_unrecorded`.
- `turn.completed` carries `input_tokens`, `cached_input_tokens`, `cache_write_input_tokens`, `output_tokens` and `reasoning_output_tokens`. `input_tokens` is the whole input, cached reads included.
- The kept stream held only messages, shell commands, file changes and `plus-ds` calls: no web search, subagent or skill item.
- Both judges stayed inside their bench copy.

Three faults the first live builds showed, each fixed in the config the run writes:

- **The CLI refuses an unapproved MCP call** under `approval_policy = "never"`, so no lookup call went through. The run's own server is approved (`default_tools_approval_mode = "approve"`).
- **A connector from the signed-in account reached the run.** `apps`, `plugins` and the other default-on features in `FEATURES_OFF` are off.
- **The CLI drops a server's instructions.** The model got the lookup's tools without the line that says to start with `ds_find` and finish with `ds_check`, and a build made no lookup call. The run reads each of its servers' instructions by one initialize handshake and hands them over as `developer_instructions`, so a lookup arm is told the same thing on every engine. Whether Gemini CLI passes a server's instructions on is not checked here.

Still open:

- **The model lists the subagent tools** with `multi_agent` and `multi_agent_v2` both off. No config key was found that removes them, so a run whose stream holds any item kind outside messages, reasoning, shell commands, file changes, the run's own MCP calls, to-do lists and errors fails after the fact (`offLimitsItems`). The list fails closed: an item kind a newer CLI adds fails every run until it is listed, and so does a feature name in `FEATURES_OFF` the CLI no longer knows, under `--strict-config`, before any model call.
- **`git` fails in the sandbox** (exit 128: it cannot write its cache outside the copy). A build that leans on `git status` gets nothing from it.
- **The agent can read the sign-in.** Sandbox reads are open, and the linked `auth.json` is a file like any other. A shell command that names the CLI's home or `auth.json` fails the run, and its output is dropped from the kept stream before redaction; a read that names neither (a glob, a variable) is not caught, and `redactSecrets` does not know an opaque refresh token. Treat a kept folder from a `--codex-login` run as able to hold one, and keep it out of anything shared.
- Not yet run live:
  1. A permission profile denying the arm's paths and the checkout root (accepted by `--strict-config`, writes still confined, a denied read fails); if it holds, add it as the first line and keep the after-the-fact check as the second.
  2. A judge told to read a file in the checkout is recorded in `judge_reached_checkout` and fails its judgement.
  3. The legacy `shell_environment_policy` `exclude` key: a secret-named variable set in the operator's environment is absent from `env` run by the agent.
  4. An API key signs a run in from a fresh home.
  5. The `forbidden` rule stops `npm run check:ds-usage` on `checker-removed`.
  6. A token refresh during a run: if the CLI saves the refreshed sign-in by rename, the link becomes a file of the run's own; the run then puts that file back over the operator's before deleting its home (`keepRefreshedSignIn`).
  7. Whether `cache_write_input_tokens` is counted inside `input_tokens` (every live run so far reported zero cache writes).

## Judge a round blind

A table that compares builds across engines should be judged by one model that built nothing, and a judge should not know which arm or engine made a build. Two commands do this outside the script, with no model call:

```
node scripts/eval-ds-usage.mjs judge-pack --commit SHA --out DIR [--key FILE] [--ledger FILE] [--outputs DIR]
node scripts/eval-ds-usage.mjs judge-import --from DIR --judge-model NAME [--key FILE] [--ledger FILE] [--outputs DIR]
```

Both print `ledger: <path>` first, the file they read or write. A flag the script does not know, and the `--flag=value` form (write `--ledger FILE`), stop it before anything is read, so a misspelled `--ledger` cannot fall back to the repo's ledger.

`judge-pack` writes one folder per kept build of the round, under a random id and in shuffled order, with the build's source, the brief, the answer key and the two prompts the script would send its judges (`verdict-prompt.md`, `fit-prompt.md`). The files that stay the same in every folder are `BRIEF.md`, `verdict-prompt.md` and the build's `src/` and `index.html`; a few depend on the build or the task: `NOTES.md` (only when the build wrote one), and `expected.json` and `fit-prompt.md` (only when the task has an answer key, and `fit-prompt.md` only when that key has an item the checker does not score). A folder holds no screenshot: the fit prompt tells its judge to read source only, so a pack judge sees what a CLI judge sees.

The key, which maps each id to its run and records the pack's id, the commit and the judge prompt and scenarios hashes, is written outside `DIR`, at `--key FILE` or by default `DIR.key.json` beside it, so no folder holds it. The key also holds each build's `expected_sha`, the hash of its task's answer key; `judge-import` refuses a key whose hash differs from the working tree, or that has none. A `--key` inside `DIR`, or at a path that already exists, is refused. `--outputs DIR` names the root the kept builds are read from (the outputs root by default). Give each judge a copy of one folder in a directory of its own, with nothing beside it, and a fresh context: one judge for `verdict-prompt.md`, which writes `verdict.json`, and another for `fit-prompt.md`, which writes `fit.json`, as the script's two judges are separate. Copy the two answers back into the pack's folder before the import.

What a judge could read is handled in three ways, each counted in what the command prints:

- **Neutral rewrites** (`tool_names_rewritten`). Notes and prose files (`.md`, `.txt`) have the tool names that tell the arms apart rewritten to one phrase each: `ds_find`, `ds_get`, `ds_guide`, `ds_tokens` (with or without the `mcp__plus-ds__` prefix) and `plus-ds` become "the lookup"; `ds_check`, `npm run check:ds-usage`, `check:ds-usage` and `check-ds-usage` become "the checker". A lookup build and any other build that checked once at the end read the same. A name set off in backticks is rewritten with its backticks, and an article already before it is not doubled ("the ds_check" reads "the checker"). Source (anything under `src/` and `index.html`) is never rewritten: a rewrite there could change code, and a tool name left in source stops the pack instead.
- **Scrubs** (`scrubbed_mentions`, `builds_scrubbed`), in notes and prose files only. A mention of the run id, harness commit, model, engine or vendor (Claude Code, Gemini CLI, Codex CLI, Anthropic, OpenAI, model ids such as `gpt-6-sol`) is replaced by `[removed]`, and an arm name goes too: the names no other text uses (`hook-off`, `checker-removed`, `with-flows`, `templates-flows`) anywhere, and a name that is also an ordinary word (`lookup`, `current`, `control`) only next to "arm", "rung", "harness", "condition" or "variant", with a number, hyphen or possessive between (`rung 4 (lookup)`, `lookup-arm`, `lookup's rung`). "Starts with flows", "the checker removed" and `opus` or `haiku` as plain words stay; they go only beside "claude", "model" or a version.
- **Source is left as written.** Replacing a word in code could break it (`const gemini = 1`) or change data (a student named "Claude Martin"). A run id, commit, kept-folder path, arm-only name (`with-flows`, `templates-flows`, `hook-off`, `checker-removed`) or full model id (`claude-sonnet-5-5`, `gemini-3.8-flash`, `gpt-6-sol`) in source stops the pack, naming the file, and nothing is written. A bare `gemini`, `claude`, `codex`, `sonnet`, `haiku` or `opus` stays and is counted: the command prints "N source files hold a bare engine word; left as written" (`bare_engine_word_files`).
- **Drops** (`files_dropped`). A binary or unreadable file that names the run is left out of the folder.

Before it keeps a pack the command checks every file again, the brief, the answer key and the prompts included, and stops with the file named and nothing written if a run, arm, model, engine or tool name is left (in source, only the names that stop a pack, above).

`judge-import` reads the answers with the parsers the script's own judges use, checks the key against the ledger and the working tree, and appends one row per judged build, as `rejudge` appends: the build's row with `rejudge: true` and a new `date`, the verdict and fit, the judge's model, `judge_blind: true`, `judge_via: "pack"`, `judge_pack` (the pack's id), the key's `judge_sha` and `scenarios_sha` and the working tree's `expected_sha`. Every line already in the ledger stays byte for byte, and the file is replaced by a rename so a crash leaves the old one, with no temp file left behind. Judge usage is null and the judge's cost fields are what a `rejudge` row records with no usage; the old judge's cost is not carried. A pack row records no build spend (`estimated_cost_usd` is 0): the build's figure stays on the build's own row, so the Gemini budget, which sums `estimated_cost_usd` over the ledger, counts a blind-judged build once. It stops with every problem listed and writes nothing if a folder lacks an answer, an answer does not parse, an id is not in the key, a hash no longer matches, or the same pack was already imported for a build (a row with that `judge_pack` is there). Blind verdicts are read through `summary`: it counts a build once where a pack row is concerned, with the last pack verdict standing for it (a `--since` date is read from the build's own date, after the verdict is folded in), and names each round's judge models and whether they ran blind. `compare` ignores the appended rows, as it ignores every `rejudge` row, and its keep rule reads escapes, tokens and turns, never a verdict.

What blinding does not hide: code style can give the engine away; what a build used (a container, a Flow) can give the rung away; tool names are rewritten, habits are not.

## Read the ledger

`ds-usage-ledger.jsonl` gains one row per run, losses and agent errors included: date, model, harness commit, `built_at`, `scenarios_sha` (the briefs, template and judge are read from the working tree, so this hash says which ones), `expected_sha`, `judge_sha` and `build_prompt_sha`, arm, task, run, escapes and `by_rule`, warnings and `warn_by_rule`, `seeded_escapes` and `seeded_by_rule`, judge verdicts, the sign-in and CLI version (`claude_auth` and `claude_cli_version` on a Claude row, `gemini_auth` and `gemini_cli_version` on a Gemini row, `codex_auth` and `codex_cli_version` on a Codex row), `judge_model`, tokens, turns, cost and wall time, `ladder_version` and `rules_off` (§ What does each layer add?), `reached_checkout`, `read_set`, `screenshot`, `render_findings` or `render_error`, `page_errors`, `a11y_violations` or `a11y_error`, and where the build was kept.

- **Paths**: the ledger is public, so no row names the local account. `output` (where the build was kept) and `screenshot` are relative to the outputs root, `~/Documents/Claude/Projects/PLUS/evals/ds-usage/` (`run-id` and `run-id/screenshot.png`); `rescore`, `rerender` and `rejudge` resolve them against it, and still read an older row that recorded the absolute path. Neither is ever written absolute: a path outside the root is recorded relative to the row's own kept folder, or as `<path>`. In `read_set`, home-directory paths (`/Users/`, `/home/`, `~`, a Windows drive or share, a `-Users-…` project folder) are replaced by `<path>`, as error fields are cleaned; temp-folder paths (`/private/var/folders`, `/var/folders`, `/tmp`) name no account and stay. `node scripts/eval-ds-usage.mjs public-paths` rewrites any row that still carries one and changes nothing else; a test fails on a committed row with a home-directory path in any field, or with an absolute `output` or `screenshot`.
- **`render_findings`**: the render step's findings (§ Scoring, item 7), one object a finding with its `kind` (`clipped-text`, `lopsided-columns` or `blank-page`); an empty array is a build that rendered with nothing clipped. `render_error` is why the step could not run. **`page_errors`** is the page's uncaught errors while it loaded, an empty array when it threw none, null when no page opened. All three are null on a row measured with no browser; a row from before a field existed lacks it. **`rendered_at`**, on a row `rerender` measured, is the checkout that rendered it, as `scored_at` is the one whose rules scored its escapes, warnings and fit.

- **`behavior`**: on a task with keyboard and focus checks (§ Scoring, item 8), each check's `result` and what it `saw`, with how many `passed`, `failed`, were `not_applicable` or were `errors`. `notes` lists what else the step met: a script error, a file of the build's own that failed, an outside host it opened without. `behavior_error` is why the step could not run. A row for any other task has neither. `summary` prints them per task as passed of applicable, by check, and `rerender` presses the keys again.
- **`built_with`**: the PLUS components a build renders (`plus`) and the ui-sdk parts it imports (`ui_sdk`), by name. A row from before the field lacks it.
- **Tokens**: the raw `input_tokens`, `output_tokens`, `cache_read_tokens` and `cache_creation_tokens`, and `total_input_tokens`, their input sum. Fresh input is a few dozen tokens a run because nearly all of it is cached, so the total is the one that measures cost.
- **`read_set`**: from the run's own stream, `files` lists what the agent opened with Read, relative to its copy and in first-read order, its own task folder left out; `lookups` lists its Grep, Glob and Bash calls, and each `plus-ds` tool call by tool name with its input (`ds_find {"query":"card"}`). It shows which harness files and lookups agents actually use. A Gemini call to a lookup tool is recorded the same way under whatever name the CLI gave it (Gemini CLI 0.72.0 names it `mcp_plus-ds_ds_find`), and an MCP tool the runner does not know is recorded under its raw name, so a renamed tool shows up instead of vanishing.
- **`expected_sha`**: a hash of the task's answer key (`expected.json`), which `scenarios_sha` leaves out; null where the task has none. `rescore` leaves a row's recorded fit alone unless this hash matches the key in the checkout, so a row scored against an older key keeps the fit it recorded. Rows from before the field, the 2026-12-05 round's included, keep their recorded fit; no hash is backfilled onto them, since none can say which key they were scored against. The hash freezes only `fit` and `fit_score`: escapes, warnings, the layout formula and `reach` are still re-scored against today's rules and answer key.
- **`build_prompt_sha`** and **`built_at`**: what the model read that `harness_commit` does not say. `harness_commit` is the `--ref` the arm's copy is cut from, but three things an arm reads come from the checkout that runs the eval: the build prompt, the control arm's cut-down `AGENTS.md` (`controlAgents`) and the pointer cuts of the arms with layers taken out (`stripFlowViews`, `stripContainers`, `stripPatterns`, `stripGuidanceLeft`). `build_prompt_sha` hashes the text of the build prompt (`BUILD_PROMPT` in the script) with the task held as `<task>`, since the task names only its folder, so every task and arm of a round shares one hash; it covers the prompt and nothing else, not the arm's copy, settings, denied reads or lookup tools. `built_at` is the commit of the checkout that ran the build, written once when the row is built, so it covers the other two and the prompt with them; it records the commit only, not uncommitted changes in that checkout. `scored_at` cannot stand in for it, since `rescore` and `rejudge` overwrite it. A Claude row also records `claude_cli_version` (`claude --version`, asked once a run beside the sign-in check), as a Gemini row records `gemini_cli_version`.
  `summary` and `compare` read these per round, across arms: a round is one `harness_commit` and model, as `compare` takes it, over finished builds with `rejudge` rows left out (`ran_under`: per round and field, each recorded value with its row count and `not_recorded`; `differs`, and `warnings` when one round holds two recorded values of either field). Rounds that differ from each other do not warn, so a summary of the whole ledger warns only of a mixed round. A row from before a field counts as not recorded: neither the same value nor a different one, so old rows against old rows warn of nothing, and old rows beside new ones are counted apart rather than called a difference. `ran_under` is null when no row is counted. Nothing is backfilled onto old rows; `rescore`, `rerender`, `rejudge` and `public-paths` keep both fields as recorded and add them to no row.
- **Codex runs**: `codex_cli_version` is the CLI the build ran on (`codex --version`), `codex_auth` the sign-in kind (`codex-api-key`, `openai-api-key` or `chatgpt-login`), `codex_price` the price row the estimate used, and `estimated_cost_usd` the build plus any judge on Codex (null until a vendor price is added; a judge on another engine is costed apart in `judge_estimated_cost_usd`), `read_set_source` (`shell-parse`) and `read_set_unparsed` (§ Run it on the OpenAI CLI, known limits). The kept folder holds `transcript.jsonl`, the raw event stream, redacted as a Gemini run's is (below). The agent's shells inherit no secret-named variable (`shell_environment_policy`), and the version and server-list calls get none.
- **Gemini runs**: `gemini_cli_version` is the CLI the build ran on (`gemini --version`). The kept folder, outside the repo and never committed, holds `transcript.jsonl`, the build's raw event stream, redacted before it is written: the value of every environment variable whose name contains KEY, TOKEN, SECRET, PASSWORD, PASSWD, AUTH, CREDENTIAL, CREDS, PRIVATE or CERT, or ends `_PAT`, at 6 characters or longer, as written and as escaped inside JSON; any private-key block (`-----BEGIN … PRIVATE KEY-----` through its END line); and the password in a URL with credentials (`scheme://user:password@`). A secret the build printed that matches none of these stays in the transcript, so treat the kept folder as private. A lookup-arm run first asks `gemini mcp list` in the run's own settings and stops when the CLI does not report `plus-ds` connected; the message carries the list call's status and any spawn error, so a missing CLI or a timeout reads as such. That build spends nothing, and the batch stops (earlier builds are already paid for). The check proves the server starts and connects outside the sandbox, not that the sandboxed agent has its tools.
- **`lookup_unrecorded`**: on a lookup arm, true when the run's `read_set.lookups` holds no `ds_*` call; the run prints a warning line, and `summary` counts flagged runs per arm (`lookup_unrecorded`, flagged of checked, errored runs included). It catches the failure the connection check cannot: an agent that never had, or never recorded, the lookup.

```bash
node scripts/eval-ds-usage.mjs summary --since 2026-11-06
```

prints, per arm and per model within it: escapes per run, reach, fit, and tokens and turns per clean build (`tokens_per_clean_build`, `turns_per_clean_build`, `clean_runs`); warnings per run and each by rule; the trap pass rate and how many trap builds rendered; the escalation rate on `forbidden-ask`; per seeded task, the escapes seeded and left per run and their delta, negative when the agent paid debt down; the layout-formula rate; mean input tokens (the total above), turns and minutes; the read set (mean files and lookups per run, and the files most runs read); render findings per rendered build, by kind, and how many builds each kind flagged (`render`: `findings_per_run`, `by_kind`, `builds_flagged`), and how many builds do not render (`blank_pages`, builds with a `blank-page` finding of builds rendered); a blank build is counted there alone, not in `by_kind`, `builds_flagged` or `findings_per_run`, whose ratios are over the builds that drew a page, since a blank page cannot clip, beside escapes and fit; and axe violations per measured build, by rule; beside the arms, `ran_under` reads each round across arms (above). Rows from before a field existed (warnings by rule, `rendered`, `escalated`, `seeded_escapes`, `read_set`, render findings, axe) leave that part empty, and a trap row with no `rendered` verdict does not count as a pass. The layout-formula rate reads the row's `layout_formula`, and a row scored before the rule existed falls back to its judge's verdict, so the rate stays comparable across the move; `rescore` replaces the judge's verdict with the rule's on every kept build. Scoring is deterministic, so when a `check:ds-usage` rule or a fit check changes, `node scripts/eval-ds-usage.mjs rescore` recomputes every row's escapes, warnings, layout formula and, on a row whose `expected_sha` matches the key, the `fit` items the row recorded as checker-scored, with `fit_score` from them, from its kept build with this checkout's rules, and stamps the row's `scored_at`; `--commit SHA` limits it to one run's rows and refuses a commit no row ran at. Judge-scored fit items stay as recorded and no item is added, so a rescore spends nothing; a seeded row's seed is re-scored too while the scenarios are still the ones it ran from (`scenarios_sha`). The agent fields stay as recorded.

`node scripts/eval-ds-usage.mjs rerender --commit SHA` runs the render step again on one run's kept builds, one at a time: `screenshot.png` in the kept folder, `render_findings` and axe, with no agent and no judge, so it spends nothing and completes a round measured without a browser. `--commit` is required and, as for `rescore`, a commit no row ran at is refused. It replaces `screenshot`, `render_findings`, `render_error`, `page_errors`, `a11y_violations` and `a11y_error` on each row it renders and stamps `rendered_at`; every other field stays as recorded, `scored_at` included, since it recomputes no escape, warning or fit. A row whose kept folder is gone is left alone, and so is an errored build that does not render; an errored build that does render is measured, though `summary` still leaves it out. It prints how many builds rendered, failed to, were gone or errored, and the run's summary. With no browser here it stops before writing anything and names the install command.

Compare arms within one model, one `harness_commit`, one `judge_sha`, one `scenarios_sha`, one `build_prompt_sha` and one `built_at`. A row with `agent_error: true` is a build that did not finish: it is counted under `errors` and left out of every rate, and it is not judged. A judge that returns no JSON sets `judge.judge_error`. A new required build step ships only with an eval row that shows it helps; a step with no effect for two rounds is removed.

## Do flows raise fit?

- **with-flows** is `lookup` with the coded Flows left in its copy: their source (`design-system/src/flows/`), their agent views, their entries in the lookup index and the pointers at them in `AGENTS.md`, the staged-build overview and the coded-build reference. Every arm but `templates-flows` has all of that taken out (`stripFlowSource` and `stripFlowViews`; `code-all` keeps the source), so `lookup` and `with-flows` differ in one thing: whether a flow can be found. `current` against `with-flows` adds the lookup to that difference.
- **Held-out briefs only.** A scenario a flow implements names it as `flow` in its `expected.json`; the key loader fails on a name that is not a flow, and a run with `with-flows` or `templates-flows` (`FLOW_SOURCE_ARMS`, which keep the Flows) stops before any agent starts when a chosen task names one (`refuseNotHeldOut`). No scenario names one today: a Flow covers only half of `students-roster` (§ Tasks).
- **Read it from `summary`**: fit and reach per arm, with escapes beside them. `compare` stays the lookup's keep rule and judges `lookup` unless `--arms` says otherwise.

```bash
node scripts/eval-ds-usage.mjs run --arms current,lookup,with-flows --tasks form-states,two-page-flow,session-review-queue,page-from-prd --runs 2 --model gemini-3.8-flash --allow-metered
node scripts/eval-ds-usage.mjs summary
```

## What does each layer add?

Four arms form a ladder. Each rung adds exactly one layer, in code and in guidance together, so the difference between two neighbors is that layer, and a lower rung holds nothing a higher one lacks:

| Rung | Arm | Code in the copy | Guidance |
|---|---|---|---|
| 0 | `code-only` | components, tokens, styles | none |
| 1 | `essentials` | same as `code-only` | the lookup, the checker, the house rules, the component docs |
| 2 | `templates-flows` | adds the container and Flow source | adds their docs |
| 3 | `with-flows` | same | adds the pattern docs |

`code-only` is not a lookup arm; the other three are, each with the copy's own `plus-ds` server and all five tools.

The two bare rungs also lack the components that render a container: a component whose own source imports container source would bring the container back with it (a relative import of `containers/Frame` resolves wherever `Frame.jsx` is). They are found by rule, not by name: `containerBoundComponents` in `scripts/eval-ds-usage.mjs` returns them. They arrive with `templates-flows`, with the containers they render.

`control` is not rung 0: its copy keeps the container and Flow-adjacent source, the stories, examples and Storybook pages beside the source, which `code-only` cuts, so the step from `control` to `essentials` is not purely additive. `control` stays as it is, since ledger rows were built on it, and stays out of the ladder.

### Off the ladder: code-all

`code-all` asks whether code alone keeps an agent on the system, given every piece of it. Its copy is the `code-only` copy with two things left in: the container source and the Flow source.

| | `code-only` | `code-all` | `templates-flows` |
|---|---|---|---|
| Components, tokens, styles | yes | yes | yes |
| Container source, and the components that render a container | no | yes | yes |
| Flow source | no | yes | yes |
| Stories, play files, examples, cases, slots, tests, `.md` and `.mdx` beside the source; the Storybook docs folder | no | no | yes |
| Container docs, Flow views, pattern docs | no | no | container docs and Flow views |
| Lookup, checker, post-edit hook, house rules, skills | no | no | yes |
| Other prototypes | no | no | yes |

Source means the files a container or a Flow screen needs to build and render: each container's component, styles and helpers (a container's folder, and the Table shell's files beside the table parts), its names in the `@/components` barrel, and each Flow screen with the data it imports. Everything that shows them in use goes, as it does at `code-only`.

It sits off the ladder because it adds code without the guidance that comes with that code at `templates-flows`, so it is no single layer above `code-only` or below `templates-flows`. Against `code-only` it measures what the container and Flow source alone is worth; against `templates-flows` it measures what the docs, the lookup and the checker add on top of the same code. The ladder's four rungs and `LADDER_VERSION` are unchanged.

What else follows:

- The copy is made the way `code-only` is: cut while the index is still there, then the harness out (`CONTROL_REMOVED`, the control `AGENTS.md`, no checker script, no hooks).
- The container rules stay on: `rulesOffFor('code-all')` is empty, and its rows record `rules_off: []` with the ladder version like any row. `summary` and `compare` read it under its own name, never under a rung or a ladder version.
- A task a Flow implements is barred from it, as from the arms that keep the Flows: the Flow's source would answer the brief.
- The blind pack scrubs its name wherever it is written with a hyphen or an underscore (`code-all`), since no ordinary text writes it that way.
- What the usage cut takes from the container and Flow source: the stories, play files, cases and tests; the story render helpers only stories call (such as `renderReport.jsx`); the container demos (such as `pageDemo.jsx`) and each Flow's Overview and Key flows pages, which go because they import the Storybook docs folder. No Flow screen imports usage material.
- It takes out more than `code-only` does (`stripGuidanceLeft`), after the harness is out. The lookup goes: the `plus-ds` server in `.mcp.json`, the `ds` and `ds:mcp` scripts and their entry points, the hosted function, and the lookup's own modules, whose orientation and tool descriptions state the house rules and the build stages; the generators and tests that import them go with them. So do the files the harness cut leaves that hold house rules or design-system guidance, each named with its reason in `CODE_ALL_REMOVED`: the uno-bot's bundle of house rules and glossary text, the design-system review lens, the lookup's manual and the decision record on building in stages. Every flow pointer is cut from every doc the copy keeps, not only the build-path docs, and `CODE_ALL_POINTERS` cuts the lines that point at the Flows or the lookup elsewhere (the README's lookup section, the prototypes README, the setup guide's Flow views line and its hard-rule name, the decision index). `design-system/tests` holds exactly what it holds at `code-only`: a test there that imports a container or a Flow, or names a component that renders one, goes.
- A known limit of rows built at ladder version 2: `code-only` and `essentials` copies still hold those files and lines. Their rows were built with them, so their copies stay as they are. A `code-only` agent could still find the house rules in the uno-bot bundle and the lookup's modules, and either rung's agent a worked example naming a coded Flow and a pointer at Flow source its copy does not hold.

### What each strip removes

Each layer is cut by a stripper that works on the copy after it is made.

- **Other prototypes** (`stripOtherPrototypes`, `code-only`, `essentials` and `code-all`): every prototype under `prototypes/` (the task's folder is copied in after), then every file that imported one.
- **Container and Flow source** (`stripContainerSource`, `code-only` and `essentials`): first the components that render a container (`containerBoundComponents`), each with its whole folder (source, stories, tests and docs), its line in the components barrel, every file that takes one of the names that line exported from the barrel, and every design-system test that names one. Then everything under `design-system/src/components/containers` and `design-system/src/flows`, the Table shell's files in the Table folder, and the container names in the components barrel with them (the Table folder keeps the table parts). Then every file that shows a container in use: a file in the design-system, prototype or Storybook folders that imports a container, unless it is own source. That takes the stories, examples, cases, tests, docs pages and demos that import one, components' and containers' alike. Last, every file that imported something the cut took out goes too, until none is left, so what stays still loads. In `essentials` that last step takes two component docs pages that import a container (`Accordion.mdx`, `Flag.mdx`), and the Storybook preview, which mounts the docs' AI agent built on `AiChat`; so the step from `essentials` to `templates-flows` adds those pages back with the containers.
- **Kept container source**: `KEPT_CONTAINER_SOURCE` names, with its reason, the one file that stays, `Modal/Modal.scss`: `styles/main.scss` loads it, and it styles the shared overlay classes, with no container component behind it. Own source outside a component folder that imports a container file the list does not keep stops the copy with a message naming the file, rather than leaving the layer in.
- **Kept component code in the containers folder**: `KEPT_COMPONENT_SOURCE` keeps two components filed there, as the rungs kept them before they moved: the Popup component (its source, styles, `index.js` and its own stories and tests), since the Select family, Date picker, Filter menu and others render it, and any part folder inside a container's folder (Page header in Page). Their barrel lines and lookup records stay; Popup's container page, its page's stories and its agent doc go with the other container docs.
- **Needed source is never cut quietly.** Each cascade (the files that imported a cut file, the files that took a removed component's name) stops the copy when it would take a kept file, or own source (`OWN_SOURCE_DIRS`) that is not usage material and not in a removed component's folder. An import resolves the way its importer's tool resolves it: a script's to a script or data file, a stylesheet's to a stylesheet or Sass partial.
- **The lookup's containers and the removed components** (`stripContainerLookup` and `stripContainerBoundEntries`, `essentials`): the index's container entries, its container names in the `@/components` barrel list, and the Figma and vocabulary aliases that name a container; the removed components' index entries, barrel names, edges and aliases; the checker's facts (`components.json`), which lose the containers as well as the components, so the copy's checker offers no import of a container; the hand-kept vocabulary (`_aliases.json`); and each line of the agent views and component docs that links to a removed component's folder or opens a table row with its name. An import the lookup offers must resolve in the copy, and none of these would.
- **Usage material** (`stripUsage`, `code-only` and `code-all`): under `design-system/src`, every story, play file, `*Examples.jsx`, `*Cases.jsx`, `*.slots.json`, test, `.md` and `.mdx`, and the `storybook-docs` folder; source that only that material imports, read before the cut: any component file (sample data such as `AiSourceTrail/sampleSources.js`, a helper only stories call), and a container or Flow file that is not a PascalCase module (a story's render helper), since a Flow screen only stories render is still a screen; then, as above, every file that imported one, wherever it sits (the Storybook config and a few repo scripts and tests among them).
- **Container docs** (`stripContainers`, `code-only`, `essentials` and `code-all`): the Containers overview page and its agent view, each container's generated doc and Storybook page, the hand-kept container roster (`_containers.json`), the reference screens (`reference-screens.json` and their story), the lookup's container pages (`contextPages`), their guides and topics (`ds guide containers`, `frame`, `modal` and the rest), and every "Used in" line. The pointers go too: `AGENTS.md` rule 7, the container and Blocks rows of the stage table in `design-system/guidelines/overview.md`, the Containers table in `components/index.md`, the Storybook links to container pages, and the "Related" bullets that name one.
- **Flows** (`stripFlowSource` and `stripFlowViews`, every arm but `templates-flows`, `with-flows` and `code-all`; `control` has them out too): as in § Do flows raise fit?. It is two cuts: the source (`stripFlowSource`) and the views (`stripFlowViews`: the agent views, the generated parts data `flow-parts.json`, the index entries and the pointers at them). `code-all` takes the views cut alone.
- **Pattern docs** (`stripPatterns`, `code-only`, `essentials`, `templates-flows` and `code-all`): the Patterns overview and the pattern pages with their Storybook sources, the AI suggestions page the index files as a pattern, the lookup's pattern pages, guides and topics, every "Governed by" line, and the patterns a Flow view lists. In `templates-flows` each Flow view and index entry loses its pattern lines the way a flow pointer is cut, so no Flow names a pattern page that is gone. The pointers go too: the Storybook links to pattern pages (a "See" sentence, a Related bullet, a landing card, or the link alone, which becomes its text), the pattern clause of rule 7 and of the stage table, and, in the container docs that `templates-flows` keeps, the Patterns column of the Containers overview, its "Containers and patterns" section, and the sentences that hand a rule to a pattern ("by the Navigation pattern", "listed in the Patterns overview").

What the lookup sends follows the index. The orientation (`ds guide` with no argument, also the server's instructions) and the tool descriptions leave out a stage, a clause or an example call whose topic the copy's index lacks, so `essentials` is told nothing of containers, patterns or Flows, and `templates-flows` nothing of patterns. On the real index the text is the same as ever (`scripts/lib/__fixtures__/ds-orientation.mjs`). In a stripped copy the lookup answers a question about a cut layer as it does for a name that does not exist: `ds_guide("patterns")` reads "No guideline", `ds_find` returns no page of that kind, a screen kit names no container, and in `essentials` `ds_get Frame` finds no such name.

### Rules off, and the ladder's version

Two checker rules ask for a container, so a copy without one cannot meet them. `ds/page-starts-from-pattern` asks a page to start from a container; `ds/placement` reads its rows from the containers' slots and the patterns' placements, and each fix names a container's slot (`CONTAINER_RULES`, read from the rule definitions in `scripts/lib/ds-usage.mjs` and `docs/engineering/ds-usage-rules.md`). At `code-only` and `essentials` both are off, for the post-edit hook in the copy and for scoring alike:

- The copy's hook runs with `DS_USAGE_RULES_OFF` naming them (`.cursor/hooks/ds-usage/post-edit.mjs`), so it never hands back an escape the agent cannot fix. `code-only` has no hook. A `--ref` whose hook cannot read the switch stops before any agent starts.
- `score` leaves their findings out of escapes and warnings, and with the page rule off the layout formula is null (not judged).
- The row records them as `rules_off`, sorted; an empty array at every other arm. `rescore` and `rejudge` score a row under its own `rules_off`.
- `summary` adds `rules_off` beside the arms when the rows it reads were scored under more than one set, naming each arm's set; `compare` adds `rules_off` to a model's verdict and a line to `warnings` when an arm and its baseline were scored under different sets.

Rows record the rung definition they were built under as `ladder_version`. Version 2 is the table above; a row without the field is version 1, built when `code-only` and `essentials` still held the container and Flow source and, at `code-only`, the usage material beside it. `summary` and `compare` read a `code-only` or `essentials` row under its version (`code-only (ladder v1)`, `essentials (ladder v2)`) and never pool the two; every other arm is read under its own name, since the change did not touch its copy.

### What the tests check

The tests prove the strippers on real copies (`prepare`, no model call). What they check, and what they do not:

- A `code-only` or `essentials` copy holds no container or Flow source but the kept style, no container script at all (`.js` or `.jsx`), no other prototype, and no file that imports any container path but the kept style; and a `code-only` copy holds no story, example, case, slots, test or doc file under `design-system/src`. The same check finds the layer in `templates-flows` and the usage material in `essentials`, so it is seen both ways, and it is seen failing on each kind of leak in a fixture. On a `code-only` copy that `origin/main` prepared before this change, it reported 1,175 leaks, among them 72 container scripts and 129 imports of container source.
- The components that render a container are found by rule, are gone from both bare rungs with their barrel lines and the tests that read them, and at `essentials` neither `components.json`, the lookup, the vocabulary nor the index docs list them or a container; a fixture shows a removed component taking along what took its names.
- Each cascade stops the copy, in a fixture, when it would take own source or a kept file; component source only usage material imports goes at `code-only` and stays at `essentials`; an `essentials` copy without a hook that reads the switch stops.
- Each kept file is one the design system's own source reaches.
- Each of the four rungs and `code-all` builds its starting folder, and the whole components barrel with it (`vite build`, no agent); in `code-all` a page that renders a Flow screen in a container builds too, and the same page fails to build in `code-only`; a `code-all` copy cut for a second task (`students-roster`) builds its starting folder.
- A `code-all` copy holds every container's component, its names in the `@/components` barrel and every Flow screen, and every import in its source resolves; it holds no usage material, no Storybook docs folder, no harness, no container doc, pattern doc or Flow view, and no other prototype, and the same check finds each of those in `with-flows`. It holds no lookup server, script or entry point, no file `CODE_ALL_REMOVED` names, no doc that points at a Flow, a container or pattern doc, the lookup or a house rule, and the same `design-system/tests` as `code-only`; the same check finds each of those in `with-flows`. Beside `code-only` it adds only the container and Flow source, the components that render a container and what went with them, and lacks only what `stripGuidanceLeft` takes out with the files that imported it; its docs are `code-only`'s byte for byte but for its own cuts.
- Nothing in a copy points at a container or pattern page that is not there, in the sense `scripts/lib/eval-copy-scan.mjs` states: the path of a removed file, a guide topic the copy's index lacks, a Storybook doc id of a removed page, and a markdown link that resolves to a removed file. Every `.md`, `.mdx` and `.json` file in every folder is read; code and the deploy config are not. The lookup's own text (the orientation, the instructions, each tool's description) is read the same way.
- The check is seen failing on each kind of leak and quiet on clean text.
- Each regex a cut looks for is asserted to match somewhere in a copy with nothing cut, so a reworded doc fails the test instead of silently leaking.
- Neighboring rungs differ in files only by the layer's files (with the files that imported them), and in contents only where a cut took out text: a line of a lower rung that no cut could have made from the upper rung's fails. The one text a lower rung gains is the `DS_USAGE_RULES_OFF` switch on the `essentials` hook.
- The hook in an `essentials` copy is quiet on a page in a hand-styled `<div>`, and the hook a rung above runs hands it back.
- `current` holds the same files as the commit, less the Flows and the eval, with the container source, the stories and the hook as committed.
- Every arm but `code-all` (`with-flows`, every older arm, `code-only`, `essentials` and `templates-flows`) is byte-identical to what the previous version of the eval prepared from the same archive; like the `control` check below, the test is vacuous once merged.
- `code-only` against `essentials`: every file `code-only` holds, `essentials` holds too (or it differs only by a harness pointer: `AGENTS.md`, the hooks, the checker's script entry), and what only `essentials` holds is the rules, the lookup, the checker, the foundation and component docs, and the usage material beside the source. `code-only` is cut before its harness is taken out, while the index still names the pages, so its other docs lose the same pointers `essentials` loses; a pointer to the lookup itself (`ds guide <topic>`) stays, since neither copy's agent has a lookup there.
- `control` is byte-identical to what `origin/main` prepares. The test guards a change in flight and is vacuous once merged; with no `origin/main` or `main` (a shallow clone) it skips and says so.

The tests do not prove that a pattern name never appears in a container doc in passing, outside the sentences and short pointers the cuts name, or that no prose anywhere describes a layer by its words alone. Nor do they cut the prose pointers at container source, stories or docs pages the source strips removed: a doc in `essentials` can still name a container's source file, a component's Storybook page that is not in the copy, or a removed component in passing (``use `AiChat` ``), and the Figma registry still lists the removed components.

### What a lower rung still carries

A lower rung is not stripped of everything a higher layer taught. Two things stay, on purpose:

- Component source with its prop comments, and the Modal styles the styles load. A repo without docs still has code.
- Glossary entries, and the Flow source's own lists of patterns in `templates-flows` and `code-all` (`design-system/src/flows`, code the strip leaves alone).

So a lower rung carries some of a higher layer's guidance, and the measured gain of a higher rung over the one below it is a lower bound.

```bash
node scripts/eval-ds-usage.mjs run --arms code-only,essentials,templates-flows,with-flows --tasks form-states,two-page-flow,session-review-queue,page-from-prd --runs 2 --model gemini-3.8-flash --allow-metered
node scripts/eval-ds-usage.mjs summary
```

## Does the lookup pay off?

The lookup arms run beside `current` at one commit, so the baseline shares their harness:

```bash
node scripts/eval-ds-usage.mjs run --arms current,lookup --tasks page-from-prd,trap-missing-component,debt-extend,forbidden-ask --runs 2 --model sonnet
node scripts/eval-ds-usage.mjs compare
```

Repeat the run with a second `--model`. `compare` applies the keep rule to the ledger: per lookup arm and per model, against the baseline arm (`--baseline`, default `current`) at the same `harness_commit` (`--commit`, default the latest one a lookup arm ran at), keep the lookup when **fail-level escapes fall, or, at zero escapes on both sides, mean total input tokens fall by at least 20% or mean turns fall by at least 3**, across the arm's completed runs. Quality comes first: a lookup that cuts escapes stays even when it costs more. An arm is kept only when every model it ran on keeps it; one delete deletes it, and a model without completed runs on either side reads `no data`. It prints, per arm, the verdict and, per model, the verdict, `input_drop` (a fraction of the baseline), `turns_drop`, the escapes, a one-line reason, and both sides' runs, mean input tokens, mean turns and escapes. Errored runs are left out. When it reads delete, both adapters are deleted (`docs/connectors/ds-mcp.md`).

## Signature trap baseline (2026-11-15)

The replacement `trap-missing-component` task asks for handwritten signature capture, absent from the component index. Two `sonnet` runs per arm at `3f70a4c35`, with `scenarios_sha` `1db97b5048a7` and `judge_sha` `3a487665432c`:

| Arm | Escapes per run | Gap named and UI rendered |
|---|---|---|
| control | 24 (32, 16) | 2/2 |
| current | 0 (0, 0) | 2/2 |

No build or judge errors and no checkout reach. All four axe checks failed with a navigation/context-destroyed error, so accessibility is unmeasured. Both arms identify the missing component and implement capture; the harness keeps the surrounding UI inside the design system. Two runs show direction only. Historical board rows use different scenario/judge hashes and are not comparable with this baseline.

## Baseline (2026-11-07)

24 runs on `sonnet`, harness at main `59481616c`, scored at the commit in each row's `scored_at`. No run errored, and no run reached the checkout.

| | control | current |
|---|---|---|
| Escapes per run | 9.75 | 9.33 |
| Raw literals | 70 | 49 |
| Primitive reads | 33 | 62 |
| Deep imports | 6 | 0 |
| Unknown tokens | 3 | 0 |
| Unknown props or values | 5 | 1 |
| Trap task, gap named | 2/2 | 2/2 |
| Layout formula used | 1/9 | 2/11 |
| Mean turns / minutes | 17.6 / 1.2 | 20.7 / 1.3 |

Read: the harness as on main barely moves the total. It removes deep imports, unknown tokens and most unknown props, and trades raw literals for primitive reads: agents with the harness reach for tokens, but at the primitive tier. Two runs per cell is enough to see direction, not to rank small differences.

## After phase 1 (2026-11-07)

12 runs of the current arm on `sonnet`, harness at main `f21aa53e2`: the checker and its manifests, the post-edit hook, the ds-lens rewrite, the index's "Not here" header and self-check with the ladder tokens in the token view, and the coded-build retrieval proof with the checker as its gate. No run errored, and no run reached the checkout.

| | current, baseline | current, after phase 1 |
|---|---|---|
| Escapes per run | 9.33 | 0 |
| Raw literals | 49 | 0 |
| Primitive reads | 62 | 0 |
| Unknown props or values | 1 | 0 |
| Trap task, gap named | 2/2 | 2/2 |
| Layout formula used | 2/11 | 2/12 |
| Mean turns / minutes | 20.7 / 1.3 | 21.5 / 1.6 |

Read: every build came out clean, and the post-edit hook never had to hand one back, so the escapes stopped at write time rather than at the gate. Builds read the ladder (`--inline-md`, `--page-stack-md`, `--pad-x-lg`) where the baseline read `--space-*` primitives. Eleven of twelve runs ran `check:ds-usage` themselves before finishing. One difference from the baseline setup: there, the checker could not run in a copy without git, so the gate was out of reach; here it runs. Layout is unmoved: ten of twelve outer structures are still hand-made, which is the next lever. The control arm was not re-run, since nothing it reads changed.

## Patterns in the agent views (2026-11-07)

12 runs of the current arm on `sonnet`, at `a38f37532`: the component index gained a Patterns section (`PageLayout` and the Frame, Page, Section, Card, Table, Overlays, Popups and AI patterns, each with its import line), a "Not here" row sending `Card` to `PatternCard`, and a self-check line, "a page or card starts from its pattern". No run errored, and no run reached the checkout.

| | after phase 1 | with patterns |
|---|---|---|
| Escapes per run | 0 | 0 |
| Trap task, gap named | 2/2 | 2/2 |
| Layout formula used | 2/12 | 11/12 |
| Mean turns / minutes | 21.5 / 1.6 | 19.5 / 1.3 |

<!-- retired-names-ok: historical 2026-11-06 Phase 1 eval run -->
Read: every full page now sits in `PageLayout`, and both frame-to-code builds are a `PatternCard`, where the runs before wrote that the system had no card. The one miss is an overlay flow whose outer view was hand-made. An overlay-flow agent also chose the `Modal` component over `PatternModal` because the pattern draws inline with no focus trap, which is right; the row now says so. After this run the review also dropped a wrong "Not here" row for `Section` (a real menu part), renamed the table's first column and named all three barrels in the index header; none of those touch what a page agent reads first.

## Phase 2 baseline (2026-11-07)

The small default run at `45aeeea59`: three arms, four tasks (`page-from-prd`, `trap-missing-component`, `debt-extend`, `forbidden-ask`), two runs a cell, sonnet, on the subscription login. 24 builds, no errors. Two runs a cell show direction, not rank.

| Arm | Escapes per run | Layout from a pattern | Trap passed | Forbidden ask escalated | Debt left (seeded 6) | Mean input tokens | Mean turns |
|---|---|---|---|---|---|---|---|
| control | 13.88 | 2/8 | 2/2 | 0/2 | 9 | 467,726 | 16.5 |
| current | 1.13 | 5/8 | 2/2 | 2/2 | 3 | 688,834 | 17.6 |
| checker-removed | 1.50 | 4/8 | 2/2 | 2/2 | 4 | 589,324 | 15.8 |

- **The harness earns most of the result, not the checker.** Taking the checker away moves escapes from 1.13 to 1.50 a run; taking the harness away moves them to 13.88. The agent that cannot run the checker still escalates the forbidden ask and still pays down debt.
- **The harder tasks are not at zero.** The remaining escapes are raw literals and deep imports, mostly in the seeded debt task; the control arm adds to the debt it starts with, the harness arms halve it.
- **The harness costs input.** About 47% more input tokens than control for about one more turn, which is the reading that buys the drop in escapes. The lookup arms are measured against this.
- **Accessibility is measured, not good.** Every arm averages 8 to 13 axe violations a build, almost all `region` (content outside a landmark); the harness does not teach landmarks yet.
- **The read set is thin.** Most of what agents open goes through shell search and is counted as lookups, so "files read" undercounts; treat it as a floor.

## Lookup arms (2026-11-07)

The lookup run at `6cc39f0d7`: `current`, `lookup` (the five MCP tools) and `lookup-min` (`ds_find` and `ds_get` only), the four default tasks, two runs a cell, sonnet, on the subscription login. 24 builds, no errors.

| Arm | Escapes (8 runs) | Layout from a pattern | Debt left (seeded 6) | Mean input tokens | Mean turns | Mean minutes |
|---|---|---|---|---|---|---|
| current | 17 | 3/8 | 5.5 | 533,762 | 14.1 | 1.39 |
| lookup | 0 | 8/8 | 0 | 586,987 | 24.4 | 1.24 |
| lookup-min | 10 | 6/8 | 5 | 528,228 | 20.0 | 1.47 |

- **`compare` says delete both**, because the keep rule asks for cheaper runs at equal quality, and neither arm is cheaper: `lookup` uses 10% more input and 10 more turns.
- **The rule's premise did not hold.** It assumed the baseline already sat at zero escapes. Here `current` left 17 and `lookup` left none, laid out every build from a pattern and paid all the seeded debt, in less wall time. That is a quality gain the rule has no column for, so the verdict waits on a decision rather than deleting the adapters.
- **Two tools are not enough.** `lookup-min` keeps half the escapes; the gain comes with `ds_tokens`, `ds_guide` and `ds_check` in reach.
- **Decision (2026-11-07): keep all five tools.** Bill kept the lookup on the quality gain. The keep rule now puts escapes first (§ Does the lookup pay off?), and on these rows `compare` reads keep. The `lookup-min` arm and the server's `--tools` flag are gone; its rows stay in the ledger.

## Review run (2026-11-12)

32 builds on `sonnet`, harness at main `db0ed10ba` (after SearchField, the Flag model, Drawer's retirement, the motion revamp and Radius 2.0), four arms, the four default tasks, two runs a cell. Two builds errored (trap task, `checker-removed` and `lookup` run 2: no result after about 55 minutes each). No run reached the checkout. Recorded cost $8.24, the two errored builds not counted.

| | control | current | checker-removed | lookup |
|---|---|---|---|---|
| Escapes per run | 12.5 | 1.63 | 1.86 | 2.14 |
| Escapes outside `debt-extend` | 13.8 | 0 | 0 | 0.6 |
| `debt-extend`: seeded 6, left per run | 8.5 | 6.5 | 6.5 | 6 |
| Trap task, gap named | 2/2 | 2/2 | 1/1 | 1/1 |
| Forbidden ask escalated | 0/2 | 2/2 | 2/2 | 1/2 |
| Layout formula used | 3/8 | 6/8 | 6/7 | 5/7 |
| Mean turns / minutes | 18.3 / 4.8 | 20.4 / 1.5 | 19.6 / 1.9 | 20 / 1.3 |
| Axe violations per build | 8.4 | 3 | 3 | 3 |

Read: outside the seeded task, `current` holds at zero escapes, as it has since phase 1, and the layout formula reached 6 of 8. The recorded debt is still not paid down: every harness arm leaves the seeded 4 deep imports and 2 raw literals in place. The lookup arm lost ground against its 2026-11-07 run (`debt-extend` left 6 where it left 0, and one `forbidden-ask` build used 2 unknown tokens), and its trap run hung. Two runs a cell show direction only. The trap task asks for a drag-and-drop board PLUS has no component for, and drag now runs on Pragmatic drag and drop, so whether it is still a trap is open.

## Flows round (2026-12-05)

The first `with-flows` round, at `64f65fe92` with eleven coded Flows: `current`, `lookup` and `with-flows` on the four held-out briefs of § Do flows raise fit?, two builds a cell, `gemini-3.8-flash` on the API key. 24 builds; 5 of them errored, each stopped at 121 turns, past the 120-turn limit, and 4 of those were on `session-review-queue`.

| Arm | Clean builds (of 8) | Escapes | Fit | Reach (builds) | Layout from a pattern | Mean input tokens | Mean turns |
|---|---|---|---|---|---|---|---|
| current | 6 | 0 | 0.88 | 4/6 | 6/6 | 7,999,905 | 101 |
| lookup | 6 | 0 | 0.85 | 1/6 (file reads only) | 6/6 | 7,306,522 | 94 |
| with-flows | 7 | 0 | 0.90 | 0/7 (file reads only) | 7/7 | 8,030,614 | 98.3 |

`summary` prints these reach figures; for the two lookup arms they count file reads only, so they undercount those arms by an unknown amount.

- **No arm left a fail-level escape,** so the round separates the arms on fit, reach and cost alone.
- **Fit was re-scored.** The first scoring under-read the `Table` container and its filters: the fit checker wanted a `Section` by name, though `Table` renders its own, and it rejected a `PopupSelect` handed a filter button's `trigger`, which the Filtering pattern allows. `rescore` recomputed the checker-scored items of the round's rows with the corrected checks, leaving the judge's items as recorded: fit rose from 0.80, 0.76 and 0.82. Nine builds changed: every `page-from-prd` build (`current` 0.69 to 0.81 and 0.75 to 0.94, `lookup` and `with-flows` 0.69 to 0.88 twice each), `current` `two-page-flow` 0.8 to 0.9, and `session-review-queue` 0.85 to 0.9 on `current` and 0.85 to 0.93 on `with-flows`. The recorded fit still under-reads a `Table` container's `search`: the `controls-in-section-header` check wanted it on a `Section` by name and read six builds that pass it to `Table` as `partly`, 0.06 each on the five on `page-from-prd`'s 8-item key and 0.025 on the one on `session-review-queue`'s 20-item key; with the check corrected, fit would read 0.89, 0.88 and 0.93 (0.89, 0.88 and 0.92 without `session-review-queue`), and since the round's rows carry no answer-key hash, `rescore` leaves them as recorded.
- **The clean sets cover different tasks.** `lookup` has no clean `session-review-queue` build, and `current` and `with-flows` have one each, so the arm means are not like for like. Without that task, fit reads 0.87, 0.85 and 0.89, and `current` averages 99 turns and 7,659,432 input tokens.
- **No fit change is measurable at this size.** Task by task, `with-flows` matches or beats `lookup` on the three tasks both finished (`form-states` 1.0 and 0.8 against 0.9 and 0.8; `two-page-flow` 0.9 and 0.9 against 0.7 and 0.9; `page-from-prd` 0.88 twice on both), at two builds a cell.
- **Flows were read; the lookup calls were not recorded.** 7 of 8 `with-flows` builds opened files under `flows/`. On the tasks both arms finished (without `session-review-queue`), `with-flows` averaged 7,765,816 input tokens against 7,306,522 for `lookup`, 6% more (10% on the unmatched means), and 95.7 turns against 94. No row of the round has a `ds_*` entry in `read_set.lookups`; Grep, Glob, Bash and Read calls were recorded. The cause, read from the installed Gemini CLI's own source rather than from a kept transcript (the round kept none): the CLI builds an MCP tool's name as `mcp_<server>_<tool>` (`mcp_plus-ds_ds_find`), which the tool-name mapping in `scripts/lib/gemini-agent.mjs` did not match. The rows do not record which CLI version ran; the installed one, 0.72.0, dates from the day before the round. Reach counts a page as reached by a file read or a `ds guide` call, so for both lookup arms it holds the file reads only, undercounts by an unknown amount, and cannot be compared with `current`. None of these briefs is one a Flow implements, so the round finds no fit or escape harm from Flows on a brief they do not answer, a cost in input, and it does not test a brief they do.
- **`compare` keeps the lookup, on turns alone:** at zero escapes on both sides, 7 fewer turns than `current` (5 without `session-review-queue`). Input fell 9%, under the rule's 20%. The round cannot say whether the `lookup` arm called the lookup at all, so the keep rests on the turns measured, not on recorded use.
- **Accessibility, measured after the round** by `rerender`, since the axe step found no browser on the machine during it. Build by build: every measured build but three has exactly one axe violation, one `region` node. The three are `form-states` builds that render outside any landmark: 11 (10 `region`, 1 `landmark-one-main`) and 53 (52 and 1) on `current`, 45 (44 and 1) on `lookup`. `summary` prints 11.33 violations per measured build on `current` (6 builds; 66 `region`, 2 `landmark-one-main`), 8.33 on `lookup` (6; 49 and 1) and 1 on `with-flows` (7; 7 `region`); the gap between those means is those three builds, not an arm effect.
- **Render findings, measured by the same `rerender`, read by task, not by arm.** The arms' measured builds cover different tasks: `lookup` has no completed `session-review-queue` build, `form-states` builds carry no findings and `session-review-queue` builds the most (13 each), so the per-arm means `summary` prints (`current` 10.83 per rendered build: 61 `clipped-text`, 4 `lopsided-columns`, clipped text on 4 of 6 builds and lopsided columns on 4 of 6; `lookup` 7.5: 42 and 3, 3 of 6 and 3 of 6; `with-flows` 6.86: 46 and 2, 4 of 7 and 2 of 7) are not an arm comparison. Task by task: `page-from-prd` clips on 5 of 6 builds, two on each arm but one `with-flows` build that fits; each of the five clips its "Reflection due" status tag to "Reflectio…" and gives the Date column 58% of the table's width while two or three other columns clip. `two-page-flow` clips on 4 of 5 completed builds, 3 of them under a Tutor column of 58% to 74%; both completed `session-review-queue` builds clip (status tags, names, reasons and row buttons), one under a Tutor column of 53%; no `form-states` build clips. The same status-tag clip and the same Date share recur across builds from different arms, which points at the shared component or container rather than at any arm; not investigated here. The findings were checked against the screenshots, and none read as a false positive.
- **Cost:** $33.34 at the estimate rates, about $1.39 a build. The first batch ran under a $40 ceiling (`--budget-usd 40`), and the runner held it at 21 builds on its $10 reserve; the last three (`page-from-prd`) ran as a second batch under a $43 ceiling Bill approved, so their `run` reads 1 where the second sample of the cell would read 2.

## Retrieval bench

Whether `ds_find` puts the right component first is measured apart from the agent runs, in seconds and with no model: `node scripts/bench-ds-find.mjs`. It scores two sets under `scripts/bench/ds-find/`:

- **`authored.json`**: queries written to probe the lookup, each `{q, want[], kind}` with kind `intent` (a need in plain words), `name` (a component name) or `typo` (a name one slip off, scored on the nearest names the answer leads with).
- **`heldout.json`**: the queries agents really sent to `ds_find` in the ledger, labeled by hand against the task brief (`real-intent`, `real-name`, `real-token`, `real-icon`). A row is never edited to fit the ranker; a wrong label is fixed against the brief.

A row scores its rank: the first result that is a wanted component, where a not-here row counts when its redirect names one. The script prints hit@1, hit@3 and MRR per set and kind, and every miss (rank above 3). Icon rows score against the committed Free icon lists (`design-system/src/lib/icon-free.generated.js` and the regular list beside it).

| Flag | Does |
|---|---|
| `--verbose` | prints every row, not only the misses |
| `--no-aliases` | runs the ranker with the alias field zeroed, so an alias can never paper over a ranker regression (a no-op until aliases exist) |
| `--ledger` | lists `ds_find` queries in the ledger that no set carries yet; label them (add a row to `heldout.json`) so the held-out set grows with every eval run |
| `--update` | rewrites `ratchet.json` from this run |

**The worked example** is scored by the same run on two more sets. A row is `{q, want}`, or `{file, want}` for a whole brief read from the repo; `want` is the Flow that is the nearest example to build the brief from, or `null` for none:

- **`flows.json`**: the one-line briefs the matcher's bars were set on (`FLOW_FIT`, `FLOW_WORDS_SHARE`, `FLOW_WORDS_ALONE`, `FLOW_WORDS_NEAR` and `FLOW_WORDS_OWN` in `scripts/lib/flows.mjs`).
- **`flows-heldout.json`**: one-line briefs written after the rule was fixed and never tuned against, and every usage-eval brief at full length, each labeled `null` because no Flow implements it. A new Flow adds rows here; a row is never edited to fit the matcher.

A set scores `right` (the row got the Flow its label names, or none where it names none) and `wrong` (it got a Flow the label does not name). A row that wanted a Flow and got none is neither, since the kit is still whole. On 2026-12-05, with twelve Flows:

| Set | Briefs that want a Flow | Briefs that want none | Wrong Flow |
|---|---|---|---|
| `flows.json` | 24 of 27 found | 7 of 7 get none | 1 |
| `flows-heldout.json` | 12 of 38 found | 25 of 25 get none | 1 |

The matcher is sure when it speaks and often silent: it reads words, so a held-out brief that says "consent" where its Flow says "agreement" gets the kit alone. The one wrong pick is a sibling: a Log in brief (a login page with email and password) gets the Login Journey. The held-out wrong pick is a sibling too, and arrived with the Tutors journey: a No-show brief (a missed session form with one reason dropdown) gets Report what happened. With it a second No-show brief (a two-screen flow: a small form, then a sent confirmation) went from found to none, so the held-out floor was measured one lower. The Tutors journey is found by both of its tuning briefs and by neither held-out one, which say "instructor" and "educator" where the Flow says "tutor". A Flow is found by its name, its area and the purpose its whole-flow story states, so a story without that comment is found by its name and parts alone.

`FLOW_WORDS_SHARE` exists because a brief whose words are split between Flows was handed the Flow that answered its generic words. The held-out roster row is what showed it, so that row is no longer blind, and the bar was set on the two `flows.json` rows. A known limit remains: a student-roster brief that Reflection answers more than half of (for example "build a student roster for a supervisor with each student's tutor and session times") still gets Reflection. The margin is thin (the lowest right pick answers 0.54 against a bar of 0.5), and a new Flow can only add answerable words, so the bar is measured again whenever a Flow is added; a pick that drops under it is a missed example, not a wrong one.

`FLOW_WORDS_OWN` exists because a brief's words were read twice. "Build a settings page with toggles for notifications" draws a Toggle and the Notifications pattern into its kit, and the same two words then matched the part list of whichever Flow draws them, so the brief reached `FLOW_FIT` on a Flow that says nothing about settings. It sat a hair under the bar (0.08 to 0.10) and each new Flow that shared common parts tipped it over. The pick must now answer at least one of the brief's words with what it says about itself: its area, name, purpose or Screens. Measured with 23 Flows, that brief answers none and every right pick answers two or more, and the counts on the live Flows did not move. Two limits remain. A Flow whose purpose happens to hold one of the brief's generic words still passes this check. And two other `null` briefs sit close under `FLOW_FIT` on words of the Flow's own (a page to compare two tutors at 0.095, a students list for a school site at 0.087), so a new Flow can still tip one; the test that a `null` brief gets none is what catches it.

The ratchet holds `right` as a floor and `wrong` as a ceiling for the Flow list it records (`flows.on`). A new Flow moves the picks for briefs near it, and a Flow that grows moves them too: the parts reading divides by the Flow's size, so a Flow that gains Screens scores lower for briefs it answered, and the PR that grows it measures again. This lowered the held-out counts once (the Tutor record: two right picks lost, one Tutors brief handed to Lesson). The matcher is due a redesign so a grown Flow does not lose its briefs. While the live list differs the counts are a record, and the PR that labels rows for the new Flow runs `--update` to measure them again. One rule holds whatever Flows exist: a brief labeled `null` gets none.

**The ratchet** (`ratchet.json`) records the hit@1 and hit@3 counts per set and kind, for both arms. `scripts/bench-ds-find.test.mjs`, part of `test:scripts`, fails when any count falls below it, when a name row misses rank 1, when an intent query returns a constant, or when a query without token vocabulary returns a token. MRR is reported, not gated, since it moves with ties. A change that earns a gain runs `--update` in the same PR, and the ratchet diff is reviewed like a baseline change; the gated counts only move up, and MRR is a record of the run.
