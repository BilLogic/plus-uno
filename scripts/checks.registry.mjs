/**
 * The check registry — one row per check, read by everything that needs the list.
 *
 * WHY IT IS A MODULE AND NOT PART OF THE RUNNER. This list used to live inside
 * `scripts/check-harness.mjs`, where only the runner could see it. So the same
 * set was re-listed by hand in three more places — the `check:*` block of the
 * root package.json, a monthly sweep workflow (since retired) and
 * `.github/workflows/storybook-gate.yml` — and nothing compared the four. A
 * check listed in one and forgotten in another is the orphan this harness
 * exists to prevent, one level up: not a check that runs nowhere, but a check
 * whose membership is stated four times and agreed nowhere.
 *
 * It stays JS rather than JSON or YAML so comments survive beside the rows and
 * a row may carry a function (`module`, below, resolves to one).
 *
 * WHO READS IT.
 *   - `scripts/harness-runner.mjs`      runs CHECKS; asserts completeness.
 *   - `scripts/generate-check-scripts.mjs` writes the generated blocks of the
 *     root package.json and of storybook-gate.yml; `--check` fails on
 *     drift (`npm run check:check-registry`).
 *   - `scripts/check-harness.test.mjs`   tests both of the above.
 *
 * It also holds `GENERATED`, one record per generated file, below the check rows.
 *
 * ROW SHAPE.
 *   name      the npm script name, e.g. `check:glossary`. Unique across the
 *             registry, `EXCLUDED` included.
 *   script    the npm command that name is bound to, verbatim. This is what
 *             lets the package.json block be GENERATED rather than compared:
 *             the registry is the author of those lines.
 *   pkg       'root' | 'bot' — which package.json owns the name.
 *   trigger   where the check actually runs: 'pull_request' (on every pull
 *             request — composed into `check:harness`, reached through it as a
 *             step of `check:agent`, or standing as its own named job in
 *             `.github/workflows/uno-bot-checks.yml` or `design-system-tests.yml`,
 *             which is where an EXCLUDED row can still carry this trigger),
 *             'storybook-gate' (a job of storybook-gate.yml, once per batch),
 *             'nightly' (a job of nightly.yml, on main),
 *             'deploy' (a gate of the `deploy` chain in agents/uno-bot —
 *             `DEPLOY_CHAIN`, below). A string, or an array when a check
 *             genuinely runs in more than one place. ALL ARE ASSERTED, in
 *             both directions: a row with a trigger and no step fails, and a
 *             step with no row fails. 'storybook-gate' and 'nightly' against
 *             `WORKFLOW_STEPS`, 'pull_request' against the run lines of
 *             `PULL_REQUEST_WORKFLOWS`, 'deploy' against `DEPLOY_CHAIN`.
 *   workflow  the one pull-request workflow that runs this row in a step of its
 *             own. The harness job then leaves the row out
 *             (`check:harness -- --ci`), so it runs once per pull request; run by
 *             hand, `check:harness` still runs it. The drift check fails the row
 *             when that workflow has no step for it, or when another one does.
 *   stepOf    the composed row that runs this row as a sub-process, for a row
 *             that reaches its trigger through another. The five generators of
 *             `check:agent` are the only ones: each is uncomposed, so the
 *             `pull_request` assertion would call it unreachable, and it is in
 *             fact gated one level down. `reason` says the same thing in prose
 *             and the drift check holds the two together.
 *   guards    what goes red when it fails, written for whoever reads the CI log
 *             and did not write the check. Registered rows only.
 *   reason    why the row is NOT composed. `EXCLUDED` rows only.
 *             `guards`, `reason` and `spawnReason` are each one line of at most
 *             `PROSE_CAP` characters; the check's own header carries the rest.
 *   baseline  the ratchet file, where the check holds a recorded set rather
 *             than a threshold. The drift check asserts the record opens
 *             through `scripts/lib/ratchet.mjs` and that the check reaches it
 *             through its imports. Every record shares one envelope, described
 *             in that module's header.
 *   update    the line that re-records the baseline, ending in the flag the
 *             check offers. Absent where the record is kept by hand, and then
 *             the check offers no `--update` at all. `npm run regenerate` runs
 *             every one.
 *   floors    the sentinel thresholds the check enforces — minimum file / rule /
 *             component / variable counts, and maximum ages. Same class of
 *             datum as a `baseline`, and asserted the same way (#613): the
 *             drift check reads the number the check compares and refuses a
 *             row whose declared floor is not that number, and a check that
 *             still holds the number as a private constant.
 *   module    a path to an ES module exporting `run(ctx) => Finding[]` (see
 *             `scripts/lib/findings.mjs`). The runner calls it in-process and
 *             renders one banner for it. 43 of the 60 rows carry one.
 *   kind      'spawn' — and nothing else. The row cannot answer the findings
 *             interface, so the runner runs `npm run <name>` and reads its exit
 *             code. A spawn row carries `spawnReason`.
 *   spawnReason  why this row is a process rather than a function, in one
 *             sentence, on the same rule as `guards` and `reason`: written for
 *             whoever reads the registry next.
 *
 * EVERY ROW DECLARES ONE OR THE OTHER (#509). Before it, a row with no `module`
 * was "legacy" and got spawned by default — so the registry's SILENCE was a
 * decision, made 45 times and stated nowhere, and "migrate the legacy checks"
 * was a category nobody could enumerate without reading every script. The two
 * kinds are now both explicit, the spawned ones each say why, and a row
 * carrying neither is a registry bug the runner reports rather than guesses at.
 *
 * THE RUNNER IMPORTS ONLY A DECLARED `module`. It cannot discover the interface
 * by importing a script to look for `run`: a spawn-kind script does its work at
 * module scope and calls `process.exit`, so importing one to interrogate it
 * would run it, inside the runner's own process.
 */

import { TOKEN_DIR } from '../design-system/src/lib/tokens-node.mjs';

/**
 * The composition of `check:harness`. Four rules decided the set, and they are
 * argued in the header of `scripts/check-harness.mjs`: no member another member
 * already runs, no member that cannot fail, no member that cannot run on a
 * clean checkout, no member that costs minutes.
 */
export const CHECKS = [
  {
    name: 'check:agent',
    script: 'node scripts/generate-agent.js --check',
    pkg: 'root',
    trigger: 'pull_request',
    kind: 'spawn',
    spawnReason: 'a composite: it runs its generators (the GENERATED records it covers) as sub-processes, in order, so each names its own failing step.',
    guards: 'the generated agent files (token lists, indexes, component docs, Figma and token registries, knowledge audit) against the design-system source.',
  },
  {
    name: 'check:generated-files',
    script: 'node scripts/check-generated-files.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-generated-files.mjs',
    guards: 'one record in GENERATED (inputs, outputs, generator, check) for every generated file, in an order the refresh can run.',
  },
  {
    name: 'check:registry',
    script: 'node scripts/generate-registry.mjs --check',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/generate-registry.mjs',
    guards: 'the copy-in registry: every item builds from source, and none imports an internal, deprecated or retired part.',
  },
  {
    name: 'check:llms-txt',
    script: 'node scripts/generate-llms-txt.mjs --check',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/generate-llms-txt.mjs',
    guards: 'the llms.txt index and markdown twins: every barrel name, pattern and token role has a twin, the required files exist, and each stays under its size ceiling.',
  },
  {
    name: 'check:deps',
    script: 'node scripts/check-deps.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-deps.mjs',
    guards: 'dependencies that are declared but imported nowhere, and ones used (a CDN <link> included) but never declared.',
    baseline: 'scripts/baselines/cdn-splits.json',
  },
  {
    name: 'check:docs',
    script: 'node scripts/check-doc-links.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-doc-links.mjs',
    guards: 'every relative markdown link in skills/, agents/, docs/, design-system/guidelines/ and the root, and the repo paths inside the JSON indexes.',
  },
  {
    name: 'check:doc-identifiers',
    script: 'node scripts/check-doc-identifiers.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-doc-identifiers.mjs',
    guards: 'every prop, variant, size and design token a docs page names resolving to something in source.',
  },
  {
    name: 'check:figma-links',
    script: 'node scripts/generate-figma-links-spreadsheet.js --check',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/generate-figma-links-spreadsheet.js',
    guards: 'the generated Figma-links spreadsheet against the component MDX it is built from.',
  },
  {
    name: 'check:component-barrel',
    script: 'node scripts/generate-component-barrel.mjs --check',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/generate-component-barrel.mjs',
    guards: 'design-system/src/components/index.js against the folder shape it is generated from; a hand edit or an unregenerated move shows as drift.',
  },
  {
    name: 'check:ds-stylesheet',
    script: 'node scripts/generate-ds-stylesheet.mjs --check',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/generate-ds-stylesheet.mjs',
    guards: 'design-system/stylesheet/ (the stylesheet a canvas artifact attaches, and its class reference) against the tokens and component CSS it is compiled from.',
  },
  {
    name: 'check:ds-index',
    script: 'node scripts/generate-ds-index.mjs --check',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/generate-ds-index.mjs',
    guards: 'design-system/agent-views/ds-index.json against the facts, pages, component docs, guidelines and flows it is built from.',
  },
  {
    name: 'check:flow-views',
    script: 'node scripts/generate-flow-views.mjs --check',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/generate-flow-views.mjs',
    guards: 'design-system/agent-views/flows/ against the flow source it is built from; a flow changed under its view, or a hand edit, shows as drift.',
  },
  {
    name: 'check:flow-parts',
    script: 'node scripts/generate-flow-parts.mjs --check',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/generate-flow-parts.mjs',
    guards: 'design-system/src/flows/flow-parts.json against the flow parts source it is built from; a part changed under its data, or a hand edit, shows as drift.',
  },
  {
    name: 'check:flow-drift',
    script: 'node scripts/check-flow-drift.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-flow-drift.mjs',
    guards: 'cross-shelf consistency between Flows, Screens and Parts: states, pickers, owning screens and step part names.',
  },
  {
    name: 'check:flow-figma',
    script: 'node scripts/check-flow-figma.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-flow-figma.mjs',
    guards: 'a Figma node on every Flow, Screen and Part, so each docs page links its frame; a record not drawn yet is listed in figma-exempt.json with a reason.',
  },
  {
    name: 'check:icon-lists',
    script: 'node scripts/generate-icon-lists.mjs --check',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/generate-icon-lists.mjs',
    guards: 'the committed Free icon lists in design-system/src/lib/ against the generator that writes them; a hand edit shows as drift.',
  },
  {
    name: 'check:icon-widths',
    script: 'node scripts/generate-icon-widths.mjs --check',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/generate-icon-widths.mjs',
    guards: 'the wide icon list in design-system/src/styles/: its generated shape and the pinned Font Awesome version. An Icon story measures it on the font.',
  },
  {
    name: 'check:hand-drawn-icons',
    script: 'node scripts/check-hand-drawn-icons.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-hand-drawn-icons.mjs',
    floors: { MIN_FILES: 1000 },
    guards: 'Font Awesome classes written by hand on an element in design-system/src; use Icon, or say why not in a `hand-drawn-icon:` comment.',
  },
  {
    name: 'check:brand-image',
    script: 'node scripts/generate-brand-image.js --check',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/generate-brand-image.js',
    guards: 'the generated `.storybook/brand-image.js` data-URI module against `design-system/src/assets/storybook-brand.svg`.',
  },
  {
    name: 'check:kit-art',
    script: 'node scripts/export-kit-art.mjs --check',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/export-kit-art.mjs',
    guards: 'the exported static kit SVGs in design-system/src/assets/images/kit/ against the shared illustration kit scene and tokens.',
  },
  {
    name: 'check:figma-node-types',
    script: 'node scripts/check-figma-node-types.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-figma-node-types.mjs',
    baseline: 'scripts/baselines/figma-node-types.json',
    update: 'node scripts/check-figma-node-types.mjs --update',
    guards: "each registry mapping's claim about what its Figma node is (set, component or page) against the dated measurement in design-system/figma/node-types.json.",
  },
  {
    name: 'check:figma-snapshots',
    script: 'node scripts/check-figma-snapshots.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-figma-snapshots.mjs',
    floors: { MAX_AGE_DAYS: 180, MIN_VARIABLES: 361, MIN_COMPONENTS: 4030 },
    guards: 'the two Figma snapshots in scripts/: capture date under a 180-day ceiling, declared totals against contents, file key, and a floor under each.',
  },
  {
    name: 'check:skill-surfaces',
    script: 'node scripts/generate-uno-skill-surfaces.mjs --check',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/generate-uno-skill-surfaces.mjs',
    guards: 'the generated .claude/skills/ stubs, the ui-sdk skill and its link to the installed package, and the ui-sdk version the PLUS rules were reviewed against.',
  },
  {
    name: 'check:check-registry',
    script: 'node scripts/generate-check-scripts.mjs --check',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/generate-check-scripts.mjs',
    guards: 'this registry against the generated check:* block of the root package.json and the check steps of storybook-gate.yml.',
  },
  {
    name: 'check:skill-overlap',
    script: 'node scripts/check-skill-overlap.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-skill-overlap.mjs',
    guards: "one rule, one home: no line in both an uno skill's method and its SKILL.md, nor in two docs the Worker reads.",
  },
  {
    name: 'check:adr-status',
    script: 'node scripts/check-adr-status.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-adr-status.mjs',
    guards: 'an ADR whose body says it is superseded carrying `status: superseded`, and a superseded ADR naming what replaced it.',
  },
  {
    name: 'check:knowledge-disposition',
    script: 'node scripts/check-knowledge-disposition.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-knowledge-disposition.mjs',
    guards: 'every file under docs/knowledge/ declaring what it became (a `disposition:`).',
  },
  {
    name: 'check:negation',
    script: 'node scripts/check-negation-ratchet.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-negation-ratchet.mjs',
    baseline: 'scripts/baselines/negation-baseline.json',
    update: 'node scripts/check-negation-ratchet.mjs --update',
    guards: "the density of imperative-ban words (never, don't, do not, cannot, must not) not climbing in the bundled, IDE-side and workflow docs.",
  },
  {
    name: 'check:pointers',
    script: 'node scripts/check-pointers.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-pointers.mjs',
    guards: 'every backticked path and `path § Heading` in AGENTS.md and agents/**/*.md resolving, and each § Progressive loading trigger leading with its trigger.',
  },
  {
    name: 'check:container-roster',
    script: 'node scripts/check-container-roster.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-container-roster.mjs',
    guards: 'six layers and the barrel naming the same containers, rows and tiles matching page purposes, rows in group and order, and no visible child title.',
  },
  {
    name: 'check:glossary',
    script: 'node scripts/check-glossary.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-glossary.mjs',
    baseline: 'scripts/baselines/glossary-baseline.json',
    update: 'node scripts/check-glossary.mjs --update',
    guards: 'GLOSSARY.md staying a glossary in the plugin format, with its prose lines ratcheted against scripts/baselines/glossary-baseline.json.',
  },
  {
    name: 'check:ads-language',
    script: 'node scripts/check-ads-language.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-ads-language.mjs',
    guards: 'the old component language (state steps, legacy tags, style x fill and small/medium/large props, retired words) staying out of the tree.',
  },
  {
    name: 'check:slot-names',
    script: 'node scripts/check-slot-names.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-slot-names.mjs',
    guards: 'one naming rule for slots: iconBefore / elemBefore by what the slot accepts, with leadingVisual, trailingVisual and a bare leading slot staying out of the tree.',
  },
  {
    name: 'check:prop-names',
    script: 'node scripts/check-prop-names.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-prop-names.mjs',
    guards: 'one naming rule for props: ui-sdk\'s bare booleans, appearance or type for a look or kind, and no prop\'s old name anywhere it is written.',
  },
  {
    name: 'check:agent-layer',
    script: 'node scripts/check-agent-layer.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-agent-layer.mjs',
    guards: 'every interactive component having a ui-sdk agent layer, with a component that only draws another one listed in scripts/exceptions.json with its reason.',
  },
  {
    name: 'check:interaction-code',
    script: 'node scripts/check-interaction-code.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-interaction-code.mjs',
    baseline: 'scripts/baselines/interaction-code.json',
    update: 'node scripts/check-interaction-code.mjs --update',
    guards: 'no class nothing sets, link that blocks held keys, unheard failure, Enter taken mid-word, form an effect refills, or Flag off the screen.',
  },
  {
    name: 'check:old-system',
    script: 'node scripts/check-old-system.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-old-system.mjs',
    guards: 'the code holding only the current design system: a hard ban, no baseline, on any name from a retired token family.',
  },
  {
    name: 'check:legacy-figma-file',
    script: 'node scripts/check-legacy-figma-file.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-legacy-figma-file.mjs',
    guards: 'plus-uno linking only PLUS Design System - Core: a hard ban, no baseline, on the legacy BS4 Foundation file key anywhere in the repo.',
  },
  {
    name: 'check:state-mixin',
    script: 'node scripts/check-state-mixin.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-state-mixin.mjs',
    baseline: 'scripts/baselines/state-mixin.json',
    update: 'node scripts/check-state-mixin.mjs --update',
    guards: 'the state mixin staying the one place hover, press, selection, disabled and the focus ring are drawn; hand-rolled states may fall, never rise.',
  },
  {
    name: 'check:inline-jsx-tokens',
    script: 'node scripts/check-inline-jsx-tokens.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-inline-jsx-tokens.mjs',
    baseline: 'scripts/baselines/inline-jsx-tokens.json',
    update: 'node scripts/check-inline-jsx-tokens.mjs --update',
    guards: 'literal values inside `style={{...}}` in components, counted per file; a count may fall and never rise, and a new file starts at zero.',
  },
  {
    name: 'check:motion-literals',
    script: 'node scripts/check-motion-literals.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-motion-literals.mjs',
    baseline: 'scripts/baselines/motion-literals.json',
    update: 'node scripts/check-motion-literals.mjs --update',
    guards: 'raw ms/s durations and cubic-bezier() in component and docs source, counted per file; a count may fall and never rise, and a new file starts at zero.',
  },
  {
    name: 'check:motion-registry',
    script: 'node scripts/check-motion-registry.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-motion-registry.mjs',
    baseline: 'scripts/baselines/motion-registry.json',
    update: 'node scripts/check-motion-registry.mjs --update',
    guards: 'every interactive component having a motion row naming real tokens; the allow-list of components without one may only shrink.',
  },
  {
    name: 'check:raw-buttons',
    script: 'node scripts/check-raw-buttons.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-raw-buttons.mjs',
    floors: { MIN_FILES: 300 },
    guards: 'raw `<button>` tags and Bootstrap `btn` classes in stories and MDX docs, which render unstyled; use the PLUS Button, IconButton or CloseButton.',
  },
  {
    name: 'check:retired-spelling',
    script: 'node scripts/check-retired-spelling.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-retired-spelling.mjs',
    guards: '"Tier 1 / Tier 2" for a maintenance fix staying retired across every hand-authored doc an agent reads; Tier now means the loading tiers.',
  },
  {
    name: 'check:cross-repo',
    script: 'node scripts/check-cross-repo-duplication.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-cross-repo-duplication.mjs',
    guards: "one meaning stated in two repositories: a shingle sweep over the three repos' harness documents, held to the recorded pairs.",
    baseline: 'scripts/baselines/cross-repo-duplication.json',
  },
  {
    name: 'check:button-contrast',
    script: 'node scripts/check-button-contrast.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-button-contrast.mjs',
    baseline: 'scripts/baselines/button-contrast-baseline.json',
    guards: "contrast of every combination Button's `$btn-themes` map generates, not only the rendered ones, and no two styles generating the same button.",
  },
  {
    name: 'check:token-collision',
    script: 'node scripts/check-token-collision.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-token-collision.mjs',
    floors: { MIN_FILES: 100 },
    guards: 'no component stylesheet coloring text in the same token as the surface under it, a clash axe cannot see.',
  },
  {
    name: 'check:color-fallbacks',
    script: 'node scripts/check-color-fallbacks.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-color-fallbacks.mjs',
    baseline: 'scripts/baselines/color-fallback-baseline.json',
    update: 'npm run check:color-fallbacks -- --update',
    guards: 'the literal fallback beside a color token agreeing with that token; recorded disagreements may fall and never rise.',
  },
  {
    name: 'check:ds-fallbacks',
    script: 'node scripts/check-ds-fallbacks.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-ds-fallbacks.mjs',
    floors: { MIN_FILES: 700 },
    guards: 'no `--ds-*` color token written with a fallback.',
  },
  {
    name: 'check:size-fallbacks',
    script: 'node scripts/check-size-fallbacks.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-size-fallbacks.mjs',
    baseline: 'scripts/baselines/size-fallback-baseline.json',
    update: 'npm run check:size-fallbacks -- --update',
    guards: 'the literal fallback beside a size, spacing or padding token agreeing with that token; recorded disagreements may fall and never rise.',
  },
  {
    name: 'check:undefined-tokens',
    script: 'node scripts/check-undefined-tokens.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-undefined-tokens.mjs',
    floors: { MIN_FILES: 700 },
    baseline: 'scripts/baselines/undefined-token-baseline.json',
    update: 'npm run check:undefined-tokens -- --update',
    guards: 'design tokens used and defined nowhere, which silently drop the whole declaration; the recorded set may fall and never rise.',
  },
  {
    name: 'check:forms-internals',
    script: 'node scripts/check-forms-internals.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-forms-internals.mjs',
    floors: { MIN_FILES: 1200 },
    guards: 'nothing outside the forms-and-inputs folder importing its `_internal`; a shared piece goes through lib/field or lib/menu.',
  },
  {
    name: 'check:font-families',
    script: 'node scripts/check-font-families.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-font-families.mjs',
    floors: { MIN_FILES: 700 },
    guards: 'every font stack ending in a CSS generic, and every inline fallback naming the face its token names.',
  },
  {
    name: 'check:font-size-literals',
    script: 'node scripts/check-font-size-literals.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-font-size-literals.mjs',
    floors: { MIN_FILES: 200 },
    guards: 'no component, pattern or shared style setting a raw font size; text takes a text style and an icon glyph an icon size.',
  },
  {
    name: 'check:radius-literals',
    script: 'node scripts/check-radius-literals.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-radius-literals.mjs',
    floors: { MIN_FILES: 150 },
    guards: 'no component or pattern rounding a corner with a px length, a %, a primitive radius step or a literal fallback; radius is a token.',
    baseline: 'scripts/baselines/radius-literals.json',
  },
  {
    name: 'check:figma-scopes',
    script: 'node scripts/check-figma-scopes.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-figma-scopes.mjs',
    floors: { MIN_SCOPED: 75 },
    guards: 'no Figma color variable offering itself, through its scopes, for a role its contrast cannot carry.',
  },
  {
    name: 'check:intent-roles',
    script: 'node scripts/check-intent-roles.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-intent-roles.mjs',
    floors: { MIN_FILES: 100 },
    baseline: 'scripts/baselines/intent-role-adoption.json',
    guards: 'intent-colored edges naming their role token (`--color-X-icon`, `--color-X-border`), ratcheted per file in both directions, and the role tokens existing.',
  },
  {
    name: 'check:focus-ring',
    script: 'node scripts/check-focus-ring.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-focus-ring.mjs',
    floors: { MIN_FILES: 100, MIN_RULES: 30 },
    baseline: 'scripts/baselines/focus-ring.json',
    guards: "every focus rule in the design system drawing an affordance that reaches WCAG 1.4.11's 3:1; recorded exceptions carry a reason.",
  },
  {
    name: 'check:icon-button-name',
    script: 'node scripts/check-icon-button-name.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-icon-button-name.mjs',
    floors: { MIN_FILES: 400 },
    baseline: 'scripts/baselines/icon-button-name.json',
    guards: 'every icon-only button carrying an accessible name (aria-label, title or text); recorded exceptions carry a reason.',
  },
  {
    name: 'check:node-floor',
    script: 'node scripts/check-node-floor.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-node-floor.mjs',
    guards: "one Node major for the whole repo: .nvmrc at the floor read from wrangler's engines, and no workflow pinning its own Node literal.",
  },
  {
    name: 'check:playwright-image',
    script: 'node scripts/check-playwright-image.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-playwright-image.mjs',
    guards: 'the Playwright container image a workflow runs in naming the Playwright version package-lock.json resolves.',
  },
  {
    name: 'check:harness-budgets',
    script: 'node scripts/check-harness-budgets.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-harness-budgets.mjs',
    guards: 'budget numbers having one home, `BUDGETS` in bundle-harness.mjs: a doc cites a budget by its key, never by its number.',
  },
  {
    name: 'check:bot-skills',
    script: 'node scripts/check-bot-skills.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-bot-skills.mjs',
    guards: 'every bot skill naming only tools that exist, ending in a `## Exit` of answer, file or hand off, with a description within its budget.',
  },
  {
    name: 'check:token-generation',
    script: 'node scripts/check-token-generation.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-token-generation.mjs',
    guards: '`npm run generate:tokens` refusing to write from an incomplete source JSON, and the committed token SCSS matching that source.',
  },
  {
    name: 'check:token-intent',
    script: 'node scripts/check-token-intent.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-token-intent.mjs',
    guards: 'every token a plan defines carrying its intent in `tokens.json`, and no primitive carrying the field; unplanned groups are counted.',
  },
  {
    name: 'check:token-naming',
    script: 'node scripts/check-token-naming.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-token-naming.mjs',
    guards: 'every live Figma variable in figma-variables-snapshot.json carrying a WEB code syntax that resolves in SCSS and follows the token naming rule.',
  },
  {
    name: 'check:color-system',
    script: 'node scripts/check-color-system.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-color-system.mjs',
    guards: "the generated color system's contrast promises in both plans and all four modes, for text, icons, edges, accents, links and focus.",
  },
  {
    name: 'check:color-tokens',
    script: 'node scripts/generate-color-tokens.mjs --check',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/generate-color-tokens.mjs',
    guards: 'the generated color token files in design-system/src/tokens/color/ against the active plan; drift is a hand edit or an unregenerated plan change.',
  },
  {
    name: 'check:design-tokens',
    script: 'node scripts/generate-design-tokens.mjs --check',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/generate-design-tokens.mjs',
    guards: 'the generated token ladder files in design-system/src/tokens/ladder/ against scripts/lib/tokens/plan.mjs; drift means a hand edit or an unregenerated plan.',
  },
  {
    name: 'check:sound-registry',
    script: 'node scripts/check-sound-registry.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-sound-registry.mjs',
    guards: 'sound cells naming real tokens off the always-silent list; AudioContext and new Audio( only in design-system/src/sound/.',
  },
  {
    name: 'check:sound-spec',
    script: 'node scripts/generate-sound-spec.mjs --check',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/generate-sound-spec.mjs',
    guards: 'design-system/src/sound/spec.generated.js against scripts/lib/tokens/sound-plan.mjs; drift is a hand edit or an unregenerated plan.',
  },
  {
    name: 'check:ds-usage',
    script: 'node scripts/check-ds-usage.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-ds-usage.mjs',
    baseline: 'scripts/baselines/ds-usage.json',
    update: 'node scripts/check-ds-usage.mjs --update',
    guards: 'escapes from the design system in prototypes/ and src/: unknown components, props or tokens, deep imports, raw literals, Pro icons.',
  },
  {
    name: 'check:no-primitive-reads',
    script: 'node scripts/check-no-primitive-reads.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-no-primitive-reads.mjs',
    guards: 'components, stories and docs reading a primitive (a numbered scale step or a palette color) instead of a tier token; held at zero, with no baseline.',
  },
  {
    name: 'check:no-class-queries',
    script: 'node scripts/check-no-class-queries.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-no-class-queries.mjs',
    guards: 'screens reaching a PLUS component by a .plus- class query instead of a ref or prop; the known ones are listed in scripts/exceptions.json and only shrink.',
  },
  {
    name: 'check:no-templates-import',
    script: 'node scripts/check-no-templates-import.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-no-templates-import.mjs',
    guards: 'live code, docs and scripts from importing or citing the retired templates alias or the old templates folder (only exact historical records are exempted).',
  },
  {
    name: 'check:ui-sdk-modules',
    script: 'node scripts/check-ui-sdk-modules.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-ui-sdk-modules.mjs',
    guards: 'every ui-sdk module the source imports being pre-bundled for the story tests, so Vite does not find one mid-run and reload.',
  },
  {
    name: 'check:cli-snapshot',
    script: 'node scripts/check-cli-snapshot.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-cli-snapshot.mjs',
    guards: 'components.json exports matching the @/components barrel, and lookup and CLI snapshot entries carrying no retired template paths.',
  },
  {
    name: 'check:unspread-rest',
    script: 'node scripts/check-unspread-rest.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-unspread-rest.mjs',
    floors: { MIN_FILES: 100 },
    guards: 'no component in the published library collecting a `...rest` prop and never spreading it.',
  },
  {
    name: 'check:docs-tabs',
    script: 'node scripts/check-docs-tabs.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-docs-tabs.mjs',
    baseline: 'scripts/baselines/docs-tabs.json',
    update: 'node scripts/check-docs-tabs.mjs --update',
    guards: 'component docs pages keeping their Examples, Code, Usage and Changelog tab split, with tabbed pages held to a floor.',
  },
  {
    name: 'check:ds-writing',
    script: 'node scripts/check-ds-writing.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-ds-writing.mjs',
    guards: 'component docs pages holding the Usage spine and its writing rules; warns on every page, fails on a stale marker.',
  },
  {
    name: 'check:ds-vocabulary',
    script: 'node scripts/check-ds-vocabulary.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-ds-vocabulary.mjs',
    guards: 'glossary words in DS docs, agent views and token intents (warns; Lozenge-type outside names fail), and no avoid-word colliding with a DS name.',
  },
  {
    name: 'check:docs-token-literals',
    script: 'node scripts/check-docs-token-literals.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-docs-token-literals.mjs',
    floors: { MIN_TOKENS: 200 },
    guards: 'the docs stylesheet `.storybook/storybook-overrides.css` using tokens for values the design system already tokenizes.',
  },
  {
    name: 'check:docs-type-tracking',
    script: 'node scripts/check-docs-type-tracking.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-docs-type-tracking.mjs',
    floors: { MIN_SOURCES: 30 },
    guards: 'no inline text-style `font` in docs or demo files without its letter spacing (`typeStyle` from storybook-docs/lib/type-style.js).',
  },
  {
    name: 'check:docs-dead-selectors',
    script: 'node scripts/check-docs-dead-selectors.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-docs-dead-selectors.mjs',
    floors: { MIN_SOURCES: 500 },
    guards: 'no rule in the docs stylesheet aiming at a class nothing puts in the DOM.',
  },
  {
    name: 'check:dodont-figures',
    script: 'node scripts/check-dodont-figures.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-dodont-figures.mjs',
    guards: 'every Do and Don\'t figure being a live PLUS component or kit drawing with no inline style, one sentence under it, and stacked only with a reason.',
  },
  {
    name: 'check:show-code',
    script: 'node scripts/check-show-code.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-show-code.mjs',
    guards: 'a container docs example\'s Show code being printed from its own source, with no hand-typed code string and no docs-only wrapper in an examples module.',
  },
  {
    name: 'check:docs-landing',
    script: 'node scripts/check-docs-landing.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-docs-landing.mjs',
    guards: 'covered Foundations, Containers and Patterns pages opening with DocsLanding, and every covered page id having a hero in the registry.',
  },
  {
    name: 'check:storybook-categories',
    script: 'node scripts/check-storybook-categories.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-storybook-categories.mjs',
    floors: { MIN_FILES: 90 },
    guards: 'component folders and Storybook titles keeping one category taxonomy, with sentence-case title segments.',
  },
  {
    name: 'check:intake-fsm',
    script: 'node .cursor/hooks/uno-prototype/test-fsm.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    kind: 'spawn',
    spawnReason: 'an assert-based smoke suite that throws on the first broken invariant rather than collecting findings.',
    guards: 'the intake FSM that gates every uno-prototype run.',
  },
  {
    name: 'check:writeback-gate',
    script: 'node .cursor/hooks/uno-writeback/test-gate.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    kind: 'spawn',
    spawnReason: 'an assert-based suite that spawns the runner for each runtime and throws on the first broken invariant.',
    guards: 'the Figma write-back gate on Cursor, Claude Code and Codex: inert without a write-back prompt, briefing on one, session end clears it.',
  },
  {
    name: 'check:build-load',
    script: 'node scripts/check-build-load.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-build-load.mjs',
    guards: 'the docs a coded build starts from being there. It also reports how many bytes a coded build loads and which files grew, and passes.',
  },
  {
    name: 'test:scripts',
    script: 'node --test .cursor/hooks/ds-usage/*.test.mjs scripts/*.test.mjs scripts/lib/*.test.mjs scripts/lib/color/*.test.mjs scripts/lib/redline/*.test.mjs scripts/lib/tokens/*.test.mjs netlify/functions/docs-agent/*.test.mjs netlify/functions/ds-mcp/*.test.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    kind: 'spawn',
    background: true,
    spawnReason: "`node --test`: the runner's TAP report is already the findings set.",
    guards: 'the unit tests of the guards themselves.',
  },
  {
    name: 'check:secrets',
    script: 'node scripts/check-secrets.mjs',
    pkg: 'bot',
    trigger: ['pull_request', 'deploy'],
    module: 'agents/uno-bot/scripts/check-secrets.mjs',
    guards: "the Worker's secret declarations against `interface Env`, and no secret assigned in the committed [vars] of wrangler.toml.",
  },
  {
    name: 'check:worker-host',
    script: 'node scripts/check-worker-host.mjs',
    pkg: 'bot',
    trigger: 'pull_request',
    module: 'agents/uno-bot/scripts/check-worker-host.mjs',
    guards: "the single definition of the Worker's hostname across workflows and docs/.",
  },
  {
    name: 'check:text-contrast',
    script: 'node scripts/check-text-contrast.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'scripts/check-text-contrast.mjs',
    baseline: 'scripts/baselines/text-contrast-baseline.json',
    update: 'npm run check:text-contrast -- --update',
    guards: "every `color:` declaration in the design system's stylesheets against the ground its rule puts it on, state layers composited first.",
  },
  {
    name: 'check:harness-bundle',
    script: 'node scripts/check-harness-bundle.mjs',
    pkg: 'bot',
    trigger: 'pull_request',
    module: 'agents/uno-bot/scripts/check-harness-bundle.mjs',
    guards: 'the Worker prompt bundle against the root docs it is assembled from, and its char budgets.',
  },
  {
    name: 'check:storybook-docs',
    script: 'node agents/uno-bot/scripts/generate-storybook-docs.mjs --check',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'agents/uno-bot/scripts/generate-storybook-docs.mjs',
    guards: "the Worker's committed `src/generated/storybook-docs.ts` map against `design-system/figma/component-registry.json`.",
  },
  {
    name: 'check:ds-facts',
    script: 'node agents/uno-bot/scripts/generate-ds-facts.mjs --check',
    pkg: 'root',
    trigger: 'pull_request',
    module: 'agents/uno-bot/scripts/generate-ds-facts.mjs',
    guards: "the Worker's committed `src/generated/ds-facts.ts` module against `scripts/lib/ds-facts.mjs` and its byte budget.",
  },
  {
    name: 'typecheck',
    script: 'tsc --noEmit',
    pkg: 'bot',
    trigger: ['pull_request', 'deploy'],
    workflow: '.github/workflows/uno-bot-checks.yml',
    kind: 'spawn',
    spawnReason: "`tsc --noEmit`: the type errors are the compiler's, in the compiler's format.",
    guards: "the Worker's TypeScript, every file under agents/uno-bot/src/.",
  },
  {
    name: 'test:bundle',
    script: 'node --test scripts/*.test.mjs measurement/*/*.test.mjs',
    pkg: 'bot',
    trigger: ['pull_request', 'deploy'],
    workflow: '.github/workflows/uno-bot-checks.yml',
    kind: 'spawn',
    spawnReason: '`node --test`, for the same reason as test:scripts.',
    guards: "the bot's own script tests: cutover, secrets, deploy, the harness bundler and the measurement tools.",
  },
  {
    name: 'test',
    script: `node -e "require('fs').rmSync('.test-build',{recursive:true,force:true})" && tsc -p tsconfig.test.json && node --test .test-build/tests/*.test.js`,
    pkg: 'bot',
    trigger: ['pull_request', 'deploy'],
    workflow: '.github/workflows/uno-bot-checks.yml',
    kind: 'spawn',
    background: true,
    spawnReason: '`tsc -p tsconfig.test.json && node --test` after clearing `.test-build`: a build and a test runner, neither a comparison this process makes.',
    guards: "the Worker's unit suite, the largest in this repository.",
  },
];

/**
 * Every `check:*` script NOT composed needs a reason here. The completeness
 * assertion in `scripts/harness-runner.mjs` reads this; an unlisted,
 * uncomposed check fails the gate.
 *
 * A guard whose name lacks the `check:` prefix is invisible to that assertion,
 * so it is listed here BY NAME or nowhere — which is how `test:workerd` came to
 * be a row (#587). It was gated, as a hand-written step of a workflow, and the
 * registry said it ran nowhere at all: the shape of orphan this file exists to
 * prevent one level up.
 *
 * These rows carry `script`, `pkg` and `trigger` like any other, because the
 * package.json block is generated from the whole registry: a check excluded
 * from the composite is still a line in a manifest, and `check:storybook`,
 * `check:docs-chrome` and `test:workerd` are still jobs or steps of a workflow.
 */
export const EXCLUDED = [
  {
    name: 'bench:ds-find:timing',
    script: 'DS_BENCH_TIMING=1 node --test --test-concurrency=1 --test-name-pattern="first find on a fresh lookup" scripts/bench-ds-find.test.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    kind: 'spawn',
    spawnReason: '`node --test`, for the same reason as test:scripts.',
    reason: 'a wall-clock budget measures the machine inside the parallel harness, so CI runs it alone, as its own step.',
  },
  {
    name: 'check:harness',
    script: 'node scripts/check-harness.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    kind: 'spawn',
    spawnReason: 'the composite itself: every other row reports into it, so it has no findings of its own.',
    reason: 'this script.',
  },
  {
    name: 'check:component-docs',
    script: 'node scripts/generate-component-docs.mjs --check',
    pkg: 'root',
    trigger: 'pull_request',
    kind: 'spawn',
    baseline: 'scripts/baselines/component-docs.json',
    update: 'npm run generate:component-docs -- --update',
    spawnReason: 'a generator: `--check` is its assembly pass with the writes withheld, spawned by check:agent so the step names itself.',
    stepOf: 'check:agent',
    reason: 'step 3 of check:agent.',
  },
  {
    name: 'check:index',
    script: 'node scripts/generate-index.mjs --check',
    pkg: 'root',
    trigger: 'pull_request',
    kind: 'spawn',
    spawnReason: 'a generator, spawned as a step of check:agent; see check:component-docs.',
    stepOf: 'check:agent',
    reason: 'step 4 of check:agent.',
  },
  {
    name: 'check:component-registry',
    script: 'node scripts/generate-component-registry-from-storybook.js --check',
    pkg: 'root',
    trigger: 'pull_request',
    kind: 'spawn',
    spawnReason: 'a generator, spawned as a step of check:agent; see check:component-docs.',
    stepOf: 'check:agent',
    reason: 'step 5 of check:agent.',
  },
  {
    name: 'check:token-registry',
    script: 'node scripts/generate-token-registry.mjs --check',
    pkg: 'root',
    trigger: 'pull_request',
    kind: 'spawn',
    spawnReason: 'a generator, spawned as a step of check:agent; see check:component-docs.',
    stepOf: 'check:agent',
    reason: 'step 6 of check:agent.',
  },
  {
    name: 'check:knowledge-audit',
    script: 'node scripts/generate-knowledge-audit.js --check',
    pkg: 'root',
    trigger: 'pull_request',
    kind: 'spawn',
    spawnReason: 'a generator, spawned as a step of check:agent; see check:component-docs.',
    stepOf: 'check:agent',
    reason: 'step 7 of check:agent.',
  },
  {
    name: 'check:storybook',
    script: 'node scripts/check-storybook.mjs',
    pkg: 'root',
    trigger: 'storybook-gate',
    kind: 'spawn',
    spawnReason: "it drives a real Chromium over the story suite; the result is a browser run's exit code and a Playwright report.",
    baseline: 'scripts/baselines/a11y-baseline.json',
    update: 'npm run check:storybook -- --update',
    reason: 'it needs `npm ci`, Playwright Chromium and about 130s, so it runs beside this gate as its own storybook-gate job.',
  },
  {
    name: 'test:storybook-watchdog',
    script: 'node --test scripts/lib/__fixtures__/stall-watchdog/run.test.mjs',
    pkg: 'root',
    trigger: 'storybook-gate',
    kind: 'spawn',
    spawnReason: '`node --test` over a real Vitest run of a fixture file that hangs; the result is that run\'s exit code.',
    reason: 'it spawns the Vitest the root `npm ci` installs, which this gate skips, so it runs in the storybook job before check:storybook.',
  },
  {
    name: 'check:focus-kept',
    script: 'node scripts/check-focus-kept.mjs',
    pkg: 'root',
    trigger: 'nightly',
    kind: 'spawn',
    spawnReason: 'it drives a real Chromium over every component story and presses their buttons; see check:storybook.',
    baseline: 'scripts/baselines/focus-kept-baseline.json',
    update: 'npm run check:focus-kept -- --update',
    reason: 'it needs a Storybook build and Playwright Chromium, and about 40 minutes, so it runs nightly on main.',
  },
  {
    name: 'check:storybook-links',
    script: 'node scripts/check-storybook-links.mjs',
    pkg: 'root',
    trigger: 'storybook-gate',
    kind: 'spawn',
    spawnReason: 'it builds Storybook to read the index of ids that exist; see check:storybook.',
    reason: 'it needs a Storybook build for the ids in `index.json`, so it is a step of storybook-gate, which already installs.',
  },
  {
    name: 'check:docs-chrome',
    script: 'node scripts/check-docs-chrome.mjs',
    pkg: 'root',
    trigger: 'storybook-gate',
    kind: 'spawn',
    spawnReason: 'it starts a Storybook and drives a real Chromium; see check:storybook.',
    reason: 'it needs `npm ci`, Playwright Chromium and a Storybook server, so it runs in the storybook-gate job beside check:storybook.',
  },
  {
    name: 'check:docs-hero-fit',
    script: 'node scripts/check-docs-hero-fit.mjs',
    pkg: 'root',
    trigger: 'storybook-gate',
    kind: 'spawn',
    spawnReason: 'it starts a Storybook and drives a real Chromium; see check:storybook.',
    reason: 'it needs `npm ci`, Playwright Chromium and a Storybook server, so it runs in the storybook-gate job beside check:docs-chrome.',
  },
  {
    name: 'check:docs-example-fit',
    script: 'node scripts/check-docs-example-fit.mjs',
    pkg: 'root',
    trigger: 'storybook-gate',
    kind: 'spawn',
    spawnReason: 'it starts a Storybook and drives a real Chromium; see check:storybook.',
    reason: 'it needs `npm ci`, Playwright Chromium and a Storybook server, so it runs in the storybook-gate workflow, in the docs-examples parts.',
  },
  {
    name: 'test:redline-measure',
    script: 'REDLINE_REQUIRE_BROWSER=1 node --test scripts/lib/redline/measure.test.mjs',
    pkg: 'root',
    trigger: 'storybook-gate',
    kind: 'spawn',
    spawnReason: '`node --test` over a real Chromium page and the fixture story; the result is that run\'s exit code.',
    reason: 'it needs Playwright Chromium and a Storybook server, which only the storybook-gate container runs, so it runs there; test:scripts skips it.',
  },
  {
    name: 'test:rehearsals',
    script: 'REHEARSALS=always node --test scripts/eval-ds-usage.test.mjs scripts/lib/eval-behavior.test.mjs',
    pkg: 'root',
    trigger: 'storybook-gate',
    kind: 'spawn',
    spawnReason: '`node --test` over real Chromium pages; the result is that run\'s exit code.',
    reason: 'browser rehearsals of the eval: test:scripts runs them only when the eval changes; every batch runs them here.',
  },
  {
    name: 'test:design-system',
    script: 'npm --prefix design-system test --',
    pkg: 'root',
    trigger: 'pull_request',
    workflow: '.github/workflows/design-system-tests.yml',
    kind: 'spawn',
    spawnReason: '`vitest run` in design-system/, for the same reason as test:scripts.',
    reason: 'it needs the root `npm ci`, which this gate skips, so it is the `design-system` job of design-system-tests, run in parts.',
  },
  {
    name: 'test:changed-stories',
    script: 'node scripts/changed-stories.mjs',
    pkg: 'root',
    trigger: 'pull_request',
    workflow: '.github/workflows/design-system-tests.yml',
    kind: 'spawn',
    spawnReason: 'it drives a real Chromium over the stories beside the changed files; the result is that run\'s exit code.',
    reason: 'it needs `npm ci` and Playwright Chromium, so it is a job of design-system-tests. The batch runs every story.',
  },
  {
    name: 'check:fetch',
    script: 'node scripts/check-fetch.mjs',
    pkg: 'bot',
    trigger: 'deploy',
    module: 'agents/uno-bot/scripts/check-fetch.mjs',
    reason: 'it reads only agents/uno-bot/src/, so a root-only PR cannot break it, and `npm run deploy` gates it at its own boundary.',
  },
  {
    name: 'check:contract',
    script: 'node scripts/sync-blueprint-contract.mjs --check',
    pkg: 'bot',
    trigger: 'deploy',
    kind: 'spawn',
    spawnReason: 'a sync: `--check` withholds the write, and a missing sibling checkout is an exit code by design.',
    reason: 'it compares against a sibling plus-uno-blueprint checkout no runner has, and exits 1 without one, so composed it would stay red.',
  },
  {
    name: 'test:workerd',
    script: 'vitest run --config vitest.workerd.config.mts',
    pkg: 'bot',
    trigger: ['pull_request', 'deploy'],
    workflow: '.github/workflows/uno-bot-checks.yml',
    kind: 'spawn',
    spawnReason: "vitest in a pool that boots workerd; its failures are a Durable Object's, in vitest's own format.",
    reason: 'it boots workerd, so it runs as its own job in uno-bot-checks.yml and in the deploy chain; red means the two ThreadState adapters disagree.',
  },
];

/**
 * The workflow steps that run checks, as data.
 *
 * `scripts/generate-check-scripts.mjs` renders these into the marked regions of
 * the workflow that used to re-list checks by hand. A step is a step rather
 * than one row per check because a workflow may genuinely group them.
 *
 *   workflow  the file the region lives in.
 *   region    the marker pair it is rendered between. A workflow has more than
 *             one where hand-written YAML sits in the middle.
 *   name      the step's `name:`.
 *   note      the comment lines above the step, verbatim, each without its `#`.
 *   runs      the npm script names the step runs, in order.
 *   env       environment the step needs, if any.
 */
export const WORKFLOW_STEPS = [
  {
    workflow: ".github/workflows/storybook-gate.yml",
    region: "storybook-checks",
    name: "npm run test:storybook-watchdog",
    note: [
      "The stall watchdog check:storybook runs under, in a real Vitest run: a",
      "fixture file that hangs must end the run fast, naming itself. Seconds,",
      "and it needs this job's install, so it runs here, first.",
    ],
    runs: ["test:storybook-watchdog"],
  },
  {
    workflow: ".github/workflows/storybook-gate.yml",
    region: "storybook-checks",
    name: "npm run check:storybook",
    note: [
      "One command, one exit code. A `play` failure or a render error fails the",
      "job outright; an accessibility violation fails it only if the story did",
      "not already carry that rule in `scripts/baselines/a11y-baseline.json`.",
      "The total is the matrix's length, so adding a part cannot leave files out.",
    ],
    runs: ["check:storybook"],
    args: "--shard=${{ matrix.part }}/${{ strategy.job-total }} --report=dist/storybook-report.json",
  },
  {
    workflow: ".github/workflows/storybook-gate.yml",
    region: "docs-example-checks",
    name: "npm run check:docs-example-fit",
    note: [
      "Docs examples against their canvases: no lone Dialog off center or cut off,",
      "and no Do and Don't shadow ended in a straight line. Each page also passes",
      "axe's serious rules, light and dark. Starts its own Storybook.",
    ],
    runs: ["check:docs-example-fit"],
    args: "--shard=${{ matrix.part }}/${{ strategy.job-total }}",
  },
  {
    workflow: ".github/workflows/storybook-gate.yml",
    region: "docs-chrome-checks",
    name: "npm run check:docs-chrome",
    note: [
      "Docs pages, which the story suite does not reach: it tests stories, and a",
      "docs page is not one. #263 found four chrome defects there by eye because",
      "nothing else could. This starts its own Storybook, so it has its own job",
      "and runs beside the suite.",
    ],
    runs: ["check:docs-chrome"],
  },
  {
    workflow: ".github/workflows/storybook-gate.yml",
    region: "docs-chrome-checks",
    name: "npm run test:rehearsals",
    note: [
      "The eval's browser rehearsals. The local gate runs them only when a change",
      "touches the eval, and the harness job has no browser, so this is where a",
      "change elsewhere that breaks one is found. In this job so the merge rule",
      "already waits for it.",
    ],
    runs: ["test:rehearsals"],
  },
  {
    workflow: ".github/workflows/storybook-gate.yml",
    region: "docs-fit-links-checks",
    name: "npm run test:redline-measure",
    note: [
      "The redline check's measure step in a real Chromium: a tiny form must come",
      "back with every box, gap and control the judge reads, and the known-bad",
      "fixture story must report its two filled buttons. It starts its own",
      "Storybook; it runs first in this job, which already measures pages at four widths.",
    ],
    runs: ["test:redline-measure"],
  },
  {
    workflow: ".github/workflows/storybook-gate.yml",
    region: "docs-fit-links-checks",
    name: "npm run check:docs-hero-fit",
    note: [
      "Cover heroes against their cards: a hero's drawn box must not extend past",
      "the card that holds it, at four widths. Starts its own Storybook.",
    ],
    runs: ["check:docs-hero-fit"],
  },
  {
    workflow: ".github/workflows/storybook-gate.yml",
    region: "docs-fit-links-checks",
    name: "npm run check:storybook-links",
    note: [
      "Every link to a Storybook page against the built index of ids. A page move",
      "changes its id, and links written with the old one open nothing without",
      "turning any build red. This builds Storybook; it shares the hero-fit job so",
      "the three browser jobs take about as long as each other.",
    ],
    runs: ["check:storybook-links"],
  },
  {
    workflow: ".github/workflows/nightly.yml",
    region: "focus-checks",
    name: "npm run check:focus-kept",
    note: [
      "One question of every component, whether or not anyone wrote a test for it: when a",
      "button is pressed from the keyboard, is focus still on something? Known failures are",
      "in the baseline, which only shrinks.",
    ],
    runs: ["check:focus-kept"],
  },
];

/**
 * The name of the composite. Every `CHECKS` row reaches `pull_request` through
 * it, so the assertion below needs it as a datum rather than as prose.
 */
export const COMPOSITE = 'check:harness';

/** What the harness job passes `COMPOSITE`: leave out the rows with a `workflow`. */
export const CI_FLAG = '--ci';

/** The local run before a pull request: every row but the script tests, which CI runs on each push. */
export const QUICK_FLAG = '--quick';
export const QUICK_LEAVES_OUT = ['test:scripts'];

/**
 * The workflows that honor the `pull_request` trigger.
 *
 * These two are NOT generated, and the reason is in their own headers: their
 * steps are jobs with installs, working directories and forty lines of
 * measured argument around each `run:`, and a generator that owned them would
 * eat that reasoning — the same rule the marked regions of the other two
 * workflows are narrow for. What they get instead is an assertion in both
 * directions (`scripts/generate-check-scripts.mjs § pullRequestFindings`): a
 * run line naming something this registry does not hold fails, and a row
 * declaring `pull_request` that neither of them reaches — directly, through
 * `COMPOSITE`, or through `stepOf` — fails too. Before that, the trigger was
 * honored by hand: `test:workerd` had been a gated step for three months
 * while the registry said it ran nowhere at all (#587).
 */
export const PULL_REQUEST_WORKFLOWS = [
  '.github/workflows/check-harness.yml',
  '.github/workflows/design-system-tests.yml',
  '.github/workflows/uno-bot-checks.yml',
];

/**
 * The `deploy` script of agents/uno-bot, in order, as data — the seven `deploy`
 * rows plus the four steps that are not checks.
 *
 * WHY ASSERTED AND NOT GENERATED. The rows alone cannot write this chain: they
 * are a set and the chain is a sequence, and four of its segments are not
 * checks at all — the two writes that open it and the two that close it. Writing it would also mean this generator authoring the line
 * that INVOKES the deployment — `node scripts/deploy.mjs`, the command that
 * reaches a real Cloudflare account — and how the deployment is authorized is
 * not a thing a drift check should hold the pen on. So the order and the tail
 * are stated here, once, and everything else is derived: every `runs` entry
 * must be a row carrying trigger 'deploy', every row carrying trigger 'deploy'
 * must be a `runs` entry, and the rendered chain must equal the one the
 * manifest holds, verbatim.
 *
 *   step      the segment of the `&&` chain, exactly as the manifest spells it.
 *   runs      the registry row that segment runs. A gate.
 *   notAGate  why this segment is in the chain without being a check. The
 *             chain's non-gates, said once, so a new segment appearing here
 *             is a decision rather than a silence.
 */
export const DEPLOY_CHAIN = [
  {
    step: 'npm run generate:storybook-docs',
    notAGate:
      'it WRITES. Each component\'s Storybook docs id is baked from design-system/figma/' +
      'component-registry.json into src/generated/storybook-docs.ts before anything is ' +
      'typechecked or bundled, so the link `github_read` hands back is the registry on main ' +
      'at deploy (#1563); `check:storybook-docs` is the pull-request row that holds the committed map.',
  },
  {
    step: 'npm run generate:ds-facts',
    notAGate:
      'it WRITES. The design-system facts (scripts/lib/ds-facts.mjs: components, patterns, ' +
      'tokens and the names that are not here) are baked into src/generated/ds-facts.ts before ' +
      'anything is typechecked or bundled, so `github_read`\'s `lookup` and the weekly precedence ' +
      'check read the facts on main at deploy; `check:ds-facts` is the pull-request row that holds the committed module.',
  },
  { step: 'npm run typecheck', runs: 'typecheck' },
  { step: 'npm run check:fetch', runs: 'check:fetch' },
  { step: 'npm run check:contract', runs: 'check:contract' },
  { step: 'npm run check:secrets', runs: 'check:secrets' },
  { step: 'npm run test:bundle', runs: 'test:bundle' },
  { step: 'npm test', runs: 'test' },
  { step: 'npm run test:workerd', runs: 'test:workerd' },
  {
    step: 'npm run bundle:harness',
    notAGate:
      'it WRITES. The harness bundle the Worker serves is assembled here so the deployed ' +
      'artifact carries the tree that just passed the seven gates above; `check:harness-bundle` ' +
      'is the check that the committed bundle matches, and that one is a pull-request row.',
  },
  {
    step: 'node scripts/deploy.mjs',
    notAGate:
      'it is the deployment. Everything before it is what earns the right to run it, and its ' +
      'own configuration — the deployment name, the account, the secrets — is the Worker\'s, ' +
      'not this registry\'s.',
  },
];

const DOCS_SOURCE = [
  'design-system/src/**/*.mdx',
  'design-system/src/**/*.jsx',
  'design-system/src/**/*.js',
  'design-system/src/lib/tokens*.mjs',
];
const TOKEN_FILES = 'design-system/src/tokens/**/*.scss';
const TOKEN_PLAN = ['scripts/lib/tokens/*.mjs', '!scripts/lib/tokens/*.generated.mjs'];

/**
 * One record per generated file or family of files: what it is built from, what
 * builds it, and which check says it is stale.
 *
 * WHO READS IT.
 *   - `npm run regenerate`         refreshes the stale ones (`scripts/regenerate.mjs`).
 *   - `check:agent`                runs the generators whose `check` it covers.
 *   - `check:generated-files`      fails a generated file no record names, and a record that is no longer true.
 *   - `check:harness`              names the refresh command under a red check that guards one.
 *
 * RECORD SHAPE.
 *   name       what the files are, for the refresh report.
 *   generator  the script. `--check` on it compares and writes nothing.
 *   check      the registry row that fails when the files are stale.
 *   inputs     globs of the files it is built from. The generator's own code is
 *              left out; `check:generated-files` traces each generator and fails on
 *              a read or a write that is missing here.
 *   outputs    globs of the files it writes. `!` takes files back out.
 *   keeps      why the generator can leave one of its outputs unwritten. Without
 *              it, an output the generator never writes fails.
 *   manual     why the refresh skips it: it needs something a checkout does not have.
 *
 * ORDER IS RUN ORDER: a record goes after every record whose output it reads,
 * and `check:generated-files` fails one that does not.
 */
export const GENERATED = [
  {
    name: 'Figma variables snapshot',
    generator: 'scripts/snapshot-figma-variables.mjs',
    check: 'check:figma-snapshots',
    inputs: [],
    outputs: ['scripts/figma-variables-snapshot.json'],
    manual: 'it is read from the live Figma library: `npm run snapshot:figma-variables`.',
  },
  {
    name: 'Figma components snapshot',
    generator: 'scripts/snapshot-figma-components.mjs',
    check: 'check:figma-snapshots',
    inputs: [],
    outputs: ['scripts/figma-component-snapshot.json'],
    manual: 'it is read from the live Figma library: `npm run snapshot:figma-components`.',
  },
  {
    name: 'Font Awesome name lists',
    generator: 'scripts/generate-icon-lists.mjs',
    check: 'check:icon-lists',
    inputs: ['scripts/lib/icon-lists.mjs'],
    outputs: ['design-system/src/lib/icon-*.generated.js'],
    keeps: 'it writes only where the Font Awesome metadata is installed.',
  },
  {
    name: 'Wide icon list',
    generator: 'scripts/generate-icon-widths.mjs',
    check: 'check:icon-widths',
    inputs: ['.storybook/preview-head.html', 'scripts/lib/icon-lists.mjs', 'design-system/src/storybook-docs/lib/icon-font.mjs', 'design-system/src/lib/icon-*.generated.js'],
    outputs: ['design-system/src/styles/_icon-widths.generated.scss'],
  },
  {
    name: 'Storybook brand image',
    generator: 'scripts/generate-brand-image.js',
    check: 'check:brand-image',
    inputs: ['design-system/src/assets/storybook-brand.svg'],
    outputs: ['.storybook/brand-image.js'],
  },
  {
    name: 'Color tokens',
    generator: 'scripts/generate-color-tokens.mjs',
    check: 'check:color-tokens',
    inputs: ['scripts/lib/color/**'],
    outputs: ['design-system/src/tokens/color/*'],
  },
  {
    name: 'Token ladder, springs and their Figma payloads',
    generator: 'scripts/generate-design-tokens.mjs',
    check: 'check:design-tokens',
    inputs: [...TOKEN_PLAN, 'design-system/src/tokens/spring.js', 'design-system/src/lib/tokens*.mjs', 'design-system/package.json'],
    outputs: [
      'design-system/src/tokens/ladder/*',
      'design-system/figma/variables-payload.json',
      'design-system/figma/motion-payload.json',
      'architecture/token-tiers-name-map.md',
    ],
  },
  {
    name: 'Scale, frame and type tokens',
    generator: 'scripts/generate-all-tokens.js',
    check: 'check:token-generation',
    inputs: ['design-system/src/tokens/source/*.json', ...TOKEN_PLAN, 'design-system/src/lib/tokens*.mjs'],
    outputs: ['design-system/src/tokens/_scales.scss', 'design-system/src/tokens/_frame_layers.scss', 'design-system/src/tokens/_type.scss'],
  },
  {
    name: 'Sound spec',
    generator: 'scripts/generate-sound-spec.mjs',
    check: 'check:sound-spec',
    inputs: TOKEN_PLAN,
    outputs: ['design-system/src/sound/spec.generated.js'],
  },
  {
    name: 'Kit art',
    generator: 'scripts/export-kit-art.mjs',
    check: 'check:kit-art',
    inputs: ['design-system/src/storybook-docs/**/*.js', TOKEN_FILES, 'design-system/src/lib/tokens*.mjs', 'design-system/package.json'],
    outputs: ['design-system/src/assets/images/kit/*.svg'],
  },
  {
    name: 'Component barrel',
    generator: 'scripts/generate-component-barrel.mjs',
    check: 'check:component-barrel',
    inputs: ['design-system/src/components/**/*.jsx', 'design-system/src/components/**/*.js'],
    outputs: ['design-system/src/components/index.js'],
  },
  {
    name: 'Figma component registry',
    generator: 'scripts/generate-component-registry-from-storybook.js',
    check: 'check:component-registry',
    inputs: [...DOCS_SOURCE, 'design-system/figma/patterns.json'],
    outputs: ['design-system/figma/component-registry.json'],
  },
  {
    name: 'Figma links table',
    generator: 'scripts/generate-figma-links-spreadsheet.js',
    check: 'check:figma-links',
    inputs: ['design-system/src/**/*.mdx'],
    outputs: ['design-system/figma/component-figma-links.md'],
  },
  {
    name: 'Figma token registry',
    generator: 'scripts/generate-token-registry.mjs',
    check: 'check:token-registry',
    inputs: [
      'design-system/guidelines/figma/token-mapping.md',
      TOKEN_FILES,
      'design-system/src/tokens/color/figma-spec.json',
      'design-system/src/tokens/spring.js',
      ...TOKEN_PLAN,
      'design-system/src/lib/tokens*.mjs',
      'design-system/package.json',
      'scripts/figma-variables-snapshot.json',
    ],
    outputs: ['design-system/figma/token-registry.json'],
  },
  {
    name: 'Knowledge audit',
    generator: 'scripts/generate-knowledge-audit.js',
    check: 'check:knowledge-audit',
    inputs: ['design-system/figma/knowledge-audit.json'],
    outputs: ['design-system/figma/knowledge-audit.md'],
  },
  {
    name: 'Token lists for agents',
    generator: 'scripts/generate-cheat-sheet.js',
    check: 'check:agent',
    inputs: [
      TOKEN_FILES,
      'scripts/lib/color/**',
      'design-system/src/lib/tokens*.mjs',
      'design-system/agent-views/_inventions.json',
      'GLOSSARY.md',
      'docs/conventions/*.md',
    ],
    outputs: ['design-system/agent-views/tokens/tokens.md', 'design-system/agent-views/tokens.json'],
  },
  {
    name: 'Motion library',
    generator: 'scripts/generate-motion-library.mjs',
    check: 'check:agent',
    inputs: [...DOCS_SOURCE, ...TOKEN_PLAN],
    outputs: ['design-system/agent-views/motion/library.md', 'scripts/lib/tokens/motion-library-links.generated.mjs'],
  },
  {
    name: 'Component docs',
    generator: 'scripts/generate-component-docs.mjs',
    check: 'check:component-docs',
    inputs: [
      ...DOCS_SOURCE,
      'design-system/src/**/*.scss',
      'design-system/src/components/**/*.json',
      'design-system/src/assets/images/README.md',
      'design-system/agent-views/_aliases.json',
      'design-system/agent-views/_inventions.json',
      'design-system/agent-views/context-pages.json',
      'design-system/figma/component-registry.json',
      'docs/conventions/*.md',
      'storybook.taxonomy.json',
      'scripts/baselines/component-docs.json',
    ],
    outputs: [
      'design-system/src/components/**/*.md',
      'design-system/src/assets/**/index.md',
      'design-system/agent-views/components.json',
      'design-system/agent-views/_slots.json',
      'design-system/agent-views/containers/index.md',
    ],
  },
  {
    name: 'Component index for agents',
    generator: 'scripts/generate-knowledge-components.js',
    check: 'check:agent',
    inputs: [
      'design-system/src/*/index.js',
      'design-system/src/lib/tokens*.mjs',
      'design-system/agent-views/*.json',
      '!design-system/agent-views/ds-index.json',
      '!design-system/agent-views/reference-screens.json',
      'GLOSSARY.md',
      'docs/conventions/*.md',
    ],
    outputs: ['design-system/agent-views/components/index.md', 'design-system/agent-views/README.md'],
  },
  {
    name: 'Container, pattern and foundation pages for agents',
    generator: 'scripts/generate-docs-agent-files.mjs',
    check: 'check:agent',
    inputs: DOCS_SOURCE,
    outputs: [
      'design-system/agent-views/ai/*.md',
      'design-system/agent-views/containers/*.md',
      '!design-system/agent-views/containers/index.md',
      'design-system/agent-views/foundations/*.md',
      'design-system/agent-views/patterns/*.md',
      'design-system/agent-views/reference-screens.json',
    ],
  },
  {
    name: 'Design-system stylesheet',
    generator: 'scripts/generate-ds-stylesheet.mjs',
    check: 'check:ds-stylesheet',
    inputs: [
      'design-system/src/**/*.scss',
      'design-system/src/components/**/*.jsx',
      'design-system/agent-views/components.json',
      'design-system/agent-views/components/index.md',
    ],
    outputs: ['design-system/stylesheet/*'],
  },
  {
    name: 'Flow parts',
    generator: 'scripts/generate-flow-parts.mjs',
    check: 'check:flow-parts',
    inputs: [...DOCS_SOURCE, 'design-system/agent-views/components.json'],
    outputs: ['design-system/src/flows/flow-parts.json', 'design-system/src/flows/flow-part-props.json'],
  },
  {
    name: 'Flow pages for agents',
    generator: 'scripts/generate-flow-views.mjs',
    check: 'check:flow-views',
    inputs: [
      ...DOCS_SOURCE,
      'design-system/src/flows/flow-parts.json',
      'design-system/agent-views/*.json',
      '!design-system/agent-views/ds-index.json',
      'docs/conventions/*.md',
    ],
    outputs: ['design-system/agent-views/flows/**'],
  },
  {
    name: 'Table of PLUS twins of ui-sdk components',
    generator: 'scripts/generate-plus-twins.mjs',
    check: 'check:agent',
    inputs: [
      'design-system/src/*/index.js',
      'design-system/src/components/**/*.jsx',
      'design-system/src/components/**/*.js',
      'design-system/src/lib/**/*.jsx',
      'design-system/src/lib/**/*.js',
    ],
    outputs: ['docs/engineering/ui-sdk.md'],
  },
  {
    name: 'Lookup index (ds_find, ds_get)',
    generator: 'scripts/generate-ds-index.mjs',
    check: 'check:ds-index',
    inputs: [
      ...DOCS_SOURCE,
      'design-system/src/components/**/*.md',
      'design-system/src/flows/flow-parts.json',
      'design-system/agent-views/**',
      '!design-system/agent-views/ds-index.json',
      'design-system/figma/component-registry.json',
      'design-system/guidelines/**/*.md',
      'docs/conventions/*.md',
      'docs/engineering/*.md',
    ],
    outputs: ['design-system/agent-views/ds-index.json'],
  },
  {
    name: 'Claude Code and Cursor skill stubs',
    generator: 'scripts/generate-uno-skill-surfaces.mjs',
    check: 'check:skill-surfaces',
    inputs: ['skills/*/SKILL.md', 'docs/engineering/ui-sdk.md', 'docs/engineering/ui-sdk-parts.md'],
    outputs: ['.claude/skills/*/SKILL.md', '.claude/skills/ui-sdk/package'],
  },
  {
    name: 'uno-bot Storybook links',
    generator: 'agents/uno-bot/scripts/generate-storybook-docs.mjs',
    check: 'check:storybook-docs',
    inputs: ['design-system/figma/component-registry.json'],
    outputs: ['agents/uno-bot/src/generated/storybook-docs.ts'],
  },
  {
    name: 'uno-bot design-system facts',
    generator: 'agents/uno-bot/scripts/generate-ds-facts.mjs',
    check: 'check:ds-facts',
    inputs: [
      'design-system/src/*/index.js',
      'design-system/agent-views/*.json',
      '!design-system/agent-views/ds-index.json',
      'docs/conventions/*.md',
    ],
    outputs: ['agents/uno-bot/src/generated/ds-facts.ts'],
  },
  {
    name: 'uno-bot harness bundle',
    generator: 'agents/uno-bot/scripts/bundle-harness.mjs',
    check: 'check:harness-bundle',
    inputs: [
      'AGENTS.md',
      'GLOSSARY.md',
      'skills/**/*.md',
      'docs/connectors/**/*.md',
      'docs/conventions/*.md',
      'docs/engineering/*.md',
      'agents/uno-bot/AGENT.md',
      'agents/uno-bot/skills/**/*.md',
      'agents/uno-bot/scheduled-actions/**/*.md',
      'agents/uno-bot/wrangler.toml',
    ],
    outputs: ['agents/uno-bot/harness-bundle.md', 'agents/uno-bot/src/generated/harness.ts', 'agents/uno-bot/src/generated/references.ts'],
  },
  {
    name: 'Root index',
    generator: 'scripts/generate-index.mjs',
    check: 'check:index',
    inputs: ['*.md', 'agents/**/*.md', 'design-system/guidelines/**/*.md', 'docs/**/*.md', 'skills/**/*.md'],
    outputs: ['INDEX.md'],
  },
  {
    name: 'Check scripts and Storybook gate steps',
    generator: 'scripts/generate-check-scripts.mjs',
    check: 'check:check-registry',
    inputs: ['scripts/checks.registry.mjs', 'scripts/baselines/*.json', '.github/workflows/*.yml', 'agents/uno-bot/package.json', 'design-system/src/lib/tokens*.mjs'],
    outputs: ['package.json', '.github/workflows/storybook-gate.yml', '.github/workflows/nightly.yml'],
    keeps: 'it owns marked blocks inside files people edit, and writes a file only when its block differs.',
  },
  {
    name: 'Social preview card',
    generator: 'scripts/generate-social-card.mjs',
    check: null,
    inputs: ['design-system/src/assets/Logo/*', TOKEN_FILES],
    outputs: ['design-system/src/assets/social-card.png'],
    manual: 'it is a browser screenshot, whose pixels differ by machine: `npm run generate:social-card` after the logo or its tokens change.',
  },
  {
    name: 'uno-bot blueprint contract',
    generator: 'agents/uno-bot/scripts/sync-blueprint-contract.mjs',
    check: 'check:contract',
    inputs: [],
    outputs: ['agents/uno-bot/src/generated/blueprint-contract.ts'],
    manual: 'its source is the plus-uno-blueprint repo, which a checkout does not hold.',
  },
];

/** Every row, composed or not. */
export const ALL = [...CHECKS, ...EXCLUDED];

// A name stated twice is two rows that will disagree. Fail at import rather
// than let the last one win somewhere downstream.
{
  const seen = new Set();
  for (const row of ALL) {
    if (seen.has(row.name)) throw new Error(`checks.registry: '${row.name}' is registered twice`);
    seen.add(row.name);
  }
}

/** The longest a row's prose field may run: one sentence a CI log prints on one line. */
export const PROSE_CAP = 160;

/** What is wrong with a row's `guards`, `reason` and `spawnReason`: each is one line of at most `PROSE_CAP` characters. */
export const proseFaults = (row) =>
  ['guards', 'reason', 'spawnReason']
    .filter((field) => typeof row[field] === 'string')
    .filter((field) => row[field].includes('\n') || row[field].length > PROSE_CAP)
    .map((field) => `${row.name} ${field} is ${row[field].length} characters; write one line of at most ${PROSE_CAP}`);

/** A row's triggers, always as an array. */
export const triggersOf = (row) => (Array.isArray(row.trigger) ? row.trigger : [row.trigger]);

/** @returns {object | undefined} */
export const byName = (name) => ALL.find((row) => row.name === name);

/** Every name the registry has an opinion about — what completeness is measured against. */
export const declaredNames = () => new Set(ALL.map((row) => row.name));

/**
 * The rows the generated `check:*` block of the root package.json is written
 * from: root-owned and `check:`-prefixed, composed rows first. `test:scripts`,
 * `typecheck`, `test` and `test:bundle` are registered checks but not `check:*`
 * names, so they stay hand-written where they are — the generated block owns
 * exactly the prefix the completeness assertion scans for.
 */
export const rootCheckRows = () =>
  ALL.filter((row) => row.pkg === 'root' && row.name.startsWith('check:'));

/** The steps of one marked region, in order. */
export const stepsIn = (workflow, region) =>
  WORKFLOW_STEPS.filter((step) => step.workflow === workflow && step.region === region);

/** Each workflow file the registry renders into, with its regions in file order. */
export const workflowRegions = () => {
  const out = new Map();
  for (const step of WORKFLOW_STEPS) {
    if (!out.has(step.workflow)) out.set(step.workflow, []);
    const regions = out.get(step.workflow);
    if (!regions.includes(step.region)) regions.push(step.region);
  }
  return out;
};

/** Every npm script name the workflow steps run. */
export const namesInWorkflows = () => new Set(WORKFLOW_STEPS.flatMap((step) => step.runs));
