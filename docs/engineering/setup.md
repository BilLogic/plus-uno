---
embodiment: ide
summary: Aliases, package structure, prototype conventions, token workflow, local preview.
---

<!-- Tier: 2 | ~500 tokens | Load for: repo setup, imports, prototypes scaffolding, build tooling -->
# PLUS Design System — Setup

Implementation requirements only. For design rules, load `design-system/guidelines/overview.md`. For component/token lists, use `design-system/agent-views/`.

## Stack

- React, built with Vite, documented in Storybook. No Bootstrap (ADR-042).
- SCSS with design tokens from `design-system/src/tokens/`.
- Every interactive component and all drag run on `ui-sdk` (`@ui-sdk/react`, `@ui-sdk/core`, headless), styled on `--ds-*` tokens — ADR-055.
- Versions live in `package.json` and nowhere else — read them there rather than from a doc that goes stale on the next bump.

## PR branches

Fetch `origin` and cut each ticket's PR branch from fresh `origin/main` in its own worktree.

## Import Aliases

| Alias | Resolves to |
|-------|-------------|
| `@` | `design-system/src` (Storybook, DS Vite, prototypes configs) |
| `~` | `node_modules` |

**Barrel exports — always import from index:**

```js
import { Button, SectionMessage, Modal, TextField, Select, Checkbox } from '@/components';
import '@/styles/main.scss';
```

**Entry point:** `design-system/src/components/index.js` (form elements live in `design-system/src/components/forms-and-inputs/`, re-exported via this barrel)

**Files import from the barrel** — see `coding.md` § Imports for the full rule.

## Package Structure

```
design-system/
  src/           # DS source (components, containers, tokens, styles, MDX)
  guidelines/    # Authored DS protocol (foundations, figma)
  agent-views/   # Generated facts — component index, pattern/container/foundation copies, token list
  figma/         # Registries + alignment runbooks
packages/
  cli/           # @plus-uno/cli (`ds add`, `ds check`, `ds mcp`)
prototypes/{name}/     # Standalone prototypes
.storybook/            # Storybook config
scripts/               # Token sync, registry + agent-view generation
skills/                # Workflow skills (uno-prototype, uno-review, …)
```

## Design-system CLI and lookup (`npm run ds` / `@plus-uno/cli`)

- **Repo lookup and checker:** `npm run ds -- <find|get|tokens|guide|check>` and the local `plus-ds` stdio MCP (`docs/connectors/ds-mcp.md`).
- **Published package (`packages/cli`, `@plus-uno/cli`):** `ds add`, `ds check`, and `ds mcp` (`packages/cli/README.md`).
- **Agent-view generation:** `npm run regenerate`, for the container, pattern, foundation and component agent copies too.

## Prototype conventions

- Experiments: `prototypes/{project-name}/` on a **feature branch** (flat, kebab-case)
- **Scaffold:** `bash skills/uno-prototype/scripts/scaffold-prototype.sh <slug>` writes the prototype (DS aliases, SCSS config, shared React resolution, a first page in the default template) with its `index.html` title and the next unused `server.port`
- Each prototype has its own `vite.config.js` with `@` → `../../design-system/src`
- Register in **Notion Marketplace** with the Deploy Preview / standalone URL — do **not** add numeric SPA routes on `main`
- Optional local script: `"dev:{project-name}": "vite --config prototypes/{project-name}/vite.config.js"` (branch only)
- **Production on `main`:** Storybook only (`prototypes/README.md`)

**The scaffold writes:**

| File | Purpose |
|------|---------|
| `index.html` | Entry HTML with DS stylesheet + the pinned Font Awesome link |
| `src/App.jsx` | Root component with DS import examples |
| `src/main.jsx` | React 19 entry point |
| `vite.config.js` | `@` alias, SCSS loadPaths, ESM-safe `__dirname` |

**Font Awesome** loads from jsdelivr, pinned:
`https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@7.2.0/css/all.min.css`.
That is the host and path that serve FA 7's `all.min.css`; the cdnjs path most
agents reach for by habit is laid out differently for FA 7 and the icons come up
blank. Copy the `<link>` from `skills/uno-prototype/scripts/scaffold-prototype.sh` rather than typing
it. Icons themselves are FA Free — `fa-solid`, `fa-regular`, `fa-brands`
(`FA-Free-only`, AGENTS.md § Hard rules).

Without the scaffold, a prototype needs `index.html`, `src/main.jsx`, `src/App.jsx` and a `vite.config.js` that sets the `@` alias.

## Example Selection

When mirroring existing code: nearest `*.stories.jsx` → `prototypes/**`.

## Styles & Providers

- Use PLUS components first. Interactive behavior and drag come from `ui-sdk` (ADR-055); layout is PLUS components and `--ds-*` tokens.
- Load `main.scss` for token variables and the element baseline (`_base.scss`)
- Prototype Vite configs must set `@` alias or imports fail

## Token Workflow

```
Figma export → design-system/src/tokens/source/*.json → npm run generate:tokens → commit SCSS
```

- The source JSON is exported through the Figma MCP, read-only: one file per
  collection (`spacing _ primitives.json`, `spacing _ foundations.json`,
  `spacing _ layout.json`, `spacing _ components.json`, `typography.json`).
  Each is `{ modes, variables }`, and every variable carries `id`, `name`,
  `resolvedType`, `valuesByMode` (aliases kept as `VARIABLE_ALIAS`),
  `resolvedValuesByMode`, `scopes` and `codeSyntax`. A variable's
  `codeSyntax.WEB` (`var(--pad-x-sm)`, say) is its CSS name, so the
  generator refuses a variable without one instead of deriving a name. It
  writes `_scales.scss`, `_frame_layers.scss` and `_type.scss`.
- The three-tier token ladder (semantics, components, layers) and motion
  generate the other direction, code → Figma, via
  `npm run generate:design-tokens` (ADR-038). `generate:tokens` filters out the
  ladder-owned names (`planOwnedTokens()` in `scripts/lib/tokens/retire.mjs`)
  when writing `_scales.scss` and `_frame_layers.scss`, so tokens the plan now
  owns are declared once in the ladder's generated files rather than
  re-declared from the Figma exports.
- Edit the source, then regenerate: every token file is generated output except
  `_fonts.scss`, the hand-authored fallback faces and base heading and body type.
- Where a token deliberately differs from Figma, or is not in Figma, the
  generator says so in a named constant (`CODE_ONLY_FRAME_LAYERS`,
  `FAMILY_FALLBACKS`, `CODE_ONLY_TYPE_STYLES` and their neighbors in
  `scripts/generate-all-tokens.js`). The generator refuses to write when a
  constant has gone stale: a code-only name Figma now has.
- Token source is Figma; SCSS is generated output. The color set below is the exception
- Figma mapping tables: `design-system/guidelines/figma/token-mapping.md`
- Refresh agent views and the lookup index: `npm run regenerate` ([§ The harness gate](#the-harness-gate))
- Refresh the Flow views: `npm run regenerate` too. `design-system/agent-views/flows/` is built from the Flows (`design-system/src/flows/`), the Screens and their Parts (`design-system/src/screens/`) and the generated `design-system/src/flows/flow-parts.json`. `check:flow-drift` checks consistency across Flows, Screens, and Parts (`design-system/guidelines/documentation-ia.md` § Flows and Screens).

The color set (`--ds-*` global roles, `--chart-*`, `--skeleton-subtle` and `--palette-*`) runs the other way: its plan files are the source and Figma is downstream, pushed from the generated `figma-spec.json` (ADR-035). It is generated by
`npm run generate:color-tokens` into `design-system/src/tokens/color/`, from a
plan file (`scripts/lib/color/plans/plan-*.json`) and the vendored Atlassian reference in
`scripts/lib/color/`. A plan holds primitive values only; a role that needs
another step changes `scripts/lib/color/semantics.mjs`, which every plan shares.
The generator refuses to write while `check:color-system` fails.

The harness checks that read color (`check:focus-ring`, `check:button-contrast`,
`check:text-contrast`, `check:color-fallbacks`, `check:intent-roles`) read the
`--ds-*` tokens. The three that measure contrast measure the LIGHT value only: a token's first
definition is its light block. Dark and increased-contrast pairs are
`check:color-system`'s, which holds every plan to them in all four modes.

Figma follows the repo for color. `npm run push:figma-color` turns the
generated `figma-spec.json` into Plugin API scripts that upsert the collections
and shadow styles by name and leave everything else in the file as it is;
`-- --probe` prints the read-only drift check and `-- --diff FILE` names what
its result found. Both run inside the target file through the Figma MCP's
`use_figma` or a plugin console, since only the Plugin API writes variables on
this plan, so the drift check is a manual command and sits outside the harness
gate. Run against a scratch file before a library.

## Generated skill surfaces

`skills/<name>/SKILL.md` is canonical, and `skills/` is a discovery path for
neither IDE: Claude Code and Cursor read `.claude/skills/`. `npm run
regenerate` publishes a stub there for each skill from the
canonical frontmatter, which puts it in both slash menus. Slack reaches skills
by DM and @mention, so it has no generated surface.

The same command writes the `ui-sdk` skill from PLUS's rules and links it to the
one in the installed `@ui-sdk/core` (`docs/engineering/ui-sdk.md` § Updating
ui-sdk). Before `npm ci` it loads PLUS's rules alone. A personal skill named
`ui-sdk` in `~/.claude/skills` replaces it whole, PLUS's rules included, so
rename or remove yours.

Edit the canonical `SKILL.md` and regenerate; `npm run check:skill-surfaces`
fails the harness gate on drift.

## The harness gate

Three workflows run on every `pull_request`, concurrently: this one, the
Worker checks below it, and the design-system tests. The Storybook gate further
down runs once per batch. [`testing.md`](testing.md) says why, and what a test
here has to prove.

The eval's browser rehearsals take most of the script tests' time, so
`npm run test:scripts` and `check:harness` run them only when the change touches
the eval (`scripts/lib/rehearsals.mjs` names what counts). The Storybook gate
runs them on every batch with `npm run test:rehearsals`, which also works
locally. `npm run test:scripts:quick` leaves them out whatever changed.

Before opening a PR, run `npm run check:harness -- --quick`. It leaves out
`test:scripts`, the slowest sub-check, which CI runs on every push. Drop the flag
when the change is under `scripts/`.

`check:harness` (`.github/workflows/check-harness.yml`) composes the
deterministic guards into a single exit code and a report that
names each sub-check that failed, with that sub-check's own diagnostic under it —
it does not stop at the first, so one run tells you everything wrong with the
branch. On a pull request the harness job passes `--ci`, which leaves out the
uno-bot suites: they run once, in [the Worker's own checks](#the-workers-own-checks).
Run by hand, without the flag, it covers those too.

`check:cross-repo` compares in CI when `BLUEPRINT_REPO_TOKEN` is configured: the workflow checks out `plus-uno-blueprint` into `.sibling-repos/` and points `BLUEPRINT_REPO` at it. A fork PR or an unconfigured token gets no checkout, and the check reports the blueprint pairings as SKIPPED in a `::warning::` annotation and the job summary. Locally, run `BLUEPRINT_REPO=<path to plus-uno-blueprint> npm run check:cross-repo`, or keep the checkout beside this repo.

`npm run check:harness -- --list` prints what it composes, what it deliberately
does not, and why. Those reasons are stated once, in `scripts/checks.registry.mjs` —
the check registry — and add a new `check:*` script to that file's `CHECKS` or
`EXCLUDED` when you write one. The gate fails on a check that is in neither,
because a check that runs nowhere protects nothing.

It asks the same question from the other end too (#612): a `check-*.mjs` in
`scripts/` or `agents/uno-bot/scripts/` that no row names — by `module` or
inside its `script` — is reported by name. The name scan alone could only see
an npm script, so a check with no script of its own read as part of the harness
to anyone opening the folder while running nowhere. The Figma-links reporter
was one from the day it landed, 2026-05-11: it printed a summary and exited
zero whatever it found, so it was deleted rather than bound.

And write the check's test with it. A guard nobody has watched fail is a guard
nobody knows works (#191): the test plants the failure the check exists to
catch, in a fixture tree, and proves each exemption by breaking the rule
somewhere the pass is meant to leave alone. `run({ repoRoot })` is what makes
that cheap — every findings check takes the root, so a test hands it a
throwaway directory instead of the repo. `scripts/check-doc-links.test.mjs` and
`scripts/check-knowledge-disposition.test.mjs` are the shape to copy, and
`npm run test:scripts` runs them.

### What AGENTS.md carries, and what the bundle takes

`AGENTS.md` is the one always-loaded document, on a soft char budget (`BUDGETS.constitution`); everything else loads on demand through its § Progressive loading table or is retrieved live (product truth from `uno-blueprint`, DS truth from `uno-storybook`).

Membership in the uno-bot bundle is a property of the document: each doc declares `embodiment: all | ide | uno-bot` in its own frontmatter, and `agents/uno-bot/scripts/bundle-harness.mjs` globs for it, so no list anywhere else decides it. `<!-- ide-only -->` regions are stripped from the bot's copy. A doc that declares `disclosure: reference` leaves the always-loaded bundle for a map baked beside it, and the Worker reads it by name through `read_reference` on the turns whose pointer fires.

That registry is also the author of the places that used to state the same
set by hand: the `check:*` block of `package.json` and the check steps of
`.github/workflows/storybook-gate.yml`. Each carries a generated region between
markers; run `npm run regenerate` after editing a row, and
`npm run check:check-registry` fails on drift.

A check returns findings rather than exiting. `scripts/lib/findings.mjs` is that
interface — a check exports `run(ctx) => Finding[]` and decides nothing about
output; the runner renders the banner and picks the exit code, and the check's
own CLI entry (`main()` in that module) prints the same string when you run it
by hand. `main()` takes both of the side-door maps a check's CLI needs, so the
entry comparison is written once (#610): `flags` for a TERMINAL `--list` or
`--update`, which ends the run there, and `fallThrough` for a `--report`,
`--table` or `--stats` that prints and then lets the gate run, keeping the exit
code the findings'. Which map a flag belongs in is a reading of what it does
rather than of what it is called, and putting a fall-through flag in `flags`
would leave it printing the same text while the check stopped gating — so
`scripts/lib/side-flags.test.mjs` runs each of those flags against the real
check and holds its banner and exit code to the plain run's. A script with no
findings to render — a generator, a snapshot writer, a browser suite — asks the
same comparison as `isEntry(import.meta.url)`.
`scripts/check-font-families.mjs` is the shape to copy, and
`scripts/generate-check-scripts.mjs` the shape for a generator whose `--check`
is one half of it. Each registry row declares its `module`; the few checks whose
result is an exit code by nature — a browser suite, `tsc`, a test runner, the
generator composite `check:agent` — declare `kind: 'spawn'` and the reason
in the same row, and a row declaring neither fails the gate rather than being
run on a guess (#509).

The headless prompts under `scripts/prompts/` — the shared headless-intake
contract — are swept too: a subject of the negation ratchet (`check:negation`,
its `actions` scope) and of the harness name sweep (the Worker's
`harness-blueprint-names` test), listed by where they live because they carry
no `embodiment:` and sit outside the bundle (#425).

When it reports a generated file as stale, the fix is one command, then commit:

```bash
npm run regenerate
```

It asks every generated file's own check, rewrites only the stale ones, and
goes on to the files built from those, the harness docs' copies and the uno-bot
bundle included. A ratchet baseline that is out of date is re-recorded when it
only tightens; one that would let more through is left as it was and named.
Baselines measured in a real browser take minutes, so they have their own
command, `npm run regenerate:browser`.

Each generated file has one record in `GENERATED`
(`scripts/checks.registry.mjs`): its inputs, outputs, generator and check. A new
generator gets a record there, after the ones it reads from.
`check:generated-files` fails a generated file with no record, by name.

- **uno-bot bundle (`agents/uno-bot/harness-bundle.md`):** sections, order, `ide-only` stripping and char budgets (`BUDGETS` in `agents/uno-bot/scripts/bundle-harness.mjs`) are exposed in-process through `scripts/lib/bundled-set.mjs` and held by `check:harness-budgets` (cite budgets by key, such as `BUDGETS.constitution`, rather than by number). Rebuild with `node agents/uno-bot/scripts/bundle-harness.mjs` (included in `npm run regenerate`).

When something needs a fix rather than a refresh, `regenerate` finishes the
rest, then names it with its check's own report and exits non-zero. When
`regenerate:browser` stops on a failing story, `check:storybook -- --update` has
still written its record, and it refuses to lower the suite-size floor
([§ The Storybook gate](#the-storybook-gate)): fix the story and re-run it.

### Harness seams

The words the harness checks are organized by.

**check registry**:
`scripts/checks.registry.mjs`, the one list of the repo's checks: each row says what a check runs and where it runs, and every place that runs checks is held to agree with it.
_Avoid_: "the check list", "COMPOSED"

**corpus**:
`scripts/lib/corpus.mjs`, the harness's one reader of repo files: what documents exist and what each one says. Checks ask it rather than the filesystem. Not the **Asks corpus** of the measurement window.
_Avoid_: "the walker", "the parser" (there is one of each)

**ratchet**:
`scripts/lib/ratchet.mjs`, a check's recorded baseline: a count may fall and a rise is a finding, an entry the run stops finding is a finding too, and a missing record fails loudly.
_Avoid_: "the whitelist", "the exceptions file", "the allow-list"

**exception list**:
`scripts/exceptions.json`, read through `scripts/lib/exceptions.mjs`: where a check deliberately leaves something alone, one list per check, every entry a place (`at`) with the `reason` it is excepted. A ratchet records a count that may fall, and the retirement list's allowed places record where an old name may stay; an exception list is neither.
_Avoid_: "the whitelist", "the allow-list"

## The ds-usage post-edit hook

After an agent edits a file in `prototypes/`, `.cursor/hooks/ds-usage/post-edit.mjs` runs `check:ds-usage` on that file and hands any fail-level escape back to the agent, with its fix, so the agent corrects it before going on. The file is held to zero, as the checker holds any file a change touches, so escapes recorded in the baseline come back too. Edits anywhere else return at once.

- **Claude Code**: `PostToolUse` on `Edit|Write|MultiEdit` in `.claude/settings.json`. Exit 2 puts the findings in front of the agent; the edit itself has already landed.
- **Cursor**: `afterFileEdit` in `.cursor/hooks.json`. Cursor takes no reply from this event, so there it only logs.

Each run appends a line to `.local/ds-usage-runs.jsonl` (git-ignored): time, file, session, finding counts by rule, and `duration_ms`, what the run cost the edit, measured from the hook's start so the checker import counts.

To turn it off locally, set `DS_USAGE_HOOK=off` in the environment the editor or `claude` starts from. A checker that fails to load or throws leaves the agent undisturbed: the hook exits 0 and says nothing.

## The Worker's own checks

`.github/workflows/uno-bot-checks.yml` is the only workflow that runs the uno-bot
suites on a pull request, in three jobs: `typecheck` (`tsc --noEmit` over
`agents/uno-bot/src/**`), `tests` (the Worker's unit suite, then its script tests,
`test:bundle`) and `conformance` (`test:workerd`, the ThreadState suite against a
real Durable Object under workerd, and the UsageLog suite against a local D1 with
the real migrations applied). Each job is a required check, so the check list says
which one broke.

Each suite's row in the check registry names that file as its `workflow`. The
harness job leaves those rows out, and `npm run check:check-registry` fails if the
step goes missing or a second workflow runs the same suite. `npm run check:harness`
by hand still runs the typecheck, the unit suite and the script tests.

All four commands are in the `npm run deploy` chain too, so a push straight to
`main` — unprotected, and 19 people can make one — meets the same gates on the
way to production. None reads a secret: `tsc` reads the checkout, the unit suite
is pure functions plus mocked `fetch`, the script tests read files, and `conformance` boots workerd locally
from the `wrangler` already in devDependencies, against a Durable Object and a
D1 database miniflare creates in a temporary directory. So a fork PR runs all three.

`conformance` boots a runtime, so it has a job of its own, outside
`check:harness`.

Run them locally with `npm --prefix agents/uno-bot run typecheck`,
`npm --prefix agents/uno-bot test`,
`npm --prefix agents/uno-bot run test:bundle` and
`npm --prefix agents/uno-bot run test:workerd`.

## The Storybook gate

`npm run check:storybook` runs the browser suite — every story rendered in
headless chromium, any `play` block executed, axe run over the result.

In CI it runs once per batch: `.github/workflows/storybook-gate.yml` starts on a
push to a `ci/**` branch. Merge the latest `main` into the batch before the push
that counts, since a push tests the branch as it stands. A single pull request
shows `storybook`, `docs-chrome` and `docs-fit-links` as waiting and lands in a
batch. To land one alone, add the label `full-checks`: they run on its branch
then and after each later push (`.github/workflows/full-checks.yml`).

The browser jobs run side by side in the Playwright container: the suite in
`storybook-part` jobs, `docs-chrome`, and `docs-fit-links` (the redline
measure test, hero fit, then the link check). `storybook` is red unless every part
passed and together they reach the suite-size floor. `npm run check:playwright-image`
holds the container's tag to the Playwright version in `package-lock.json`.

The redline check runs both on a single page and across the full Storybook
corpus:

- **Single page (`npm run redline -- --url <url>`):** measures one page at four
  widths (1440, 1280, 1024 and 768) against `scripts/lib/redline/rules/` and
  reports, exit 0. Pass `--overlay <dir>` to draw findings and guides onto the
  page and save full-page screenshot PNGs before reporting. Its known-bad
  fixtures are the `Get started/Redline fixtures` stories.
- **Full Storybook (`npm run redline:stories`):** measures every story in a
  built Storybook (`dist/storybook`, or a live server via `--url`) across the
  same four widths, clearing and writing `dist/redline/summary.json`, per-story
  JSON under `dist/redline/stories/`, and overlay PNGs under
  `dist/redline/overlays/` (`--overlays all|fail`, `--filter <substr>`,
  `--widths <list>`, `--fail-rule <id>`). Exits 1 when any story errors or has
  an unaccepted fail-severity finding, when it measured a different number of
  stories than it selected, or when an entry in
  `scripts/lib/redline/fresh-load.json` names no story.
- **How a story loads:** each worker page loads the preview once, then switches
  stories inside it, which halves the run. A switch that fails loads that story
  fresh and measures it. A story in `fresh-load.json` always loads fresh:
  those are the stories whose findings differed between switching and fresh loads,
  or between two runs, when the switch was introduced. `--load fresh` loads every
  story fresh, for comparing the two.
- **What it measures:** the settled, full-size product UI. Each story loads with
  `prefers-reduced-motion` emulated and is measured once its play function has
  finished (up to 60 s), and after each resize the runner finishes
  every running animation and transition before it measures. A docs stage scaled
  to fit its well is laid out at real size. A story that renders Storybook's
  error page (or its "no preview" page) is recorded as an error. Docs chrome is
  skipped: the browser frame's tab bar, the page view's bar, anatomy legends,
  example-pair cards and the header and sections of a docs article, the demo
  labels, example-pair captions and anatomy markers; Storybook wrappers lay the
  story out and are skipped themselves. Only the PageView's page and a fit
  stage's inner box are unscaled; a prototype's own inline scale stays. Stories under
  Foundations and Get started are specimens and guides for readers, so the
  runner skips them. So are the redline fixtures, the known-bad cases, which
  break rules on purpose: `--filter redline-fixtures` measures them.
- **Galleries (`parameters.redline.gallery`):** a story that shows many examples
  side by side sets `gallery: true`; the rules marked `perView` (`one-h1`,
  `one-primary`, `one-raised-card`) skip it, `repeated-facts` ignores its status,
  avatar and flag labels, and `control-height` skips only its one-height-per-row
  check there. Part pages (`PartPageStory`) and the size and
  appearance galleries set it.
- **Phones (`parameters.redline.phone`):** a story of a page that keeps its
  basics on a phone (the Grid page, Below 768) sets `phone: true`, and is also
  measured at 375 and 320, by the rules marked `phone` (`page-fits`) alone.
  `--widths` leaves those two out unless it names them.
- **On a batch, or with the label `full-checks`:** the `layout` jobs in
  `storybook-gate.yml` run it in four parts (`--shard 1/4`) and go red on a gating rule.
  "Re-run failed jobs" measures only the stories that failed (`--failed-in`), about two
  minutes; a new push measures them all.
- **Nightly report (`.github/workflows/redline-stories.yml`):** runs
  `npm run redline:stories` on `main` every night, and on any branch by
  `gh workflow run redline-stories.yml --ref <branch>`. It writes elapsed time and
  the formatted summary to `$GITHUB_STEP_SUMMARY` and uploads `summary.json` and
  `stories/` with a 3-day retention (plus overlays for stories
  with fail findings).
- **Story exceptions (`parameters.redline.accept`):** a story accepts a finding
  with `{ rule, selector?, label?, widths?, reason }`, requiring `rule`, a
  non-empty `reason`, and at least one of an exact `selector` or an exact
  `label` (supplying both requires both to match). Accepted findings appear in
  `summary.accepted` with their reason and leave the exit code as it was; exceptions that
  matched nothing or name an unknown rule are listed per story in the summary.
- **Which rules gate:** the ids in `PROMOTED_FAIL_RULES` in
  `scripts/lib/redline/runner.mjs` run at fail, so an unaccepted finding from
  one exits 1 in CI; every other rule reports. The craft rules, and which
  rule checks each, are
  [`craft-rules.md`](../../design-system/guidelines/foundations/craft-rules.md).
- **Promoting a rule to fail:** a rule joins only when it is quiet on every
  story of the corpus (no unaccepted finding outside the fixtures) and fails a
  deliberately bad case, both seen. Verify quiet locally with
  `npm run redline:stories -- --fail-rule <rule-id>` (unknown ids error with
  the list of valid rule ids). Add the bad and good measured case to
  `scripts/lib/redline/judge-gate.test.mjs` and a rendered bad case to
  `CraftBreaks` in `design-system/src/storybook-docs/RedlineFixtures.stories.jsx`,
  then add the id to `PROMOTED_FAIL_RULES`. A rule that starts to find things
  on a story is fixed in the story, or accepted there with a reason; its
  severity stays.

**False-positive estimates (one rule per row).** From the triage of the full
run (3,249 stories, four widths, 21,610 findings), each rule's share of findings
that were the rule's fault (not the component's), updated by the fixes that
followed it. The "now" figures are estimates from that triage, not a re-run. A
rule over 20% stays report-only, and its note names what is left. Gating needs
more than a low estimate: see "Promoting a rule to fail" above.

| Rule | Run | Now | Status |
|---|---:|---:|---|
| heading-gap, text-contrast, card-gutter, center-line, one-h1, card-in-card | 0% | 0% | under 20% |
| pointer-target | 5% | 5% | under 20% |
| icon-size | 11% | 11% | under 20% |
| corner-radius | 93% | ~7% | under 20%: only a Sidebar row takes the row radius |
| type-weight | 30% | ~8% | under 20%: the name line covers divs and cards, a link Button and a Section message link are labels; chart text outside the chart library's container is not yet covered |
| group-gap | 26% | ~0% | under 20%: a list item is one group |
| four-grid | 23% | ~0% | under 20%: tag initials are exempt |
| container-spec | 39% | ~0% | under 20%: closed-Sidebar columns start from the content column's live left edge |
| control-height | ~20% | ~20% | on the line; a wrapping field may grow, not yet in the rule |
| repeated-facts | 97% | still over 20% | report-only: slot labels, clock times, descriptions, Button and chip labels are exempt; field markers, fact values, tab labels, comment authors and the Date and Time labels still match |
| token-step | 100% | still over 20% | report-only: stage boxes, a clear border and a selected choice tile are fixed; about 77 findings remain, the lesson card's icon indent, which no doc names |
| popup-placement | 100% | 100% | report-only: the trigger lookup mis-measures; fix it before reading these as bugs |
| one-primary | 33% | 33% | report-only: the fixture's two primaries stay |
| shadow-floats | 100% of 12 | too few | report-only: the lifts are the Range thumb, the current Carousel slide, an elevated Tag, a Flag and a Dialog |

Every pull request runs `.github/workflows/design-system-tests.yml`: the unit
suite, `npm run test:design-system` (vitest on jsdom, no browser), split over
three `design-system-part` jobs, with `design-system` red unless every part
passed; and `changed-stories`, `npm run test:changed-stories`, the stories beside
the files the pull request touches, and those elsewhere that import the flow or
screen it changes. The merge rule does not wait for
`changed-stories`, and its summary names the changed files it could not cover.

**`jsdom` is pinned to an exact version in `package.json`** (JSON holds no
comment, so the reason is here). A later minor of it breaks Carousel drag,
AppFlow and GetReady in that suite. Move the pin only with a green
`npm run test:design-system` on the new version.

**A story file that stops answering ends the run and names itself.**
`check:storybook` runs under a stall watchdog, a Vitest reporter in the
runner's own process: a started file that reports nothing for two minutes, or
a run that goes quiet with files still unfinished, ends with exit code 3 and
`stopped answering: <file>`. The mechanism and its limit are argued in
`scripts/lib/storybook-watchdog.mjs`.

Two kinds of failure, two mechanisms:

- **`play` functions and render errors block outright.** There are none failing
  on `main`, so anything that appears was introduced by the branch. (How many
  there are: five story files, fourteen `play` blocks, at 2026-08-26. The "284
  of 382" figure in #154 was never real — it came from a grep that matched
  `display:` in inline style objects, and #209 re-measured it at zero. The five
  are `LabelAssociation` (#206), `DeclaredApi` (#207), and `ModalDismissal`,
  `PageAndTabSelection` and `SelectCommit` (#209), which cover the four
  highest-usage components whose behavior is the product. Everything else in
  the corpus is asserted to render, and to survive axe, and nothing more.)
- **Accessibility is a ratchet**, not a threshold. `scripts/baselines/a11y-baseline.json`
  records which axe rules each story already violates, and the size of the run
  it was measured on, a floor that a shorter run falls under. A story violating a rule it did not carry before fails the gate; a
  count that falls does not. Re-record a genuine improvement with
  `npm run check:storybook -- --update` and commit the file in the same PR.
  `--update` refuses to lower the suite size; a genuine removal of story files
  is recorded by hand, with the reason in the commit.
- **What a ratchet IS, for every check that holds one**, is
  `scripts/lib/ratchet.mjs`: which direction fails, the stale-entry sweep, the
  placeholder-reason sweep and the `--update` write. Every record shares one
  envelope — `why`, any other prose the check reads, then `sets`, each set an
  optional `direction` and `reasons` and its `entries` of `{count, reason?}` —
  so a new ratchet needs no table row. `--update` is a merge that leaves every
  key the module does not own exactly as it found it. `scripts/lib/ratchet.test.mjs`
  holds every live record to the envelope and to a no-movement `--update` that
  changes no byte.
- **The component language is a hard ban** (`check:ads-language`): old names,
  props, state steps and words are findings wherever they appear in
  `design-system/src` and `prototypes`. There is no baseline and no
  `--update`; a citation that must stay is named in the check itself.
- **The old design system is a hard ban** (`check:old-system`): a name from a
  token family generated from an archived Figma collection fails anywhere in
  `design-system/src` and `prototypes`, comments included. There is no baseline; each family that moves to the current
  system adds its row to the check.
- **The harness and docs records read it too** (#601) — the glossary's prose
  count, the negation scopes with their corpus floors, and the benchmark's
  floor. Each words its own findings and reads its record through the module:
  the half the module owns as `entries`, the rest — a recorded reading, a date,
  Atlassian's published surface — through `envelope()`.
- Several records are maintained by hand and offer no `--update` (no
  `update` on their registry row), because the value of an entry in them IS the
  argument for it. `--update` seeds the envelope onto a record written from
  nothing and then leaves it to whoever edits the file, which is why the two
  checks that stamp a date ask for it by hand.
- **The registry asserts the pointer, not the filename** (#602). A `baseline:`
  row is checked by `check:check-registry`: every set of the record opens (an
  unreadable record fails there rather than reading as an empty set, which is
  green), the check that declares it reaches the record
  through its own imports — so a check that opens its record through the module
  without naming the file passes, and the fallback pair is credited to
  `scripts/lib/fallback-check.mjs` where the record work actually is — and the
  `--update` its row's `update` names is a flag the check offers, in whichever
  of `main()`'s two slots the check chose (`check:glossary`'s writes and then
  still gates). A row with no `update` must offer none. Every record a
  check holds is read through the module; no check parses one itself.

**Which components carry `play` blocks, and why not all of them.** A `play`
block costs runtime on every PR, so the set is chosen rather than grown: a
component earns one when its behavior *is* the product and its usage is high
enough that a break is expensive. Usage is #166's measurement: files under the Specs code
and `prototypes/` that imported a component and rendered it, measured before the
Specs code left `main`. Ranked that way, #209 took `Modal` (33 files), `Select` (24),
`Pagination` (13) and `Tabs` (11) — the four highest-usage components that
are pure state machines and had no interaction cover.

The absences are as deliberate as the set. `Button` has unit tests beside its
source, so a second assertion in a browser buys nothing; `DropdownMenu` and
`Switch` are covered by `DeclaredApi` (#207); `Table` and `ButtonGroup` render
and do not act. Below the top of the ranking usage falls away fast, so behavior
alone does not earn a slot. Adding to the set is fine; adding without a usage number and a
sentence saying what breaks is how a four-minute gate becomes a ten-minute one.

Fixing the inherited violations is tracked separately at #153 — the ratchet
exists so that work does not have to finish before anything else can merge. A
rule that genuinely does not apply to a story belongs in that story's own
`parameters.a11y`, with the reason written next to it; re-baselining is not a
substitute for that decision.

```bash
npm run check:storybook                       # gate
npm run check:storybook -- --update           # re-record the a11y baseline
npx vitest run --project=storybook -t "Name"  # one story, for triage
```

## Docs AI agent (Netlify function)

The Storybook docs' AI agent is answered by `netlify/functions/docs-agent`: Gemini on Vertex AI, service account only (ADR-053 left it out of the key switch), with no API-key path. Set these in the Netlify site's environment variables; none of them reaches the browser bundle.

| Variable | Value |
|---|---|
| `GEMINI_SA_EMAIL` | the service account's email |
| `GEMINI_SA_PRIVATE_KEY` | its PKCS8 private key (literal `\n` escapes are fine) |
| `GEMINI_PROJECT_ID` | the Vertex project, `hcii-plus` |
| `GEMINI_MODEL` | optional, default `gemini-3.8-flash` |
| `GEMINI_REGION` | optional, default `global` |

The function signs a JWT with Node's `crypto`, exchanges it for an OAuth token and calls `generateContent`. Its grounding is the generated design-system index, bundled through `included_files` in `netlify.toml`. Tests: `npm run test:scripts`. The per-IP rate limit is best effort: it is held per warm function instance, so a cold start resets it. Without the variables, or on an error or a 429, the chat falls back to the docs search.

## Hosted design-system MCP (Netlify function)

The Storybook deploy also serves `/llms.txt` and `/storybook/llms.txt`, an index with one markdown twin per component, container, pattern and token role under `/storybook/llms/`. `scripts/generate-llms-txt.mjs` writes them into `dist/` in `build:all` from the same facts the lookup reads (`scripts/lib/ds-facts.mjs`), so nothing is committed; `check:llms-txt` fails on a barrel name with no twin, a missing required file or a passed size ceiling.

The hosted copy of the `plus-ds` lookup is `netlify/functions/ds-mcp`, served at `/mcp/ds` (`docs/connectors/ds-mcp.md` § Hosted). It reads the repo files bundled through `[functions."ds-mcp"] included_files` in `netlify.toml`, so it answers from the same build as that deploy's Storybook; `netlify/functions/ds-mcp/handler.test.mjs` fails when a file the five tools open is missing from that list. Set this in the Netlify site's environment variables:

| Variable | Value |
|---|---|
| `DS_MCP_KEY` | the shared key clients send as `Authorization: Bearer <key>` or `x-ds-mcp-key`. Unset or empty, the function refuses every request. |

Tests: `npm run test:scripts`.

## Local Preview

```bash
npm run storybook          # http://127.0.0.1:4200
```

## File Naming

- Components: PascalCase (`Button/Button.jsx`)
- Prototypes: kebab-case directories
- Docs/plans: `YYYY-MM-DD-NNN-type-slug-plan.md`

See `docs/engineering/coding.md` for full conventions.
