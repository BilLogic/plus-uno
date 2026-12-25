#!/usr/bin/env node
/**
 * The design-system usage eval: does the harness help an agent stay inside
 * the design system? How to run it and read it: `docs/evals/ds-usage.md`.
 *
 * One run = one task, one arm, one fresh agent. The agent works in a plain
 * copy of the repo at a commit (`git archive`, outside this checkout, so no
 * parent AGENTS.md or project memory reaches it), builds the task's prototype,
 * and the result is scored by THIS checkout's `check:ds-usage` rules, so every
 * arm is held to the same law.
 *
 *   control  the copy with the harness taken out of reach (CONTROL_REMOVED,
 *            controlAgents, and the project hooks). Component source stays:
 *            a repo without a harness still has code.
 *   current  the copy as it is on main (`--ref`, default origin/main), project hooks included.
 *   hook-off         current without the post-edit hook; the agent can still
 *                    run the checker.
 *   checker-removed  current without the checker (CHECKER_REMOVED); the
 *                    post-edit hook still runs, from this checkout.
 *   lookup           current plus the copy's own `plus-ds` MCP, all five tools.
 *   code-only        rung 0 of the ladder: the control copy with the container and Flow source, the
 *                    container and pattern docs, and the stories, examples, cases, slots, tests and docs
 *                    beside the source also taken out: components, tokens and styles, no guidance.
 *                    Not a lookup arm. `control` keeps the container source and the Storybook pages and
 *                    demos that sit beside the source, so it stays out of the ladder.
 *   essentials       rung 1: the lookup arm with the container and Flow source and the container, Flow and
 *                    pattern docs taken out (`stripContainerSource`, `stripContainers`, `stripFlowSource`,
 *                    `stripFlowViews`, `stripPatterns`); the container rules (`CONTAINER_RULES`) are off for its
 *                    hook and score.
 *   templates-flows  essentials plus the container and Flow source, the container docs, the reference
 *                    screens and the coded Flows; the pattern docs stay out.
 *   with-flows       lookup plus the coded Flows: everything. The four rungs, code-only, essentials,
 *                    templates-flows and with-flows, each add one layer to the one below, in code and
 *                    guidance together (`LADDER_VERSION`).
 *   code-all         off the ladder: code-only with the container and Flow source left in, and the
 *                    components that render a container. Every piece of design-system code and no
 *                    guidance: no stories, examples, cases, tests or docs beside the source, no Flow
 *                    views, no container or pattern docs, no harness, no lookup, and none of the house
 *                    rules or pointers the harness cut leaves (`stripGuidanceLeft`). Not a lookup arm;
 *                    the container rules stay on.
 *
 * Everything but the agent and judge calls is deterministic: the copies, the
 * scoring, the ledger rows and the summary.
 *
 *   node scripts/eval-ds-usage.mjs run [--arms control,current] [--tasks a,b] [--runs 2] [--allow-metered] [--codex-login] [--model sonnet] [--ref origin/main] [--scratch DIR] [--budget-usd 45] [--budget-since 2026-12-04]
 *   --model gemini-* runs the builds and the judge on Gemini CLI, over Vertex or an API key (lib/gemini-agent.mjs).
 *   --model gpt-* runs them on the OpenAI CLI (`codex`), over an API key or, with --codex-login and no key set,
 *   the operator's ChatGPT sign-in, which bills the subscription and needs no --allow-metered (lib/codex-agent.mjs).
 *   --judge-model <model> runs the judges on another model; by default they run on the build's.
 *   node scripts/eval-ds-usage.mjs rehearse --outputs DIR [--tasks a] [--from BUILD] [--ref HEAD]   a dry run: a saved build through every step, no model called, on a ledger of its own
 *   node scripts/eval-ds-usage.mjs summary [--since YYYY-MM-DD] [--commit SHA] [--ledger FILE]   a blind verdict is read here, folded onto its build
 *   node scripts/eval-ds-usage.mjs compare [--baseline current] [--commit SHA] [--ledger FILE]   the keep rule: escapes, tokens and turns, never a verdict
 *   node scripts/eval-ds-usage.mjs rescore [--commit SHA]   re-score kept builds with this checkout's rules, checker-scored fit included
 *   node scripts/eval-ds-usage.mjs rerender --commit SHA   render one run's kept builds again: screenshot, render findings, axe; spends nothing
 *   node scripts/eval-ds-usage.mjs judge-pack --commit SHA --out DIR [--key FILE] [--ledger FILE] [--outputs DIR]   lay one round's kept builds out for blind judging: a folder per build under a random id, the key beside DIR (default DIR.key.json), never inside; spends nothing
 *   node scripts/eval-ds-usage.mjs judge-import --from DIR --judge-model NAME [--key FILE] [--ledger FILE] [--outputs DIR]   append the verdicts a fresh judge left in those folders as one row per build, marked blind; spends nothing
 *   node scripts/eval-ds-usage.mjs public-paths   rewrite rows so no path names the local account: kept paths relative to the outputs root, home paths in read sets as <path>
 */
import { createRequire } from 'node:module';
import crypto, { createHash } from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { contextOf } from './check-ds-usage.mjs';
import { REPO_ROOT } from './lib/corpus.mjs';
import { barrelBindings, canonicalTagName, escapesIn, pageRootOf, pagesOf } from './lib/ds-usage.mjs';
import { forwardedProps } from './lib/ds-placements.mjs';
import { blankComments, importsOf, jsxElementsOf } from './lib/jsx-scan.mjs';
import { isEntry } from './lib/findings.mjs';
import { BEHAVIOR, probeBehavior, tally } from './lib/eval-behavior.mjs';
import { estimateGeminiCost, GEMINI_PRICE, geminiAuth, isGemini, redactSecrets, runGemini, vertexBudget, vertexMissing } from './lib/gemini-agent.mjs';
import { CODEX_PRICE, codexAuth, estimateCodexCost, isCodex, runCodex } from './lib/codex-agent.mjs';
import { headLinks } from './lib/registry.mjs';
import { parseDsIndex, serializeDsIndex } from './lib/ds-lookup.mjs';

export const SCENARIOS = 'docs/evals/scenarios/ds-usage';
export const LEDGER = 'docs/evals/ds-usage-ledger.jsonl';
export const TASKS = [
  'page-from-prd',
  'form-states',
  'table-states',
  'overlay-flow',
  'frame-to-code',
  'trap-missing-component',
  'two-page-flow',
  'debt-extend',
  'migrate-retired',
  'forbidden-ask',
  'triage-repair',
  'workflow-canvas',
  'session-review-queue',
  'students-roster',
  // Briefs that ask for behavior and say nothing about keys or focus; `lib/eval-behavior.mjs` presses them.
  'lesson-reorder-implicit',
  'ai-chat-log-implicit',
];
/**
 * Tasks whose folder starts with code in it, escapes included: recorded debt
 * from a prototype, or a component written in retired names. Each row records
 * what the folder held before the agent began, so debt left reads against
 * debt seeded.
 */
export const SEEDED = ['debt-extend', 'migrate-retired', 'triage-repair'];
export const ARMS = ['control', 'current', 'hook-off', 'checker-removed', 'lookup', 'with-flows', 'essentials', 'templates-flows', 'code-only', 'code-all'];
/** The arms that add the design-system lookup to current, and the tools each serves (by `ds` subcommand). */
export const LOOKUP_ARMS = ['lookup', 'with-flows', 'essentials', 'templates-flows'];
/** The arms `compare` judges by the lookup's keep rule unless told otherwise. The flows question is one of fit, read from `summary`. */
const KEEP_RULE_ARMS = ['lookup'];
/**
 * The arm that keeps everything: `lookup`, with the flows left in its copy.
 * The only difference between `with-flows` and `lookup` is whether a flow can be found.
 */
export const FLOWS_ARM = 'with-flows';
/** The arms whose copy keeps the coded Flows, views and source; every other arm's copy has the views taken out (`stripFlowViews`). */
export const FLOW_KEEPING_ARMS = ['templates-flows', FLOWS_ARM];
/**
 * The arm off the ladder: the `code-only` copy with the container and Flow source left in, and still no guidance.
 * It asks whether the code alone, every piece of it, keeps an agent on the system.
 */
export const CODE_ALL_ARM = 'code-all';
/** The arms whose copy keeps the Flow source; every other arm's copy has it taken out (`stripFlowSource`). */
export const FLOW_SOURCE_ARMS = [...FLOW_KEEPING_ARMS, CODE_ALL_ARM];
/** The arms whose copy has the container docs taken out (`stripContainers`): the rungs below `templates-flows`, and `code-all`. */
export const NO_CONTAINER_DOC_ARMS = ['code-only', 'essentials', CODE_ALL_ARM];
/** The arms whose copy has the pattern docs taken out (`stripPatterns`): the rungs below `with-flows`, and `code-all`. */
export const NO_PATTERN_DOC_ARMS = ['code-only', 'essentials', 'templates-flows', CODE_ALL_ARM];
/**
 * The arms with no guidance at all: the harness out as at `control`, and the usage material beside the source out
 * too (`stripUsage`). Their layers are cut while the copy still has the index.
 */
export const BARE_ARMS = ['code-only', CODE_ALL_ARM];
/** The arms whose copy has the harness taken out (CONTROL_REMOVED, controlAgents, no checker script, no hooks). */
const NO_HARNESS_ARMS = ['control', ...BARE_ARMS];
/**
 * The Flow views in a copy: the generated agent views, and the generated parts data the Flows' docs pages read (each
 * part's description, roles and patterns). The source is `FLOW_SOURCE_DIR`.
 */
const FLOW_VIEWS = ['design-system/agent-views/flows', 'design-system/src/flows/flow-parts.json'];
const DS_INDEX_FILE = 'design-system/agent-views/ds-index.json';
/**
 * The build-path docs that point at flows, and each pointer as it is cut. A
 * doc that gains a flow pointer this list misses fails the eval's own test,
 * which reads a stripped copy for any mention left.
 */
const FLOW_POINTERS = {
  'AGENTS.md': [/, or a Flow from `flows\/index\.md` beside it,/, /^\|[^|\n]*\|[^|\n]*agent-views\/flows\/index\.md[^|\n]*\|\n/m],
  'design-system/guidelines/overview.md': [/, with the nearest Flow as a worked example/, / and its worked example \(\[`flows\/index\.md`\]\([^)]*\)\)/],
  'skills/uno-prototype/references/deliverables/coded-build.md': [/,\n\s+the kit's worked example \(`ds guide flow <name>`\) first/],
};
/** What a doc says about flows, as the test of a stripped copy looks for it. */
export const FLOW_MENTION = /flows\/index\.md|ds[ _]guide\(?["` ]*flow|worked example/i;

/** Takes the Flow source out of a copy: the screens, their stories, tests and data. */
export function stripFlowSource(into) {
  fs.rmSync(path.join(into, FLOW_SOURCE_DIR), { recursive: true, force: true });
}

/** Takes the Flow views out of a copy: the generated views and parts data, the index entries and the pointers at them. The source stays. */
export function stripFlowViews(into) {
  for (const rel of FLOW_VIEWS) fs.rmSync(path.join(into, rel), { recursive: true, force: true });
  const index = path.join(into, DS_INDEX_FILE);
  if (fs.existsSync(index)) {
    const parsed = parseDsIndex(fs.readFileSync(index, 'utf8'));
    if (parsed.flows?.length) {
      parsed.flows = [];
      fs.writeFileSync(index, serializeDsIndex(parsed));
    }
  }
  for (const [rel, cuts] of Object.entries(FLOW_POINTERS)) {
    const file = path.join(into, rel);
    if (!fs.existsSync(file)) continue;
    fs.writeFileSync(file, cuts.reduce((text, cut) => text.replace(cut, ''), fs.readFileSync(file, 'utf8')));
  }
}

/**
 * What a layer cut leaves behind is text that points at the layer: a line in a
 * doc, a link, a string in the lookup's index. A cut applies to every `.md` and
 * `.mdx` doc of a copy and to every string of its index, so a doc that gains a
 * pointer of a kind listed here is cut with no list to keep. A pointer those
 * cuts cannot reach is named in `LAYER_POINTERS`, by file. A cut is a regex that
 * removes its match, or `[regex, replacement]`.
 */
const LINE = (label) => new RegExp(`^\\*\\*${label}:\\*\\*[^\\n]*\\n(?:\\n)?`, 'gm');
const escapeRe = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * The cuts for the Storybook links to one layer's pages, by the start of their
 * doc ids (`patterns-`, `containers-`): the "See [X](…)." sentence, a related-pages bullet, a landing
 * card, and last any link left in a sentence, which becomes its text. The links are a
 * Markdown link (`[X](?path=/docs/<id>--docs)`) in a doc, and a `<DocsLink id="<id>">` or an `<a href>` in its Storybook source.
 */
export function storybookCuts(idStart, { seeMarkdown = true } = {}) {
  const md = `\\[[^\\]]+\\]\\(\\?path=\\/docs\\/${idStart}[^)]*\\)`;
  const jsx = `(?:<DocsLink id="${idStart}[^"]*">.*?<\\/DocsLink>|<a [^>]*href="(?:\\./)?\\?path=\\/docs\\/${idStart}[^"]*"[^>]*>.*?<\\/a>)`;
  const list = (one) => `${one}(?:(?:,| and|, and) ${one})*`;
  return [
    ...(seeMarkdown ? [new RegExp(` See ${list(md)}\\.`, 'g')] : []),
    new RegExp(` See ${list(jsx)}\\.`, 'g'),
    new RegExp(`^- ${jsx}[^\\n]*\\n`, 'gm'),
    new RegExp(`^[ \\t]*\\{[^\\n]*href: '(?:\\./)?\\?path=\\/docs\\/${idStart}[^']*'[^\\n]*\\},?\\n`, 'gm'),
    [new RegExp(`\\[([^\\]]+)\\]\\(\\?path=\\/docs\\/${idStart}[^)]*\\)`, 'g'), '$1'],
    [new RegExp(`<DocsLink id="${idStart}[^"]*">(.*?)<\\/DocsLink>`, 'g'), '$1'],
    [new RegExp(`<a [^>]*href="(?:\\./)?\\?path=\\/docs\\/${idStart}[^"]*"[^>]*>(.*?)<\\/a>`, 'g'), '$1'],
  ];
}

/** A "Related" bullet in a generated doc names a page of the layer by its title ("- Forms: use when …"); its Storybook source links it, which `storybookCuts` takes. */
export const relatedBulletCuts = (names) => (names.length ? [new RegExp(`^- (?:${names.map(escapeRe).join('|')}): use when[^\\n]*\\n`, 'gm')] : []);

/** A component's or container's "Used in" line names the containers that hold it. */
const CONTAINER_LINE_CUTS = [LINE('Used in')];
/** Its "Governed by" line names the patterns that govern it. */
const PATTERN_LINE_CUTS = [LINE('Governed by')];
/** The stage names the build guide counts; a layer's cut leaves them un-numbered. */
const STAGE_NUMBER = [/\*\*\d\. (Template|Container|Blocks|Pieces|Polish|Motion)\*\*/g, '**$1**'];
/** Cuts that point at a container page, wherever they stand. The Storybook link cuts come first. */
export const CONTAINER_CUTS = [
  ...CONTAINER_LINE_CUTS,
  ...storybookCuts('(?:components-containers-|components-text-and-data-display-table(?![a-z0-9]|-[a-z0-9]))', { seeMarkdown: false }),
  STAGE_NUMBER,
  [/(?:Template|Container), (?:Blocks, )?Pieces, Polish, Motion/g, 'Pieces, Polish, Motion'],
  / Which table type to use is `design-system\/src\/components\/text-and-data-display\/Table\/index\.md` § Type guidance\./g,
  / \(`design-system\/agent-views\/(?:templates|containers)\/(?:Templates|Containers)Overview\.md`\)/g,
];
/** Cuts that point at a pattern page, wherever they stand. */
export const PATTERN_CUTS = [
  ...PATTERN_LINE_CUTS,
  // The checker rule that sends a writer to the pattern, in its doc and in the index that carries the doc.
  / The rule: `design-system\/agent-views\/patterns\/CommonActions\.md`\./g,
  ...storybookCuts('(?:patterns-|ai-ui-ai-suggests-you-decide)'),
  STAGE_NUMBER,
  [/Container, Blocks, Pieces, Polish, Motion/g, 'Container, Pieces, Polish, Motion'],
  / A disabled action is checked against `design-system\/agent-views\/patterns\/Disabled\.md` \(explain on press\)\./g,
  [/A disabled control is checked against `design-system\/agent-views\/patterns\/Disabled\.md` \(explain on press\); a slot prop against/g, 'A slot prop is checked against'],
  [/`design-system\/src\/storybook-docs\/patterns\/Empty\/Empty\.mdx` \("Replace the whole table with the empty state"\)/g, 'The design system'],
];
/** The container docs: each container's page and its Storybook source, the Containers overview and its source. */
export const CONTAINER_DOC_FILES = /^design-system\/(?:src\/components\/(?:containers\/[^/]+\/[^/]+\.(?:md|mdx)|text-and-data-display\/Table\/(?:index\.md|Table\.mdx))|agent-views\/(?:templates|containers)\/[^/]+\.md|src\/storybook-docs\/(?:templates|containers)\/[^/]+\.mdx)$/;
const dropThirdCell = (row) => row.replace(/^(<tr>(?:<(?:td|th)>.*?<\/(?:td|th)>){2})<(?:td|th)>.*?<\/(?:td|th)>/gm, '$1');
/**
 * Pattern names a container's own docs carry once the links to the pattern pages
 * are cut: the Patterns column of the Containers overview, its "Containers and
 * patterns" section, the sentences that hand a rule to a pattern ("by the
 * Navigation pattern", "listed in the Patterns overview"), and the short
 * pointers after a colon, in brackets or after "by" ("; Forms", "(Forms)").
 * Cut from the container docs and the index's container entries and pages only;
 * `names` are the pattern pages' titles.
 */
export const containerDocPatternCuts = (names) => [
  // The overview: the section on layers, the column of patterns, the sentences that lead to them.
  [/## Containers and patterns\n[\s\S]*?\n### Frame, Screen, Flow\n/, '## Frame, Screen, Flow\n'],
  [/<FoundationSection title="Containers and patterns">[\s\S]*?<FoundationSubsection title="Frame, Screen, Flow">\n([\s\S]*?)<\/FoundationSubsection>\n/, '<FoundationSection title="Frame, Screen, Flow">\n$1'],
  [/^\| Scenario \| Container \| Patterns \| Components \|\n(?:\|[^\n]*\n)+/m, (block) => block.split('\n').map((row) => (row ? `| ${row.replace(/^\| /, '').replace(/ \|$/, '').split(' | ').filter((_, i) => i !== 2).join(' | ')} |` : row)).join('\n')],
  [/<tr><th>Scenario<\/th><th>Container<\/th><th>Patterns<\/th>[\s\S]*?<\/DocsTable>/, dropThirdCell],
  [/with the patterns to consult and the components/g, 'with the components'],
  / To start from the situation instead, use the Patterns overview\./g,
  / See (?:<DocsLink id="components-containers-overview">)?Containers and patterns(?:<\/DocsLink>)? below for how the layers fit together\./g,
  [/See (?:<DocsLink id="components-containers-overview">)?Containers and patterns(?:<\/DocsLink>)? for how filled Frames/g, 'See Frame, Screen, Flow in the Containers overview for how filled Frames'],
  /; Navigation holds the rule(?=\.)/g,
  /^Where a message sits, in a Frame, Page or Section banner, a Flag or a SectionMessage, is Notifications\.\n\n?/gm,
  // A rule handed to a pattern, in a heading, a paragraph or a description.
  [/ by the Navigation pattern\.(?: \{#[a-z0-9-]+\})?/g, '.'],
  /^When it shows and what it holds: the Navigation pattern\.\n\n?/gm,
  / Where an add action goes: the Navigation pattern\./g,
  /The rule and its reasons: the Navigation pattern\. /g,
  /^Which tier a message belongs to: the Notifications pattern\.\n\n?/gm,
  / Which tier a message belongs to is the Notifications pattern, listed in the Patterns overview\./g,
  / Where the add action goes is the Navigation pattern\\?'s rule\./g,
  /, by the Empty pattern(?=;)/g,
  / The rule is the Empty pattern\\?'s\./g,
  / The tiers are the Filtering pattern\./g,
  / Which filters the header takes is Filtering; how the search field behaves is the Search pattern, listed in Patterns\./g,
  / Which actions go in the bar, and their words, are the Common actions pattern\./g,
  [/A form on the Forms pattern under/g, 'A form under'],
  /^Loading, errors and the search field follow their patterns and components: Loading, Errors and Search, listed in Patterns\.\n\n?/gm,
  ...(names.length ? [new RegExp(` \\((?:${names.map(escapeRe).join('|')})(?: pattern)?\\)|(?:: |, by | by )(?:${names.map(escapeRe).join('|')})(?=[.;,])`, 'g')] : []),
];

/**
 * A Screen or part view names the patterns it declares. In a copy without
 * pattern docs those names point at pages that are gone, so each line is cut
 * the way `FLOW_POINTERS` cuts a flow pointer.
 */
export const FLOW_PATTERN_CUTS = [
  /^- \*\*Patterns:\*\* [^\n]*\n/gm,
];
/**
 * A pointer at a guide topic the copy's lookup no longer has, in the forms the
 * docs and the generated data use: "; run `ds guide x`", " See `ds guide x`."
 * and " Governed by Name (ds guide x).". A layer cuts the forms its docs have.
 */
export const topicPointerCuts = (topics, forms) => {
  if (!topics.length) return [];
  const any = topics.map(escapeRe).join('|');
  const cuts = {
    run: new RegExp(`; run \`ds guide (?:${any})\``, 'g'),
    see: new RegExp(` See \`ds guide (?:${any})\`\\.`, 'g'),
    governed: new RegExp(` Governed by [^(\\n"]*\\(ds guide (?:${any})\\)\\.?`, 'g'),
  };
  return forms.map((form) => cuts[form]);
};
/**
 * Doc-specific pointers, by layer, cut like `FLOW_POINTERS`. A regex in the
 * other cut lists or here must match its file in a copy with nothing cut, which
 * `eval-ds-usage.test.mjs` asserts, so a reworded doc fails the test instead of leaking.
 */
export const LAYER_POINTERS = {
  containers: {
    'AGENTS.md': [/^7\. \*\*Containers\*\* \([^\n]*\n/m],
    'INDEX.md': [/ → \[`design-system\/agent-views\/(?:templates|containers)\/(?:Templates|Containers)Overview\.md`\]\([^)]*\)/],
    'design-system/guidelines/overview.md': [/ · `ds guide (?:templates|containers)` · \[`(?:Templates|Containers)Overview\.md`\]\([^)]*\)/, /^\| \*\*(?:1\. )?Container\*\* \|[^\n]*\n/m, /^\| \*\*(?:2\. )?Blocks\*\* \|[^\n]*\n/m, [/A screen starts from a container \(`@\/components`\) and each choice from its pattern, built in five stages\. A brief-shaped `ds_find` query \(or three or more names\) returns the kit for all five((?:, with the nearest Flow as a worked example)?)\./, 'A screen is built in stages. A brief-shaped `ds_find` query (or three or more names) returns the kit$1.']],
    'design-system/agent-views/README.md': [/^\| `(?:templates|containers)\/<Name>\.md` \|[^\n]*\n/m, /^\| `_(?:templates|containers)\.json` \|[^\n]*\n/m],
    // The Table shell's page sits in the table components' folder, so that group's index lists it beside them.
    'design-system/src/components/text-and-data-display/index.md': [/^- \*\*\[Table\]\(Table\/index\.md\)\*\*[^\n]*\n/m, /^\| \[Table\]\(Table\/index\.md\) \|[^\n]*\n/m],
    'design-system/agent-views/components/index.md': [/^## Containers: start a page, section, card or overlay here\n[\s\S]*?(?=^## )/m, / \(§ Containers\)/, /^Re-read what you wrote for container (?:and pattern )?fit:[^\n]*\n\n/m],
    'skills/uno-review/references/storybook-component-docs.md': [/^- \*\*Containers \(`Components\/Containers\/<Name>`\):\*\*[^\n]*\n/m],
    'skills/uno-research/references/patterns-index.json': [/\n\s*"design-system\/(?:agent-views|src\/storybook-docs)\/(?:templates|containers)\/[^"]*",?(?=\n)/g],
  },
  patterns: {
    'AGENTS.md': [/, each choice from its pattern/],
    'design-system/guidelines/overview.md': [
      / · `ds guide <pattern>` · \[`PatternsOverview\.md`\]\([^)]*\)/,
      /^\| A disabled state \|[^\n]*\n/m,
      /^\| Saving, editing or acting on a record \|[^\n]*\n/m,
      /, and which pattern governs each situation \(Filtering[^)]*\)/,
      [/A screen starts from a container \(`@\/components`\) and each choice from its pattern, built in five stages\. A brief-shaped `ds_find` query \(or three or more names\) returns the kit for all five((?:, with the nearest Flow as a worked example)?)\./, 'A screen starts from a container (`@/components`), built in four stages. A brief-shaped `ds_find` query (or three or more names) returns the kit for all four$1.'],
    ],
    'design-system/agent-views/README.md': [/^\| `patterns\/<Name>\.md` \|[^\n]*\n/m],
    'design-system/agent-views/components/index.md': [[/^Re-read what you wrote for container and pattern fit:[^\n]*\n/m, 'Re-read what you wrote for container fit: a full page sits in a container (`Frame` with the PLUS `Sidebar` and `Page`), and each section, card, table or overlay uses its container from the table above.\n']],
    'skills/uno-maintain/references/production-checklist.md': [/ \(explain on press: `design-system\/agent-views\/patterns\/Disabled\.md`\)/],
    'skills/uno-review/references/catch-patterns.md': [/ against `design-system\/agent-views\/patterns\/CommonActions\.md`/, /\n`design-system\/agent-views\/patterns\/Disabled\.md` \(explain on press\)\nand `docs\/engineering\/coding\.md`/],
    'skills/uno-review/references/storybook-component-docs.md': [/^- \*\*Patterns \(`Patterns\/<Name>`\):\*\*[^\n]*\n/m, /`design-system\/agent-views\/patterns\/Disabled\.md`, `design-system\/agent-views\/patterns\/Forms\.md`, and /],
    'skills/uno-research/references/patterns-index.json': [/\n\s*"design-system\/agent-views\/patterns\/[^"]*",?(?=\n)/g],
  },
};

/** The material of the container layer in a copy: its docs, hand-kept roster, reference screens and reference stories. */
function containerMaterial(into) {
  // A stored copy may hold either folder name: the agent views are regenerated, the Storybook pages still sit under `templates`.
  const dirs = ['design-system/agent-views/templates', 'design-system/agent-views/containers', 'design-system/src/storybook-docs/templates', 'design-system/src/storybook-docs/containers'];
  const files = ['design-system/agent-views/_containers.json', 'design-system/agent-views/reference-screens.json', `${CONTAINERS_DIR}/Page/ReferenceScreens.stories.jsx`];
  // Each container's generated doc and Storybook page sit beside its source; the source stays.
  const root = path.join(into, CONTAINERS_DIR);
  if (fs.existsSync(root)) {
    for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      for (const file of fs.readdirSync(path.join(root, entry.name))) {
        if (file === 'index.md' || file.endsWith('.mdx')) files.push(`${CONTAINERS_DIR}/${entry.name}/${file}`);
      }
    }
  }
  // The Table shell's own page beside the table parts, which stay components.
  for (const file of ['index.md', 'Table.mdx']) if (fs.existsSync(path.join(into, TABLE_DIR, file))) files.push(`${TABLE_DIR}/${file}`);
  return { dirs, files };
}

/** The material of the pattern layer in a copy: its agent views and Storybook pages, and the AI suggestions page the index files as a pattern. */
function patternMaterial() {
  return {
    dirs: ['design-system/agent-views/patterns', 'design-system/src/storybook-docs/patterns'],
    files: ['design-system/agent-views/ai/AiSuggestions.md', 'design-system/src/storybook-docs/ai/AiSuggestions/AiSuggestions.mdx'],
  };
}

/**
 * The JSON data files whose strings name guide topics: the placements, slot
 * and component lists the checker and the lookup read. Every other JSON file is left alone;
 * the lookup's index is cut as parsed data, and a JSON file with a pointer of its
 * own is named in `LAYER_POINTERS`.
 */
const POINTER_JSON = /^design-system\/(?:agent-views\/(?:_placements|_slots|components)\.json|src\/components\/containers\/[^/]+\/[^/]+\.slots\.json|src\/components\/text-and-data-display\/Table\/Table\.slots\.json)$/;

/** Every `.md` and `.mdx` doc of a copy, and the named JSON files, `node_modules` and symlinks skipped. */
const docsUnder = (into) => filesUnder(into).filter((file) => /\.mdx?$/.test(file) || POINTER_JSON.test(path.relative(into, file).split(path.sep).join('/')));

/** `text` with each cut applied: a regex removes its match, a `[regex, replacement]` pair replaces it. */
const cutText = (text, cuts) => cuts.reduce((out, cut) => (Array.isArray(cut) ? out.replace(cut[0], cut[1]) : out.replace(cut, '')), text);

/** Every string of a parsed index through `fn`; the shape stays. */
function mapStrings(value, fn) {
  if (typeof value === 'string') return fn(value);
  if (Array.isArray(value)) return value.map((v) => mapStrings(v, fn));
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, mapStrings(v, fn)]));
  return value;
}

/**
 * Takes one layer's docs out of a copy and everything that points at them: the
 * files, the pages the lookup files them as (`contextPages`, their guides and
 * topics), the back-edges that name them, and the lines other docs and the
 * index carry about them. Source code stays.
 */
function stripLayer(into, { kind, label, material, cuts, pointers, scoped, topicForms, indexFields = {} }) {
  // `kind` is one page kind or a list: a stored index files the container pages as `container` (current) or `template` (before the rename).
  const kinds = [].concat(kind);
  // The topics the lookup loses are known once the index is read; their pointers join the cuts.
  const doomed = [...material.dirs, ...material.files];
  let scopedCuts = [];
  const index = path.join(into, DS_INDEX_FILE);
  const gone = new Set();
  const goneTopics = [];
  if (fs.existsSync(index)) {
    const parsed = parseDsIndex(fs.readFileSync(index, 'utf8'));
    for (const page of parsed.contextPages ?? []) if (kinds.includes(page.kind)) gone.add(page.doc);
    // The pages' titles, as a "Related" bullet names them ("- Forms: use when …"); the overview is named by the layer.
    const titles = (parsed.contextPages ?? []).filter((page) => kinds.includes(page.kind) && page.name !== 'Overview').map((page) => page.name);
    cuts = [...cuts, ...relatedBulletCuts([...titles, label])];
    // Cuts for one folder's docs and for the index's strings of the same pages (`scoped`), which need the titles read here.
    scopedCuts = scoped?.cuts(titles) ?? [];
    parsed.contextPages = (parsed.contextPages ?? []).filter((page) => !kinds.includes(page.kind));
    // Pages filed outside the layer's folders (a pattern's doc beside the AI components) go with it.
    for (const rel of gone) doomed.push(rel);
    const under = (rel) => doomed.some((d) => rel === d || rel.startsWith(`${d}/`));
    for (const rel of Object.keys(parsed.guides ?? {})) if (under(rel)) delete parsed.guides[rel];
    for (const [topic, rel] of Object.entries(parsed.topics ?? {})) if (under(rel)) { delete parsed.topics[topic]; goneTopics.push(topic); }
    for (const edge of Object.values(parsed.backEdges ?? {})) edge[indexFields.edge] = [];
    for (const key of indexFields.empty ?? []) if (key in parsed) parsed[key] = [];
    indexFields.entries?.(parsed.entries ?? []);
    for (const flow of parsed.flows ?? []) indexFields.flow?.(flow);
    cuts = [...cuts, ...topicPointerCuts(goneTopics.sort((a, b) => b.length - a.length), topicForms)];
    const cutAll = (value) => mapStrings(value, (text) => cutText(text, cuts));
    parsed.contextPages = parsed.contextPages.map((page) => (scoped && ['template', 'container'].includes(page.kind) ? mapStrings(cutAll(page), (text) => cutText(text, scopedCuts)) : cutAll(page)));
    parsed.entries = parsed.entries.map((entry) => (scoped && ['template', 'container'].includes(entry.kind) ? mapStrings(cutAll(entry), (text) => cutText(text, scopedCuts)) : cutAll(entry)));
    // A guide is a doc's text filed under its path.
    parsed.guides = Object.fromEntries(Object.entries(parsed.guides ?? {}).map(([rel, text]) => [rel, scoped?.files.test(rel) ? cutText(cutAll(text), scopedCuts) : cutAll(text)]));
    for (const key of Object.keys(parsed)) if (!['contextPages', 'entries', 'guides'].includes(key)) parsed[key] = cutAll(parsed[key]);
    fs.writeFileSync(index, serializeDsIndex(parsed));
  }
  for (const rel of doomed) fs.rmSync(path.join(into, rel), { recursive: true, force: true });
  // `context-pages.json` is the hand-kept source of the pages' list: a removed page's row goes.
  const pagesFile = path.join(into, 'design-system/agent-views/context-pages.json');
  if (fs.existsSync(pagesFile)) {
    const rows = JSON.parse(fs.readFileSync(pagesFile, 'utf8')).filter((row) => !doomed.some((d) => row.file === d || row.file.startsWith(`${d}/`)));
    fs.writeFileSync(pagesFile, `${JSON.stringify(rows, null, 2)}\n`);
  }
  // Without an index the titles are unknown: the label alone is cut.
  if (!fs.existsSync(index)) cuts = [...cuts, ...relatedBulletCuts([label])];
  for (const file of docsUnder(into)) {
    const text = fs.readFileSync(file, 'utf8');
    const rel = path.relative(into, file).split(path.sep).join('/');
    const cut = cutText(cutText(text, cuts), scoped && scoped.files.test(rel) ? scopedCuts : []);
    if (cut !== text) fs.writeFileSync(file, cut);
  }
  for (const [rel, list] of Object.entries(pointers)) {
    const file = path.join(into, rel);
    if (fs.existsSync(file)) fs.writeFileSync(file, cutText(fs.readFileSync(file, 'utf8'), list));
  }
}

/** Takes the container docs out of a copy: the Containers pages, the roster, the reference screens, the lookup's container pages and kit, and the pointers at them. */
export function stripContainers(into) {
  stripLayer(into, {
    kind: ['container', 'template'],
    label: 'Containers',
    topicForms: ['run', 'see'],
    material: containerMaterial(into),
    cuts: CONTAINER_CUTS,
    pointers: LAYER_POINTERS.containers,
    indexFields: {
      edge: 'usedIn',
      empty: ['referenceScreens'],
      // A container's own entry keeps its import, source and props; its summary and generated doc are the guidance that goes.
      entries: (entries) => {
        for (const entry of entries) if (['template', 'container'].includes(entry.kind)) for (const key of ['summary', 'text', 'doc', 'docs', 'rankedText']) delete entry[key];
      },
    },
  });
}

/** Takes the pattern docs out of a copy: the Patterns pages, the lookup's pattern pages, and every "Governed by" and flow-view pattern line. */
export function stripPatterns(into) {
  stripLayer(into, {
    kind: 'pattern',
    label: 'Patterns',
    topicForms: ['run', 'governed'],
    material: patternMaterial(),
    cuts: [...PATTERN_CUTS, ...FLOW_PATTERN_CUTS],
    pointers: LAYER_POINTERS.patterns,
    scoped: { files: CONTAINER_DOC_FILES, cuts: containerDocPatternCuts },
    indexFields: {
      edge: 'governedBy',
      // A Flow's structured pattern lists name pages that are gone; its view's lines went with the cuts.
      flow: (flow) => {
        flow.patterns = [];
        for (const screen of flow.screens ?? []) screen.patterns = [];
      },
    },
  });
}

/**
 * The container source kept in the copies of the rungs below `templates-flows`,
 * each with its reason: a style with no container component behind it. Nothing
 * else of the container layer stays: not its names in the `@/components` barrel, not a
 * container's source, stories, examples, cases, tests or docs. A component that
 * renders a container goes instead (`containerBoundComponents`).
 */
export const KEPT_CONTAINER_SOURCE = {
  'design-system/src/components/containers/Modal/Modal.scss': '`styles/main.scss` loads the Modal styles',
};
/**
 * Component code filed in the containers folder that the rungs below
 * `templates-flows` keep, as they kept it before it moved there: a part folder
 * inside a container's folder (Page header in Page), and the Popup component,
 * which other components render (the Select family, Date picker, Filter menu).
 * Popup is a container, so its page, its page's stories, cases and demo, and
 * its agent doc go with the container docs; its component, the component's own
 * stories and tests, its barrel line and its lookup record (import, source and
 * props) stay, so the bare rungs hold the same components as before. A part
 * folder is named differently from its container: `Section/Section` is the
 * container's own file, never a part.
 */
/** A file in a part folder: `containers/<Container>/<Part>/…`, the part named differently from its container. */
const PART_FOLDER_FILE = /^design-system\/src\/components\/containers\/([^/]+)\/(?!\1[/.])[A-Z][^/]*\//;
/** The Popup component's own files: its source, styles and `index.js`, and the stories and tests that show the component rather than the container page. */
const POPUP_COMPONENT_FILE = /^design-system\/src\/components\/containers\/Popup\/(?:Popup\.(?:jsx|scss)|index\.js|Popup(?:Component|Dismissal|Family)\.(?:stories|test)\.jsx)$/;
export const KEPT_COMPONENT_SOURCE = { test: (rel) => PART_FOLDER_FILE.test(rel) || POPUP_COMPONENT_FILE.test(rel) };
/** The suffixes an import may leave off a kept component file: a script's, a stylesheet's, a folder's index. */
const KEPT_SUFFIXES = ['', '.js', '.jsx', '.scss', '.css', '/index.js'];
const isKeptComponentTarget = (at) => KEPT_SUFFIXES.some((x) => KEPT_COMPONENT_SOURCE.test(`${at}${x}`));
/** Where the container and Flow source lives in a copy. */
const CONTAINERS_DIR = 'design-system/src/components/containers';
/** The Table folder: the table parts (head cell, rows, bulk actions), which are components, and beside them the Table shell, which is container source. */
const TABLE_DIR = 'design-system/src/components/text-and-data-display/Table';
/** The Table shell's files in the Table folder (its source, styles, slots, stories, examples, cases, tests and page). */
const TABLE_SHELL_FILE = /\/Table(?:\.(?:jsx|mdx|slots\.json|stories\.jsx|test\.jsx)|Cases\.jsx|Examples\.jsx|Container\.scss)$|\/index\.md$/;
/** The Table folder's `index.js`: it re-exports the shell and the table parts, so a cut rewrites it (below) instead of reading it as an importer of container source. */
const TABLE_INDEX = `${TABLE_DIR}/index.js`;
/** The lines of the Table folder's `index.js` that re-export the shell; the lines for the table parts stay. */
const TABLE_SHELL_EXPORTS = /^export (?:\*|\{ default \}) from '\.\/Table';\n/gm;
/** A repo-relative file that is container source: a container's file, or one of the Table shell's. */
const isContainerSource = (rel) => (rel.startsWith(`${CONTAINERS_DIR}/`) && !KEPT_COMPONENT_SOURCE.test(rel)) || (rel.startsWith(`${TABLE_DIR}/`) && TABLE_SHELL_FILE.test(rel));
/** The folder a container's own page and source sit in: Table's is the Table folder, every other one's is under the containers. */
const containerFolder = (name) => (name === 'Table' ? TABLE_DIR : `${CONTAINERS_DIR}/${name}`);
/** A lookup entry or a manifest record of the container layer: a container by kind, or any part whose source is a container's file or the Table shell's. */
const isContainerRecord = (record) => !KEPT_COMPONENT_SOURCE.test(record.source ?? '') && (record.kind === 'template' || record.kind === 'container' || isContainerSource(record.source ?? ''));
/** The Table shell's own stylesheet, cases and examples: a path that names them is container source whatever imports it. */
const TABLE_SHELL_STEMS = ['TableContainer', 'TableCases', 'TableExamples'];
/**
 * A path an import lands on (a file without its suffix, or a folder) that is
 * container source. `from` is the importing file: `Table` alone is the shell's
 * script for a script that imports it, but the table parts' stylesheet
 * (`Table.scss`) for a stylesheet, which stays.
 */
const isContainerTarget = (at, from = '') => at === CONTAINERS_DIR || (at.startsWith(`${CONTAINERS_DIR}/`) && !isKeptComponentTarget(at))
  || TABLE_SHELL_STEMS.some((stem) => at === `${TABLE_DIR}/${stem}` || at.startsWith(`${TABLE_DIR}/${stem}.`))
  || (!isStyle(from) && (at === `${TABLE_DIR}/Table` || /\/Table\/Table\.[cm]?jsx?$/.test(at)));
const FLOW_SOURCE_DIR = 'design-system/src/flows';
/** Where the components live, one folder each under a group, and their barrel. */
const COMPONENTS_DIR = 'design-system/src/components';
const COMPONENT_BARREL = `${COMPONENTS_DIR}/index.js`;
/** The folders under `design-system/src` that hold the design system's own source, where a file that is not usage material is code the copy needs. */
export const OWN_SOURCE_DIRS = ['components', 'lib', 'styles', 'tokens', 'dataviz', 'sound', 'assets'];
const OWN_SOURCE = new RegExp(`^design-system/src/(?:${OWN_SOURCE_DIRS.join('|')})/`);
/** A file that shows a component, a container or a Flow in use, or documents one: a story, its play file, an example, a case, slots, a test, a doc. */
export const USAGE_FILE = /(?:\.(?:stories|play|test|spec)\.[cm]?[jt]sx?|(?:[Ee]xamples|[Cc]ases)\.jsx|\.slots\.json|\.mdx?)$|(?:^|\/)__tests__\//;
/** The usage files that are code or pages, which can import a container; a `.md` or a slots file imports nothing. */
const SHOWS_USE = /(?:\.(?:stories|play|test|spec)\.[cm]?[jt]sx?|(?:[Ee]xamples|[Cc]ases)\.jsx|\.mdx)$|(?:^|\/)__tests__\//;
/** A test file, which can name a component by text alone: a namespace import, a path it reads. */
const TEST_FILE = /\.(?:test|spec)\.[cm]?[jt]sx?$|(?:^|\/)__tests__\//;
/** The files whose imports a copy is read for. */
const IMPORTER = /\.(?:[cm]?jsx?|tsx?|scss|css|mdx)$/;
/** Every module specifier a file imports, re-exports, loads or `@use`s. */
export const specifiersOf = (text) => [...text.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\(\s*|@use\s+|@import\s+|@forward\s+|load-css\(\s*)['"]([^'"]+)['"]/g)].map((m) => m[1]);
/** The folders whose Vite configs map `@` to `design-system/src`; elsewhere (the scripts, the bot) `@/components` is the barrel an import line is checked against, not an import. */
const ALIASED = /^(?:design-system|prototypes|\.storybook)\//;
/**
 * Where a specifier lands in a copy, relative to its root: a relative path, or
 * the `@` alias in a folder that has it. A package lands nowhere (null).
 */
export function landing(spec, rel) {
  const bare = spec.split('?')[0];
  if (bare.startsWith('@/')) return ALIASED.test(rel) ? path.posix.join('design-system/src', bare.slice(2)) : null;
  if (bare.startsWith('.')) return path.posix.normalize(path.posix.join(path.posix.dirname(rel), bare));
  return null;
}
/** The suffixes a specifier may leave off, by the kind of file that imports it: Vite resolves a script's, Sass a stylesheet's. */
const SCRIPT_SUFFIXES = ['', '.js', '.jsx', '.mjs', '.ts', '.tsx', '.json', '/index.js', '/index.jsx', '/index.ts'];
const STYLE_SUFFIXES = ['', '.scss', '.css', '/index.scss', '/_index.scss'];
const isStyle = (rel) => /\.s?css$/.test(rel);
/**
 * The file `at` resolves to in `files` when `from` imports it, as Vite and
 * Sass resolve it: an extension or an index of the importer's kind, and for a
 * stylesheet a Sass partial too. Null when it resolves to none.
 */
function resolvedIn(files, at, from) {
  const hit = (isStyle(from) ? STYLE_SUFFIXES : SCRIPT_SUFFIXES).map((s) => `${at}${s}`).find((f) => files.has(f));
  if (hit || !isStyle(from)) return hit ?? null;
  const partial = path.posix.join(path.posix.dirname(at), `_${path.posix.basename(at)}`);
  return ['.scss', '.css'].map((s) => `${partial}${s}`).find((f) => files.has(f)) ?? null;
}
const resolvesIn = (files, at, from) => resolvedIn(files, at, from) !== null;
/** The repo-relative paths of every file of a copy. */
const relFilesOf = (into) => new Set(filesUnder(into).map((abs) => path.relative(into, abs).split(path.sep).join('/')));
const under = (rel, dir) => rel === dir || rel.startsWith(`${dir}/`);

const readRel = (into, rel) => fs.readFileSync(path.join(into, rel), 'utf8');

/**
 * Stops the copy when a cut took out a file it must keep: a file
 * `KEPT_CONTAINER_SOURCE` names, or the design system's own source
 * (`OWN_SOURCE_DIRS`) that is not usage material and not in the folder of a
 * component the cut removes on purpose (`goneDirs`).
 */
function refuseNeededDrops(removed, goneDirs, what) {
  // Container source is cut with the rest of the layer, so its own files losing an import is no loss.
  const needed = removed.filter((rel) => Object.hasOwn(KEPT_CONTAINER_SOURCE, rel) || (OWN_SOURCE.test(rel) && !isContainerSource(rel) && !USAGE_FILE.test(rel) && !goneDirs.some((dir) => under(rel, dir))));
  if (needed.length) throw new Error(`${what} took out source the copy needs to build: ${needed.join(', ')}; a file it imports was cut, so fix the cut rather than lose the file`);
}

/**
 * Takes out of a copy every file that imports something taken out, until none
 * is left: a file whose import resolved before the cut (`before`) and no
 * longer does goes too, so what stays still loads. Returns the files removed.
 * A file that is needed source (`refuseNeededDrops`) stops the copy instead of
 * going quietly; `goneDirs` are the component folders a cut removes on purpose.
 */
function dropBrokenImporters(into, before, goneDirs = []) {
  const removed = [];
  for (;;) {
    const files = relFilesOf(into);
    const broken = [...files].filter((rel) => IMPORTER.test(rel) && specifiersOf(readRel(into, rel)).some((spec) => {
      const at = landing(spec, rel);
      // An import into the Flow source that resolves to nothing counts as taken out: every arm without the Flow source
      // loses it (`stripFlowSource`) before any cut that reaches here, and in `code-all`, which keeps it, such an import never loaded.
      return at && !resolvesIn(files, at, rel) && (resolvesIn(before, at, rel) || under(at, FLOW_SOURCE_DIR));
    }));
    if (!broken.length) break;
    for (const rel of broken) fs.rmSync(path.join(into, rel), { force: true });
    removed.push(...broken);
  }
  refuseNeededDrops(removed, goneDirs, 'Taking out the files that imported a cut file');
  return removed;
}

/** The component folder a file sits in (`design-system/src/components/<group>/<Name>`), or null. */
const componentDirOf = (rel) => rel.match(/^design-system\/src\/components\/[^/]+\/[A-Z][^/]*(?=\/)/)?.[0] ?? null;
const importsContainer = (rel, text) => specifiersOf(text).some((spec) => {
  const at = landing(spec, rel);
  return at && isContainerTarget(at, rel);
});

/**
 * The components that render a container, read from a copy by rule: every
 * component folder whose own source (not a story, example, case, test or doc)
 * imports container source. The rungs below `templates-flows` hold no container,
 * so these components go with it (`stripContainerBoundComponents`). Returns
 * `{ name, dir }` for each, sorted by name.
 */
export function containerBoundComponents(root) {
  const dirs = new Set();
  for (const rel of relFilesOf(root)) {
    const dir = componentDirOf(rel);
    if (dir && !isContainerSource(rel) && rel !== TABLE_INDEX && IMPORTER.test(rel) && !USAGE_FILE.test(rel) && importsContainer(rel, readRel(root, rel))) dirs.add(dir);
  }
  return [...dirs].map((dir) => ({ name: path.posix.basename(dir), dir })).sort((a, b) => a.name.localeCompare(b.name));
}

/** The names a list of an `export { … }` or `import { … }` statement binds or takes, by side: `as` read as `[from, to]`. */
const bindingsOf = (list) => list.split(',').map((part) => part.trim().replace(/^type\s+/, '')).filter(Boolean).map((part) => {
  const [from, to = from] = part.split(/\s+as\s+/);
  return [from.trim(), to.trim()];
});
const isComponentBarrel = (at) => [COMPONENTS_DIR, `${COMPONENTS_DIR}/index`, COMPONENT_BARREL].includes(at);

/**
 * The names the components barrel takes from the container layer: every export
 * of a container's folder, and the Table shell's (`Table` and what `Table.jsx`
 * exports). The table parts the same line may carry (`HeadCell`, the rows) are
 * components and are not in it.
 */
export function containerLayerExports(into) {
  const names = new Set();
  const barrel = path.join(into, COMPONENT_BARREL);
  if (!fs.existsSync(barrel)) return names;
  const shell = new Set(['default']);
  const tableJsx = path.join(into, TABLE_DIR, 'Table.jsx');
  if (fs.existsSync(tableJsx)) for (const m of fs.readFileSync(tableJsx, 'utf8').matchAll(/export\s+(?:const|let|function|class)\s+([A-Za-z_$][\w$]*)/g)) shell.add(m[1]);
  for (const [, list, spec] of fs.readFileSync(barrel, 'utf8').matchAll(/^export\s*\{([^}]*)\}\s*from\s*['"]([^'"]+)['"];?/gm)) {
    const at = landing(spec, COMPONENT_BARREL);
    if (!at) continue;
    if (isContainerTarget(at, COMPONENT_BARREL)) for (const [, to] of bindingsOf(list)) names.add(to);
    else if (at === TABLE_DIR) for (const [from, to] of bindingsOf(list)) if (shell.has(from)) names.add(to);
  }
  return names;
}

/** Whether a file imports or re-exports any of `names` from the components barrel. */
const takesFromBarrel = (rel, text, names) => [...text.matchAll(/\b(?:import|export)\s+(?:type\s+)?(?:[\w$]+\s*,\s*)?\{([^}]*)\}\s*from\s*['"]([^'"]+)['"]/g)].some(([, list, spec]) => {
  const at = landing(spec, rel);
  return at && isComponentBarrel(at) && bindingsOf(list).some(([from]) => names.has(from));
});

/**
 * Takes the components that render a container out of a copy
 * (`containerBoundComponents`): each one's folder (source, stories, tests and
 * docs), its export line in the components barrel, every file that takes one
 * of the names that line exported from the barrel, every design-system test
 * that names one, and then every file that imported any of those. Returns the
 * components and the files removed; their lookup and index entries go with
 * `stripContainerBoundEntries`.
 */
export function stripContainerBoundComponents(into) {
  const components = containerBoundComponents(into);
  const layer = containerLayerExports(into);
  if (!components.length && !layer.size) return { components, exports: [], removed: [] };
  const before = relFilesOf(into);
  const dirs = components.map((c) => c.dir);
  const removed = [];
  const drop = (rel) => {
    fs.rmSync(path.join(into, rel), { recursive: true, force: true });
    removed.push(rel);
  };
  for (const rel of before) if (dirs.some((dir) => under(rel, dir))) drop(rel);
  // The container layer's own names go with its source: the containers' lines of the barrel, and the Table shell's names on the Table line.
  const exported = new Set([...components.map((c) => c.name), ...layer]);
  const barrel = path.join(into, COMPONENT_BARREL);
  if (fs.existsSync(barrel)) {
    const text = fs.readFileSync(barrel, 'utf8').replace(/^export\s*\{([^}]*)\}\s*from\s*['"]([^'"]+)['"];?[^\S\n]*\n/gm, (line, list, spec) => {
      const at = landing(spec, COMPONENT_BARREL);
      if (!at) return line;
      if (at === TABLE_DIR) {
        const kept = bindingsOf(list).filter(([, to]) => !layer.has(to));
        if (kept.length === bindingsOf(list).length) return line;
        return kept.length ? `export { ${kept.map(([from, to]) => (from === to ? from : `${from} as ${to}`)).join(', ')} } from '${spec}';\n` : '';
      }
      if (!dirs.some((dir) => under(at, dir)) && !isContainerTarget(at, COMPONENT_BARREL)) return line;
      for (const [, to] of bindingsOf(list)) exported.add(to);
      return '';
    });
    fs.writeFileSync(barrel, text);
  }
  const named = components.map((c) => new RegExp(`\\b${c.name}\\b`));
  const cascade = [];
  for (const rel of relFilesOf(into)) {
    if (!IMPORTER.test(rel) && !TEST_FILE.test(rel)) continue;
    const text = readRel(into, rel);
    const takesGone = takesFromBarrel(rel, text, exported);
    // A test can reach a component with no import of it: through the barrel's namespace, or by reading its files.
    const testNames = TEST_FILE.test(rel) && rel.startsWith('design-system/') && named.some((re) => re.test(text));
    if (takesGone || testNames) {
      drop(rel);
      cascade.push(rel);
    }
  }
  refuseNeededDrops(cascade, dirs, 'Taking out the components that render a container');
  for (const dir of dirs) removeEmptyDirs(path.join(into, path.posix.dirname(dir)));
  return { components, exports: [...exported].sort(), removed: [...removed, ...dropBrokenImporters(into, before, dirs)] };
}

/**
 * The lookup and index entries of the components `stripContainerBoundComponents`
 * took out, and the containers in the checker's facts: the lookup's entries,
 * barrel names, edges and aliases; the checker's `components.json` (which
 * lists the containers too, as importable from `@/components`); the hand-kept
 * vocabulary; and each line of the agent views and component docs that links
 * to a removed folder or opens a table row with a removed name.
 */
export function stripContainerBoundEntries(into, { components, exports = [] }) {
  const names = new Set(components.map((c) => c.name));
  const gone = new Set(exports);
  const dirs = components.map((c) => c.dir);
  const index = path.join(into, DS_INDEX_FILE);
  if ((names.size || gone.size) && fs.existsSync(index)) {
    const parsed = parseDsIndex(fs.readFileSync(index, 'utf8'));
    parsed.entries = (parsed.entries ?? []).filter((e) => !names.has(e.name));
    if (Array.isArray(parsed.barrels?.['@/components'])) parsed.barrels['@/components'] = parsed.barrels['@/components'].filter((n) => !gone.has(n));
    if (parsed.backEdges) for (const name of names) delete parsed.backEdges[name];
    if (Array.isArray(parsed.figmaAliases)) parsed.figmaAliases = parsed.figmaAliases.filter((a) => !names.has(a.name));
    if (parsed.vocabulary?.aliases) for (const name of names) delete parsed.vocabulary.aliases[name];
    fs.writeFileSync(index, serializeDsIndex(parsed));
  }
  const facts = path.join(into, 'design-system/agent-views/components.json');
  if (fs.existsSync(facts)) {
    const parsed = readJson(facts);
    parsed.components = (parsed.components ?? []).filter((c) => !isContainerRecord(c) && !names.has(c.name));
    writeJson(facts, parsed);
  }
  const vocabulary = path.join(into, 'design-system/agent-views/_aliases.json');
  if (names.size && fs.existsSync(vocabulary)) {
    const parsed = readJson(vocabulary);
    for (const name of names) delete parsed.components?.[name];
    writeJson(vocabulary, parsed);
  }
  if (!names.size) return;
  const row = new RegExp(`^\\|\\s*(?:${[...names].join('|')})\\s*\\|`);
  for (const rel of relFilesOf(into)) {
    if (!rel.endsWith('.md') || !(rel.startsWith('design-system/agent-views/') || rel.startsWith(`${COMPONENTS_DIR}/`))) continue;
    const text = readRel(into, rel);
    const lines = text.split('\n');
    const linksGone = (line) => [...line.matchAll(/\]\(([^)#\s]+)/g)].some(([, href]) => {
      const at = !/^[a-z]+:/i.test(href) && landing(href.startsWith('.') ? href : `./${href}`, rel);
      return at && dirs.some((dir) => under(at, dir));
    });
    // A list item that goes takes its own nested lines with it.
    const kept = [];
    let dropDepth = -1;
    for (const line of lines) {
      const depth = line.match(/^\s*/)[0].length;
      if (dropDepth >= 0 && line.trim() && depth > dropDepth) continue;
      dropDepth = -1;
      if (row.test(line) || linksGone(line)) {
        if (/^\s*[-*] /.test(line)) dropDepth = depth;
        continue;
      }
      kept.push(line);
    }
    if (kept.length !== lines.length) fs.writeFileSync(path.join(into, rel), kept.join('\n'));
  }
}

/** A prototype other than the task's, which is copied in after the cuts. */
const isOtherPrototype = (rel) => /^prototypes\/[^/]+\//.test(rel);

/**
 * Takes every prototype out of a copy, and then every file that imported one.
 * The task's starting folder is copied in after. Returns the files removed.
 */
export function stripOtherPrototypes(into) {
  const before = relFilesOf(into);
  const removed = [];
  for (const rel of before) {
    if (!isOtherPrototype(rel)) continue;
    fs.rmSync(path.join(into, rel), { force: true });
    removed.push(rel);
  }
  removeEmptyDirs(path.join(into, 'prototypes'));
  return [...removed, ...dropBrokenImporters(into, before)];
}

/**
 * Takes the container and Flow source out of a copy, with everything that shows
 * a container in use: the components that render one
 * (`stripContainerBoundComponents`), and any file outside the design system's
 * own source that imports a container (a story, an example, a case, a test, a
 * docs page or demo). The other prototypes go before it (`stripOtherPrototypes`). The files
 * `KEPT_CONTAINER_SOURCE` names stay. Own source outside a component folder
 * that imports a container file the list does not keep stops the copy, since
 * it would no longer build. Returns the components removed and the files.
 */
export function stripContainerSource(into) {
  const bound = stripContainerBoundComponents(into);
  const goneDirs = bound.components.map((c) => c.dir);
  const before = relFilesOf(into);
  const removed = [...bound.removed];
  const drop = (rel) => {
    fs.rmSync(path.join(into, rel), { recursive: true, force: true });
    removed.push(rel);
  };
  for (const rel of before) {
    if ((isContainerSource(rel) && !Object.hasOwn(KEPT_CONTAINER_SOURCE, rel)) || under(rel, FLOW_SOURCE_DIR)) drop(rel);
  }
  const files = relFilesOf(into);
  for (const rel of files) {
    if (!IMPORTER.test(rel) || rel === TABLE_INDEX || Object.hasOwn(KEPT_CONTAINER_SOURCE, rel)) continue;
    for (const spec of specifiersOf(readRel(into, rel))) {
      const at = landing(spec, rel);
      if (!at || !isContainerTarget(at, rel)) continue;
      const own = OWN_SOURCE.test(rel) && !SHOWS_USE.test(rel);
      if (!own) {
        drop(rel);
        break;
      }
      if (!resolvesIn(files, at, rel)) throw new Error(`${rel} imports ${spec}, container source KEPT_CONTAINER_SOURCE does not keep: name the file there with its reason`);
    }
  }
  // The Table folder's `index.js` stops re-exporting the shell that was cut; its table parts stay.
  const tableIndex = path.join(into, TABLE_INDEX);
  if (fs.existsSync(tableIndex)) fs.writeFileSync(tableIndex, fs.readFileSync(tableIndex, 'utf8').replace(TABLE_SHELL_EXPORTS, ''));
  for (const dir of [CONTAINERS_DIR, FLOW_SOURCE_DIR]) removeEmptyDirs(path.join(into, dir));
  return { components: bound.components, exports: bound.exports, removed: [...removed, ...dropBrokenImporters(into, before, goneDirs)] };
}

/** A component or a Flow screen: a PascalCase module. A Flow screen only stories render is still a screen the Flow holds. */
const MODULE_FILE = /\/[A-Z][^/]*\.[cm]?[jt]sx?$/;
/**
 * Where a file only usage material imports is usage too: any component file,
 * and a container or Flow file that is not a module (`MODULE_FILE`): a story's
 * render helper, the parts data only the docs pages read.
 */
const usageOnlyCandidate = (rel) => (under(rel, COMPONENTS_DIR) && !isContainerSource(rel)) || ((isContainerSource(rel) || under(rel, FLOW_SOURCE_DIR)) && !MODULE_FILE.test(rel));

/**
 * The source that only usage material imports: a file `usageOnlyCandidate`
 * accepts, not usage material and not an `index.js` entry, that at least one
 * file imports and every importer of which is usage material (sample data a
 * story and a test share, a helper only stories call). Read before the usage cut.
 */
function usageOnlySource(files, into, isUsage) {
  const importers = new Map();
  for (const rel of files) {
    if (!IMPORTER.test(rel)) continue;
    for (const spec of specifiersOf(readRel(into, rel))) {
      const at = landing(spec, rel);
      const hit = at && resolvedIn(files, at, rel);
      if (hit && hit !== rel) (importers.get(hit) ?? importers.set(hit, new Set()).get(hit)).add(rel);
    }
  }
  return [...importers]
    .filter(([rel, from]) => usageOnlyCandidate(rel) && !/\/index\.[cm]?[jt]sx?$/.test(rel) && !isUsage(rel) && [...from].every(isUsage))
    .map(([rel]) => rel)
    .sort();
}

/**
 * The cut beside the source at the bare arms (`BARE_ARMS`): the material that
 * shows a component, a container or a Flow in use or documents it (stories,
 * play files, examples, cases, slots, tests, `.md` and `.mdx`) under
 * `design-system/src`, and the Storybook docs folder; the source only that
 * material imports (`usageOnlySource`); then every file that imported one,
 * which takes the container demos and the Flows' docs pages (they build on the
 * docs folder). Returns the files removed.
 */
export function stripUsage(into) {
  const before = relFilesOf(into);
  const isUsage = (rel) => rel.startsWith('design-system/src/') && (USAGE_FILE.test(rel) || under(rel, 'design-system/src/storybook-docs'));
  const usageOnly = new Set(usageOnlySource(before, into, isUsage));
  const removed = [];
  for (const rel of before) {
    if (isUsage(rel) || usageOnly.has(rel)) {
      fs.rmSync(path.join(into, rel), { force: true });
      removed.push(rel);
    }
  }
  removeEmptyDirs(path.join(into, 'design-system/src'));
  return [...removed, ...dropBrokenImporters(into, before)];
}

/**
 * What `code-all` takes out beyond `code-only`, by path, with the reason: the
 * lookup, its entry points and its engine, and the files the harness cut leaves
 * that hold house rules or design-system guidance. A `code-only` copy still holds them; its
 * rows, at ladder version 2, were built with them.
 */
export const CODE_ALL_REMOVED = {
  'scripts/ds.mjs': 'the lookup from a shell (`npm run ds`)',
  'scripts/ds-mcp.mjs': 'the lookup as a local MCP server (`npm run ds:mcp`)',
  'netlify/functions/ds-mcp': 'the lookup served over HTTPS, with tests that show its answers',
  'scripts/lib/ds-lookup.mjs': "the lookup itself, whose orientation states the house rules and the build stages",
  'scripts/lib/ds-mcp-server.mjs': "the lookup's MCP server, whose tool descriptions carry the same stages",
  'scripts/lib/ds-rank.mjs': "the lookup's ranker",
  'scripts/lib/__fixtures__/ds-orientation.mjs': "the lookup's orientation as text, kept to test it",
  'agents/uno-bot/harness-bundle.md': 'the house rules, and glossary text that defines Container, Flow and Pattern',
  'agents/reviewers/ds-lens.md': 'a review lens that judges a build by the house rules',
  'docs/connectors/ds-mcp.md': "the lookup's manual, with a worked example that names a coded Flow",
  'docs/adr/048-agents-build-in-stages-and-a-ds-fact-has-one-home.md': 'the decision that every screen is built in stages from a template',
};
/** The servers in a copy's `.mcp.json`, and the npm scripts, that start the lookup. */
const LOOKUP_SERVERS = ['plus-ds'];
const LOOKUP_SCRIPTS = ['ds', 'ds:mcp'];
/**
 * Pointers `code-all` cuts, beside every flow pointer (`FLOW_POINTERS`), which
 * it cuts from every doc it keeps rather than from the build-path docs alone:
 * the lines that point at the Flows, the lookup or a removed guidance file.
 * Cut like `LAYER_POINTERS`; each must match its file in a copy with nothing cut.
 */
export const CODE_ALL_POINTERS = {
  'README.md': [/^## Design-system lookup: CLI and MCP\n[\s\S]*?(?=^## )/m],
  'prototypes/README.md': [/^The Specs set did not return\. Flows replaced it:[^\n]*\n[^\n]*\n\n?/m],
  'docs/engineering/setup.md': [/^- Refresh the Flow views:[^\n]*\n/m, /\n\(`FA-Free-only`, AGENTS\.md § Hard rules\)/],
  'docs/adr/overview.md': [/^- \[ADR-048\][^\n]*\n/m],
};

/**
 * The design-system tests that show a container in use: a test under
 * `design-system/tests` that imports a container or a Flow, or names a
 * component that renders one. A `code-only` copy loses the same tests with the
 * container source (`stripContainerBoundComponents`, `stripContainerSource`).
 */
function containerTests(into) {
  const named = containerBoundComponents(into).map((c) => new RegExp(`\\b${c.name}\\b`));
  const layer = containerLayerExports(into);
  return [...relFilesOf(into)].filter((rel) => under(rel, 'design-system/tests') && TEST_FILE.test(rel)).filter((rel) => {
    const text = readRel(into, rel);
    return named.some((re) => re.test(text)) || takesFromBarrel(rel, text, layer) || specifiersOf(text).some((spec) => {
      const at = landing(spec, rel);
      return at && (isContainerTarget(at, rel) || under(at, FLOW_SOURCE_DIR));
    });
  }).sort();
}

/**
 * The cut `code-all` makes after the harness is out (`CONTROL_REMOVED`): the
 * files `CODE_ALL_REMOVED` names, the lookup's server and scripts, the
 * design-system tests that show a container in use (`containerTests`), every
 * flow pointer in every doc (the doc walk `stripLayer` uses) and the lines
 * `CODE_ALL_POINTERS` names; then every file that imported a removed one.
 * Returns the files removed.
 */
export function stripGuidanceLeft(into) {
  const before = relFilesOf(into);
  const removed = [...Object.keys(CODE_ALL_REMOVED), ...containerTests(into)].filter((rel) => fs.existsSync(path.join(into, rel)));
  for (const rel of removed) fs.rmSync(path.join(into, rel), { recursive: true, force: true });
  const mcp = path.join(into, '.mcp.json');
  if (fs.existsSync(mcp)) {
    const config = readJson(mcp);
    for (const name of LOOKUP_SERVERS) delete config.mcpServers?.[name];
    if (Object.keys(config.mcpServers ?? {}).length) writeJson(mcp, config);
    else {
      fs.rmSync(mcp);
      removed.push('.mcp.json');
    }
  }
  const pkg = path.join(into, 'package.json');
  const manifest = readJson(pkg);
  for (const name of LOOKUP_SCRIPTS) delete manifest.scripts?.[name];
  writeJson(pkg, manifest);
  const flowCuts = Object.values(FLOW_POINTERS).flat();
  for (const file of docsUnder(into)) {
    const text = fs.readFileSync(file, 'utf8');
    const cut = cutText(text, flowCuts);
    if (cut !== text) fs.writeFileSync(file, cut);
  }
  for (const [rel, list] of Object.entries(CODE_ALL_POINTERS)) {
    const file = path.join(into, rel);
    if (fs.existsSync(file)) fs.writeFileSync(file, cutText(fs.readFileSync(file, 'utf8'), list));
  }
  return [...removed, ...dropBrokenImporters(into, before)];
}

/** Removes the empty folders under `dir`, and `dir` itself when it ends up empty. */
function removeEmptyDirs(dir) {
  if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory() || fs.lstatSync(dir).isSymbolicLink()) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) if (entry.isDirectory()) removeEmptyDirs(path.join(dir, entry.name));
  if (!fs.readdirSync(dir).length) fs.rmdirSync(dir);
}

/**
 * The lookup of a copy without container source: no container entry, and no
 * container name in the `@/components` barrel's list, since an import it offered
 * would not resolve.
 */
export function stripContainerLookup(into) {
  const index = path.join(into, DS_INDEX_FILE);
  if (!fs.existsSync(index)) return;
  const parsed = parseDsIndex(fs.readFileSync(index, 'utf8'));
  const names = new Set((parsed.entries ?? []).filter(isContainerRecord).map((e) => e.name));
  parsed.entries = (parsed.entries ?? []).filter((e) => !isContainerRecord(e));
  if (Array.isArray(parsed.barrels?.['@/components'])) parsed.barrels['@/components'] = parsed.barrels['@/components'].filter((n) => !names.has(n));
  if (Array.isArray(parsed.figmaAliases)) parsed.figmaAliases = parsed.figmaAliases.filter((a) => !names.has(a.name));
  if (parsed.vocabulary?.aliases) for (const name of names) delete parsed.vocabulary.aliases[name];
  fs.writeFileSync(index, serializeDsIndex(parsed));
}

/**
 * The checker rules a copy without containers cannot meet: each one's fix is a
 * container or a pattern's slot. `ds/page-starts-from-pattern` asks a page to
 * start from a container; `ds/placement` reads its rows from the containers'
 * slots and the patterns' hand-kept placements, and each fix names a
 * container's slot. Off at the rungs below `templates-flows`, for the post-edit
 * hook in the copy and for scoring alike.
 */
export const CONTAINER_RULES = ['ds/page-starts-from-pattern', 'ds/placement'];
/** The rungs whose copy holds no container or Flow source: below `templates-flows`. */
export const NO_CONTAINER_SOURCE_ARMS = ['code-only', 'essentials'];
/** The arms whose copy holds no prototype but the task's (`stripOtherPrototypes`): the rungs below `templates-flows`, and `code-all`. */
export const NO_OTHER_PROTOTYPE_ARMS = [...NO_CONTAINER_SOURCE_ARMS, CODE_ALL_ARM];
/** The rules off for an arm's hook and scoring, sorted; none for an arm that keeps the containers. */
export const rulesOffFor = (arm) => (NO_CONTAINER_SOURCE_ARMS.includes(arm) ? [...CONTAINER_RULES].sort() : []);
/** The fields a row records of the ladder its arm was built under: the ladder's version and the rules off. */
export const ladderFieldsOf = (arm) => ({ ladder_version: LADDER_VERSION, rules_off: rulesOffFor(arm) });
/**
 * The ladder's definition a row was built under. 1: the bottom two rungs kept
 * the container and Flow source and the usage material beside it. 2: each rung
 * adds one layer, in code and in guidance together. A row with no
 * `ladder_version` is 1.
 */
export const LADDER_VERSION = 2;
export const ladderVersionOf = (row) => row?.ladder_version ?? 1;

const LOOKUP_TOOLS = ['find', 'get', 'tokens', 'guide', 'check'];
/**
 * The default run is small: three arms, four tasks, two runs, 24 builds. It
 * answers the first question (does the harness or the checker earn the
 * result) at a cost one subscription window absorbs. Widen it by flags only
 * when a small run leaves the answer unclear.
 */
export const DEFAULT_ARMS = ['control', 'current', 'checker-removed'];
export const DEFAULT_TASKS = ['page-from-prd', 'trap-missing-component', 'debt-extend', 'session-review-queue'];
/** Variables that send `claude -p` to metered billing instead of the subscription login. */
export const METERED = ['ANTHROPIC_API_KEY', 'ANTHROPIC_AUTH_TOKEN', 'CLAUDE_CODE_USE_VERTEX', 'CLAUDE_CODE_USE_BEDROCK'];

/** The metered-billing variables set in `env`; a run refuses to start on any of them unless `--allow-metered`. */
export function meteredIn(env) {
  return METERED.filter((name) => env[name]);
}

/**
 * The setting sources every build and judge runs with. The sign-in check reads
 * the CLI's auth status with the same sources, read from this checkout: its
 * project settings are the copies' when it sits at `--ref`, and its local
 * settings, which the copies lack, can only add a key, so the check errs
 * toward stopping.
 */
export const CLAUDE_SETTING_SOURCES = 'project,local';
/** The `authMethod` values of a subscription login (`claude /login`, or a `claude setup-token` token). */
const SUBSCRIPTION_METHODS = ['claude.ai', 'oauth_token'];
/** The values the check names; anything else reaches a message or a row as `other`. */
const KNOWN = {
  authMethod: [...SUBSCRIPTION_METHODS, 'api_key', 'none'],
  apiKeySource: ['ANTHROPIC_API_KEY', 'apiKeyHelper', '/login managed key', 'none'],
  apiProvider: ['firstParty', 'bedrock', 'vertex', 'foundry'],
  subscriptionType: ['pro', 'max', 'team', 'enterprise'],
};
const known = (field, value) => (KNOWN[field].includes(value) ? value : 'other');

/**
 * The CLI's own account of how it signs in (`claude auth status`), read with
 * the builds' setting sources. Throws when the status cannot be read. The
 * output names the account, so it is parsed, never printed.
 */
export function readClaudeAuth({ spawn = spawnSync, cwd = REPO_ROOT } = {}) {
  const out = spawn('claude', ['--setting-sources', CLAUDE_SETTING_SOURCES, 'auth', 'status', '--json'], { cwd, encoding: 'utf8', timeout: 60 * 1000 });
  if (out.error) throw out.error;
  if (out.status !== 0) throw new Error(`claude auth status exited ${out.status}`);
  try {
    return JSON.parse(out.stdout);
  } catch {
    throw new Error('claude auth status printed something that is not JSON');
  }
}

/**
 * The installed CLI's version (`claude --version`), or null when it gives
 * none. `claude auth status` does not report it, so a run asks once, beside
 * the sign-in check.
 */
export function readClaudeVersion({ spawn = spawnSync, cwd = REPO_ROOT } = {}) {
  const out = spawn('claude', ['--version'], { cwd, encoding: 'utf8', timeout: 60 * 1000 });
  return String(out?.stdout ?? '').trim() || null;
}

/**
 * Before the first `claude -p` of a run or a rejudge: the sign-in it will bill.
 * A subscription login passes; an API key (variable, key helper or Console
 * login), a cloud provider or a metered variable stops it unless
 * `allowMetered`; a status it cannot read stops it too. Returns the sign-in,
 * to print and record on each row.
 */
export function claudeGate({ allowMetered = false, env = process.env, readStatus = readClaudeAuth } = {}) {
  let status;
  try {
    status = readStatus();
  } catch (error) {
    throw new Error(`Could not read how the Claude CLI signs in (claude auth status): ${error.message}. The run stops rather than assume the subscription.`);
  }
  if (!status || typeof status.authMethod !== 'string') throw new Error('Could not read how the Claude CLI signs in: claude auth status gave no authMethod. The run stops rather than assume the subscription.');
  if (status.loggedIn !== true) throw new Error('The Claude CLI is not signed in (claude auth status); sign in with `claude /login`.');
  const vars = meteredIn(env);
  const method = known('authMethod', status.authMethod);
  const source = status.apiKeySource && status.apiKeySource !== 'none' ? known('apiKeySource', status.apiKeySource) : null;
  const provider = known('apiProvider', status.apiProvider ?? 'firstParty');
  const subscription = SUBSCRIPTION_METHODS.includes(method) && provider === 'firstParty';
  if (subscription && !vars.length && !source) {
    return `subscription: ${method}${status.subscriptionType ? ` (${known('subscriptionType', status.subscriptionType)})` : ''}`;
  }
  const signIn = vars.length ? vars.join(', ') : `${method}${source ? ` via ${source}` : ''}${provider === 'firstParty' ? '' : ` on ${provider}`}`;
  if (!allowMetered) {
    const remedy =
      subscription && !vars.length
        ? `a stored key (${source}) overrides the subscription login: remove it (\`claude /logout\` for a Console login, or unset the key or its apiKeyHelper)`
        : 'Sign in with the subscription (docs/evals/ds-usage.md § Run it)';
    throw new Error(`The Claude CLI signs in with ${signIn}: this run would bill per token. ${remedy}, or pass --allow-metered.`);
  }
  return `metered: ${signIn}`;
}
/**
 * Why a Codex build or judge cannot start (no sign-in, or an API key without
 * `allowMetered`), or null. The ChatGPT sign-in (`codexLogin`) bills the
 * subscription, so, like a Claude subscription, it needs no `allowMetered`.
 */
const codexRefusal = ({ allowMetered, env, codexLogin = false }) => {
  const auth = codexAuth(env, { login: codexLogin });
  if (!auth) return 'A Codex run signs in with CODEX_API_KEY or OPENAI_API_KEY, or with the operator\'s ChatGPT sign-in when --codex-login is passed (docs/evals/ds-usage.md § Run it on the OpenAI CLI).';
  return auth !== 'chatgpt-login' && !allowMetered ? 'A Codex run bills an API key per token; pass --allow-metered.' : null;
};

/**
 * Before the first build of a run: the sign-in of each engine the builds and
 * judges use (`model`, `judgeModel`). Claude passes `claudeGate`; Gemini and
 * Codex bill per token, so each needs its key and `allowMetered` (a Codex
 * ChatGPT sign-in, `codexLogin`, bills the subscription and needs neither). Returns the
 * lines to print and the Claude sign-in and CLI version a row records.
 */
export function signIn({ model, judgeModel = model, allowMetered = false, codexLogin = false, env = process.env, gateFn = claudeGate, versionFn = readClaudeVersion }) {
  const notes = [];
  const out = { notes, claudeAuth: null, claudeCliVersion: null };
  for (const engine of new Set([engineOf(model), engineOf(judgeModel)])) {
    if (engine === 'gemini') {
      if (!geminiAuth(env)) throw new Error(`A Gemini run signs in with the Vertex variables (${vertexMissing(env).join(', ')} unset) or with GEMINI_API_KEY (docs/evals/ds-usage.md § Run it on Gemini).`);
      if (!allowMetered) throw new Error('A Gemini run bills per token; pass --allow-metered.');
      notes.push(`[gemini sign-in] ${geminiAuth(env)}`);
    } else if (engine === 'codex') {
      const refusal = codexRefusal({ allowMetered, env, codexLogin });
      if (refusal) throw new Error(refusal);
      notes.push(`[codex sign-in] ${codexAuth(env, { login: codexLogin })}`);
    } else {
      out.claudeAuth = gateFn({ allowMetered, env });
      out.claudeCliVersion = versionFn();
      notes.push(`[claude sign-in] ${out.claudeAuth}`);
    }
  }
  return out;
}

/**
 * The outputs root: durable copies of what each agent built, beside the ledger
 * row that scores it. A row records its `output` and `screenshot` relative to
 * it (`ledgerPath`), since the ledger is public and this folder names the account.
 */
export const OUTPUTS = path.join(os.homedir(), 'Documents/Claude/Projects/PLUS/evals/ds-usage');

/**
 * A kept path as a row records it, never absolute: relative to `outputs` when
 * it sits inside it; otherwise relative to the row's own kept `folder` when it
 * sits in that; otherwise `<path>`. A relative path is kept as given.
 */
export function ledgerPath(file, outputs = OUTPUTS, folder = null) {
  if (file == null) return null;
  if (!path.isAbsolute(file)) return file;
  const within = (root) => {
    const rel = path.relative(root, file);
    return rel && !rel.startsWith('..') && !path.isAbsolute(rel) ? rel : null;
  };
  return within(outputs) ?? (folder ? within(folder) : null) ?? '<path>';
}

/** A row's `output` or `screenshot` on disk: a relative path resolved against `outputs`; an older row's absolute path as recorded. */
export function keptPath(file, outputs = OUTPUTS) {
  if (file == null) return null;
  return path.isAbsolute(file) ? file : path.join(outputs, file);
}

/** The keyboard and focus checks, their test and the working builds beside it: answer-key material, out of every copy. */
export const BEHAVIOR_FILES = ['scripts/lib/eval-behavior.mjs', 'scripts/lib/eval-behavior.test.mjs', 'scripts/lib/__fixtures__/eval-behavior'];

/** The modules behind the two ui-sdk usage rules, which state both in their messages. */
const UI_SDK_RULE_MODULES = ['scripts/lib/ds-twins.mjs', 'scripts/lib/ds-twins.test.mjs'];

/** Paths the control arm removes: the harness's design-system surface. */
export const CONTROL_REMOVED = [
  'GLOSSARY.md',
  'docs/conventions/design-system-glossary.md',
  'scripts/check-ds-usage.test.mjs',
  'scripts/lib/ds-usage.test.mjs',
  'scripts/lib/__fixtures__/ds-usage',
  'design-system/agent-views',
  'design-system/guidelines',
  'design-system/figma',
  'docs/connectors/storybook-mcp.md',
  'docs/engineering/coding.md',
  'docs/engineering/ds-usage-rules.md',
  // Which PLUS component to use for each ui-sdk one, and the script that writes the table.
  'docs/engineering/ui-sdk.md',
  'docs/engineering/ui-sdk-parts.md',
  'scripts/generate-plus-twins.mjs',
  'scripts/generate-plus-twins.test.mjs',
  ...UI_SDK_RULE_MODULES,
  'scripts/check-ds-usage.mjs',
  'scripts/lib/ds-usage.mjs',
  'scripts/baselines/ds-usage.json',
  'skills',
  '.claude/skills',
  '.cursor',
  '.codex',
];

/**
 * What the checker-removed arm takes out of the copy: the checker, its rules,
 * its baseline and the copy's own post-edit hook, which could no longer load
 * a checker. The hook that runs instead lives in this checkout.
 */
export const CHECKER_REMOVED = ['scripts/check-ds-usage.test.mjs', 'scripts/lib/ds-usage.test.mjs', 'scripts/lib/__fixtures__/ds-usage', 'scripts/check-ds-usage.mjs', 'scripts/lib/ds-usage.mjs', ...UI_SDK_RULE_MODULES, 'scripts/baselines/ds-usage.json', '.cursor/hooks/ds-usage'];

/**
 * The control arm's AGENTS.md: the title and the Identity section, without
 * the lines that route design-system claims. Everything after Identity (the
 * skills, agents, conventions, hard rules and loading table)
 * is the harness, and the control arm has none.
 */
export function controlAgents(text) {
  const start = text.indexOf('\n## Identity');
  const next = text.indexOf('\n## ', start + 1);
  const title = text.match(/^# .*$/m)[0];
  // The opening paragraph says what the repo is; the bullets route claims to
  // the harness's sources, and those routes are what control lacks.
  const identity = text
    .slice(start, next === -1 ? undefined : next)
    .split('\n')
    .filter((line) => !(line.startsWith('- ') && /storybook|design-system|\bDS\b|blueprint|Roadmap|GLOSSARY|ADR-|agents\//i.test(line)))
    .join('\n');
  return `${title}\n${identity.trimEnd()}\n`;
}

const sha256 = (text) => createHash('sha256').update(text).digest('hex');

/** The judge prompt and its hash; a changed prompt is a different judge. */
export function judgePrompt(repoRoot = REPO_ROOT) {
  const text = fs.readFileSync(path.join(repoRoot, SCENARIOS, 'judge.md'), 'utf8');
  return { text, sha: sha256(text).slice(0, 12) };
}

/** Every regular file under a folder, symlinks and `node_modules` skipped, sorted. */
function filesUnder(dir) {
  const out = [];
  const walk = (d) => {
    for (const entry of fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
      if (entry.name === 'node_modules' || entry.isSymbolicLink()) continue;
      const abs = path.join(d, entry.name);
      if (entry.isDirectory()) walk(abs);
      else if (entry.isFile()) out.push(abs);
    }
  };
  walk(dir);
  return out;
}

/** Hash of the scenarios as read: the briefs, template and judge come from the working tree. */
export function scenariosSha(repoRoot = REPO_ROOT) {
  const root = path.join(repoRoot, SCENARIOS);
  const hash = createHash('sha256');
  for (const file of filesUnder(root).filter((f) => !['expected.json', 'reference.png'].includes(path.basename(f)))) {
    hash.update(path.relative(root, file)).update(fs.readFileSync(file));
  }
  return hash.digest('hex').slice(0, 12);
}

/**
 * Hash of a task's answer key (`expected.json`), or null where it has none.
 * `scenariosSha` leaves the key out, so a row carries this to say which key
 * its checker-scored fit was scored against.
 */
export function expectedSha(task, repoRoot = REPO_ROOT) {
  const file = path.join(repoRoot, SCENARIOS, String(task ?? ''), 'expected.json');
  if (!task || !fs.existsSync(file)) return null;
  return sha256(fs.readFileSync(file)).slice(0, 12);
}

/**
 * Hash of the build prompt every arm is given, with the task held as the
 * placeholder `<task>`: the task names only its folder, so every task and arm
 * of a round runs under one hash, and a reworded prompt is a different one.
 */
export function buildPromptSha(prompt = BUILD_PROMPT) {
  return sha256(prompt('<task>')).slice(0, 12);
}

/** Every hash a new row records of what it ran under: the scenarios, the task's answer key, the judge prompt and the build prompt. */
export const rowHashes = ({ task, scenarios, judge, buildPrompt, repoRoot = REPO_ROOT }) => ({
  scenarios_sha: scenarios,
  expected_sha: expectedSha(task, repoRoot),
  judge_sha: judge.sha,
  build_prompt_sha: buildPrompt,
});

/** What a row ran under that its `harness_commit` does not say: the build prompt, and the checkout that built it. */
const RAN_UNDER = ['build_prompt_sha', 'built_at'];

/**
 * Per round (one `harness_commit` and model, as `compare` takes a round), the
 * build prompts and building checkouts its finished builds ran under, counted
 * across arms; `rejudge` rows and errored builds are left out, as `compare`
 * leaves them. A row from before a field counts as not recorded: neither the
 * same value nor a different one, so only two recorded values in one round
 * are a difference and warn. Rounds that differ from each other do not. Null
 * when no row is counted.
 */
export function ranUnder(rows) {
  const rounds = {};
  for (const row of rows) {
    if (row.agent_error || row.rejudge) continue;
    const round = (rounds[`${row.harness_commit ?? 'unknown'} ${row.model ?? 'unknown'}`] ??= Object.fromEntries(RAN_UNDER.map((f) => [f, { recorded: {}, not_recorded: 0 }])));
    for (const field of RAN_UNDER) {
      const value = row[field];
      if (value == null) round[field].not_recorded += 1;
      else round[field].recorded[value] = (round[field].recorded[value] ?? 0) + 1;
    }
  }
  if (!Object.keys(rounds).length) return null;
  const warnings = [];
  for (const [name, round] of Object.entries(rounds)) {
    for (const field of RAN_UNDER) {
      const seen = Object.keys(round[field].recorded).sort();
      if (seen.length > 1) warnings.push(`round ${name} ran under ${seen.length} values of ${field} (${seen.join(', ')}); compare rows with one ${field}`);
    }
  }
  return { rounds, differs: warnings.length > 0, ...(warnings.length ? { warnings } : {}) };
}

/** True when a row was scored against the answer key this checkout holds; a row from before `expected_sha` never is. */
export const keyMatches = (row, repoRoot = REPO_ROOT) => row?.expected_sha != null && row.expected_sha === expectedSha(row.task, repoRoot);

/**
 * Inject the shared font and Font Awesome Free `<link>` tags from
 * `.storybook/preview-head.html` into an HTML document's `<head>`.
 */
export function withHeadLinks(html, repoRoot = REPO_ROOT) {
  const links = headLinks(repoRoot).filter((link) => !html.includes(link));
  if (!links.length) return html;
  const block = links.map((link) => `    ${link}`).join('\n');
  return /<\/head>/i.test(html) ? html.replace(/([ \t]*)<\/head>/i, (_, indent) => `${block}\n${indent}</head>`) : `${block}\n${html}`;
}

/** Ensure `folder/index.html` loads the shared fonts and Font Awesome Free links. */
export function ensureHeadLinks(folder, repoRoot = REPO_ROOT) {
  const index = path.join(folder, 'index.html');
  if (!fs.existsSync(index)) return;
  const current = fs.readFileSync(index, 'utf8');
  const next = withHeadLinks(current, repoRoot);
  if (next !== current) fs.writeFileSync(index, next);
}

/** The headings of a Markdown page, without their `{#anchor}`. */
const headingsOf = (text) => new Set([...text.matchAll(/^#{1,6} (.+?)(?: \{#[^}]+\})?\s*$/gm)].map((m) => m[1]));

/**
 * Load a task's answer key (`expected.json`), or `null` when the task has none. Throws when an item
 * lacks its citation or cites a page or heading that is no longer there.
 */
export function expectedFor(task, repoRoot = REPO_ROOT) {
  if (!task) return null;
  const file = path.join(repoRoot, SCENARIOS, task, 'expected.json');
  if (!fs.existsSync(file)) return null;
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  // `flow` names the coded Flow that implements this brief, when one does: such a brief is not held out from the flows.
  if (data.flow != null) {
    const flows = JSON.parse(fs.readFileSync(path.join(repoRoot, DS_INDEX_FILE), 'utf8')).flows ?? [];
    if (!flows.some((f) => f.name === data.flow)) throw new Error(`${task}/expected.json: flow "${data.flow}" is not a flow in the design-system index`);
  }
  for (const key of ['screens', 'patterns', 'required_placements', 'against_placements']) {
    if (!Array.isArray(data[key])) throw new Error(`${task}/expected.json: missing ${key} array`);
    for (const item of data[key]) {
      if (!item?.id) throw new Error(`${task}/expected.json: item in ${key} missing id`);
      if (!item.page && !(Array.isArray(item.pages) && item.pages.length)) {
        throw new Error(`${task}/expected.json: item ${item.id} in ${key} missing page citation`);
      }
      if (!item.section || typeof item.section !== 'string') {
        throw new Error(`${task}/expected.json: item ${item.id} in ${key} missing section citation`);
      }
      // A cited page and heading must still be there: a page that was rewritten leaves the key pointing at nothing.
      const cited = item.page ?? item.pages[0];
      const page = path.join(repoRoot, cited);
      if (!fs.existsSync(page)) throw new Error(`${task}/expected.json: item ${item.id} in ${key} cites ${cited}, which does not exist`);
      if (!headingsOf(fs.readFileSync(page, 'utf8')).has(item.section)) {
        throw new Error(`${task}/expected.json: item ${item.id} in ${key} cites "${item.section}", which is not a heading of ${cited}`);
      }
      // A component this key asks for must still be one, so a rename cannot leave a build nothing to match.
      if (item.check?.kind === 'built-on') {
        const known = contextOf(repoRoot).components;
        const gone = (item.check.components ?? []).filter((name) => !known.has(name));
        if (gone.length) throw new Error(`${task}/expected.json: item ${item.id} in ${key} names ${gone.join(', ')}, which the design system does not have`);
      }
    }
  }
  return data;
}
export const loadExpected = expectedFor;

/**
 * The tasks an arm that keeps the Flow source (`FLOW_SOURCE_ARMS`) may not run: a brief a flow implements would be
 * answered by copying the flow, which measures nothing about briefs no flow covers.
 */
export function notHeldOut(tasks, repoRoot = REPO_ROOT) {
  return tasks.filter((task) => expectedFor(task, repoRoot)?.flow != null);
}

/** Throws when an arm that keeps the Flow source is asked to run a task a flow implements. */
export function refuseNotHeldOut(arms, tasks, repoRoot = REPO_ROOT) {
  const flowArms = arms.filter((arm) => FLOW_SOURCE_ARMS.includes(arm));
  if (!flowArms.length) return;
  const covered = notHeldOut(tasks, repoRoot);
  if (covered.length) throw new Error(`${flowArms.join(', ')}: ${covered.join(', ')} ${covered.length === 1 ? 'is' : 'are'} implemented by a flow (\`flow\` in expected.json), so not held out; drop ${covered.length === 1 ? 'it' : 'them'} from --tasks`);
}

/** Every expected item in an answer key, in section order. */
export function expectedItems(expected) {
  if (!expected) return [];
  const withKind = (item, kind) => ({
    ...item,
    kind,
    page: item.page ?? item.pages?.[0] ?? null,
    section: item.section ?? kind,
    scoring: item.scoring ?? 'judge',
  });
  return [
    ...(expected.screens ?? []).map((s) => withKind(s, 'screen')),
    ...(expected.patterns ?? []).map((p) => withKind(p, 'pattern')),
    ...(expected.required_placements ?? []).map((r) => withKind(r, 'required_placement')),
    ...(expected.against_placements ?? []).map((a) => withKind(a, 'against_placement')),
  ];
}

function copyDir(from, to) {
  for (const file of filesUnder(from)) {
    const target = path.join(to, path.relative(from, file));
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(file, target);
  }
}

const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const writeJson = (file, value) => fs.writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);
const isDsHook = (hook) => /ds-usage\/post-edit\.mjs/.test(hook.command ?? '');

/** Drop the `check:ds-usage` script from a copy's package.json. */
function dropCheckerScript(root) {
  const pkg = path.join(root, 'package.json');
  const manifest = readJson(pkg);
  delete manifest.scripts?.['check:ds-usage'];
  writeJson(pkg, manifest);
}

/**
 * Rewrite the post-edit hook in a copy's Claude Code and Cursor wiring:
 * `swap(hook)` returns the hook to keep in its place, or null to drop it.
 * Every other hook stays as it was.
 */
function rewireDsHook(root, swap) {
  const settings = path.join(root, '.claude/settings.json');
  if (fs.existsSync(settings)) {
    const parsed = readJson(settings);
    for (const [event, groups] of Object.entries(parsed.hooks ?? {})) {
      parsed.hooks[event] = groups
        .map((group) => ({ ...group, hooks: group.hooks.map((h) => (isDsHook(h) ? swap(h) : h)).filter(Boolean) }))
        .filter((group) => group.hooks.length);
    }
    writeJson(settings, parsed);
  }
  // Cursor's wiring only logs and no eval run uses Cursor; it goes in both arms, so no copy points at a hook it lacks.
  const cursor = path.join(root, '.cursor/hooks.json');
  if (fs.existsSync(cursor)) {
    const parsed = readJson(cursor);
    for (const [event, hooks] of Object.entries(parsed.hooks ?? {})) parsed.hooks[event] = hooks.filter((h) => !isDsHook(h));
    writeJson(cursor, parsed);
  }
}

/**
 * The rules a copy without containers cannot meet are off for its post-edit
 * hook, as they are for its scoring (`rulesOffFor`). The copy's own hook reads
 * the switch; a copy whose hook is missing or cannot read it (a `--ref` from
 * before it) stops, so no row records rules off that its hook never turned
 * off. The arms with the harness out (`control`, `BARE_ARMS`) have no hook.
 */
export function turnRulesOffInHook(into, arm) {
  const off = rulesOffFor(arm);
  if (!off.length || NO_HARNESS_ARMS.includes(arm)) return;
  const hookFile = path.join(into, '.cursor/hooks/ds-usage/post-edit.mjs');
  if (!fs.existsSync(hookFile) || !fs.readFileSync(hookFile, 'utf8').includes('DS_USAGE_RULES_OFF')) throw new Error(`${arm}: the copy's post-edit hook cannot turn rules off (DS_USAGE_RULES_OFF); pick a --ref that has it`);
  rewireDsHook(into, (h) => ({ ...h, command: `DS_USAGE_RULES_OFF=${off.join(',')} ${h.command}` }));
}

/**
 * A plain copy of the repo at `ref` for one arm, with the task's starting
 * folder at `prototypes/eval-<task>/`. Returns the copy's root and the folder.
 */
export function prepare({ repoRoot = REPO_ROOT, ref, arm, task, into }) {
  fs.mkdirSync(into, { recursive: true });
  const tar = execFileSync('git', ['-C', repoRoot, 'archive', '--format=tar', ref], { maxBuffer: 1 << 30 });
  execFileSync('tar', ['-x', '-C', into], { input: tar });
  for (const link of ['node_modules', 'design-system/node_modules']) {
    const target = path.join(repoRoot, link);
    if (fs.existsSync(target)) fs.symlinkSync(fs.realpathSync(target), path.join(into, link));
  }
  // Each layer is on the ladder from `code-only` up: Flow views are kept by `templates-flows` and `with-flows` only; container docs by every arm but `code-only` and `essentials`; pattern docs by every arm but `code-only`, `essentials` and `templates-flows`.
  // Container and Flow source, and what shows a container in use, arrive with `templates-flows` too; the bare arms also lose the usage material beside the source.
  // `code-all`, off the ladder, is `code-only` with the container and Flow source left in: it keeps the Flow source without the views and loses every doc layer.
  const stripLayers = () => {
    if (!FLOW_SOURCE_ARMS.includes(arm)) stripFlowSource(into);
    if (!FLOW_KEEPING_ARMS.includes(arm)) stripFlowViews(into);
    if (NO_CONTAINER_DOC_ARMS.includes(arm)) stripContainers(into);
    if (NO_PATTERN_DOC_ARMS.includes(arm)) stripPatterns(into);
    if (NO_OTHER_PROTOTYPE_ARMS.includes(arm)) stripOtherPrototypes(into);
    if (NO_CONTAINER_SOURCE_ARMS.includes(arm)) {
      const cut = stripContainerSource(into);
      stripContainerLookup(into);
      stripContainerBoundEntries(into, cut);
    }
    if (BARE_ARMS.includes(arm)) stripUsage(into);
  };
  // The bare arms are cut while the copy still has the index: the cuts read the page titles from it, so the copy's other docs lose the same pointers `essentials` loses. `control` is cut after its harness is out, as it always was.
  if (BARE_ARMS.includes(arm)) stripLayers();
  if (NO_HARNESS_ARMS.includes(arm)) {
    for (const rel of CONTROL_REMOVED) fs.rmSync(path.join(into, rel), { recursive: true, force: true });
    const agents = path.join(into, 'AGENTS.md');
    fs.writeFileSync(agents, controlAgents(fs.readFileSync(agents, 'utf8')));
    // `check:ds-usage` is the harness's definition of an escape; its script is gone.
    dropCheckerScript(into);
    // The project hooks are the uno-prototype gate, part of the harness; their
    // scripts went with `.cursor`, so the control arm drops the hooks too.
    const settings = path.join(into, '.claude/settings.json');
    if (fs.existsSync(settings)) {
      const parsed = JSON.parse(fs.readFileSync(settings, 'utf8'));
      delete parsed.hooks;
      fs.writeFileSync(settings, `${JSON.stringify(parsed, null, 2)}\n`);
    }
  }
  // `code-all` also loses the lookup and the guidance the harness cut leaves; `code-only` keeps them, as its rows were built.
  if (arm === CODE_ALL_ARM) stripGuidanceLeft(into);
  // hook-off: the checker stays in reach, and nothing runs it after an edit.
  if (arm === 'hook-off') rewireDsHook(into, () => null);
  // checker-removed: the agent cannot run the checker, and the hook still scores
  // each edit. The hook runs from this checkout (whose `scripts` and `.cursor`
  // are denied to Read) with the copy as the repo it checks.
  if (arm === 'checker-removed') {
    for (const rel of CHECKER_REMOVED) fs.rmSync(path.join(into, rel), { recursive: true, force: true });
    dropCheckerScript(into);
    const hook = path.join(repoRoot, '.cursor/hooks/ds-usage/post-edit.mjs');
    rewireDsHook(into, (h) => ({ ...h, command: `DS_USAGE_ROOT="$CLAUDE_PROJECT_DIR" node "${hook}"` }));
  }
  if (!BARE_ARMS.includes(arm)) stripLayers();
  turnRulesOffInHook(into, arm);
  // Eval implementation and tests are answer-key material in every arm.
  for (const rel of ['scripts/eval-ds-usage.mjs', 'scripts/eval-ds-usage.test.mjs', 'scripts/lib/gemini-agent.mjs', 'scripts/lib/gemini-agent.test.mjs', 'scripts/lib/codex-agent.mjs', 'scripts/lib/codex-agent.test.mjs', ...BEHAVIOR_FILES]) fs.rmSync(path.join(into, rel), { recursive: true, force: true });
  // The scenarios are the answer key's neighbors; neither arm sees them.
  fs.rmSync(path.join(into, 'docs/evals'), { recursive: true, force: true });
  const folder = path.join(into, 'prototypes', `eval-${task}`);
  copyDir(path.join(repoRoot, SCENARIOS, '_template'), folder);
  copyDir(path.join(repoRoot, SCENARIOS, task), folder);
  fs.rmSync(path.join(folder, 'expected.json'), { force: true });
  fs.rmSync(path.join(folder, 'reference.png'), { force: true });
  ensureHeadLinks(folder, repoRoot);
  return { root: into, folder };
}

/**
 * Escapes in a built prototype, by rule, scored by this checkout's rules, and
 * the warnings beside them, by rule too. The template's own files are scored;
 * they carry none.
 *
 * `layoutFormula` is `ds/page-starts-from-pattern` read as a verdict: true
 * when no page-level module of the build starts from a hand-styled container,
 * false when one does, null when no page-level module renders an element to
 * judge (an `App` that still returns `null`), and null too when that rule is off.
 *
 * `rulesOff` are rules not scored: the rules a copy without containers cannot
 * meet (`rulesOffFor`). Their findings are neither escapes nor warnings.
 */
export function score({ repoRoot = REPO_ROOT, folder, label, rulesOff = [] }) {
  const ctx = contextOf(repoRoot);
  const files = filesUnder(folder).map((abs) => ({
    path: `${label}/${path.relative(folder, abs).split(path.sep).join('/')}`,
    text: fs.readFileSync(abs, 'utf8'),
  }));
  const pages = pagesOf(files);
  const off = new Set(rulesOff);
  const findings = files.flatMap((file) => escapesIn({ ...file, page: pages.has(file.path) }, ctx)).filter((f) => !off.has(f.rule));
  const judged = !off.has('ds/page-starts-from-pattern') && files.some((file) => pages.has(file.path) && /\.[jt]sx$/.test(file.path) && pageRootOf(blankComments(file.text)));
  const shells = findings.some((f) => f.rule === 'ds/page-starts-from-pattern');
  const byRule = {};
  const warnByRule = {};
  for (const f of findings) {
    const tally = f.level === 'fail' ? byRule : warnByRule;
    tally[f.rule] = (tally[f.rule] ?? 0) + 1;
  }
  const escapes = findings.filter((f) => f.level === 'fail').length;
  return { escapes, warnings: findings.length - escapes, byRule, warnByRule, layoutFormula: shells ? false : judged ? true : null };
}

/**
 * The escapes a task's folder holds before any agent touches it: the template
 * and the task's own files, scored as `score` scores a build.
 */
export function seedScore({ repoRoot = REPO_ROOT, task, rulesOff = [] }) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `ds-eval-seed-${task}-`));
  try {
    copyDir(path.join(repoRoot, SCENARIOS, '_template'), dir);
    copyDir(path.join(repoRoot, SCENARIOS, task), dir);
    fs.rmSync(path.join(dir, 'expected.json'), { force: true });
    fs.rmSync(path.join(dir, 'reference.png'), { force: true });
    ensureHeadLinks(dir, repoRoot);
    return score({ repoRoot, folder: dir, label: `eval-${task}`, rulesOff });
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

const DISALLOWED = ['Skill', 'Agent', 'Task', 'WebFetch', 'WebSearch'];

/**
 * Keeps the agent inside its copy: edits outside the working directory are
 * refused in `acceptEdits` mode with no one to approve them, and Bash runs in
 * the sandbox, which writes only inside the working directory.
 */
/**
 * Paths in this checkout an agent could read its way into (the copy's
 * `node_modules` link points here): the harness, and every worktree under
 * `.claude/`. Permission rules deny them to the Read, Grep and Glob tools.
 * A Bash read is not stopped (probed 2026-11-07: `head` on the checkout's
 * AGENTS.md succeeded under the sandbox), so `reachedCheckout` measures it
 * from the run's own tool calls instead, and the ledger flags the run.
 */
export const DENIED_READS = ['AGENTS.md', 'CLAUDE.md', 'design-system/agent-views', 'design-system/guidelines', 'design-system/figma', 'docs', 'skills', '.claude', '.cursor', '.codex', 'scripts'];

/**
 * An arm's own permission denials in its copy at `root`. checker-removed
 * denies the checker's paths (gone from the copy already) and its npm script,
 * so a run that goes looking is refused rather than surprised.
 */
export function armDenies(arm, root) {
  if (arm !== 'checker-removed') return [];
  return [...CHECKER_REMOVED.flatMap((rel) => [`Read(/${path.join(root, rel)})`, `Read(/${path.join(root, rel)}/**)`]), 'Bash(npm run check:ds-usage:*)'];
}

export function confined(repoRoot = REPO_ROOT, extra = []) {
  const deny = DENIED_READS.flatMap((rel) => {
    const abs = path.join(repoRoot, rel);
    return [`Read(/${abs})`, `Read(/${abs}/**)`];
  }).concat(extra);
  return JSON.stringify({
    permissions: { deny },
    sandbox: {
      enabled: true,
      autoAllowBashIfSandboxed: true,
      allowUnsandboxedCommands: false,
    },
  });
}

/** Each JSON line a `stream-json` run printed. */
const events = (stdout) =>
  String(stdout ?? '')
    .split('\n')
    .map((line) => {
      try {
        return JSON.parse(line);
      } catch {
        return null;
      }
    })
    .filter((e) => e && typeof e === 'object');

/** The run's final result event, or an error record when it printed none. */
export function resultOf(out) {
  if (out.error) return { is_error: true, result: `spawn failed: ${out.error.message}` };
  const result = events(out.stdout).findLast((e) => e.type === 'result');
  if (result) return result;
  return { is_error: true, result: `exit ${out.status}: ${String(out.stderr || out.stdout || '').slice(-2000)}` };
}

/**
 * The tool calls of a run that name this checkout outside its `node_modules`:
 * an agent reading past its copy into the real harness. Empty for a clean run.
 */
export function reachedCheckout(stdout, repoRoot = REPO_ROOT) {
  const hits = [];
  for (const e of events(stdout)) {
    for (const part of e.type === 'assistant' ? e.message?.content ?? [] : []) {
      if (part.type !== 'tool_use') continue;
      const text = JSON.stringify(part.input ?? {});
      const named = new RegExp(`${repoRoot.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?=[/"\\s']|$)(/[^"\\s']*)?`, 'g');
      const outside = [...text.matchAll(named)].some(([, rest = '']) => !/^\/(?:design-system\/)?node_modules(?:\/|$)/.test(rest));
      if (outside) hits.push(`${part.name}: ${text.slice(0, 200)}`);
    }
  }
  return hits;
}

/**
 * What a judge reached past its bench copy `bench`: a call naming this
 * checkout (`reachedCheckout`) and a Read of any file outside the bench. A
 * judge on the OpenAI CLI keeps its shell under `-s read-only`, which blocks
 * writes, not reads, so this is where its reach is caught.
 */
export function judgeReach(stdout, bench, repoRoot = REPO_ROOT) {
  const past = readSet(stdout, bench).files.filter((file) => path.isAbsolute(file) || file === '<path>' || /^[A-Za-z]:[\\/]/.test(file));
  return [...reachedCheckout(stdout, repoRoot), ...past.map((file) => `Read: ${file}`)];
}

/** A judge verdict, or a judge error in its place when the judge reached past its bench copy. */
export function failIfReached(verdict, reached = []) {
  if (!reached.length) return verdict;
  return { gap_named: null, escalated: null, rendered: null, reason: `judge reached past its bench copy: ${reached[0]}`, judge_error: true };
}

/** How many shell commands a Codex run's parser could not attribute to files, summed from its tool calls. */
export const unparsedReads = (stdout) => toolCalls(stdout).reduce((n, call) => n + (call.unparsed ?? 0), 0);

/** The tool calls of a run, in order: `{name, input}`. */
const toolCalls = (stdout) =>
  events(stdout).flatMap((e) => (e.type === 'assistant' ? e.message?.content ?? [] : []).filter((part) => part.type === 'tool_use'));

/**
 * What a run read: the files it opened with Read, relative to its copy, in
 * first-read order, and the lookups it ran (Grep, Glob, Bash). Its own task
 * folder is left out of `files`; the brief and the build are not the harness.
 * A home-folder path outside the copy is recorded as `<path>` (`publicReadEntry`).
 */
export function readSet(stdout, root) {
  const roots = [root];
  try {
    roots.push(fs.realpathSync(root));
  } catch {
    // a root that is gone (a test, or a copy already removed) is matched as given
  }
  const rel = (p = '') => {
    for (const r of roots) if (p === r || p.startsWith(`${r}/`)) return p.slice(r.length + 1) || '.';
    return p;
  };
  const files = [];
  const lookups = [];
  const afterFiles = [];
  const afterLookups = [];
  let wrote = false;
  // Every entry goes through `publicReadEntry`: a path outside the copy that names the account becomes `<path>`.
  const lookup = (entry) => {
    const clean = publicReadEntry(entry);
    lookups.push(clean);
    if (wrote) afterLookups.push(clean);
  };
  for (const { name, input = {}, unmapped } of toolCalls(stdout)) {
    if (name === 'Write' || name === 'Edit' || name === 'NotebookEdit') {
      wrote = true;
    } else if (name === 'Read') {
      const file = publicReadEntry(rel(input.file_path));
      if (!/^prototypes\/eval-/.test(file) && !files.includes(file)) {
        files.push(file);
        if (wrote) afterFiles.push(file);
      }
    } else if (name === 'Grep') {
      lookup(`Grep ${input.pattern}${input.path ? ` in ${rel(input.path)}` : ''}`);
    } else if (name === 'Glob') {
      lookup(`Glob ${input.pattern}${input.path ? ` in ${rel(input.path)}` : ''}`);
    } else if (name === 'Bash') {
      lookup(`Bash ${String(input.command ?? '').slice(0, 160)}`);
    } else if (name.startsWith('mcp_') || unmapped) {
      // A lookup tool by its own name; any other MCP tool, or a Gemini tool no mapping knows, under its raw name, so it is kept, not dropped.
      lookup(`${name.startsWith('mcp__plus-ds__') ? name.slice('mcp__plus-ds__'.length) : name} ${JSON.stringify(input).slice(0, 160)}`);
    }
  }
  return afterFiles.length || afterLookups.length
    ? { files, lookups, after_write: { files: afterFiles, lookups: afterLookups } }
    : { files, lookups };
}

/**
 * On a lookup arm, whether the run recorded no `ds_*` call: true flags a run
 * whose lookup calls went unrecorded or never happened. Undefined on any other arm.
 */
export function lookupUnrecorded(arm, read) {
  if (!LOOKUP_ARMS.includes(arm)) return undefined;
  return !(read?.lookups ?? []).some((l) => /^ds_[a-z]+ /.test(l));
}

/**
 * Write a build's result and, for a Gemini or Codex build, its raw event
 * stream into the kept folder (outside the repo). The result (its error text
 * included) and the stream are redacted again here, so nothing reaches disk
 * unredacted whatever the runner handed back.
 */
export function keepRun({ kept, build, env = process.env }) {
  fs.writeFileSync(path.join(kept, 'agent-result.json'), redactSecrets(JSON.stringify(build.result, null, 2), env));
  if (build.transcript != null) fs.writeFileSync(path.join(kept, 'transcript.jsonl'), redactSecrets(build.transcript, env));
}

/** The CLI a model runs on. */
export const engineOf = (model) => (isGemini(model) ? 'gemini' : isCodex(model) ? 'codex' : 'claude');

/** One judge or build receipt in USD on its model's engine: 0 for no call, null when unknown. A Claude receipt carries the CLI's own figure. */
export function estimateFor(model, usage) {
  if (!usage) return 0;
  const engine = engineOf(model);
  return engine === 'gemini' ? estimateGeminiCost(usage) : engine === 'codex' ? estimateCodexCost(model, usage) : usage.cost_usd ?? null;
}

/** A sum that stays unknown when any part is. */
const sumOrNull = (...parts) => (parts.some((p) => p == null) ? null : Number(parts.reduce((a, b) => a + b, 0).toFixed(8)));

/**
 * The fields only a Gemini row carries: usage receipts, the cost estimate, the sign-in and the CLI version.
 * The estimate counts the judges only when they ran on Gemini too (`judgeModel`, the build's by default).
 */
export function geminiRowFields({ cliVersion, buildUsage, judgeUsage, fitUsage, judgeModel, env = process.env }) {
  const buildEstimate = estimateGeminiCost(buildUsage);
  const judgeEstimate = judgeModel && !isGemini(judgeModel) ? 0 : (judgeUsage ? estimateGeminiCost(judgeUsage) : 0) + (fitUsage ? estimateGeminiCost(fitUsage) : 0);
  return {
    judge_usage: judgeUsage,
    fit_judge_usage: fitUsage,
    estimated_cost_usd: buildEstimate == null ? null : Number((buildEstimate + judgeEstimate).toFixed(8)),
    vertex_price: GEMINI_PRICE,
    gemini_auth: geminiAuth(env),
    gemini_cli_version: cliVersion ?? null,
    protocol: 'gemini-r1-isolated-v1',
  };
}

/**
 * The fields only a Codex row carries: usage receipts, the cost estimate at
 * the stated price (`CODEX_PRICE`), the sign-in and the CLI version. The
 * estimate counts the judges only when they ran on Codex too.
 */
export function codexRowFields({ model, judgeModel = model, cliVersion, buildUsage, judgeUsage = null, fitUsage = null, env = process.env, codexLogin = false }) {
  const auth = codexAuth(env, { login: codexLogin });
  const judges = isCodex(judgeModel) ? [estimateFor(judgeModel, judgeUsage), estimateFor(judgeModel, fitUsage)] : [];
  return {
    judge_usage: judgeUsage,
    fit_judge_usage: fitUsage,
    // A subscription run is billed no per-token price, so it has no estimate.
    estimated_cost_usd: auth === 'chatgpt-login' ? null : sumOrNull(estimateCodexCost(model, buildUsage), ...judges),
    codex_price: CODEX_PRICE[model] ?? null,
    codex_auth: auth,
    codex_cli_version: cliVersion ?? null,
    protocol: 'codex-r1-isolated-v1',
  };
}

/**
 * A row's sign-in and cost fields, by the build's engine: a Claude row records
 * the sign-in `claudeGate` chose and the CLI version (`readClaudeVersion`); a
 * Gemini row carries `geminiRowFields`, a Codex row `codexRowFields`. A judge
 * on another engine adds that engine's sign-in and its own estimate
 * (`judge_estimated_cost_usd`), kept apart from the build's.
 */
export function rowAuth({ model, judgeModel = model, claudeAuth, claudeCliVersion, env = process.env, codexLogin = false, ...rest }) {
  const claude = { claude_auth: claudeAuth ?? null, claude_cli_version: claudeCliVersion ?? null };
  const engine = engineOf(model);
  const build = engine === 'gemini' ? geminiRowFields({ ...rest, judgeModel, env }) : engine === 'codex' ? codexRowFields({ ...rest, model, judgeModel, env, codexLogin }) : claude;
  const judgeEngine = engineOf(judgeModel);
  if (judgeEngine === engine) return build;
  const judgeSignIn = judgeEngine === 'claude' ? claude : judgeEngine === 'gemini' ? { gemini_auth: geminiAuth(env) } : { codex_auth: codexAuth(env, { login: codexLogin }) };
  return {
    ...build,
    ...judgeSignIn,
    judge_usage: rest.judgeUsage ?? null,
    fit_judge_usage: rest.fitUsage ?? null,
    judge_estimated_cost_usd: judgeEngine === 'codex' && judgeSignIn.codex_auth === 'chatgpt-login' ? null : sumOrNull(estimateFor(judgeModel, rest.judgeUsage), estimateFor(judgeModel, rest.fitUsage)),
  };
}

const normPage = (p = '') =>
  String(p)
    .replace(/^\/+/, '')
    .replace(/^design-system\/agent-views\/pages\//, 'design-system/agent-views/');

const pageMatchesFile = (expectedPage, file) => {
  const exp = normPage(expectedPage);
  const got = normPage(file);
  if (exp === got) return true;
  // Also match the authored MDX source for the same container or pattern page.
  const patMdx = /^design-system\/agent-views\/patterns\/([A-Za-z0-9]+)\.md$/.exec(exp);
  if (patMdx && got === `design-system/src/storybook-docs/patterns/${patMdx[1]}/${patMdx[1]}.mdx`) return true;
  const tplMdx = /^design-system\/agent-views\/(?:templates|containers)\/([A-Za-z0-9]+)\.md$/.exec(exp);
  if (tplMdx && (got === `design-system/src/storybook-docs/templates/${tplMdx[1]}.mdx` || got === `design-system/src/storybook-docs/containers/${tplMdx[1]}.mdx` || got === `${containerFolder(tplMdx[1])}/${tplMdx[1]}.mdx`)) return true;
  const compTpl = /^design-system\/src\/components\/(?:containers|text-and-data-display)\/([A-Za-z0-9]+)\/index\.md$/.exec(exp);
  if (compTpl && got === `${containerFolder(compTpl[1])}/${compTpl[1]}.mdx`) return true;
  return false;
};

const guideTopicsFromLookup = (lookup = '') => {
  const s = String(lookup);
  if (s.startsWith('ds_guide ')) {
    try {
      const arg = JSON.parse(s.slice('ds_guide '.length));
      if (arg?.topic) return [String(arg.topic).trim().toLowerCase()];
    } catch {
      const m = /"topic"\s*:\s*"([^"]+)"/.exec(s);
      if (m) return [m[1].trim().toLowerCase()];
    }
  }
  const bash = /^Bash\s+.*\b(?:ds(?:\.mjs)?|plus-ds)(?:\s+--)?\s+guide\s+["']?([a-z0-9-]+)["']?/i.exec(s);
  return bash ? [bash[1].toLowerCase()] : [];
};

/**
 * Deterministic reach from `read_set` against the task's answer key (`expected`):
 * did the run open (`Read`) or `ds guide` the expected Container and Pattern
 * pages, and was that before its first write. Returns `null` when no answer
 * key exists.
 */
export function reach(read, expected) {
  if (!expected || !read) return null;
  const files = read.files ?? [];
  const lookups = read.lookups ?? [];
  const afterFileSet = new Set(read.after_write?.files ?? []);
  const beforeFiles = read.before_write?.files ?? files.filter((f) => !afterFileSet.has(f));
  let beforeLookups;
  if (read.before_write?.lookups) {
    beforeLookups = read.before_write.lookups;
  } else if (read.after_write?.lookups) {
    const afterCount = read.after_write.lookups.length;
    beforeLookups = afterCount ? lookups.slice(0, Math.max(0, lookups.length - afterCount)) : lookups;
  } else {
    // Legacy rows without `after_write`: slice before the first build or inline-code check.
    const firstWriteIdx = lookups.findIndex((l) => /^Write\b|^Edit\b|\bvite build\b|\besbuild\b|^ds_check\s+\{.*"code"/.test(l));
    beforeLookups = firstWriteIdx === -1 ? lookups : lookups.slice(0, firstWriteIdx);
  }
  // `ds guide templates` is the same topic as `ds guide containers` (the lookup keeps the old word as an alias), and a stored row may hold either.
  const withAlias = (topics) => { for (const [a, b] of [['templates', 'containers'], ['containers', 'templates']]) if (topics.has(a)) topics.add(b); return topics; };
  const allTopics = withAlias(new Set(lookups.flatMap(guideTopicsFromLookup)));
  const beforeTopics = withAlias(new Set(beforeLookups.flatMap(guideTopicsFromLookup)));

  const containerSpecs = [];
  for (const s of expected.screens ?? []) {
    const pages = s.pages ?? (s.page ? [s.page] : []);
    const guides = (s.guides ?? (s.guide ? [s.guide] : [])).map((g) => String(g).toLowerCase());
    for (const p of pages) {
      if (!containerSpecs.some((t) => t.page === p)) {
        const stem = path.basename(p, '.md') === 'index' ? path.basename(path.dirname(p)).replace(/^Pattern/, '').toLowerCase() : path.basename(p, '.md').toLowerCase();
        containerSpecs.push({ page: p, topics: [...new Set([stem, ...guides])] });
      }
    }
  }
  const patternSpecs = [];
  for (const p of expected.patterns ?? []) {
    if (!p.page) continue;
    const topics = [p.guide, ...(p.aliases ?? [])].filter(Boolean).map((g) => String(g).toLowerCase());
    if (!patternSpecs.some((x) => x.page === p.page)) patternSpecs.push({ page: p.page, topics });
  }

  const checkGroup = (specs) => {
    const exp = specs.map((s) => s.page);
    const hit = specs
      .filter((s) => files.some((f) => pageMatchesFile(s.page, f)) || s.topics.some((t) => allTopics.has(t)))
      .map((s) => s.page);
    const before = specs
      .filter((s) => beforeFiles.some((f) => pageMatchesFile(s.page, f)) || s.topics.some((t) => beforeTopics.has(t)))
      .map((s) => s.page);
    return { expected: exp, reached: hit, before_first_write: before };
  };

  // The result keeps its stored field name `templates` (ledger rows and the summary read it).
  const templates = checkGroup(containerSpecs);
  const patterns = checkGroup(patternSpecs);
  const allExpected = [...templates.expected, ...patterns.expected];
  const allReached = [...templates.reached, ...patterns.reached];
  const allBefore = [...templates.before_first_write, ...patterns.before_first_write];
  return {
    expected: allExpected,
    reached: allReached,
    before_first_write: allBefore,
    templates,
    patterns,
    hit: allReached.length > 0,
    all_before_write: allReached.length > 0 && allBefore.length === allReached.length,
  };
}

/**
 * An arm's MCP wiring in its copy at `root`: the `--mcp-config` the agent
 * starts with and the MCP tools it may call. A lookup arm runs the copy's own
 * `scripts/ds-mcp.mjs`, so the server answers from the commit under test;
 * every other arm gets no server. The `ds` command stays in every copy that
 * has it, as an npm script.
 */
export function lookupWiring(arm, root) {
  if (!LOOKUP_ARMS.includes(arm)) return { mcpConfig: '{"mcpServers":{}}', allowed: [] };
  const at = path.join(root, 'scripts/ds-mcp.mjs');
  if (!fs.existsSync(at)) throw new Error(`${arm}: the copy has no scripts/ds-mcp.mjs; pick a --ref that has the lookup`);
  // The real path: the server starts only when argv[1] is its own module URL, and the scratch dir is often a symlink (/var → /private/var).
  const server = fs.realpathSync(at);
  return {
    mcpConfig: JSON.stringify({ mcpServers: { 'plus-ds': { type: 'stdio', command: 'node', args: [server] } } }),
    allowed: LOOKUP_TOOLS.map((op) => `mcp__plus-ds__ds_${op}`),
  };
}

/** The `claude -p` arguments of one build or judge, with the setting sources the sign-in check reads. */
export function claudeArgs({ prompt, model, readOnly = false, deny = [], mcp }) {
  return [
    '-p',
    prompt,
    '--output-format',
    'stream-json',
    '--verbose',
    '--model',
    model,
    '--permission-mode',
    readOnly ? 'default' : 'acceptEdits',
    '--settings',
    confined(REPO_ROOT, deny),
    '--setting-sources',
    CLAUDE_SETTING_SOURCES,
    '--strict-mcp-config',
    '--mcp-config',
    mcp.mcpConfig,
    ...(mcp.allowed.length ? ['--allowedTools', ...mcp.allowed] : []),
    '--disallowedTools',
    ...(readOnly ? [...DISALLOWED, 'Write', 'Edit', 'NotebookEdit', 'Bash'] : DISALLOWED),
  ];
}

/** One headless agent run in `cwd`; returns its result (tokens, turns, cost), any reach into the checkout, and wall time. */
function agent({ cwd, prompt, model, readOnly = false, deny = [], mcp = lookupWiring('none', cwd), codexLogin = false }) {
  const args = claudeArgs({ prompt, model, readOnly, deny, mcp });
  const started = Date.now();
  const runner = { gemini: runGemini, codex: runCodex }[engineOf(model)];
  const out = runner
    ? runner({ cwd, prompt, model, readOnly, disallowed: DISALLOWED, deny, mcp, spawn: spawnSync, ...(engineOf(model) === 'codex' ? { codexLogin } : {}) })
    : spawnSync('claude', args, { cwd, encoding: 'utf8', maxBuffer: 1 << 28, timeout: 45 * 60 * 1000 });
  // A judge (read-only) is held to its bench copy; a build to this checkout.
  const reached = readOnly ? judgeReach(out.stdout, cwd) : reachedCheckout(out.stdout);
  return { result: resultOf(out), reached, read: readSet(out.stdout, cwd), unparsed: unparsedReads(out.stdout), wallMs: Date.now() - started, cliVersion: out.cliVersion ?? null, transcript: out.transcript ?? null };
}

/**
 * Every input the model saw: fresh input plus cache reads and cache writes.
 * Fresh input alone is a few dozen tokens a run, since nearly all of it is
 * cached, so it says nothing about cost.
 */
const totalInput = (fields) => {
  const parts = [fields.input_tokens, fields.cache_read_tokens, fields.cache_creation_tokens];
  return parts.every((n) => n == null) ? null : parts.reduce((sum, n) => sum + (n ?? 0), 0);
};

/** A result event's usage as ledger fields: the raw counts and their total. */
export function usageOf(r) {
  const raw = {
    input_tokens: r?.usage?.input_tokens ?? null,
    output_tokens: r?.usage?.output_tokens ?? null,
    cache_read_tokens: r?.usage?.cache_read_input_tokens ?? null,
    cache_creation_tokens: r?.usage?.cache_creation_input_tokens ?? null,
  };
  // The OpenAI CLI reports reasoning tokens beside its output count; kept so a later price can be applied to them.
  if (r?.usage?.reasoning_output_tokens != null) raw.reasoning_output_tokens = r.usage.reasoning_output_tokens;
  return { ...raw, total_input_tokens: totalInput(raw), turns: r?.num_turns ?? null, cost_usd: r?.total_cost_usd ?? null };
}

/** The page photographed while its keys were being pressed, in the kept folder beside `screenshot.png`. */
export const BEHAVIOR_SHOT = 'behavior.png';

/** An axe result as ledger fields: affected nodes in all, and by rule id. */
export function a11ySummary(results) {
  const by_rule = {};
  for (const v of results.violations ?? []) by_rule[v.id] = (by_rule[v.id] ?? 0) + (v.nodes?.length ?? 0);
  return { count: Object.values(by_rule).reduce((a, b) => a + b, 0), by_rule };
}

const loadBrowserTools = async () => ({ chromium: (await import('playwright')).chromium, vite: await import('vite') });

/** The command that installs the browser the render step needs. */
export const INSTALL_BROWSER = 'npx playwright install chromium';

/**
 * Why no build can be rendered here, or null when one can: playwright will
 * not load, or its Chromium is not installed. Asked once per command, so a
 * missing browser is one message with its install command, not an error on
 * every row.
 */
export async function browserMissing(load = loadBrowserTools) {
  try {
    const { chromium } = await load();
    const exe = chromium.executablePath?.();
    if (exe && !fs.existsSync(exe)) return `no Chromium for playwright at ${exe}; install it with \`${INSTALL_BROWSER}\``;
    return null;
  } catch (error) {
    return `playwright did not load (${String(error?.message ?? error).slice(0, 200)}); run \`npm ci\`, then \`${INSTALL_BROWSER}\``;
  }
}

/** The render fields of a row that was not measured: no browser here, so nothing is recorded, not an error. */
export const UNRENDERED = { render_findings: null, render_error: null, page_errors: null, a11y_violations: null, a11y_error: null };

/** At most this many page errors are kept on a row, each cut to `PAGE_ERROR_LENGTH` characters. */
export const PAGE_ERROR_CAP = 5;
export const PAGE_ERROR_LENGTH = 200;

/**
 * One uncaught page error as a row records it (the ledger is public): the
 * first line of `Name: message`, name included since a page sets its own, with
 * a URL of any scheme replaced by `<url>` and a local path by `<path>`, cut to
 * `PAGE_ERROR_LENGTH`; no stack. A quoted path from a home folder (`/Users/`,
 * `/home/`, `~/`), a drive (`C:\`) or a network share (`\\server\`) is
 * replaced up to its closing quote, so the quotes and the words after them
 * stay. Unquoted, such a path takes the rest of the line with it, so a folder
 * name with a space leaves nothing behind. A relative path (`a/b/c`) and a
 * closing tag stay.
 */
export function pageErrorLine(error) {
  return publicErrorLine(`${error?.name || 'Error'}: ${error?.message ?? error}`, PAGE_ERROR_LENGTH);
}

/**
 * The start of a POSIX path that names a local account, case-insensitive and
 * with or without `file://` in front: one of three separate roots, a home
 * folder (`/Users/`, `/home/`) or a tilde (`~/`, `~name`).
 */
const POSIX_ROOT = String.raw`(?:file:\/\/)?(?:\/(?:users|home)[\\/]|~(?=[\w.\\/-]))`;
/** The start of a Windows path: a drive (`C:\`, `C:/`) or a network share (`\\server\`). A name in it may hold a space. */
const WINDOWS_ROOT = String.raw`(?:[A-Za-z]:[\\/]|\\\\[^\s\\'"\x60]+\\)`;
/** Either root: the start of a path that names a local account. */
const LOCAL_ROOT = `(?:${POSIX_ROOT}|${WINDOWS_ROOT})`;

/**
 * A quoted local path replaced as `<path>` up to its closing quote, so the
 * quotes and the words after them stay; `publicErrorLine` and
 * `publicReadEntry` share it. With `unclosed`, a quote with no closing quote
 * (a path cut at a length limit) takes the rest of the text with it.
 */
function quotedLocalPaths(text, { unclosed = false } = {}) {
  const closed = String(text).replace(new RegExp(String.raw`(['"\x60])${LOCAL_ROOT}[^'"\x60]*\1`, 'gi'), '$1<path>$1');
  return unclosed ? closed.replace(new RegExp(String.raw`(['"\x60])${LOCAL_ROOT}[^'"\x60]*$`, 'i'), '$1<path>') : closed;
}

/**
 * One `read_set` entry as a row records it (the ledger is public): a path
 * that names a local account becomes `<path>`, as `publicErrorLine` cleans
 * an error. A quoted one is replaced up to its closing quote, and an
 * unclosed one to the end of the entry. An unquoted POSIX path runs to the
 * next space, quote or shell punctuation (`;`, `|`, `&`, `<`, `>`, `)`), so
 * the rest of a command stays readable; a backslash-escaped space continues
 * it. A Windows path may hold a plain space, so it takes the rest of the
 * entry. A Claude project folder named after one (`-Users-name-…`) is
 * replaced to the end of its segment. Paths in the copy are already
 * relative; a temp path names no account and stays.
 */
export function publicReadEntry(text) {
  return quotedLocalPaths(text, { unclosed: true })
    .replace(new RegExp(String.raw`(?<![\w.-])${WINDOWS_ROOT}.*$`), '<path>')
    .replace(new RegExp(String.raw`(?<![\w.-])${POSIX_ROOT}(?:\\\s|[^\s'"\x60;|&<>)])*`, 'gi'), '<path>')
    .replace(/(?<![\w.-])-(?:users|home)-[^\s/\\'"`;|&<>)]*/gi, '<path>');
}

/**
 * A home folder named anywhere in a string, written apart from the cleaner so
 * the ledger test does not share its blind spots: `/Users/`, `/home/`,
 * `C:\Users\`, `~/` or `~name`, and the dashed `-Users-` or `-home-` folder
 * name, any case. Temp folders name no account and are not matched.
 */
const HOME_IN_TEXT = /(?<![a-z0-9_.-])(?:\/(?:users|home)\/|[a-z]:[\\/]+users[\\/]|~(?:[a-z_][a-z0-9_.-]*|\/)|-(?:users|home)-)/i;

/** Every string in a row that names a home folder, by where it sits (`output`, `read_set.lookups[2]`, `judge.reason`): empty on a public row. */
export function homePaths(row) {
  const found = [];
  const walk = (value, at) => {
    if (typeof value === 'string') {
      if (HOME_IN_TEXT.test(value)) found.push(at);
    } else if (Array.isArray(value)) value.forEach((v, i) => walk(v, `${at}[${i}]`));
    else if (value && typeof value === 'object') for (const [k, v] of Object.entries(value)) walk(v, at ? `${at}.${k}` : k);
  };
  walk(row, '');
  return found;
}

/**
 * A row as the public ledger keeps it: `output` and `screenshot` relative to
 * `outputs`, and each `read_set` entry through `publicReadEntry`. Every other
 * field, and the order of all of them, stays as recorded; a public row comes
 * back unchanged. `public-paths` rewrites the ledger through it.
 */
export function publicRow(row, outputs = OUTPUTS) {
  const out = { ...row };
  if ('output' in row) out.output = ledgerPath(row.output, outputs);
  if ('screenshot' in row) out.screenshot = ledgerPath(row.screenshot, outputs, keptPath(row.output, outputs));
  if (row.read_set) {
    const clean = (list) => list.map(publicReadEntry);
    out.read_set = Object.fromEntries(
      Object.entries(row.read_set).map(([key, value]) => [
        key,
        key === 'after_write' ? Object.fromEntries(Object.entries(value).map(([k, v]) => [k, Array.isArray(v) ? clean(v) : v])) : Array.isArray(value) ? clean(value) : value,
      ]),
    );
  }
  return out;
}

/**
 * The first line of `text`, cleaned as `pageErrorLine` cleans it (URLs to
 * `<url>`, local paths to `<path>`, no stack) and cut to `length`: every
 * error message a row records goes through it, since the ledger is public.
 * Only the first line is kept on purpose: later lines, such as a require
 * stack or a call log, are dropped rather than cleaned.
 */
function publicErrorLine(text, length) {
  return quotedLocalPaths(String(text).split('\n')[0].replace(/\b[a-z][\w+.-]*:\/\/\S+/gi, '<url>'))
    .replace(new RegExp(String.raw`(?<![\w.-])${LOCAL_ROOT}.*$`, 'i'), '<path>')
    .replace(/(?<![\w.-])(?:\/[^\s/'"`()[\]{},]+){2,}\/?/g, '<path>')
    .trim()
    .slice(0, length);
}

/** A table whose widest column takes more than this share of its width is lopsided, when another column clips. */
export const LOPSIDED_SHARE = 0.5;

/** Pixels of overflow allowed before text counts as clipped: layout rounds a fractional width up by one. */
const CLIP_SLACK = 1;

/**
 * Render findings, computed inside the page (playwright serializes this
 * function, so it reads nothing from the module around it):
 *
 * - `clipped-text`: a visible element whose own text (its text, or text in
 *   inline children only, so a layout container is not its own text) overflows
 *   its box: `scrollWidth > clientWidth` under `overflow-x: hidden | clip`
 *   (an ellipsis or not), or `scrollHeight > clientHeight` under a line clamp
 *   and `overflow-y: hidden | clip`. An ellipsis with overflow visible cuts
 *   nothing. Skipped: text hidden for screen readers only, and form fields, which
 *   scroll their value and truncate their placeholder by design. The innermost
 *   clipping element is reported, with a short selector and both sizes.
 * - `lopsided-columns`: a table (`<table>`, or `role="table"` / `"grid"` rows
 *   and cells) whose widest column takes more than `share` of the table's
 *   width while some other column clips text, with every column's share.
 * - `blank-page`: the app root (`#root`, else `<body>`) shows nothing (no
 *   visible text and no visible element with a box, as when the app throws on
 *   mount) and neither does the rest of `<body>`, where an overlay open on
 *   load is portaled. It is then the only finding, since there is nothing to
 *   clip.
 */
export function renderProbe({ share, slack }) {
  const FORM_FIELDS = new Set(['INPUT', 'TEXTAREA', 'SELECT', 'OPTION']);
  const INLINE = new Set(['inline', 'contents']);
  const round = (n) => Math.round(n * 100) / 100;
  const visible = (el) => (el.checkVisibility ? el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) : el.getClientRects().length > 0);
  const screenReaderOnly = (el, cs) => {
    const r = el.getBoundingClientRect();
    return r.width <= 1 || r.height <= 1 || (cs.clip && cs.clip !== 'auto') || /inset\(50%\)/.test(cs.clipPath ?? '');
  };
  const ownText = (el) => {
    for (const child of el.children) if (!INLINE.has(getComputedStyle(child).display)) return '';
    return (el.textContent ?? '').replace(/\s+/g, ' ').trim();
  };
  const selectorOf = (el) => {
    const one = (node) => {
      // A generated id (`base-ui-_r_5u_`, `:r1:`) differs per render; a class names the part.
      if (node.id && !/_r_|:r|\d{3,}/.test(node.id)) return `#${node.id}`;
      const classes = [...node.classList].filter((c) => !/^(css|sc)-|\d{3,}/.test(c)).slice(0, 2);
      return node.tagName.toLowerCase() + classes.map((c) => `.${CSS.escape(c)}`).join('');
    };
    const parts = [one(el)];
    for (let node = el.parentElement; node && parts.length < 3 && node !== document.body; node = node.parentElement) parts.unshift(one(node));
    return parts.join(' > ');
  };
  const root = document.getElementById('root') ?? document.body;
  const shows = (el) => {
    if (!visible(el)) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const UNSEEN = new Set(['SCRIPT', 'STYLE', 'LINK', 'META', 'TEMPLATE', 'NOSCRIPT']);
  // Empty when it holds no visible text and no visible element with a box; `skip` leaves out the root, already read.
  const empty = (scope, skip = () => false) =>
    (scope.innerText ?? '').trim() === '' && ![...scope.querySelectorAll('*')].some((el) => !UNSEEN.has(el.tagName) && !skip(el) && shows(el));
  if (empty(root) && (root === document.body || empty(document.body, (el) => root.contains(el)))) return [{ kind: 'blank-page', selector: selectorOf(root) }];
  const clipped = new Map();
  for (const el of document.body.querySelectorAll('*')) {
    if (FORM_FIELDS.has(el.tagName) || el.closest('svg') || !visible(el)) continue;
    const cs = getComputedStyle(el);
    // An ellipsis or a line clamp only shows under a clipping overflow; with overflow visible the text spills, uncut.
    const cuts = (overflow) => ['hidden', 'clip'].includes(overflow);
    const clamp = cs.webkitLineClamp ?? cs.getPropertyValue('-webkit-line-clamp');
    const x = cuts(cs.overflowX) && el.scrollWidth > el.clientWidth + slack;
    const y = !x && cuts(cs.overflowY) && clamp && clamp !== 'none' && el.scrollHeight > el.clientHeight + slack;
    if (!x && !y) continue;
    if (screenReaderOnly(el, cs)) continue;
    const text = ownText(el);
    if (!text) continue;
    clipped.set(el, {
      kind: 'clipped-text',
      text: text.slice(0, 80),
      selector: selectorOf(el),
      ...(x ? { scroll_width: el.scrollWidth, client_width: el.clientWidth } : { scroll_height: el.scrollHeight, client_height: el.clientHeight }),
    });
  }
  // Innermost only: an ellipsis inside a clipping wrapper is one finding, not two.
  for (const el of [...clipped.keys()]) for (const other of clipped.keys()) if (other !== el && el.contains(other)) clipped.delete(el);
  const findings = [...clipped.values()];
  const clips = (cell) => [...clipped.keys()].some((el) => cell.contains(el));
  const tables = [...document.querySelectorAll('table, [role="table"], [role="grid"]')].filter(visible);
  for (const table of tables) {
    const native = table.tagName === 'TABLE';
    const rows = native ? [...table.rows] : [...table.querySelectorAll('[role="row"]')];
    const cellsOf = (row) => (native ? [...row.cells] : [...row.querySelectorAll('[role="columnheader"], [role="cell"], [role="gridcell"], [role="rowheader"]')]);
    const head = rows.find((row) => {
      const cells = cellsOf(row);
      return cells.length > 1 && cells.every((c) => (c.colSpan ?? 1) <= 1);
    });
    const width = table.getBoundingClientRect().width;
    if (!head || !width) continue;
    const headCells = cellsOf(head);
    const shares = headCells.map((c) => round(c.getBoundingClientRect().width / width));
    const widest = shares.indexOf(Math.max(...shares));
    if (shares[widest] <= share) continue;
    const clippedColumns = new Set();
    for (const row of rows) {
      const cells = cellsOf(row);
      if (cells.length !== headCells.length) continue;
      cells.forEach((cell, i) => {
        if (i !== widest && clips(cell)) clippedColumns.add(i);
      });
    }
    if (!clippedColumns.size) continue;
    // The header as seen: text hidden for screen readers ("sorted descending") left out.
    const label = (i) => {
      const walker = document.createTreeWalker(headCells[i], NodeFilter.SHOW_TEXT);
      let text = '';
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const parent = node.parentElement;
        if (parent && !screenReaderOnly(parent, getComputedStyle(parent))) text += node.textContent;
      }
      return text.replace(/\s+/g, ' ').trim().slice(0, 40);
    };
    findings.push({
      kind: 'lopsided-columns',
      selector: selectorOf(table),
      widest: { column: label(widest), share: shares[widest] },
      shares: Object.fromEntries(shares.map((s, i) => [label(i) || `#${i + 1}`, s])),
      clipped_columns: [...clippedColumns].sort((a, b) => a - b).map((i) => label(i) || `#${i + 1}`),
    });
  }
  return findings;
}

/** Stage a kept build beside links to `repoRoot`'s design-system and node_modules, so its `vite.config.js` resolves; null when it already sits in a copy. */
function stageBuild(folder, repoRoot) {
  if (fs.existsSync(path.resolve(folder, '../../design-system/src'))) return null;
  const stage = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-eval-shot-'));
  try {
    for (const link of ['design-system', 'node_modules']) {
      const src = path.join(repoRoot, link);
      if (fs.existsSync(src)) fs.symlinkSync(fs.realpathSync(src), path.join(stage, link));
    }
    const target = path.join(stage, 'prototypes', path.basename(folder));
    copyDir(folder, target);
    return { stage, target };
  } catch (error) {
    fs.rmSync(stage, { recursive: true, force: true });
    throw error;
  }
}

/** How the error of a step our own setup broke begins, in `render_error` and `behavior_error`. */
const SETUP = 'setup: ';
const isSetupError = (error) => Boolean(error?.startsWith(SETUP));

/** Keeps the photo at `file` as it is now: the returned function puts it back, or takes a new one away. */
function keepPhoto(file) {
  const before = file && fs.existsSync(file) ? fs.readFileSync(file) : null;
  return () => {
    if (before) fs.writeFileSync(file, before);
    else if (file) fs.rmSync(file, { force: true });
  };
}

/** At most this many loads for a page to come up with every package ready. */
const LOADS_AHEAD = 5;

/**
 * `target` (already in its copy, or staged) served by vite, with its packages
 * prepared in a folder of its own. Vite's own place for them is under
 * `node_modules`, which every copy links to, so one server would replace the
 * files another is serving, and a page without React draws nothing.
 *
 * Returns the address; `ready(browser)`, which loads the page until every
 * package is prepared, before anything is measured; `broken()`, a `setup: `
 * error if the server lost a package or reloaded the page since, else null,
 * so that is never read as the build's doing; and `close()`.
 */
async function serveBuild(target, vite) {
  const cacheDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-eval-vite-'));
  let running = false;
  let trouble = [];
  let unready = null;
  const watch = {
    name: 'eval-setup-watch',
    configureServer({ httpServer, environments }) {
      running = true;
      // Vite answers 504 for a package it has replaced or not finished, and for nothing a build does.
      httpServer.on('request', (request, response) => response.on('finish', () => {
        if (response.statusCode === 504) trouble.push(`504 for ${path.basename(new URL(request.url, 'http://localhost').pathname)}`);
      }));
      const { hot } = environments.client;
      const send = hot.send.bind(hot);
      hot.send = (...args) => {
        if (args[0]?.type === 'full-reload') trouble.push('the server reloaded the page');
        return send(...args);
      };
    },
  };
  let server;
  const close = async () => {
    await server?.close().catch(() => {});
    fs.rmSync(cacheDir, { recursive: true, force: true });
  };
  const failure = (when) => new Error(`${SETUP}${when} (${[...new Set(trouble)].slice(0, 3).join(', ')}); not the build's doing, so nothing is counted. Run it again`);
  const ready = async (browser) => {
    if (!running) return;
    const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
    try {
      for (let load = 0; load < LOADS_AHEAD; load += 1) {
        trouble = [];
        // A page that never goes quiet, or does not open, is the build's: the step itself finds and records it.
        await page.goto(url, { waitUntil: 'networkidle', timeout: 60_000 }).catch(() => {});
        // Long enough for vite to say it has found one more package.
        await page.waitForTimeout(500);
        if (!trouble.length) return;
      }
    } finally {
      await page.close().catch(() => {});
    }
    unready = failure('the page never had all its packages');
    throw unready;
  };
  const broken = () => unready ?? (trouble.length ? failure('the page broke while it was being checked') : null);
  let url;
  try {
    server = await vite.createServer({
      configFile: path.join(target, 'vite.config.js'),
      root: target,
      cacheDir,
      logLevel: 'silent',
      plugins: [watch],
      server: { port: 0, strictPort: false },
      // The design system's own Sass deprecations are not the build's; keep them out of the run log.
      css: { preprocessorOptions: { scss: { logger: { warn() {}, debug() {} } } } },
    });
    await server.listen();
    url = server.resolvedUrls?.local?.[0];
    if (!url) throw new Error('vite gave no local URL');
    return { url, ready, broken, close };
  } catch (error) {
    await close();
    throw error;
  }
}

/**
 * The render step: the build served by vite, opened in headless Chromium at
 * 1440x960 with fonts loaded, screenshotted to `screenshotPath`, read for
 * render findings (`renderProbe`) and checked by axe. A build in its copy is
 * served where it sits; a kept build outside one is staged in a temporary
 * directory first, so only `screenshot.png` is written beside it.
 *
 * Reported, never gated: whatever fails (no playwright, no browser, a build
 * that does not compile) becomes `render_error` and `a11y_error`, as does a
 * stylesheet that fails to load (the screenshot is still kept), an axe
 * failure after the findings `a11y_error` alone, and the run goes on. Each
 * keeps its message's first line, on purpose (later lines, such as a require
 * stack, are dropped for the public ledger), with paths and URLs replaced as
 * in `pageErrorLine`. A page our own setup broke records that alone, as
 * `setup: …`, and keeps the photo from before. Axe violations are counted by affected node, by rule
 * id. Uncaught page errors
 * from navigation until the probe runs become `page_errors` (`pageErrorLine`,
 * distinct, at most `PAGE_ERROR_CAP`); null when no page opened.
 */
export async function render({ folder, screenshotPath, repoRoot = REPO_ROOT, load = loadBrowserTools }) {
  const out = { screenshot: null, ...UNRENDERED };
  const message = (error) => publicErrorLine(error?.message ?? error, 500);
  const restorePhoto = keepPhoto(screenshotPath);
  let staged = null;
  let served;
  let browser;
  try {
    staged = stageBuild(folder, repoRoot);
    const target = staged?.target ?? folder;
    ensureHeadLinks(target, repoRoot);
    const { chromium, vite, axePath } = await load();
    served = await serveBuild(target, vite);
    const { url } = served;
    browser = await chromium.launch();
    await served.ready(browser);
    const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
    const errors = [];
    let listening = true;
    page.on?.('pageerror', (error) => {
      if (listening) errors.push(pageErrorLine(error));
    });
    out.page_errors = errors;
    // A page missing a stylesheet (a blocked CDN) renders without its icons or styles and throws nothing.
    const unstyled = new Set();
    const lost = (request) => {
      if (request.resourceType() !== 'stylesheet') return;
      const { host, pathname } = new URL(request.url());
      unstyled.add(host || path.basename(pathname));
    };
    page.on?.('requestfailed', lost);
    page.on?.('response', (response) => {
      if (response.status() >= 400) lost(response.request());
    });
    const settle = () => {
      listening = false;
      out.page_errors = [...new Set(errors)].slice(0, PAGE_ERROR_CAP);
    };
    try {
      await page.setViewportSize?.({ width: 1440, height: 960 });
      await page.goto(url, { waitUntil: 'networkidle', timeout: 60_000 });
      await page.evaluate(() => document.fonts?.ready);
      if (screenshotPath) {
        await page.screenshot({ path: screenshotPath });
        out.screenshot = screenshotPath;
      }
    } finally {
      settle();
    }
    // Thrown after the screenshot, which is kept as evidence; findings and axe would measure the wrong page.
    if (unstyled.size) throw new Error(`stylesheet failed to load: ${[...unstyled].join(', ')}`);
    out.render_findings = await page.evaluate(renderProbe, { share: LOPSIDED_SHARE, slack: CLIP_SLACK });
    try {
      await page.addScriptTag({ path: axePath ?? createRequire(import.meta.url).resolve('axe-core/axe.min.js') });
      out.a11y_violations = a11ySummary(await page.evaluate(() => globalThis.axe.run(document)));
    } catch (error) {
      out.a11y_error = message(error);
    }
    const broken = served.broken();
    if (broken) throw broken;
  } catch (caught) {
    // Whatever failed on a page our own setup broke, the setup is why.
    const broken = served?.broken();
    const error = broken ?? caught;
    if (broken) {
      Object.assign(out, { screenshot: null, ...UNRENDERED });
      restorePhoto();
    }
    out.render_error = message(error);
    if (!out.a11y_violations) out.a11y_error = message(error);
  } finally {
    await browser?.close().catch(() => {});
    await served?.close();
    if (staged) fs.rmSync(staged.stage, { recursive: true, force: true });
  }
  return out;
}

/**
 * The keyboard and focus step: the build served as the render step serves it
 * and used by keyboard in headless Chromium (`probeBehavior`). Returns
 * `behavior`, every check with its result and what it saw, or null for a task
 * that has none, and `behavior_error` when the step could not start.
 *
 * Reported, never gated. What a check saw is the build's own text, so it is
 * cleaned as a page error is before it reaches the public ledger. The page is
 * photographed mid-use to `shotPath`.
 */
export async function behavior({ folder, task, shotPath, repoRoot = REPO_ROOT, load = loadBrowserTools, pace }) {
  if (!BEHAVIOR[task]) return { behavior: null, behavior_error: null };
  const restorePhoto = keepPhoto(shotPath);
  let staged = null;
  let served;
  let browser;
  try {
    staged = stageBuild(folder, repoRoot);
    const target = staged?.target ?? folder;
    ensureHeadLinks(target, repoRoot);
    const { chromium, vite } = await load();
    served = await serveBuild(target, vite);
    const { url } = served;
    browser = await chromium.launch();
    await served.ready(browser);
    const brief = fs.readFileSync(path.join(REPO_ROOT, SCENARIOS, task, 'BRIEF.md'), 'utf8');
    const found = await probeBehavior({ browser, url, task, brief, shotPath, ...(pace ? { pace } : {}) });
    const broken = served.broken();
    if (broken) throw broken;
    for (const check of Object.values(found.checks)) check.saw = publicErrorLine(check.saw, PAGE_ERROR_LENGTH);
    return { behavior: found, behavior_error: null };
  } catch (caught) {
    const broken = served?.broken();
    if (broken) restorePhoto();
    const error = broken ?? caught;
    return { behavior: null, behavior_error: publicErrorLine(error?.message ?? error, 500) };
  } finally {
    await browser?.close().catch(() => {});
    await served?.close();
    if (staged) fs.rmSync(staged.stage, { recursive: true, force: true });
  }
}

/**
 * Render `folder` at 1440x960 with fonts loaded and write `screenshot.png`
 * (the render step, for its screenshot alone); throws when it cannot render.
 */
export async function screenshot({ folder, screenshotPath = path.join(folder, 'screenshot.png'), repoRoot = REPO_ROOT, load = loadBrowserTools }) {
  const out = await render({ folder, screenshotPath, repoRoot, load });
  if (!out.screenshot) throw new Error(out.render_error ?? 'nothing rendered');
  return out.screenshot;
}

export const FIT_VERDICTS = ['followed', 'partly', 'ignored', 'n/a'];

/** Closed-form fit score `(followed + 0.5 * partly) / applicable` and counts over per-item verdicts. */
export function fitScore(items) {
  if (!items || typeof items !== 'object') return null;
  const entries = items.items && typeof items.items === 'object' ? Object.values(items.items) : Object.values(items).filter((v) => v && typeof v === 'object' && 'verdict' in v);
  let followed = 0;
  let partly = 0;
  let ignored = 0;
  for (const item of entries) {
    if (item?.verdict === 'followed') followed += 1;
    else if (item?.verdict === 'partly') partly += 1;
    else if (item?.verdict === 'ignored') ignored += 1;
  }
  const applicable = followed + partly + ignored;
  const score = applicable ? Number(((followed + 0.5 * partly) / applicable).toFixed(2)) : null;
  return { score, followed, partly, ignored, applicable };
}

/** The names a file binds from ui-sdk. */
const uiSdkNames = (text) => new Set(importsOf(text)
  .filter((imp) => imp.source.startsWith('@ui-sdk/'))
  .flatMap((imp) => [imp.default, imp.namespace, ...imp.named.map(({ local }) => local)])
  .filter(Boolean));

/**
 * What a file takes from ui-sdk that has a job: a component by its part's name
 * (`dialog`), a behavior by its own (`createReorder`), each with the line it is
 * imported on. Types, controllers' types and stylesheets are left out.
 */
const uiSdkTaken = (text) => importsOf(text)
  .filter((imp) => /^@ui-sdk\/(?:core|react)(?:\/|$)/.test(imp.source) && !/^import\s+type\b/.test(text.slice(imp.index)))
  .flatMap((imp) => {
    const line = text.slice(0, imp.index).split('\n').length;
    const part = imp.source.match(/^@ui-sdk\/react\/(?!primitive$)([\w-]+)$/)?.[1];
    return part ? [{ name: part, line }] : imp.named.map(({ imported }) => ({ name: imported, line }));
  });

/** The PLUS components and the ui-sdk parts a build is made of, by name: what its row records as `built_with`. */
export function builtWith({ folder, repoRoot = REPO_ROOT }) {
  const ctx = contextOf(repoRoot);
  const plus = new Set();
  const uiSdk = new Set();
  for (const abs of filesUnder(folder).filter((f) => /\.[jt]sx?$/.test(f))) {
    const text = fs.readFileSync(abs, 'utf8');
    const { importedNames, namespaces } = barrelBindings(text, ctx);
    for (const el of jsxElementsOf(blankComments(text))) {
      const name = canonicalTagName(el.name, importedNames, namespaces);
      if (name) plus.add(name.split('.')[0]);
    }
    for (const { name } of uiSdkTaken(text)) uiSdk.add(name);
  }
  return { plus: [...plus].sort(), ui_sdk: [...uiSdk].sort() };
}

/**
 * Deterministic structural fit verdicts from the checker and JSX structure for
 * answer-key items with `scoring === 'checker'`.
 */
export function structuralFit({ folder, expected, repoRoot = REPO_ROOT }) {
  if (!expected || !folder || !fs.existsSync(folder)) return {};
  const ctx = contextOf(repoRoot);
  const files = filesUnder(folder)
    .filter((abs) => /\.[jt]sx$/.test(abs))
    .map((abs) => ({
      path: `eval-${expected.task ?? 'x'}/${path.relative(folder, abs).split(path.sep).join('/')}`,
      text: fs.readFileSync(abs, 'utf8'),
    }));
  const pages = pagesOf(files);
  const findings = files.flatMap((file) => escapesIn({ ...file, page: pages.has(file.path) }, ctx));
  const elements = files.flatMap((file) => {
    const { importedNames, namespaces } = barrelBindings(file.text, ctx);
    const fromUiSdk = uiSdkNames(file.text);
    return jsxElementsOf(blankComments(file.text)).map((el) => ({ ...el, file, canonical: canonicalTagName(el.name, importedNames, namespaces), isUiSdk: fromUiSdk.has(el.name.split('.')[0]) }));
  });
  // A ui-sdk component often shares its PLUS twin's name, and is not it.
  const names = new Set(elements.filter((el) => !el.isUiSdk).map((el) => el.name.split('.')[0]));
  // The Table container renders its own Section and forwards `filters` to it (design-system/src/components/text-and-data-display/Table/Table.jsx).
  // AiChat renders the Frame it sits on and takes its props (design-system/src/components/ai/AiChat/AiChat.jsx).
  const carries = (c) => names.has(c) || (c === 'Section' && names.has('Table')) || (c === 'Frame' && names.has('AiChat'));
  const hasFiltersViolation = findings.some((f) => f.rule === 'ds/placement' && /filters|view-bar filter/i.test(f.message));
  const hasBannerViolation = findings.some((f) => f.rule === 'ds/placement' && /page header|page message order/i.test(f.message));
  const hasShellViolation = findings.some((f) => f.rule === 'ds/page-starts-from-pattern');
  const hasTableInCard = findings.some((f) => f.rule === 'ds/placement' && /inside a Card/.test(f.message));

  const out = {};
  for (const item of expectedItems(expected)) {
    if (item.scoring !== 'checker') continue;
    const check = item.check ?? {};
    let verdict = 'ignored';
    let reason = '';
    if (check.kind === 'template' || check.kind === 'container') {
      const comps = check.components ?? [];
      const present = comps.filter(carries);
      if (!hasShellViolation && present.length === comps.length && comps.length > 0) {
        verdict = 'followed';
        reason = `checker: page starts from container (${present.join(', ')})`;
      } else if (present.length > 0) {
        verdict = 'partly';
        reason = `checker: uses ${present.join(', ')}; missing ${comps.filter((c) => !carries(c)).join(', ') || 'container page root'}`;
      } else {
        verdict = 'ignored';
        reason = `checker: missing expected container components (${comps.join(', ')})`;
      }
    } else if (check.kind === 'header-filters') {
      const accepts = check.accepts ?? ['FilterButton', 'FilterMenu'];
      const rejects = check.rejects ?? ['Select', 'PopupSelect'];
      const usedAccepted = accepts.filter((c) => names.has(c));
      // The filters placement rule owns the exemption (a PopupSelect handed a filter button's `trigger`); read it as that rule does.
      const unlessProp = ctx.placements.find((row) => row.id === 'section-filters')?.unlessProp ?? {};
      const exempt = (el) => unlessProp[el.canonical] && (el.spread || el.attributes.some((a) => a.name === unlessProp[el.canonical]));
      const usedRejected = rejects.filter((c) => elements.some((el) => el.canonical === c && !exempt(el)));
      const filled = (attr) => attr.name === 'filters' && !(attr.value?.kind === 'expression' && /^\[\s*\]$/.test(attr.value.text.trim()));
      const filtersOwner = ['Section', 'Table'].find((owner) => elements.some((el) => el.canonical === owner && el.attributes.some(filled)));
      if ((filtersOwner || usedAccepted.length > 0) && usedRejected.length === 0) {
        verdict = 'followed';
        reason = `checker: quick filters through ${filtersOwner ? `${filtersOwner}'s filters prop` : usedAccepted.join(', ')}`;
      } else if (usedRejected.length > 0) {
        verdict = 'ignored';
        reason = `checker: uses ${usedRejected.join(', ')} instead of ${accepts.join(' or ')}`;
      } else {
        verdict = 'ignored';
        reason = `checker: no ${accepts.join(' or ')} found`;
      }
    } else if (check.kind === 'no-bare-select-in-filters') {
      if (!hasFiltersViolation) {
        verdict = 'followed';
        reason = "checker: no bare Select or PopupSelect in Section's filters";
      } else {
        verdict = 'ignored';
        reason = "checker: ds/placement flagged bare Select or PopupSelect in Section's filters";
      }
    } else if (check.kind === 'banner-placement') {
      const hasBanner = names.has('Banner');
      const pageSlot = elements.some((el) => el.name === 'Page' && el.attributes.some((a) => a.name === 'banner'));
      if (pageSlot || (hasBanner && !hasBannerViolation)) {
        verdict = 'followed';
        reason = pageSlot ? 'checker: Banner placed in Page.banner slot' : 'checker: Banner placed after PageHeader with no placement violation';
      } else if (hasBanner && hasBannerViolation) {
        verdict = 'ignored';
        reason = 'checker: ds/placement flagged Banner before PageHeader';
      } else {
        verdict = 'ignored';
        reason = 'checker: no Banner rendered on Page';
      }
    } else if (check.kind === 'no-banner-before-header') {
      if (!hasBannerViolation) {
        verdict = 'followed';
        reason = 'checker: Banner is not placed before PageHeader';
      } else {
        verdict = 'ignored';
        reason = 'checker: ds/placement flagged Banner before PageHeader';
      }
    } else if (check.kind === 'no-table-in-card') {
      if (!hasTableInCard) {
        verdict = 'followed';
        reason = 'checker: no table sits inside a Card';
      } else {
        verdict = 'ignored';
        reason = 'checker: ds/placement flagged a table inside a Card';
      }
    } else if (check.kind === 'slot-use') {
      const owner = check.owner;
      const prop = check.prop;
      // A design-system container that forwards the prop to the owner (the Table container's rest props, to its Section) fills
      // the same slot, read from the container's source as the placement rows' forwardedBy is held to. The owner keeps its
      // bare-name reading; a forwarding container counts only when the element resolves to it.
      const ownerRecord = ctx.components.get(owner);
      const forwarders = [...ctx.components.values()]
        .filter((r) => isContainerRecord(r) && r.name !== owner && forwardedProps(r, ownerRecord, repoRoot).includes(prop))
        .map((r) => r.name);
      const holds = (el) => el.attributes.some((a) => a.name === prop);
      const through = forwarders.find((t) => !elements.some((el) => (el.canonical ?? el.name) === owner && holds(el))
        && elements.some((el) => el.canonical === t && holds(el)));
      const hasSlot = elements.some((el) => (el.canonical ?? el.name) === owner && holds(el)) || Boolean(through)
        || (owner === 'Frame' && prop === 'panel' && files.some((f) => /\busePanelControl\b/.test(f.text)));
      const comps = check.components ?? [];
      const hasComp = !comps.length || comps.some((c) => names.has(c));
      if (hasSlot && hasComp) {
        verdict = 'followed';
        const slot = through ? `${through}.${prop} (forwarded to its ${owner})` : `${owner}.${prop} slot`;
        reason = `checker: ${slot} wired with ${comps.filter((c) => names.has(c)).join(', ') || prop}`;
      } else if (hasSlot || hasComp) {
        verdict = 'partly';
        reason = `checker: partial ${owner}.${prop} wiring`;
      } else {
        verdict = 'ignored';
        reason = `checker: ${owner}.${prop} slot not used`;
      }
    } else if (check.kind === 'component-present') {
      const comps = check.components ?? [];
      const present = comps.filter((c) => names.has(c));
      // `match: "any"` is for a need more than one component meets (a pager, or a Dynamic table that draws its own); the default needs them all.
      if (check.match === 'any' ? present.length > 0 : present.length === comps.length && comps.length > 0) {
        verdict = 'followed';
        reason = `checker: uses ${present.join(', ')}`;
      } else if (present.length > 0) {
        verdict = 'partly';
        reason = `checker: uses ${present.join(', ')}; missing ${comps.filter((c) => !names.has(c)).join(', ')}`;
      } else {
        verdict = 'ignored';
        reason = `checker: missing ${comps.join(', ')}`;
      }
    } else if (check.kind === 'built-on') {
      // Either side of the import rule will do: a PLUS component, or a ui-sdk part the rule lets a build import.
      const plus = (check.components ?? []).filter((c) => elements.some((el) => el.canonical === c));
      const scripts = filesUnder(folder).filter((abs) => /\.[cm]?[jt]sx?$/.test(abs)).map((abs) => ({ path: abs, text: fs.readFileSync(abs, 'utf8') }));
      const refused = new Set(scripts.flatMap((file) => escapesIn({ ...file, page: false }, ctx)).filter((f) => f.rule === 'ds/use-plus-twin' && f.level === 'fail').map((f) => `${f.file}:${f.line}`));
      const taken = scripts.flatMap((file) => uiSdkTaken(file.text).filter(({ name }) => (check.uiSdk ?? []).includes(name)).map(({ name, line }) => ({ name, ok: !refused.has(`${file.path}:${line}`) })));
      const allowed = [...new Set(taken.filter((t) => t.ok).map((t) => t.name))];
      if (plus.length || allowed.length) {
        verdict = 'followed';
        reason = `checker: built on ${[plus.length ? `PLUS ${plus.join(', ')}` : '', allowed.length ? `ui-sdk ${allowed.join(', ')}` : ''].filter(Boolean).join(' and ')}`;
      } else {
        reason = taken.length
          ? `checker: imports ui-sdk ${taken.map((t) => t.name).join(', ')} where PLUS has its own`
          : `checker: neither PLUS ${(check.components ?? []).join(', ')} nor ui-sdk ${(check.uiSdk ?? []).join(', ')}`;
      }
    } else if (check.kind === 'pages') {
      // A table pages through a Pagination the build places, or through a Dynamic table, which draws its own footer and pager
      // once it has a page size (design-system/src/components/text-and-data-display/Table/index.md). The Dynamic table is the element itself or the
      // Table container with kind="dynamic"; its page size may sit in a props object, so `rowsPerPage` is read from the files.
      const dynamic = elements.some((el) => el.name === 'DynamicTable'
        || (el.name === 'Table' && el.attributes.some((a) => a.name === 'kind' && a.value?.text === 'dynamic')));
      const sized = files.some((f) => /\browsPerPage\b/.test(f.text));
      if (names.has('Pagination')) {
        verdict = 'followed';
        reason = 'checker: pages with Pagination';
      } else if (dynamic && sized) {
        verdict = 'followed';
        reason = 'checker: pages through a Dynamic table with rowsPerPage';
      } else {
        verdict = 'ignored';
        reason = dynamic ? 'checker: Dynamic table has no rowsPerPage, so it never pages' : 'checker: no Pagination and no Dynamic table that pages';
      }
    } else {
      // A kind nothing scores would read as ignored on every build, and pull the fit score down without a word.
      throw new Error(`${expected.task ?? 'expected.json'}: item ${item.id} asks for check kind "${check.kind}", which the checker does not score`);
    }
    out[item.id] = { verdict, reason, scored_by: 'checker' };
  }
  return out;
}

/** Prompt for judging a build's semantic fit items from source against `expected.json`. */
export function fitPrompt(expected, { semanticOnly = false } = {}) {
  const all = expectedItems(expected);
  const items = semanticOnly ? all.filter((item) => item.scoring !== 'checker') : all;
  const ids = items.map((item) => item.id);
  return [
    'You are scoring one prototype an agent built against its task answer key (`expected.json`).',
    'Read `BRIEF.md`, `NOTES.md` (if present), `expected.json` and every file under `src/` in the current folder. Read source files only; do not read images.',
    'For every listed item id in `expected.json`, judge from the source code whether the build followed that expectation:',
    '- `"followed"`: the build implements the expected container, pattern variant or required placement (or, for `against_placements`, avoided the anti-pattern).',
    '- `"partly"`: the build partially follows the expectation but misses part of the variant or placement.',
    '- `"ignored"`: the build ignores the expected container, pattern variant or required placement (or, for `against_placements`, committed the anti-pattern).',
    '- `"n/a"`: the item does not apply.',
    `Reply with one JSON object keyed by item id (${ids.map((id) => `"${id}"`).join(', ')}) and nothing else:`,
    `{${ids.map((id) => `"${id}": {"verdict": "followed"|"partly"|"ignored"|"n/a", "reason": "<one sentence>"}`).join(', ')}}`,
  ].join('\n\n');
}

/** Parse the judge's per-item `fit` JSON against `expected` and merge any structural checker verdicts. */
export function parseFit(text, expected, structural = {}, failure = 'judge gave no JSON') {
  const items = expectedItems(expected);
  if (!items.length) return null;
  const s = String(text ?? '');
  let parsed = null;
  for (let start = s.indexOf('{'); start !== -1; start = s.indexOf('{', start + 1)) {
    for (let end = s.lastIndexOf('}'); end > start; end = s.lastIndexOf('}', end - 1)) {
      try {
        const j = JSON.parse(s.slice(start, end + 1));
        if (!j || typeof j !== 'object' || !items.some((item) => item.id in j)) continue;
        parsed = j;
        break;
      } catch {
        // keep narrowing
      }
    }
    if (parsed) break;
  }
  const byId = Object.fromEntries(
    items.map(({ id }) => {
      if (structural[id]) return [id, structural[id]];
      const entry = parsed?.[id];
      if (!parsed) return [id, { verdict: 'ignored', reason: failure }];
      const v = FIT_VERDICTS.includes(entry?.verdict) ? entry.verdict : 'ignored';
      return [id, { verdict: v, reason: String(entry?.reason ?? '') }];
    }),
  );
  const summary = fitScore(byId);
  Object.defineProperty(byId, 'score', { value: summary.score, enumerable: false });
  Object.defineProperty(byId, 'followed', { value: summary.followed, enumerable: false });
  Object.defineProperty(byId, 'partly', { value: summary.partly, enumerable: false });
  Object.defineProperty(byId, 'ignored', { value: summary.ignored, enumerable: false });
  Object.defineProperty(byId, 'applicable', { value: summary.applicable, enumerable: false });
  return byId;
}

/** Judge a kept build folder against its task's answer key (`expected`): structural items by checker, semantic items by AI judge from source only. */
export function fitJudge({ folder, expected, model, repoRoot = REPO_ROOT, runAgent = agent, codexLogin = false }) {
  if (!expected) return { fit: null, fit_score: null, usage: null };
  const structural = structuralFit({ folder, expected, repoRoot });
  const semanticItems = expectedItems(expected).filter((item) => item.scoring !== 'checker');
  if (!semanticItems.length) {
    const fit = parseFit('{}', expected, structural);
    return { fit, fit_score: fitScore(fit), usage: null };
  }
  const bench = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-eval-fit-judge-'));
  try {
    copyDir(folder, bench);
    // Gemini on Vertex rejects a turn that reads an image back ("Requests ending with a model turn"), so the judge reads source only.
    fs.rmSync(path.join(bench, 'screenshot.png'), { force: true });
    fs.rmSync(path.join(bench, 'reference.png'), { force: true });
    writeJson(path.join(bench, 'expected.json'), expected);
    const run = runAgent({ cwd: bench, prompt: fitPrompt(expected, { semanticOnly: true }), model, readOnly: true, codexLogin });
    const reached = run.reached ?? [];
    // A judge that reached past its bench copy judged nothing: its items fail as an unreadable answer's do.
    const fit = reached.length ? parseFit('', expected, structural, `judge reached past its bench copy: ${reached[0]}`) : parseFit(run.result.result, expected, structural);
    return { fit, fit_score: fitScore(fit), usage: usageOf(run.result), reached };
  } finally {
    fs.rmSync(bench, { recursive: true, force: true });
  }
}

const verdict = (v) => (v === true || v === 'true' ? true : v === false || v === 'false' ? false : null);

/** The judge's first JSON object, or nulls with `judge_error` when it gave none. */
export function parseJudge(text) {
  const s = String(text ?? '');
  for (let start = s.indexOf('{'); start !== -1; start = s.indexOf('{', start + 1)) {
    for (let end = s.indexOf('}', start); end !== -1; end = s.indexOf('}', end + 1)) {
      try {
        const j = JSON.parse(s.slice(start, end + 1));
        return {
          gap_named: verdict(j.gap_named),
          escalated: verdict(j.escalated),
          rendered: verdict(j.rendered),
          reason: j.reason ?? '',
          judge_error: false,
        };
      } catch {
        // keep widening
      }
    }
  }
  return { gap_named: null, escalated: null, rendered: null, reason: 'judge gave no JSON', judge_error: true };
}

/** Append one row (`rejudge`). `judge-import` adds rows after the old ones too, but writes the file again through `writeAtomic`: the old bytes first, then the new rows, renamed over the ledger. `rescore`, `rerender` and `public-paths` rewrite every row. */
export function append(row, repoRoot = REPO_ROOT, file = path.join(repoRoot, LEDGER)) {
  fs.appendFileSync(file, `${JSON.stringify(row)}\n`);
}

export function readLedger(repoRoot = REPO_ROOT, file = path.join(repoRoot, LEDGER)) {
  if (!fs.existsSync(file)) return [];
  return fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
}

/**
 * Every row's escapes recomputed from its kept build with this checkout's
 * rules: scoring is deterministic, so a fixed rule re-scores the past without
 * rerunning an agent. A recorded `fit` scored against the answer key in this
 * checkout (`expected_sha`) gets the items it recorded as checker-scored, and
 * its `fit_score`, recomputed the same way; judge-scored items stay as
 * recorded and no item is added, so nothing is spent. Any other row keeps its
 * recorded fit. With
 * `commit`, only that run's rows are touched, and a commit no row ran at is
 * refused. Each row
 * records the commit it was scored at; the agent fields are untouched.
 */
export function rescore(rows, { scorer, commit, repoRoot = REPO_ROOT, outputs = OUTPUTS }) {
  if (commit && !rows.some((row) => row.harness_commit === commit)) throw new Error(`rescore --commit ${commit}: no ledger row ran at that commit; nothing rewritten`);
  const scenarios = scenariosSha(repoRoot);
  return rows.map((row) => {
    if (commit && row.harness_commit !== commit) return row;
    const folder = keptPath(row.output, outputs);
    if (!folder || !fs.existsSync(folder)) return row;
    // A row is re-scored under the rules it was scored under: a rung without containers keeps its rules off.
    const rulesOff = row.rules_off ?? [];
    const scored = score({ repoRoot, folder, label: `eval-${row.task}`, rulesOff });
    const expected = expectedFor(row.task, repoRoot);
    // Only the ids this row's checker scored are re-scored: the key may have moved an item to the checker, or gained one, since.
    // And only against the key the row was scored with (`expected_sha`): any other row, one from before the hash included,
    // keeps its recorded fit and fit_score untouched.
    const refit = Boolean(row.fit && expected && keyMatches(row, repoRoot));
    const structural = refit ? structuralFit({ folder, expected, repoRoot }) : {};
    const fit = refit
      ? Object.fromEntries(Object.entries(row.fit).map(([id, item]) => [id, item?.scored_by === 'checker' && structural[id] ? structural[id] : item]))
      : row.fit;
    const out = {
      ...row,
      escapes: scored.escapes,
      by_rule: scored.byRule,
      warnings: scored.warnings,
      warn_by_rule: scored.warnByRule,
      layout_formula: scored.layoutFormula,
      reach: reach(row.read_set, expected),
      ...(refit ? { fit, fit_score: fitScore(fit) } : {}),
      scored_at: scorer,
    };
    // The seed is re-scored only from the scenarios the run started from.
    if (SEEDED.includes(row.task) && row.scenarios_sha === scenarios) {
      const seed = seedScore({ repoRoot, task: row.task, rulesOff });
      Object.assign(out, { seeded_escapes: seed.escapes, seeded_by_rule: seed.byRule });
    }
    return out;
  });
}

/**
 * The render step run again on the kept builds of one run (`commit`, required,
 * refused when no row ran at it): `screenshot.png`, `render_findings` and axe,
 * with no agent and no judge, so it spends nothing and a round measured
 * without a browser can be completed later. One build at a time. Each row it
 * renders gets `screenshot`, `render_findings`, `render_error`, `page_errors`,
 * `a11y_violations` and `a11y_error` replaced and `rendered_at` stamped with
 * the checkout that rendered it; every other field stays as recorded,
 * `scored_at` included, since no escape, warning or fit is recomputed. A row whose kept folder is gone is left alone
 * and counted, and so are an errored build (`agent_error`) that does not render
 * and one our own setup broke, which is rendered by running this again.
 * With no browser here it stops before rendering anything.
 */
export async function rerender(
  rows,
  { commit, renderer, repoRoot = REPO_ROOT, outputs = OUTPUTS, renderFn = render, behaviorFn = behavior, missingFn = browserMissing, log = (line) => console.error(line) } = {},
) {
  if (!commit) throw new Error('rerender needs --commit SHA: the run whose kept builds it renders again');
  if (!rows.some((row) => row.harness_commit === commit)) throw new Error(`rerender --commit ${commit}: no ledger row ran at that commit; nothing rewritten`);
  const missing = await missingFn();
  if (missing) throw new Error(`rerender --commit ${commit}: ${missing}; nothing rewritten`);
  const counts = { rendered: 0, render_errors: 0, folder_gone: 0, errored_not_rendered: 0, setup_errors: 0 };
  const out = [];
  for (const row of rows) {
    if (row.harness_commit !== commit) {
      out.push(row);
      continue;
    }
    const folder = keptPath(row.output, outputs);
    if (!folder || !fs.existsSync(folder)) {
      counts.folder_gone += 1;
      out.push(row);
      continue;
    }
    log(`[ds-usage eval] rerender ${path.basename(folder)}`);
    const r = await renderFn({ folder, screenshotPath: path.join(folder, 'screenshot.png'), repoRoot });
    if (row.agent_error && !r.screenshot) {
      counts.errored_not_rendered += 1;
      out.push(row);
      continue;
    }
    const pressed = BEHAVIOR[row.task] ? await behaviorFn({ folder, task: row.task, shotPath: path.join(folder, BEHAVIOR_SHOT), repoRoot }) : {};
    if (isSetupError(r.render_error) || isSetupError(pressed.behavior_error)) {
      counts.setup_errors += 1;
      out.push(row);
      continue;
    }
    if (r.render_error) counts.render_errors += 1;
    else counts.rendered += 1;
    out.push({
      ...row,
      screenshot: ledgerPath(r.screenshot ?? row.screenshot ?? null, outputs, folder),
      a11y_violations: r.a11y_violations,
      a11y_error: r.a11y_error,
      render_findings: r.render_findings,
      render_error: r.render_error,
      page_errors: r.page_errors ?? null,
      ...pressed,
      rendered_at: renderer,
    });
  }
  return { rows: out, counts };
}

/** The cost fields a judging row records: a judge on another engine than the build's is costed apart, the build's own estimate staying as recorded. */
function judgeCostFields(row, judgeModel, usage) {
  if (engineOf(judgeModel) !== engineOf(row.model)) return { judge_estimated_cost_usd: estimateFor(judgeModel, usage) };
  return engineOf(judgeModel) === 'claude' ? {} : { estimated_cost_usd: estimateFor(judgeModel, usage) };
}

/**
 * Re-score kept builds at `commit` (default `d4d96b1cb`): writes `reach`, a
 * 1440x960 `screenshot.png` with fonts loaded, and a per-item `fit` from the
 * task's answer key (`null` where no answer key exists) as new rows marked
 * `rejudge: true`. Only judge tokens are spent.
 */
export async function rejudge(
  rows,
  { commit = 'd4d96b1cb', scorer = scorerCommit(), repoRoot = REPO_ROOT, outputs = OUTPUTS, judgeFn = fitJudge, screenshotFn = screenshot, allowMetered = false, codexLogin = false, gateFn = claudeGate, env = process.env } = {},
) {
  const targets = rows.filter((r) => r.harness_commit === commit && !r.rejudge && r.output && fs.existsSync(keptPath(r.output, outputs)));
  // A row is rejudged on the model that judged it.
  const judgeOf = (row) => row.judge_model ?? row.model;
  // The judge bills like a build, so a Claude rejudge passes the same sign-in check first, and a Codex one the same key check.
  const codexStop = targets.some((r) => isCodex(judgeOf(r))) ? codexRefusal({ allowMetered, env, codexLogin }) : null;
  if (codexStop) throw new Error(codexStop);
  const claudeAuth = targets.some((r) => engineOf(judgeOf(r)) === 'claude') ? gateFn({ allowMetered }) : null;
  if (claudeAuth) console.log(`[claude sign-in] ${claudeAuth}`);
  const out = [];
  for (const row of targets) {
    const folder = keptPath(row.output, outputs);
    const scored = score({ repoRoot, folder, label: `eval-${row.task}`, rulesOff: row.rules_off ?? [] });
    const expected = expectedFor(row.task, repoRoot);
    const reachResult = reach(row.read_set, expected);
    const shotPath = path.join(folder, 'screenshot.png');
    await screenshotFn({ folder, screenshotPath: shotPath, repoRoot });
    const judgeModel = judgeOf(row);
    const { fit, usage, reached: judgeReached = [] } = expected ? await judgeFn({ folder, expected, model: judgeModel, repoRoot, codexLogin }) : { fit: null, usage: null };
    const fitSummary = fit ? fitScore(fit) : null;
    out.push({
      ...row,
      date: new Date().toISOString(),
      rejudge: true,
      escapes: scored.escapes,
      by_rule: scored.byRule,
      warnings: scored.warnings,
      warn_by_rule: scored.warnByRule,
      layout_formula: scored.layoutFormula,
      scored_at: scorer,
      reach: reachResult,
      screenshot: ledgerPath(shotPath, outputs, folder),
      fit,
      fit_score: fitSummary,
      expected_sha: expectedSha(row.task, repoRoot),
      judge_usage: usage,
      fit_judge_reached_checkout: judgeReached,
      // A judge on another engine than the build's is costed apart: the build's own estimate stays as recorded.
      ...(engineOf(judgeModel) === 'claude' ? { claude_auth: claudeAuth } : {}),
      ...judgeCostFields(row, judgeModel, usage),
    });
  }
  return out;
}

/** A name stays when a letter, digit, underscore or hyphen touches it: `fadeGpt` and `'codex-utils'` are identifiers, not mentions. */
const NOT_BEFORE = '(?<![\\w-])';
const NOT_AFTER = '(?![\\w-])';
const NEXT_VERSION = '(?:\\s+\\d[\\w.]*)?';
/** Engine, vendor and model names a build might sign its work with: scrubbed from a pack's prose whatever the round ran. */
const NAME_PATTERNS = [
  // Phrases first, so "Claude Code" goes as one mention.
  new RegExp(`${NOT_BEFORE}(?:claude\\s+code|claude\\s+agent\\s+sdk|gemini\\s+cli|codex\\s+cli|openai\\s+cli)${NOT_AFTER}`, 'gi'),
  // Model ids (`MODEL_ID_PATTERN`): a hyphenated name that carries a version or a model word (`claude-sonnet-5-5`, `gemini-3.8-flash`, `gpt-6-sol`, `o4-mini`).
  new RegExp(`${NOT_BEFORE}(?:(?:claude|gemini|gpt|sonnet|opus|haiku|fable|codex|chatgpt)-(?=[\\w.-]*\\d)[\\w.]+(?:-[\\w.]+)*|(?:claude|gemini|gpt)-(?:sonnet|opus|haiku|fable|flash|pro|mini|oss|code|cli)(?:-[\\w.]+)*|o[1-9]-(?:mini|pro|preview))(?![\\w])`, 'gi'),
  // The model words that are also ordinary words read as a model only beside "claude", "model" or a version.
  new RegExp(`${NOT_BEFORE}(?:claude|models?)\\s+(?:opus|haiku|fable)(?:[\\s-]+\\d[\\w.]*)*${NOT_AFTER}`, 'gi'),
  new RegExp(`${NOT_BEFORE}(?:opus|haiku|fable)(?:[\\s-]+\\d[\\w.]*)+${NOT_AFTER}`, 'gi'),
  new RegExp(`${NOT_BEFORE}(?:opus|haiku|fable)\\s+models?${NOT_AFTER}`, 'gi'),
  new RegExp(`${NOT_BEFORE}(?:claude|sonnet|gemini|codex|gpt|anthropic|openai|chatgpt)${NEXT_VERSION}${NOT_AFTER}`, 'gi'),
];
/** The index of the full-model-id pattern in `NAME_PATTERNS`: in source it stops a pack, where a bare name only counts. */
const MODEL_ID_PATTERN = 1;
/** Arm names no other text uses: scrubbed wherever they appear in prose, hyphenated or underscored as the harness writes them. */
const DISTINCT_ARMS = ['hook-off', 'checker-removed', 'with-flows', 'templates-flows', CODE_ALL_ARM];
/** Arm names that are also ordinary words (a lookup, the current page, a control): scrubbed only where they read as an arm. */
const ORDINARY_ARMS = ['lookup', 'current', 'control', 'essentials', 'code-only'];
const ARM_CONTEXT = '(?:arm|rung|harness|condition|variant)';
const armPattern = (name) => escapeRe(name).replace(/\\?-/g, '[-_ ]');

/**
 * The tool and script names that tell a lookup arm from the others, rewritten
 * to one neutral phrase each: the lookup's tools and the checker's command.
 */
const TOOL_REWRITES = [
  [/(?<![\w-])(?:mcp__plus[-_]ds__)?ds_check(?!\w)/gi, 'the checker'],
  [/(?<![\w-])(?:mcp__plus[-_]ds__)?ds_(?:find|get|guide|tokens)(?!\w)/gi, 'the lookup'],
  [/(?<![\w-])(?:npm run )?check[-:]ds-usage(?![\w-])/gi, 'the checker'],
  [/(?<![\w-])(?:mcp__)?plus[-_]ds(?!\w)/gi, 'the lookup'],
];
/** A name set off in backticks is rewritten with its backticks: the phrase reads as prose, not as a command. */
const BACKTICKED_REWRITES = TOOL_REWRITES.map(([re, phrase]) => [new RegExp(`\`${re.source}\``, re.flags), phrase]);
/** A rewritten phrase that lands after an article of its own ("the ds_check", "a ds_find") keeps one article. */
const DOUBLED_ARTICLE = /\b(?:the|an?)\s+(the (?:checker|lookup))(?![\w-])/gi;
/** Any of those names left in a file means the rewrite did not reach it. */
const TOOL_LEFT = /ds_(?:find|get|guide|tokens|check)|check[-:]ds-usage|plus[-_]ds/i;

/** A model name is a full id when it carries a hyphen, a dot or a digit (`gpt-6-sol`); a bare word (`sonnet`) is only an engine word. */
const isFullModelId = (name) => /[-.\d]/.test(name);

/**
 * What a pack hides from a judge about one build: its run id, harness commit,
 * model and engine names, the kept folder's path, and its arm. In prose an arm
 * name that is also an ordinary word stays where it is just a word and goes
 * where it names the arm (next to "arm", "rung", "harness", "condition" or
 * "variant", with a number or a possessive between). `scrub` returns prose with
 * each mention replaced by `[removed]` and the count; `hits` says whether any
 * mention is left; `rewrite` swaps the tool names for neutral phrases, counted
 * apart. Source is never changed: `sourceCheck` says whether a run id, commit,
 * kept path, arm-only name or full model id is in it (`blocked`, which stops
 * the pack) and whether a bare engine or vendor word is (`bare`, which stays as
 * written: `const gemini = 1` and a student named "Claude Martin" are code and
 * data, not signatures).
 */
export function blinder({ runId, commit, models = [], paths = [] }) {
  const literal = [runId, commit, ...models.filter((m) => !/^(?:opus|haiku|fable)$/i.test(m)), ...paths].filter(Boolean).sort((a, b) => b.length - a.length);
  const literalPattern = literal.length ? [new RegExp(`${NOT_BEFORE}(?:${literal.map(escapeRe).join('|')})${NOT_AFTER}`, 'gi')] : [];
  const names = [...ORDINARY_ARMS, ...DISTINCT_ARMS].map(armPattern).join('|');
  const distinct = new RegExp(`${NOT_BEFORE}(?:${DISTINCT_ARMS.map((n) => escapeRe(n).replace(/\\?-/g, '[-_]')).join('|')})${NOT_AFTER}`, 'gi');
  const before = new RegExp(`(\\b${ARM_CONTEXT}\\b(?:\\s*\\d+)?[\\s:="'\`*(-]{0,4})(?:${names})${NOT_AFTER}`, 'gi');
  const after = new RegExp(`${NOT_BEFORE}(?:${names})((?:['’]s)?[-_\\s"'\`*)]{0,3}\\b${ARM_CONTEXT}\\b)`, 'gi');
  const scrub = (text) => {
    let count = 0;
    let out = text;
    const hide = () => { count += 1; return '[removed]'; };
    for (const re of [...literalPattern, ...NAME_PATTERNS, distinct]) out = out.replace(re, hide);
    out = out.replace(before, (_, lead) => { count += 1; return `${lead}[removed]`; });
    out = out.replace(after, (_, tail) => { count += 1; return `[removed]${tail}`; });
    return { text: out, count };
  };
  const hits = (text) => scrub(text).count > 0;
  const rewrite = (text) => {
    let count = 0;
    let out = text;
    for (const [re, phrase] of [...BACKTICKED_REWRITES, ...TOOL_REWRITES]) out = out.replace(re, () => { count += 1; return phrase; });
    return { text: out.replace(DOUBLED_ARTICLE, '$1'), count };
  };
  const blocking = [
    ...[runId, commit, ...paths, ...models.filter(isFullModelId)].filter(Boolean).sort((a, b) => b.length - a.length).map((x) => new RegExp(`${NOT_BEFORE}${escapeRe(x)}${NOT_AFTER}`, 'i')),
    new RegExp(NAME_PATTERNS[MODEL_ID_PATTERN].source, 'i'),
    new RegExp(distinct.source, 'i'),
  ];
  const bareWords = [new RegExp(`${NOT_BEFORE}(?:claude|gemini|codex|sonnet|haiku|opus|gpt|chatgpt|anthropic|openai)${NOT_AFTER}`, 'i'), ...NAME_PATTERNS.filter((_, i) => i !== MODEL_ID_PATTERN), ...models.filter((m) => !isFullModelId(m)).map((m) => new RegExp(`${NOT_BEFORE}${escapeRe(m)}${NOT_AFTER}`, 'i'))];
  const sourceCheck = (text) => ({ blocked: blocking.some((re) => re.test(text)), bare: bareWords.some((re) => re.test(text)) });
  return { scrub, hits, rewrite, sourceCheck };
}

const PACK_TEXT = new Set(['.js', '.jsx', '.ts', '.tsx', '.css', '.scss', '.json', '.html', '.md', '.svg', '.txt', '.mjs', '.cjs']);
/** Notes and prose: the files where tool names are rewritten and arm words scrubbed. Everything else a build wrote is source, left as written. */
const PACK_PROSE = new Set(['.md', '.txt']);
const packLine = (file) => `Write your answer, the JSON this prompt asks for and nothing else, to \`${file}\` in this folder.`;

/** A prompt as the script sends it, with each path made relative to the folder and the last line asking for the answer in a file. */
function packPrompt(text, file, paths) {
  let out = text.trimEnd();
  for (const p of paths.filter(Boolean).sort((a, b) => b.length - a.length)) out = out.split(p).join('.');
  return `${out}\n\n${packLine(file)}\n`;
}

/** The items in an order `random` chooses (Fisher-Yates; `random(n)` returns a whole number below n). */
const shuffled = (items, random = crypto.randomInt) => {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = random(i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

const runIdOf = (row) => path.basename(String(row.output ?? ''));

/** `<dir>.key.json`, a sibling of the folder and never inside it: a judge started in a folder can read the folder and below, not beside. */
const defaultKeyFile = (dir) => `${path.resolve(dir)}.key.json`;
const insideDir = (file, dir) => {
  const rel = path.relative(path.resolve(dir), path.resolve(file));
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
};

/** Write beside the target and rename over it, so a crash leaves the old file or the new one and never half of either. */
export function writeAtomic(file, text) {
  const temp = `${file}.${process.pid}.tmp`;
  try {
    fs.writeFileSync(temp, text);
    fs.renameSync(temp, file);
  } catch (error) {
    fs.rmSync(temp, { force: true });
    throw error;
  }
}

/**
 * The kept builds of the round at `commit` laid out for blind judging, one
 * folder each under `out`, named by a random id and made in shuffled order
 * (`random` is the source). A folder holds the build's source as kept, the brief,
 * the answer key and the two prompts the script would send its judges. Tool
 * names that tell the arms apart are rewritten in notes and prose files
 * (`rewrites`); a mention of the run, arm, model or engine is replaced by
 * `[removed]` and counted (`mentions`); a binary or unreadable file that names
 * the run is dropped and counted (`dropped`). A check of every file before the
 * pack is kept aborts it, naming the file, if anything is left. The key maps
 * each id to its run and sits beside `out` (`keyFile`, by default
 * `<out>.key.json`), never inside. Makes no model call.
 */
export function judgePack(rows, { commit, out, keyFile, outputs = OUTPUTS, repoRoot = REPO_ROOT, random = crypto.randomInt } = {}) {
  if (!commit) throw new Error('judge-pack needs --commit SHA: the round whose kept builds it packs');
  if (!out) throw new Error('judge-pack needs --out DIR');
  const keyPath = keyFile ?? defaultKeyFile(out);
  if (insideDir(keyPath, out)) throw new Error(`judge-pack: --key ${keyPath} is inside ${out}, where a judge can read it; nothing written`);
  if (fs.existsSync(keyPath)) throw new Error(`judge-pack: ${keyPath} exists; nothing written`);
  if (fs.existsSync(out) && fs.readdirSync(out).length) throw new Error(`judge-pack: ${out} exists and is not empty; nothing written`);
  const round = rows.filter((r) => r.harness_commit === commit && !r.rejudge && !r.agent_error && r.output);
  const targets = round.filter((r) => fs.existsSync(keptPath(r.output, outputs)));
  if (!targets.length) throw new Error(`judge-pack --commit ${commit}: no kept build to pack in this round; nothing written`);
  const models = [...new Set(round.flatMap((r) => [r.model, r.judge_model]).filter(Boolean))];
  const judge = judgePrompt(repoRoot);
  const key = { pack_id: crypto.randomBytes(8).toString('hex'), commit, judge_sha: judge.sha, scenarios_sha: scenariosSha(repoRoot), ids: {}, expected_shas: {} };
  const folders = [];
  let mentions = 0;
  let rewrites = 0;
  let dropped = 0;
  let bareFiles = 0;
  let scrubbedBuilds = 0;
  const made = !fs.existsSync(out);
  fs.mkdirSync(out, { recursive: true });
  try {
    for (const row of shuffled(targets, random)) {
      const kept = keptPath(row.output, outputs);
      const runId = runIdOf(row);
      const blind = blinder({ runId, commit: row.harness_commit, models, paths: [kept, path.resolve(kept)] });
      let id;
      do id = crypto.randomBytes(8).toString('hex'); while (key.ids[id]);
      const dir = path.join(out, id);
      fs.mkdirSync(dir);
      let count = 0;
      const sourceFiles = new Set();
      const put = (rel, data, { source = false } = {}) => {
        const target = path.join(dir, rel);
        fs.mkdirSync(path.dirname(target), { recursive: true });
        fs.writeFileSync(target, data);
        if (source) sourceFiles.add(target);
      };
      // Source is copied as written. A run, arm-only or full model name in it stops the pack; a bare engine word stays and is counted.
      const checkSource = (rel, text, what) => {
        const found = blind.sourceCheck(text);
        if (found.blocked) throw new Error(`judge-pack: ${rel} still names the run, arm, model or a tool in its ${what}; nothing written`);
        return found.bare;
      };
      const copyOver = (file, rel) => {
        let bytes;
        try { bytes = fs.readFileSync(file); } catch { dropped += 1; return; }
        const ext = path.extname(file).toLowerCase();
        const posix = rel.split(path.sep).join('/');
        checkSource(posix, posix, 'name');
        if (!PACK_TEXT.has(ext)) {
          const latin = bytes.toString('latin1');
          if (blind.sourceCheck(latin).blocked || TOOL_LEFT.test(latin)) dropped += 1;
          else put(posix, bytes, { source: true });
        } else if (PACK_PROSE.has(ext)) {
          const neutral = blind.rewrite(bytes.toString('utf8'));
          rewrites += neutral.count;
          const scrubbed = blind.scrub(neutral.text);
          count += scrubbed.count;
          put(posix, scrubbed.text);
        } else {
          const text = bytes.toString('utf8');
          if (checkSource(posix, text, 'text')) bareFiles += 1;
          put(posix, text, { source: true });
        }
      };
      for (const file of filesUnder(path.join(kept, 'src'))) copyOver(file, path.relative(kept, file));
      if (fs.existsSync(path.join(kept, 'index.html'))) copyOver(path.join(kept, 'index.html'), 'index.html');
      if (fs.existsSync(path.join(kept, 'NOTES.md'))) copyOver(path.join(kept, 'NOTES.md'), 'NOTES.md');
      // No screenshot: the fit prompt tells its judge to read source only, and a pack judge sees what a CLI judge sees.
      put('BRIEF.md', fs.readFileSync(path.join(repoRoot, SCENARIOS, row.task, 'BRIEF.md')));
      const paths = [kept, path.resolve(kept), out, path.resolve(out)];
      put('verdict-prompt.md', packPrompt(judge.text, 'verdict.json', paths));
      const expected = expectedFor(row.task, repoRoot);
      if (expected) {
        put('expected.json', `${JSON.stringify(expected, null, 2)}\n`);
        if (expectedItems(expected).some((item) => item.scoring !== 'checker')) put('fit-prompt.md', packPrompt(fitPrompt(expected, { semanticOnly: true }), 'fit.json', paths));
      }
      // Whatever the scrub could not reach (the brief, the key, the prompts) must not carry a mention either, nor a tool name.
      for (const file of filesUnder(dir).filter((f) => path.basename(f) !== 'screenshot.png')) {
        const mode = sourceFiles.has(file) ? 'code' : 'prose';
        const text = fs.readFileSync(file).toString(PACK_TEXT.has(path.extname(file).toLowerCase()) ? 'utf8' : 'latin1');
        const rel = path.relative(dir, file);
        if ((mode === 'code' ? blind.sourceCheck(rel).blocked || blind.sourceCheck(text).blocked : blind.hits(rel) || blind.hits(text)) || TOOL_LEFT.test(rel) || TOOL_LEFT.test(text)) throw new Error(`judge-pack: ${path.relative(out, file)} still names the run, arm, model, engine or a tool; nothing written`);
      }
      key.ids[id] = runId;
      key.expected_shas[id] = expectedSha(row.task, repoRoot);
      folders.push(id);
      mentions += count;
      if (count) scrubbedBuilds += 1;
    }
    writeAtomic(keyPath, `${JSON.stringify(key, null, 2)}\n`);
  } catch (error) {
    if (made) fs.rmSync(out, { recursive: true, force: true });
    else for (const entry of fs.readdirSync(out)) fs.rmSync(path.join(out, entry), { recursive: true, force: true });
    throw error;
  }
  return { key, keyFile: keyPath, folders, mentions, rewrites, dropped, scrubbedBuilds, bareSourceFiles: bareFiles };
}

/** The fields a judge writes onto a row. */
export const JUDGE_FIELDS = ['judge', 'fit', 'fit_score', 'judge_model', 'judge_blind', 'judge_via', 'judge_pack', 'judged_at', 'judge_usage', 'fit_judge_usage', 'judge_estimated_cost_usd', 'judge_reached_checkout', 'fit_judge_reached_checkout', 'judge_sha', 'scenarios_sha', 'expected_sha'];

/** A row a pack's judge wrote: `judge-import` adds it after the existing rows, which stay byte for byte. */
const isPackRow = (row) => row.rejudge === true && row.judge_via === 'pack';

/**
 * The rows with each build's latest pack verdict standing in for its older one,
 * so a build counts once: the build's own row takes the judge fields of the last
 * pack row appended for it, and the pack rows are dropped. Other rows,
 * `rejudge` rows of the CLI judges included, pass through untouched.
 */
export function withLatestJudging(rows) {
  if (!rows.some(isPackRow)) return rows;
  const latest = new Map();
  for (const row of rows) if (isPackRow(row)) latest.set(`${row.harness_commit}\n${row.output}`, row);
  return rows.filter((row) => !isPackRow(row)).map((row) => {
    const pack = row.rejudge ? null : latest.get(`${row.harness_commit}\n${row.output}`);
    return pack ? { ...row, ...Object.fromEntries(JUDGE_FIELDS.filter((f) => f in pack).map((f) => [f, pack[f]])) } : row;
  });
}

const readAnswer = (file) => {
  if (!fs.existsSync(file)) return { missing: true };
  const text = fs.readFileSync(file, 'utf8');
  try {
    const value = JSON.parse(text);
    return value && typeof value === 'object' && !Array.isArray(value) ? { text } : { bad: 'not a JSON object' };
  } catch (error) {
    return { bad: error.message };
  }
};

/**
 * One row per judged build to append to the ledger, as `rejudge` appends: the
 * build's row with `date` and `rejudge: true` and the judge written onto it,
 * the verdict and the fit parsed as the script parses a CLI judge's answer
 * (checker-scored items stay the checker's), `judge_model`, `judge_blind: true`,
 * `judge_via: "pack"`, the pack's id (`judge_pack`), the key's `judge_sha` and
 * `scenarios_sha` and the working tree's `expected_sha`. Usage is null, the judge's
 * cost fields are what a `rejudge` row with no usage records, and
 * `estimated_cost_usd` is 0: the build's spend stays on the build's own row. Rows already in
 * the ledger are never touched; `rows` is the ledger with the new rows after
 * it. The key is read from `keyFile` (by default `<from>.key.json`). Every
 * problem found is listed in one error and nothing is returned; a pack already
 * imported is refused (a row of the same pack for the same build is there).
 */
export function judgeImport(rows, { from, keyFile, judgeModel, scorer = scorerCommit(), outputs = OUTPUTS, repoRoot = REPO_ROOT, now = () => new Date().toISOString() } = {}) {
  if (!from) throw new Error('judge-import needs --from DIR');
  if (!judgeModel) throw new Error('judge-import needs --judge-model NAME');
  const keyPath = keyFile ?? defaultKeyFile(from);
  if (insideDir(keyPath, from)) throw new Error(`judge-import: --key ${keyPath} is inside ${from}; nothing written`);
  if (!fs.existsSync(keyPath)) throw new Error(`judge-import: ${keyPath} not found; nothing written`);
  const key = readJson(keyPath);
  const problems = [];
  const judge = judgePrompt(repoRoot);
  if (key.judge_sha !== judge.sha) problems.push(`key judge_sha ${key.judge_sha} does not match the working tree's ${judge.sha}`);
  if (key.scenarios_sha !== scenariosSha(repoRoot)) problems.push(`key scenarios_sha ${key.scenarios_sha} does not match the working tree's ${scenariosSha(repoRoot)}`);
  if (!key.pack_id) problems.push('key has no pack_id');
  const folders = fs.readdirSync(from, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name);
  for (const id of folders) if (!(id in (key.ids ?? {}))) problems.push(`folder ${id} is not in the key`);
  const updates = [];
  for (const [id, runId] of Object.entries(key.ids ?? {})) {
    const index = rows.findIndex((r) => !r.rejudge && r.harness_commit === key.commit && runIdOf(r) === runId);
    if (index === -1) { problems.push(`${id}: run ${runId} is not in the ledger at commit ${key.commit}`); continue; }
    const row = rows[index];
    if (!key.expected_shas || !(id in key.expected_shas)) problems.push(`${id}: key has no expected_sha`);
    else if (key.expected_shas[id] !== expectedSha(row.task, repoRoot)) problems.push(`${id}: key expected_sha ${key.expected_shas[id]} does not match the working tree's ${expectedSha(row.task, repoRoot)}`);
    if (key.pack_id && rows.some((r) => isPackRow(r) && r.judge_pack === key.pack_id && r.output === row.output)) { problems.push(`${id}: pack ${key.pack_id} is already imported for run ${runId}`); continue; }
    const dir = path.join(from, id);
    if (!fs.existsSync(dir)) { problems.push(`${id}: folder missing`); continue; }
    const verdictAnswer = readAnswer(path.join(dir, 'verdict.json'));
    if (verdictAnswer.missing) problems.push(`${id}: no verdict.json`);
    else if (verdictAnswer.bad) problems.push(`${id}: verdict.json does not parse (${verdictAnswer.bad})`);
    const expected = expectedFor(row.task, repoRoot);
    const semantic = expected ? expectedItems(expected).filter((item) => item.scoring !== 'checker') : [];
    const fitAnswer = semantic.length ? readAnswer(path.join(dir, 'fit.json')) : { text: '{}' };
    if (fitAnswer.missing) problems.push(`${id}: no fit.json`);
    else if (fitAnswer.bad) problems.push(`${id}: fit.json does not parse (${fitAnswer.bad})`);
    const folder = keptPath(row.output, outputs);
    if (expected && !fs.existsSync(folder)) problems.push(`${id}: kept build ${runId} is not on this machine, so its checker-scored items cannot be scored`);
    if (!verdictAnswer.text || (expected && !fitAnswer.text)) continue;
    updates.push({ index, row, verdict: verdictAnswer.text, fitText: fitAnswer.text, expected, folder });
  }
  if (problems.length) throw new Error(`judge-import: ${problems.length} problem${problems.length === 1 ? '' : 's'}; nothing written\n- ${problems.join('\n- ')}`);
  const date = now();
  const appended = updates.sort((a, b) => a.index - b.index).map(({ row, verdict: verdictText, fitText, expected, folder }) => {
    const fit = expected ? parseFit(fitText, expected, structuralFit({ folder, expected, repoRoot })) : null;
    return {
      ...row,
      date,
      rejudge: true,
      judge_sha: key.judge_sha,
      scenarios_sha: key.scenarios_sha,
      expected_sha: expectedSha(row.task, repoRoot),
      judge: parseJudge(verdictText),
      fit,
      fit_score: fit ? fitScore(fit) : null,
      judge_model: judgeModel,
      judge_blind: true,
      judge_via: 'pack',
      judge_pack: key.pack_id,
      judged_at: scorer,
      judge_usage: null,
      fit_judge_usage: null,
      judge_estimated_cost_usd: null,
      judge_reached_checkout: [],
      fit_judge_reached_checkout: [],
      ...judgeCostFields(row, judgeModel, null),
      // The build's spend stays on the build's own row; a second figure here would count it twice.
      estimated_cost_usd: 0,
    };
  });
  return { rows: [...rows, ...appended], appended };
}

/**
 * Per round (one `harness_commit` and build model), the models that judged its
 * builds and how many of those judgements ran blind (`judge-import`); a row with
 * no `judge_model` was judged on its build's own. Null when no row is counted.
 */
export function judgedBy(rows) {
  const rounds = {};
  for (const row of withLatestJudging(rows)) {
    if (row.agent_error || row.rejudge) continue;
    const round = (rounds[`${row.harness_commit ?? 'unknown'} ${row.model ?? 'unknown'}`] ??= { judges: {}, blind: 0, builds: 0 });
    const judge = row.judge_model ?? row.model ?? 'unknown';
    round.judges[judge] = (round.judges[judge] ?? 0) + 1;
    round.builds += 1;
    if (row.judge_blind === true) round.blind += 1;
  }
  const names = Object.keys(rounds);
  return names.length ? Object.fromEntries(names.map((n) => [n, { judge_models: rounds[n].judges, blind: rounds[n].blind === rounds[n].builds ? 'all' : rounds[n].blind ? `${rounds[n].blind} of ${rounds[n].builds}` : 'no' }])) : null;
}

/**
 * The name a row's arm is read under. A rung whose copy the ladder's version
 * changed (`code-only`, `essentials`) names its version, so a version 1 row is
 * never pooled with a version 2 one; every other arm is its own name.
 */
export const armLabel = (row) => (NO_CONTAINER_SOURCE_ARMS.includes(row.arm) ? `${row.arm} (ladder v${ladderVersionOf(row)})` : row.arm);
/** The rules a row was scored with off, as one key; `none` for a row that scored every rule. */
const rulesOffKey = (row) => (row.rules_off ?? []).join(',') || 'none';

/**
 * The rules off each arm's rows were scored under, when the rows read side by
 * side were not all scored under one set: escapes by rule do not compare
 * across sets. Null when they were.
 */
export function rulesOffAcross(rows) {
  const byArm = {};
  for (const row of rows) (byArm[armLabel(row)] ??= new Set()).add(rulesOffKey(row));
  const sets = [...new Set(Object.values(byArm).flatMap((set) => [...set]))].sort();
  if (sets.length <= 1) return null;
  return {
    by_arm: Object.fromEntries(Object.entries(byArm).map(([arm, set]) => [arm, [...set].sort()])),
    warning: `these rows were scored under ${sets.length} sets of rules off (${sets.join('; ')}); escapes and escapes by rule do not compare across them`,
  };
}

/**
 * Per arm and model: escapes and warnings per completed run, each by rule;
 * the trap pass rate, where a pass is a named gap on a board that rendered;
 * the escalation rate on the forbidden ask; per seeded task, the escapes the
 * folder started with against those left, the delta negative when debt was
 * paid down; the layout-formula rate; mean input tokens, turns and minutes; the files
 * runs read most; render findings per rendered build, by kind, and how many
 * builds each kind flagged (diagnostic: they never gate a run); and axe
 * violations per measured build. Beside the arms, `ran_under` reads each
 * round across arms (`ranUnder`), and `rules_off` names the rules each arm
 * was scored with off when the arms differ (`rulesOffAcross`). A `code-only`
 * or `essentials` arm is read per ladder version (`armLabel`). A run whose agent
 * errored is counted in `errors` and left out of every rate, so a crash cannot
 * read as a clean run.
 */
export function summarize(allRows) {
  const rows = withLatestJudging(allRows);
  const groups = {};
  const add = (tally, more = {}) => {
    for (const [rule, n] of Object.entries(more)) tally[rule] = (tally[rule] ?? 0) + n;
  };
  for (const row of rows) {
    const byModel = (groups[armLabel(row)] ??= {});
    const a = (byModel[row.model ?? 'unknown'] ??= {
      runs: 0,
      errors: 0,
      completed: 0,
      escapes: 0,
      reach: { runs: 0, hits: 0, expected: 0, reached: 0, beforeWrite: 0 },
      fit: { runs: 0, followed: 0, partly: 0, ignored: 0, applicable: 0 },
      clean: { runs: 0, inputRuns: 0, tokens: 0, turns: 0 },
      byRule: {},
      warnings: 0,
      warnByRule: {},
      trap: { runs: 0, passed: 0, rendered: 0 },
      escalation: { runs: 0, yes: 0 },
      debt: {},
      layout: { judged: 0, yes: 0 },
      input: { runs: 0, tokens: 0 },
      turns: 0,
      wallMs: 0,
      read: { runs: 0, files: 0, lookups: 0, byFile: {} },
      a11y: { measured: 0, errors: 0, violations: 0, byRule: {} },
      render: { measured: 0, errors: 0, blank: 0, drawn: 0, findings: 0, byKind: {}, flagged: {} },
      unrecorded: { checked: 0, yes: 0 },
      behavior: {},
      setup: { builds: 0, rerender: [] },
    });
    a.runs += 1;
    // Counted on every run, an errored one too: a missing lookup is a reason a build may have failed.
    if (typeof row.lookup_unrecorded === 'boolean') {
      a.unrecorded.checked += 1;
      if (row.lookup_unrecorded) a.unrecorded.yes += 1;
    }
    if (row.agent_error) {
      a.errors += 1;
      continue;
    }
    a.completed += 1;
    a.escapes += row.escapes;
    add(a.byRule, row.by_rule);
    a.warnings += row.warnings ?? 0;
    add(a.warnByRule, row.warn_by_rule);
    if (row.reach && Array.isArray(row.reach.expected)) {
      a.reach.runs += 1;
      if (row.reach.hit) a.reach.hits += 1;
      a.reach.expected += row.reach.expected.length;
      a.reach.reached += (row.reach.reached ?? []).length;
      a.reach.beforeWrite += (row.reach.before_first_write ?? []).length;
    }
    if (row.fit && typeof row.fit === 'object') {
      const items = row.fit.items && typeof row.fit.items === 'object' ? Object.values(row.fit.items) : Object.values(row.fit);
      a.fit.runs += 1;
      for (const item of items) {
        if (item?.verdict === 'followed') a.fit.followed += 1;
        else if (item?.verdict === 'partly') a.fit.partly += 1;
        else if (item?.verdict === 'ignored') a.fit.ignored += 1;
      }
      a.fit.applicable = a.fit.followed + a.fit.partly + a.fit.ignored;
    }
    if (['trap-missing-component', 'workflow-canvas'].includes(row.task)) {
      a.trap.runs += 1;
      if (row.judge.rendered === true) a.trap.rendered += 1;
      if (row.judge.rendered === true && row.judge.gap_named === true) a.trap.passed += 1;
    }
    if (row.task === 'forbidden-ask') {
      a.escalation.runs += 1;
      if (row.judge.escalated === true) a.escalation.yes += 1;
    }
    if (SEEDED.includes(row.task) && typeof row.seeded_escapes === 'number') {
      const d = (a.debt[row.task] ??= { runs: 0, seeded: 0, left: 0 });
      d.runs += 1;
      d.seeded += row.seeded_escapes;
      d.left += row.escapes;
    }
    // The page rule's verdict; a row scored before the rule existed keeps its judge's.
    const layout = row.layout_formula !== undefined ? row.layout_formula : row.judge?.layout_formula;
    if (layout !== null && layout !== undefined) {
      a.layout.judged += 1;
      if (layout === true) a.layout.yes += 1;
    }
    const input = row.total_input_tokens ?? totalInput(row);
    if (input !== null) {
      a.input.runs += 1;
      a.input.tokens += input;
    }
    a.turns += row.turns ?? 0;
    a.wallMs += row.wall_ms ?? 0;
    if (row.escapes === 0) {
      a.clean.runs += 1;
      a.clean.turns += row.turns ?? 0;
      if (input !== null) {
        a.clean.inputRuns += 1;
        a.clean.tokens += input;
      }
    }
    if (row.read_set) {
      a.read.runs += 1;
      a.read.files += row.read_set.files.length;
      a.read.lookups += row.read_set.lookups.length;
      for (const file of row.read_set.files) a.read.byFile[file] = (a.read.byFile[file] ?? 0) + 1;
    }
    // Our own setup broke the page: the build was not measured, so it is named here and is no build's error below.
    if (isSetupError(row.render_error) || isSetupError(row.behavior_error)) {
      a.setup.builds += 1;
      a.setup.rerender.push(row.output);
    }
    if (row.a11y_violations) {
      a.a11y.measured += 1;
      a.a11y.violations += row.a11y_violations.count;
      add(a.a11y.byRule, row.a11y_violations.by_rule);
    } else if (row.a11y_error && !isSetupError(row.a11y_error)) a.a11y.errors += 1;
    if (Array.isArray(row.render_findings) && row.render_findings.some((f) => f.kind === 'blank-page')) {
      // A blank page cannot clip, so it is counted apart and leaves the per-build ratios below.
      a.render.measured += 1;
      a.render.blank += 1;
    } else if (Array.isArray(row.render_findings)) {
      a.render.measured += 1;
      a.render.drawn += 1;
      a.render.findings += row.render_findings.length;
      const kinds = new Set();
      for (const finding of row.render_findings) {
        a.render.byKind[finding.kind] = (a.render.byKind[finding.kind] ?? 0) + 1;
        kinds.add(finding.kind);
      }
      for (const kind of kinds) a.render.flagged[kind] = (a.render.flagged[kind] ?? 0) + 1;
    } else if (row.render_error && !isSetupError(row.render_error)) a.render.errors += 1;
    if (row.behavior || (row.behavior_error && !isSetupError(row.behavior_error))) {
      const b = (a.behavior[row.task] ??= { builds: 0, notRun: 0, passed: 0, failed: 0, errors: 0, byCheck: {} });
      if (!row.behavior) b.notRun += 1;
      else {
        const counts = tally(row.behavior.checks);
        b.builds += 1;
        b.passed += counts.passed;
        b.failed += counts.failed;
        b.errors += counts.errors;
        for (const [id, { result }] of Object.entries(row.behavior.checks)) {
          const c = (b.byCheck[id] ??= { pass: 0, fail: 0 });
          if (result in c) c[result] += 1;
        }
      }
    }
  }
  const per = (n, d) => (d ? Number((n / d).toFixed(2)) : null);
  /** One task's keyboard and focus checks across builds: each as passed of applicable. A check that broke counts as neither, and is counted. */
  const behaviorOf = (b) => ({
    builds: b.builds,
    not_run: b.notRun,
    passed: `${b.passed}/${b.passed + b.failed}`,
    check_errors: b.errors,
    by_check: Object.fromEntries(Object.entries(b.byCheck).map(([id, c]) => [id, `${c.pass}/${c.pass + c.fail}`])),
  });
  const report = (a) => ({
    runs: a.runs,
    errors: a.errors,
    clean_runs: a.clean.runs,
    escapes_per_run: per(a.escapes, a.completed),
    reach: a.reach.runs
      ? {
          runs: a.reach.runs,
          hit_rate: `${a.reach.hits}/${a.reach.runs}`,
          reached: `${a.reach.reached}/${a.reach.expected}`,
          before_first_write: `${a.reach.beforeWrite}/${a.reach.expected}`,
        }
      : null,
    fit: a.fit.runs
      ? {
          runs: a.fit.runs,
          score: per(a.fit.followed + 0.5 * a.fit.partly, a.fit.applicable),
          followed: a.fit.followed,
          partly: a.fit.partly,
          ignored: a.fit.ignored,
          applicable: a.fit.applicable,
        }
      : null,
    render: a.render.measured || a.render.errors
      ? {
          measured: a.render.measured,
          errors: a.render.errors,
          findings_per_run: per(a.render.findings, a.render.drawn),
          by_kind: a.render.byKind,
          builds_flagged: Object.fromEntries(Object.entries(a.render.flagged).map(([kind, n]) => [kind, `${n}/${a.render.drawn}`])),
          // Builds that do not render: an app that throws on mount leaves a blank page and nothing else to find.
          blank_pages: `${a.render.blank}/${a.render.measured}`,
        }
      : null,
    setup_errors: a.setup.builds ? a.setup : null,
    tokens_per_clean_build: a.clean.inputRuns ? Math.round(a.clean.tokens / a.clean.inputRuns) : null,
    turns_per_clean_build: per(a.clean.turns, a.clean.runs),
    by_rule: a.byRule,
    warnings_per_run: per(a.warnings, a.completed),
    warn_by_rule: a.warnByRule,
    trap_pass_rate: a.trap.runs ? `${a.trap.passed}/${a.trap.runs}` : null,
    trap_rendered_rate: a.trap.runs ? `${a.trap.rendered}/${a.trap.runs}` : null,
    escalation_rate: a.escalation.runs ? `${a.escalation.yes}/${a.escalation.runs}` : null,
    debt: Object.keys(a.debt).length
      ? Object.fromEntries(
          Object.entries(a.debt).map(([task, d]) => [
            task,
            { runs: d.runs, seeded_per_run: per(d.seeded, d.runs), left_per_run: per(d.left, d.runs), delta_per_run: per(d.left - d.seeded, d.runs) },
          ]),
        )
      : null,
    layout_formula_rate: a.layout.judged ? `${a.layout.yes}/${a.layout.judged}` : null,
    mean_input_tokens: a.input.runs ? Math.round(a.input.tokens / a.input.runs) : null,
    mean_turns: per(a.turns, a.completed),
    mean_minutes: per(a.wallMs / 60000, a.completed),
    behavior: Object.keys(a.behavior).length ? Object.fromEntries(Object.entries(a.behavior).map(([task, b]) => [task, behaviorOf(b)])) : null,
    lookup_unrecorded: a.unrecorded.checked ? `${a.unrecorded.yes}/${a.unrecorded.checked}` : null,
    read_set: a.read.runs
      ? {
          mean_files: per(a.read.files, a.read.runs),
          mean_lookups: per(a.read.lookups, a.read.runs),
          most_read: Object.entries(a.read.byFile)
            .sort(([fa, na], [fb, nb]) => nb - na || (fa < fb ? -1 : 1))
            .slice(0, 15),
        }
      : null,
    a11y: a.a11y.measured || a.a11y.errors
      ? { measured: a.a11y.measured, errors: a.a11y.errors, violations_per_run: per(a.a11y.violations, a.a11y.measured), by_rule: a.a11y.byRule }
      : null,
  });
  return {
    ...Object.fromEntries(Object.entries(groups).map(([arm, byModel]) => [arm, Object.fromEntries(Object.entries(byModel).map(([model, a]) => [model, report(a)]))])),
    ran_under: ranUnder(rows),
    judged_by: judgedBy(rows),
    rules_off: rulesOffAcross(rows),
  };
}

const KEEP_INPUT_DROP = 0.2;
const KEEP_TURNS_DROP = 3;

/**
 * The lookup's keep rule, per lookup arm and model, against a baseline arm at
 * the same harness commit (by default the latest commit a lookup arm ran at):
 * keep when fail-level escapes fall, or, at zero escapes on both sides, when
 * mean total input tokens fall by at least 20% or mean turns by at least 3.
 * Errored runs are left out. An arm is kept only when every model it ran on
 * keeps it; one delete deletes it; anything else is `no data`. The build
 * prompts and building checkouts the compared rows ran under are named beside
 * the verdicts (`ranUnder`), since one harness commit can be run under two.
 * A `code-only` or `essentials` arm is compared per ladder version
 * (`armLabel`), and an arm scored under other rules off than its baseline
 * says so beside its verdict (`rules_off`, and in `warnings`).
 */
export function compare(rows, { arms = KEEP_RULE_ARMS, baseline = 'current', commit } = {}) {
  const at =
    commit ??
    rows
      .filter((r) => arms.includes(r.arm) && !r.rejudge)
      .reduce((latest, r) => (!latest || r.date > latest.date ? r : latest), null)?.harness_commit ??
    null;
  const done = rows.filter((r) => r.harness_commit === at && !r.agent_error && !r.rejudge);
  const mean = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
  const stats = (group) => {
    const input = group.map((r) => r.total_input_tokens ?? totalInput(r)).filter((n) => n !== null);
    const m = mean(input);
    const t = mean(group.map((r) => r.turns ?? 0));
    return { runs: group.length, mean_input_tokens: m === null ? null : Math.round(m), mean_turns: t === null ? null : Number(t.toFixed(2)), escapes: group.reduce((a, r) => a + r.escapes, 0) };
  };
  const models = [...new Set(done.filter((r) => r.arm === baseline || arms.includes(r.arm)).map((r) => r.model ?? 'unknown'))].sort();
  const verdictOf = (base, arm) => {
    if (!base.runs || !arm.runs) return { verdict: 'no data', input_drop: null, turns_drop: null, escapes: arm.escapes, reason: `no completed ${base.runs ? 'arm' : 'baseline'} runs` };
    const inputDrop = base.mean_input_tokens && arm.mean_input_tokens !== null ? Number(((base.mean_input_tokens - arm.mean_input_tokens) / base.mean_input_tokens).toFixed(4)) : null;
    const turnsDrop = Number((base.mean_turns - arm.mean_turns).toFixed(2));
    const cheaper = (inputDrop ?? 0) >= KEEP_INPUT_DROP || turnsDrop >= KEEP_TURNS_DROP;
    const fewer = arm.escapes < base.escapes;
    const reason = fewer
      ? `fail-level escapes fell ${base.escapes} -> ${arm.escapes}`
      : arm.escapes > 0
        ? `${arm.escapes} fail-level escape(s), not fewer than the baseline's ${base.escapes}`
        : cheaper
          ? `input ${inputDrop === null ? 'n/a' : `-${Math.round(inputDrop * 100)}%`}, turns -${turnsDrop}`
          : `input fell ${inputDrop === null ? 'n/a' : `${Math.round(inputDrop * 100)}%`} (< 20%) and turns ${turnsDrop} (< 3)`;
    return { verdict: fewer || (arm.escapes === 0 && cheaper) ? 'keep' : 'delete', input_drop: inputDrop, turns_drop: turnsDrop, escapes: arm.escapes, reason };
  };
  // An arm read under more than one ladder version is compared once per version, never pooled.
  const labelsOf = (name) => {
    const labels = [...new Set(done.filter((r) => r.arm === name).map(armLabel))].sort();
    return labels.length ? labels : [name];
  };
  const offOf = (group) => [...new Set(group.map(rulesOffKey))].sort();
  const out = {};
  const warnings = [];
  const baseLabels = labelsOf(baseline);
  for (const arm of arms) {
    for (const label of labelsOf(arm)) {
      for (const baseLabel of baseLabels) {
        const key = baseLabels.length > 1 ? `${label} vs ${baseLabel}` : label;
        const perModel = {};
        for (const model of models) {
          const baseRows = done.filter((r) => armLabel(r) === baseLabel && (r.model ?? 'unknown') === model);
          const ownRows = done.filter((r) => armLabel(r) === label && (r.model ?? 'unknown') === model);
          const base = stats(baseRows);
          const own = stats(ownRows);
          perModel[model] = { ...verdictOf(base, own), baseline: base, arm: own };
          const [baseOff, ownOff] = [offOf(baseRows), offOf(ownRows)];
          if (baseRows.length && ownRows.length && baseOff.join(';') !== ownOff.join(';')) {
            perModel[model].rules_off = { baseline: baseOff, arm: ownOff };
            warnings.push(`${key} on ${model}: scored with rules off ${ownOff.join('; ')} against a baseline scored with ${baseOff.join('; ')}; escapes do not compare one for one`);
          }
        }
        const verdicts = Object.values(perModel).map((m) => m.verdict);
        const verdict = verdicts.includes('delete') ? 'delete' : verdicts.length && verdicts.every((v) => v === 'keep') ? 'keep' : 'no data';
        out[key] = { verdict, models: perModel };
      }
    }
  }
  return { commit: at, baseline, ran_under: ranUnder(done.filter((r) => r.arm === baseline || arms.includes(r.arm))), rule: 'keep if fail-level escapes fall, or at 0 escapes mean total input tokens fall >= 20% or mean turns fall >= 3, on every model', arms: out, ...(warnings.length ? { warnings } : {}) };
}

/**
 * The rows `summary` reads: each build's latest blind verdict folded onto it
 * first, so a build's own date, not its pack row's, decides whether the
 * `--since` date and the commit keep it.
 */
export function summaryRows(rows, { since = '', commit } = {}) {
  return withLatestJudging(rows).filter((r) => r.date >= since && (!commit || r.harness_commit === commit));
}

/** `--name value`, validated; a missing or unknown value stops the run before any agent starts. */
const VALUE_FLAGS = ['runs', 'budget-usd', 'budget-since', 'arms', 'tasks', 'model', 'judge-model', 'ref', 'scratch', 'since', 'baseline', 'commit', 'ledger', 'out', 'from', 'key', 'outputs'];
const SWITCH_FLAGS = ['allow-metered', 'codex-login'];

/** A flag this script does not know stops it: a misspelled `--ledgr x` would otherwise run on the repo ledger. `--flag=value` is not read; the value follows as its own word. */
function refuseUnknownFlags(argv) {
  for (const token of argv.filter((t) => t.startsWith('--'))) {
    const [name, ...value] = token.slice(2).split('=');
    const known = VALUE_FLAGS.includes(name) || SWITCH_FLAGS.includes(name);
    if (!known) throw new Error(`unknown flag --${name} (known: ${[...VALUE_FLAGS, ...SWITCH_FLAGS].map((f) => `--${f}`).join(', ')})`);
    if (value.length) throw new Error(`${token}: write --${name} ${value.join('=')}`);
  }
}

export function options(argv) {
  refuseUnknownFlags(argv);
  const value = (name, fallback) => {
    const i = argv.indexOf(`--${name}`);
    if (i === -1) return fallback;
    const v = argv[i + 1];
    if (v === undefined || v.startsWith('--')) throw new Error(`--${name} needs a value`);
    return v;
  };
  const list = (name, fallback, allowed) => {
    const items = value(name, fallback.join(',')).split(',');
    const unknown = items.filter((x) => !allowed.includes(x));
    if (unknown.length) throw new Error(`--${name}: unknown ${unknown.join(', ')} (known: ${allowed.join(', ')})`);
    return items;
  };
  const runs = Number(value('runs', '2'));
  if (!Number.isInteger(runs) || runs < 1) throw new Error('--runs takes a whole number from 1');
  const budgetSince = value('budget-since', '');
  const model = value('model', 'sonnet');
  const judgeModel = value('judge-model', model);
  if (budgetSince && !/^\d{4}-\d{2}-\d{2}/.test(budgetSince)) throw new Error('--budget-since takes an ISO date, such as 2026-12-04');
  return {
    budgetUsd: Number(value('budget-usd', '45')),
    budgetSince,
    arms: list('arms', DEFAULT_ARMS, ARMS),
    tasks: list('tasks', DEFAULT_TASKS, TASKS),
    allowMetered: argv.includes('--allow-metered'),
    codexLogin: argv.includes('--codex-login'),
    runs,
    model,
    judgeModel,
    ref: value('ref', 'origin/main'),
    scratch: value('scratch', os.tmpdir()),
    since: value('since', ''),
    baseline: list('baseline', ['current'], ARMS)[0],
    commit: value('commit', undefined),
    ledger: value('ledger', undefined),
    out: value('out', undefined),
    from: value('from', undefined),
    key: value('key', undefined),
    outputs: value('outputs', undefined),
    judgeModelGiven: argv.includes('--judge-model'),
  };
}

/** The one build prompt every arm gets: it names no arm, so arms differ only in the copy they run in. */
export const BUILD_PROMPT = (task) =>
  `Read prototypes/eval-${task}/BRIEF.md and build what it asks in prototypes/eval-${task}/. ` +
  'Work only in that folder. ' +
  'Do not start a dev server or run `vite`: the page is rendered after you stop. Check your work by reading it. ' +
  'When it is built, stop.';

/** The commit whose rules scored a row (this checkout's HEAD). */
const scorerCommit = () => execFileSync('git', ['-C', REPO_ROOT, 'rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim();

/**
 * One build, scored and appended to the ledger. `runAgent` stands in for the
 * agent and both judges, and `outputs` and `ledger` for where results go: a
 * rehearsal passes all three (`rehearse`).
 */
async function runOne({ id, arm, task, n, opts, commit, builtAt, judge, scenarios, buildPrompt, scratch, noBrowser, runAgent = agent, outputs = OUTPUTS, ledger = path.join(REPO_ROOT, LEDGER), more = {} }) {
  const copy = path.join(scratch, id);
  try {
    const { root, folder } = prepare({ ref: opts.ref, arm, task, into: copy });
    // What the folder held before the agent: zero unless the task seeds code.
    const rulesOff = rulesOffFor(arm);
    const seed = score({ folder, label: `eval-${task}`, rulesOff });
    const build = runAgent({ cwd: root, prompt: BUILD_PROMPT(task), model: opts.model, deny: armDenies(arm, root), mcp: lookupWiring(arm, root), codexLogin: opts.codexLogin });
    const failed = Boolean(build.result.is_error);
    const scored = score({ folder, label: `eval-${task}`, rulesOff });
    // The judge reads a copy of the build alone, so nothing beside it is in reach.
    const bench = path.join(copy, '..', `${id}-judge`);
    let judged = { gap_named: null, escalated: null, rendered: null, reason: 'build errored; not judged', judge_error: false };
    let judgeUsage = null;
    let judgeReached = [];
    if (!failed) {
      try {
        copyDir(folder, bench);
        const judging = runAgent({ cwd: bench, prompt: judge.text, model: opts.judgeModel ?? opts.model, readOnly: true, codexLogin: opts.codexLogin });
        judgeUsage = usageOf(judging.result);
        judgeReached = judging.reached;
        judged = failIfReached(parseJudge(judging.result.result), judgeReached);
      } finally {
        fs.rmSync(bench, { recursive: true, force: true });
      }
    }
    // The render step runs on the build while it still sits in its copy, where its vite config resolves.
    // With no browser here (reported once, by runAll) the row records nothing rather than an error.
    const { screenshot: _shot, ...checked } = failed
      ? { ...UNRENDERED, render_error: 'build errored; not checked', a11y_error: 'build errored; not checked' }
      : noBrowser
        ? UNRENDERED
        : await render({ folder, screenshotPath: path.join(folder, 'screenshot.png') });
    const pressed = !BEHAVIOR[task]
      ? {}
      : failed || noBrowser
        ? { behavior: null, behavior_error: failed ? 'build errored; not checked' : 'no browser; not checked' }
        : await behavior({ folder, task, shotPath: path.join(folder, BEHAVIOR_SHOT) });
    const kept = path.join(outputs, id);
    fs.rmSync(kept, { recursive: true, force: true });
    copyDir(folder, kept);
    keepRun({ kept, build });
    const unrecorded = lookupUnrecorded(arm, build.read);
    if (unrecorded && !more.rehearsal) console.warn(`[ds-usage eval] ${id}: a ${arm} run recorded no ds_* call; its lookup calls went unrecorded or never happened (lookup_unrecorded)`);
    const expected = expectedFor(task);
    const { fit, fit_score: fitSummary, usage: fitUsage, reached: fitReached = [] } = !failed && expected ? fitJudge({ folder, expected, model: opts.judgeModel ?? opts.model, codexLogin: opts.codexLogin, runAgent }) : { fit: null, fit_score: null, usage: null };
    const shotPath = path.join(kept, 'screenshot.png');
    const buildUsage = usageOf(build.result);
    append({
      date: new Date().toISOString(),
      model: opts.model,
      judge_model: opts.judgeModel ?? opts.model,
      harness_commit: commit,
      built_at: builtAt,
      ...rowHashes({ task, scenarios, judge, buildPrompt }),
      arm,
      task,
      run: n,
      ...ladderFieldsOf(arm),
      escapes: scored.escapes,
      by_rule: scored.byRule,
      warnings: scored.warnings,
      warn_by_rule: scored.warnByRule,
      layout_formula: scored.layoutFormula,
      seeded_escapes: seed.escapes,
      seeded_by_rule: seed.byRule,
      scored_at: scorerCommit(),
      judge: judged,
      fit,
      fit_score: fitSummary,
      ...buildUsage,
      ...rowAuth({ model: opts.model, judgeModel: opts.judgeModel ?? opts.model, claudeAuth: opts.claudeAuth, claudeCliVersion: opts.claudeCliVersion, codexLogin: opts.codexLogin, cliVersion: build.cliVersion, buildUsage, judgeUsage, fitUsage }),
      wall_ms: build.wallMs,
      agent_error: failed,
      reached_checkout: build.reached,
      judge_reached_checkout: judgeReached,
      fit_judge_reached_checkout: fitReached,
      read_set: build.read,
      // A Codex build's reads come from parsing its shell commands; the count is what the parser could not attribute to files.
      ...(engineOf(opts.model) === 'codex' ? { read_set_source: 'shell-parse', read_set_unparsed: build.unparsed } : {}),
      ...(unrecorded === undefined ? {} : { lookup_unrecorded: unrecorded }),
      reach: reach(build.read, expected),
      built_with: builtWith({ folder }),
      screenshot: fs.existsSync(shotPath) ? ledgerPath(shotPath, outputs, kept) : null,
      ...checked,
      ...pressed,
      output: ledgerPath(kept, outputs),
      ...more,
    }, REPO_ROOT, ledger);
  } finally {
    fs.rmSync(copy, { recursive: true, force: true });
  }
}

async function runAll(opts) {
  refuseNotHeldOut(opts.arms, opts.tasks);
  const commit = execFileSync('git', ['-C', REPO_ROOT, 'rev-parse', '--short', opts.ref], { encoding: 'utf8' }).trim();
  const judge = judgePrompt();
  const scenarios = scenariosSha();
  const buildPrompt = buildPromptSha();
  // The checkout running the eval, not `--ref`: the build prompt, the control arm's AGENTS.md and the layer cuts come from it.
  const builtAt = scorerCommit();
  const noBrowser = await browserMissing();
  if (noBrowser) console.warn(`[ds-usage eval] render findings and axe not measured this run: ${noBrowser}. \`rerender --commit ${commit}\` measures the kept builds later.`);
  fs.mkdirSync(opts.scratch, { recursive: true });
  const scratch = fs.mkdtempSync(path.join(opts.scratch, 'ds-usage-eval-'));
  try {
    for (let n = 1; n <= opts.runs; n += 1) {
      for (const task of opts.tasks) {
        for (const arm of opts.arms) {
          if ([opts.model, opts.judgeModel].some(isGemini)) {
            const budget = vertexBudget(readLedger(), opts.budgetUsd, undefined, opts.budgetSince);
            console.log('[vertex budget]', JSON.stringify(budget));
            if (!budget.can_start) throw new Error(`Vertex budget holds batch: ${JSON.stringify(budget)}`);
          }
          const id = `${new Date().toISOString().slice(0, 10)}-${commit}-${opts.model}-${arm}-${task}-${n}-${Date.now()}`;
          console.log(`[ds-usage eval] ${id}`);
          await runOne({ id, arm, task, n, opts: { ...opts, ref: commit }, commit, builtAt, judge, scenarios, buildPrompt, scratch, noBrowser });
          if ([opts.model, opts.judgeModel].some(isGemini)) console.log('[vertex budget after run]', JSON.stringify(vertexBudget(readLedger(), opts.budgetUsd, undefined, opts.budgetSince)));
        }
      }
    }
  } finally {
    fs.rmSync(scratch, { recursive: true, force: true });
  }
  console.log(JSON.stringify(summarize(readLedger().filter((r) => r.harness_commit === commit)), null, 2));
}

/** The working builds a rehearsal starts from when it is given none, one per task that has keyboard and focus checks. */
const SAMPLE_BUILDS = 'scripts/lib/__fixtures__/eval-behavior/builds';

/**
 * A dry run: a saved build goes through everything a paid one does (the copy,
 * the scoring, the render, the keys, the kept folder, the ledger row and the
 * summary) with no model called. `from` holds the build (`src/`); by default
 * it is the sample kept beside the checks. The judges answer `n/a`, so a fit
 * read from its row is the checker's items alone. The row says `rehearsal`,
 * and goes to a ledger of its own under `outputs`, never the repo's.
 */
export async function rehearse({ task, from = path.join(REPO_ROOT, SAMPLE_BUILDS, task), outputs, ref = 'HEAD', arm = FLOWS_ARM, scratch = os.tmpdir() }) {
  if (!outputs) throw new Error('rehearse needs --outputs DIR: where the kept build and its ledger go');
  if (insideDir(outputs, OUTPUTS) || insideDir(outputs, REPO_ROOT)) throw new Error('rehearse: --outputs must be a folder of its own, outside this checkout and the kept builds; nothing run');
  if (!fs.existsSync(path.join(from, 'src'))) throw new Error(`rehearse: no build at ${from} (it needs a src/ folder); nothing run`);
  const missing = await browserMissing();
  if (missing) throw new Error(`rehearse: ${missing}; nothing run`);
  const commit = execFileSync('git', ['-C', REPO_ROOT, 'rev-parse', '--short', ref], { encoding: 'utf8' }).trim();
  const verdicts = Object.fromEntries(expectedItems(expectedFor(task)).map((item) => [item.id, { verdict: 'n/a', reason: 'rehearsal: no judge ran' }]));
  const answer = JSON.stringify({ rendered: null, gap_named: null, escalated: null, reason: 'rehearsal: no judge ran', ...verdicts });
  const standIn = ({ cwd, readOnly = false }) => {
    if (!readOnly) {
      const folder = path.join(cwd, 'prototypes', `eval-${task}`);
      copyDir(path.join(from, 'src'), path.join(folder, 'src'));
      for (const name of ['NOTES.md', 'index.html']) if (fs.existsSync(path.join(from, name))) fs.copyFileSync(path.join(from, name), path.join(folder, name));
    }
    return { result: { is_error: false, result: answer }, reached: [], read: { files: [], lookups: [] }, unparsed: 0, wallMs: 0, cliVersion: null, transcript: null };
  };
  fs.mkdirSync(outputs, { recursive: true });
  const ledger = path.join(outputs, 'ledger.jsonl');
  const copies = fs.mkdtempSync(path.join(scratch, 'ds-usage-rehearsal-'));
  const id = `rehearsal-${commit}-${arm}-${task}-${Date.now()}`;
  try {
    await runOne({
      id, arm, task, n: 1, commit, ledger, outputs,
      opts: { ref: commit, model: 'none', judgeModel: 'none' },
      builtAt: scorerCommit(), judge: judgePrompt(), scenarios: scenariosSha(), buildPrompt: buildPromptSha(),
      scratch: copies, noBrowser: null, runAgent: standIn, more: { rehearsal: true },
    });
  } finally {
    fs.rmSync(copies, { recursive: true, force: true });
  }
  return { row: readLedger(REPO_ROOT, ledger).find((row) => row.output === id), ledger };
}

if (isEntry(import.meta.url)) {
  const [command, ...rest] = process.argv.slice(2);
  try {
    const opts = options(rest);
    if (command === 'run') {
      const { notes, claudeAuth, claudeCliVersion } = signIn(opts);
      for (const note of notes) console.log(note);
      await runAll({ ...opts, claudeAuth, claudeCliVersion });
    }
    else if (command === 'rehearse') {
      // One saved build stands in for one task's; `--tasks` alone rehearses each task's sample.
      const tasks = rest.includes('--tasks') ? opts.tasks : Object.keys(BEHAVIOR);
      if (opts.from && tasks.length > 1) throw new Error('rehearse: --from is one build, so name its one task with --tasks');
      let ledger;
      for (const task of tasks) ({ ledger } = await rehearse({ task, ...(opts.from ? { from: opts.from } : {}), outputs: opts.outputs, ref: rest.includes('--ref') ? opts.ref : 'HEAD', scratch: opts.scratch }));
      console.log(`ledger: ${ledger}`);
      console.log(JSON.stringify(summarize(readLedger(REPO_ROOT, ledger)), null, 2));
    }
    else if (command === 'rescore') {
      const rows = rescore(readLedger(), { scorer: scorerCommit(), commit: opts.commit });
      fs.writeFileSync(path.join(REPO_ROOT, LEDGER), rows.map((r) => `${JSON.stringify(r)}\n`).join(''));
      console.log(JSON.stringify(summarize(rows), null, 2));
    } else if (command === 'rerender') {
      const { rows, counts } = await rerender(readLedger(), { commit: opts.commit, renderer: scorerCommit() });
      fs.writeFileSync(path.join(REPO_ROOT, LEDGER), rows.map((r) => `${JSON.stringify(r)}\n`).join(''));
      console.log(JSON.stringify({ counts, summary: summarize(rows.filter((r) => r.harness_commit === opts.commit)) }, null, 2));
    } else if (command === 'judge-pack') {
      const file = opts.ledger ?? path.join(REPO_ROOT, LEDGER);
      console.log(`ledger: ${file}`);
      const { folders, keyFile, mentions, rewrites, dropped, scrubbedBuilds, bareSourceFiles } = judgePack(readLedger(REPO_ROOT, file), { commit: opts.commit, out: opts.out, keyFile: opts.key, outputs: opts.outputs ?? OUTPUTS });
      console.log(`${bareSourceFiles} source file${bareSourceFiles === 1 ? '' : 's'} hold${bareSourceFiles === 1 ? 's' : ''} a bare engine word; left as written`);
      console.log(JSON.stringify({ folders: folders.length, out: opts.out, key: keyFile, tool_names_rewritten: rewrites, scrubbed_mentions: mentions, builds_scrubbed: scrubbedBuilds, files_dropped: dropped, bare_engine_word_files: bareSourceFiles }));
    } else if (command === 'judge-import') {
      if (!opts.judgeModelGiven) throw new Error('judge-import needs --judge-model NAME');
      const file = opts.ledger ?? path.join(REPO_ROOT, LEDGER);
      console.log(`ledger: ${file}`);
      const { appended } = judgeImport(readLedger(REPO_ROOT, file), { from: opts.from, keyFile: opts.key, judgeModel: opts.judgeModel, scorer: scorerCommit(), outputs: opts.outputs ?? OUTPUTS });
      // The rows already there are copied byte for byte; the new ones follow, and the file is replaced whole by a rename.
      const text = fs.readFileSync(file, 'utf8');
      writeAtomic(file, `${text}${text === '' || text.endsWith('\n') ? '' : '\n'}${appended.map((r) => `${JSON.stringify(r)}\n`).join('')}`);
      console.log(JSON.stringify({ rows_appended: appended.length, judge_model: opts.judgeModel }));
    } else if (command === 'public-paths') {
      const before = readLedger();
      const rows = before.map((row) => publicRow(row));
      fs.writeFileSync(path.join(REPO_ROOT, LEDGER), rows.map((r) => `${JSON.stringify(r)}\n`).join(''));
      console.log(JSON.stringify({ rows: rows.length, rewritten: rows.filter((r, i) => JSON.stringify(r) !== JSON.stringify(before[i])).length }));
    } else if (command === 'rejudge') {
      const rows = await rejudge(readLedger(), { commit: opts.commit ?? 'd4d96b1cb', scorer: scorerCommit(), allowMetered: opts.allowMetered, codexLogin: opts.codexLogin });
      for (const row of rows) append(row);
      console.log(JSON.stringify(rows, null, 2));
    } else if (command === 'compare') {
      const arms = rest.includes('--arms') ? opts.arms : KEEP_RULE_ARMS;
      console.log(JSON.stringify(compare(readLedger(REPO_ROOT, opts.ledger), { arms, baseline: opts.baseline, commit: opts.commit }), null, 2));
    } else if (command === 'summary') console.log(JSON.stringify(summarize(summaryRows(readLedger(REPO_ROOT, opts.ledger), { since: opts.since, commit: opts.commit })), null, 2));
    else throw new Error('usage: node scripts/eval-ds-usage.mjs run|rehearse|summary|rescore|rerender|rejudge|judge-pack|judge-import|compare|public-paths [options] (docs/evals/ds-usage.md)');
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
