#!/usr/bin/env node
/**
 * `npm run check:ds-usage [paths…]` — the one checker for escapes: places
 * where code outside the design system leaves it (a component the barrel does
 * not export, a deep import, an unknown prop or enum value, a raw literal, an
 * unknown or primitive token, a Font Awesome Pro icon). The rules live in
 * `scripts/lib/ds-usage.mjs` and are documented one per section in
 * `docs/engineering/ds-usage-rules.md`.
 *
 * Everything that judges design-system usage calls this: the post-edit hook,
 * `check:harness`, the uno-prototype exit, ds-lens and the usage eval. AI
 * review advises; this blocks.
 *
 * WHAT IT READS. Consumer code under `prototypes/`, the coded Flows under
 * `design-system/src/flows/`, and the coded Screens shelf under
 * `design-system/src/screens/`, plus CSS/SCSS under
 * design-system/src/{components,patterns} for the motion rule only.
 * MDX examples and reference-screen stories (tagged `reference:<kind>`) are checked too; other
 * stories are held to `ds/frame-sidebar` alone (a docs Frame is copied as a
 * page shell), and tests are skipped. The
 * facts come from the generated manifests
 * (`design-system/agent-views/components.json`, `tokens.json`), never from
 * component source. A custom property counts as defined when the manifest
 * lists it or any file under `design-system/src`, `prototypes` or `src`
 * declares it (a prototype's own `--x:`).
 *
 * THREE WAYS TO RUN IT.
 *   no paths     the files changed against main (committed, staged, unstaged
 *                and untracked), each held to zero.
 *   paths        those files, or every searched file under a directory, each
 *                held to zero. The hook and the prototype exit run this way.
 *   --all        the whole scope against the baseline: a `<rule> <path>`
 *                count may fall and never rise, and a file the baseline does
 *                not hold starts at zero. `check:harness` runs this way.
 *   --json       the same findings as data.
 *   --fix        first rewrite each ui-sdk import that has one clear PLUS twin
 *                (`lib/ds-twins.mjs`), then check. What it can't map stays in
 *                the file and in the findings. Combines with any of the three.
 *   --update     re-record the baseline from `--all`; refuses to write a rise.
 *
 * A warn-level rule prints and never fails, and the baseline does not hold it.
 *
 * Its CLI prints its own lines rather than going through `findings.mjs`'s
 * `main()`: a finding here carries a column, a rule ID, a fix and a doc link,
 * and the shared renderer prints a file, a line and a message. `run()` is on
 * the findings interface for the harness.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

import { REPO_ROOT } from './lib/corpus.mjs';
import { CONSUMER_ROOTS, FLOWS_ROOT, SCREENS_ROOT, SHARED_UI_ROOTS, SOURCE_ROOTS, loadFacts } from './lib/ds-facts.mjs';
import { PARTS_TABLE, TWIN_TABLE, swapTwins, twinsFrom } from './lib/ds-twins.mjs';
import { contextFrom, docLink, escapesIn, isDsStyle, pagesOf } from './lib/ds-usage.mjs';
import { readIconLists } from './lib/icon-lists.mjs';
import { byRoot, isEntry } from './lib/findings.mjs';
import { openRatchet } from './lib/ratchet.mjs';
import { EXCEPTIONS, loadExceptions } from './lib/exceptions.mjs';
import { inCheckout, trackedFiles } from './lib/tracked-sources.mjs';
import { TOKEN_LADDER } from './lib/tokens/plan.mjs';
import { definitions } from './undefined-tokens.mjs';
import { exampleFences, isTokenTierPage } from './doc-identifiers.mjs';
import { importsOf, jsxElementsOf } from './lib/jsx-scan.mjs';

export { REPO_ROOT };

export const BASELINE = 'scripts/baselines/ds-usage.json';
export const SCOPE = [...CONSUMER_ROOTS, FLOWS_ROOT, SCREENS_ROOT, 'design-system/src/components', 'design-system/src/pages', ...SHARED_UI_ROOTS, 'design-system/src/storybook-docs', 'design-system/src/styles'];
export const SEARCHED = /\.(jsx|js|mjs|tsx|ts|scss|css|html|mdx)$/;
const SKIPPED = /(?:^|\/)(?:node_modules|dist|build)\/|\.(?:test|spec|stories)\.[cm]?[jt]sx?$|\.d\.ts$/;
const DEFINITION_ROOTS = SOURCE_ROOTS;

const git = (repoRoot, args) =>
  execFileSync('git', ['-C', repoRoot, ...args], { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] });

const lines = (out) => out.split('\n').map((l) => l.trim()).filter(Boolean);

/** Whether a repo-relative path is one this check reads. */
const docsPage = (rel) => /^design-system\/src\/.+\.mdx$/.test(rel);
const docsStory = (rel) => /^design-system\/src\/.+\.stories\.[jt]sx$/.test(rel);
export const inScope = (rel) => docsPage(rel) || docsStory(rel) ||
  (isDsStyle(rel) || [...CONSUMER_ROOTS, FLOWS_ROOT, SCREENS_ROOT].some((root) => rel.startsWith(`${root}/`))) && SEARCHED.test(rel) && !SKIPPED.test(rel);

const read = (repoRoot, rel) => ({ path: rel, text: fs.readFileSync(path.join(repoRoot, rel), 'utf8') });

/**
 * The Free icon names, from the committed lists (`npm run generate:icon-lists`),
 * so a checkout, CI and the hosted server check every family alike. Solid and
 * brands read as null only when their list is missing.
 */
function freeIconLists(repoRoot) {
  const { regular, solid, brands } = readIconLists(repoRoot);
  return { freeRegular: regular, freeIcons: solid.size ? { solid, brands } : null };
}

/** The PLUS twins, from the two tables people read; a project without those pages has none to name. */
function readTwins(repoRoot) {
  const page = (rel) => (fs.existsSync(path.join(repoRoot, rel)) ? fs.readFileSync(path.join(repoRoot, rel), 'utf8') : '');
  return twinsFrom(page(TWIN_TABLE), page(PARTS_TABLE));
}

/**
 * The colors a design-system stylesheet keeps on purpose, from the harness's
 * own exception file. The packaged `ds check` ships without that file and
 * checks no design-system stylesheet, so it reads none.
 */
const keptColors = () => (fs.existsSync(path.join(REPO_ROOT, EXCEPTIONS)) ? loadExceptions('check:ds-usage', 'kept-colors') : []);

/** The design-system facts and every declared custom property, read once per repo root. */
export const contextOf = byRoot((repoRoot) => {
  const facts = loadFacts(repoRoot);
  const declaring = trackedFiles(repoRoot, DEFINITION_ROOTS)
    .filter((rel) => /\.(scss|css|jsx|tsx|js)$/.test(rel) && fs.existsSync(path.join(repoRoot, rel)))
    .map((rel) => read(repoRoot, rel));
  return contextFrom({
    components: facts.manifests.components,
    tokens: facts.manifests.tokens,
    defined: definitions(declaring),
    ...freeIconLists(repoRoot),
    retired: facts.retired,
    promoted: new Set(TOKEN_LADDER.filter((row) => row.primitive).map((row) => row.new)),
    exported: facts.importable,
    barrels: facts.barrels,
    placements: facts.placements,
    twins: readTwins(repoRoot),
    keptColors: keptColors(),
    inventions: facts.notHere().filter((r) => r.kind === 'component').map((r) => ({ ...r, not: r.not.replace(/\s*\(.*$/, '') })),
  });
});

/** Every tracked file in scope. */
export const scopeFiles = (repoRoot) => trackedFiles(repoRoot, SCOPE).filter(inScope);

/** Files changed against main: committed on this branch, staged, unstaged and untracked. */
export function changedFiles(repoRoot) {
  if (!inCheckout(repoRoot)) return []; // no git here: name the paths to check instead
  let base = null;
  for (const ref of ['origin/main', 'main']) {
    try {
      base = git(repoRoot, ['merge-base', ref, 'HEAD']).trim();
      break;
    } catch {
      // try the next ref
    }
  }
  const changed = new Set();
  if (base) for (const f of lines(git(repoRoot, ['diff', '--name-only', '--diff-filter=d', base]))) changed.add(f);
  for (const f of lines(git(repoRoot, ['ls-files', '--others', '--exclude-standard', ...SCOPE]))) changed.add(f);
  return [...changed].filter((f) => inScope(f) && fs.existsSync(path.join(repoRoot, f))).sort();
}

/**
 * Paths as given: a file is read as is; a directory contributes every searched
 * file under it, tracked or not yet (it is the working copy the reader wants),
 * with `node_modules` and dot folders below it skipped.
 */
export function expandPaths(repoRoot, given) {
  const out = new Set();
  for (const p of given) {
    const abs = path.resolve(repoRoot, p);
    if (!fs.existsSync(abs)) throw new Error(`check:ds-usage: no such path: ${p}`);
    const rel = path.relative(repoRoot, abs).split(path.sep).join('/');
    if (rel.startsWith('..')) throw new Error(`check:ds-usage: ${p} is outside the repository`);
    if (!fs.statSync(abs).isDirectory()) {
      out.add(rel);
      continue;
    }
    for (const file of trackedFiles(repoRoot, rel === '' ? [] : [rel], { untracked: true, skipHidden: true })) {
      if (SEARCHED.test(file) && (!SKIPPED.test(file) || docsStory(file))) out.add(file);
    }
  }
  return [...out].sort();
}

/**
 * The app entries (`<root>/src/App.jsx`) beside the files, read but not
 * checked: a module an entry renders as its root is a page, even when the
 * entry itself is not among the files (the hook checks one file at a time).
 */
function entriesBeside(repoRoot, files) {
  const given = new Set(files);
  const entries = new Set();
  for (const rel of files) {
    const src = rel.match(/^(.*?(?:^|\/)src)\//)?.[1];
    if (!src) continue;
    for (const name of ['App.jsx', 'App.tsx']) {
      const entry = `${src}/${name}`;
      if (!given.has(entry) && fs.existsSync(path.join(repoRoot, entry))) entries.add(entry);
    }
  }
  return [...entries].map((rel) => read(repoRoot, rel));
}

/** A story tagged as a reference screen: `reference:list`, `reference:detail`, or the older `reference-screen`. */
const REFERENCE_TAG = /\btags\s*:\s*\[[^\]]*['"]reference(?:-screen|:[\w-]+)['"]/;
/** Story files that are product shelves, not docs demos: hold them to every usage rule. */
const SHELF_STORY = new RegExp(`^(?:${FLOWS_ROOT}|${SCREENS_ROOT})\\/.*\\.stories\\.[jt]sx$`);

/** The rules an untagged story is held to: a demo may use literals and loose markup, but its Frame still passes the Sidebar. */
const UNTAGGED_STORY_RULES = new Set(['ds/frame-sidebar']);

/**
 * Every escape in the files, fail and warn. `factsRoot` is where the design-system facts live when
 * that is not `repoRoot`: the packaged `ds check` reads the consumer's files from their project
 * and the facts from its baked snapshot.
 */
export function escapes(repoRoot, files, factsRoot = repoRoot, { whole = false } = {}) {
  const ctx = contextOf(factsRoot);
  const texts = files.map((rel) => read(repoRoot, rel));
  const pages = pagesOf([...texts, ...entriesBeside(repoRoot, files)]);
  const found = texts.flatMap((file) => {
    const shelfStory = SHELF_STORY.test(file.path);
    if (docsPage(file.path)) return exampleEscapes(file, ctx);
    if (docsStory(file.path) && !shelfStory && !REFERENCE_TAG.test(file.text)) {
      // An untagged story is a docs demo: only its Frames are judged, since an agent copies one as a page shell.
      return escapesIn({ ...file, page: true }, ctx).filter((f) => UNTAGGED_STORY_RULES.has(f.rule));
    }
    // A shelf story renders a Part (a Card, a Modal), not a page, so it is exempt from ds/page-starts-from-pattern.
    return escapesIn({ ...file, page: !shelfStory && (docsStory(file.path) || pages.has(file.path)) }, ctx);
  });
  return [...found.filter((f) => f.level !== 'kept'), ...unusedKept(repoRoot, files, found, whole)];
}

/**
 * Kept-colors entries that keep nothing: one whose file was checked and held
 * no color it matches, or, on the whole scope, one whose file is gone.
 */
export function unusedKept(repoRoot, files, found, whole = false, kept = keptColors()) {
  const checked = new Set(files);
  const keyOfEntry = (entry) => `${entry.at}\n${entry.property}\n${entry.value}`;
  const used = new Set(found.filter((f) => f.kept).map((f) => keyOfEntry(f.kept)));
  return kept
    .filter((entry) => !used.has(keyOfEntry(entry)))
    .filter((entry) => checked.has(entry.at) || (whole && !fs.existsSync(path.join(repoRoot, entry.at))))
    .map((entry) => ({
      rule: 'ds/no-raw-literal',
      level: 'fail',
      file: entry.at,
      line: 1,
      col: 1,
      message: `the kept color \`${entry.property}: ${entry.value}\` is no longer in this file`,
      fix: `remove its entry from check:ds-usage kept-colors in ${EXCEPTIONS}`,
    }));
}

function exampleEscapes(file, ctx) {
  return exampleFences(file.text).flatMap((fence) => {
    if (fence.negative || !/^(jsx|tsx|js|javascript|ts|typescript|react|css|scss)$/.test(fence.lang)) return [];
    const style = /^(css|scss)$/.test(fence.lang);
    const bound = new Set(importsOf(fence.code).flatMap((i) => [i.default, i.namespace, ...i.named.map((n) => n.local)]));
    const names = new Set(jsxElementsOf(fence.code).map((el) => el.name.split('.')[0]));
    const imports = [...names].filter((name) => !bound.has(name)).map((name) => ctx.components.get(name)?.import).filter(Boolean);
    const text = `${fence.code}\n${imports.join('\n')}`;
    return escapesIn({ path: `example.${style ? 'css' : 'jsx'}`, text, page: !style && /\bexport\s+default\b/.test(fence.code), fragment: true }, ctx)
      .filter((f) => f.line <= fence.code.split('\n').length)
      .filter((f) => !(isTokenTierPage(file.path) && f.rule === 'ds/no-primitive-read'))
      .map((f) => ({ ...f, file: file.path, line: fence.startLine + f.line - 1 }));
  });
}

/**
 * Rewrite, in the files, each ui-sdk import that has one clear PLUS twin.
 * @returns {{file: string, sdk: string, name: string, left: string[]}[]}
 */
export function fixFiles(repoRoot, files, factsRoot = repoRoot) {
  const ctx = contextOf(factsRoot);
  return files.flatMap((rel) => {
    const { text, swaps } = swapTwins(read(repoRoot, rel), ctx);
    if (swaps.length) fs.writeFileSync(path.join(repoRoot, rel), text);
    return swaps.map((swap) => ({ file: rel, ...swap }));
  });
}

/** A finding's fix, with the command that makes it. `ds check` and `ds_check` run where that command may not be. */
export const fixOf = (f) => `${f.fix}${f.fixable ? ' (`npm run check:ds-usage -- --fix` makes the swap)' : ''}`;

const keyOf = (f) => `${f.rule} ${f.file}`;

/** `<rule> <path>` -> count of fail-level escapes. */
export function tally(found) {
  const counts = {};
  for (const f of found) if (f.level === 'fail') counts[keyOf(f)] = (counts[keyOf(f)] ?? 0) + 1;
  return Object.fromEntries(Object.entries(counts).sort(([a], [b]) => (a < b ? -1 : 1)));
}

const ratchetFor = (repoRoot) => openRatchet({ file: BASELINE, repoRoot });

/**
 * Judge findings. Held files are held to zero; every other file is held to
 * its baseline count.
 * @returns {{blocking: object[], warnings: object[], stale: {key: string, recorded: number}[], absent: string|null}}
 */
export function judge(repoRoot, found, { held }) {
  const warnings = found.filter((f) => f.level === 'warn');
  const failing = found.filter((f) => f.level === 'fail');
  if (held) return { blocking: failing, warnings, stale: [], absent: null };
  const ratchet = ratchetFor(repoRoot);
  const counts = tally(failing);
  const over = new Set();
  let absent = null;
  for (const failure of ratchet.failures(counts)) {
    if (failure.kind === 'absent') absent = failure.message;
    else over.add(failure.key);
  }
  return {
    blocking: failing.filter((f) => over.has(keyOf(f))),
    warnings,
    stale: ratchet.absent ? [] : ratchet.stale(counts).map((e) => ({ key: e.key, recorded: e.recorded })),
    absent,
  };
}

/** The findings interface `check:harness` calls: the whole scope against the baseline. */
export function run({ repoRoot = REPO_ROOT } = {}) {
  const verdict = judge(repoRoot, escapes(repoRoot, scopeFiles(repoRoot), repoRoot, { whole: true }), { held: false });
  const findings = verdict.blocking.map((f) => ({
    file: f.file,
    line: f.line,
    message: `${f.rule}  ${f.message} -> ${fixOf(f)} (${docLink(f.rule)})`,
  }));
  if (verdict.absent) findings.push({ message: verdict.absent });
  for (const { key, recorded } of verdict.stale) {
    findings.push({ message: `${key}: escapes fell (baseline held ${recorded}); record it with \`npm run check:ds-usage -- --update\`` });
  }
  for (const { key } of ratchetFor(repoRoot).unreviewed()) {
    findings.push({ message: `${key}: the baseline gives no reason; name the ticket that fixes it` });
  }
  return findings;
}

export function summary({ repoRoot = REPO_ROOT } = {}) {
  const files = scopeFiles(repoRoot);
  const found = escapes(repoRoot, files).filter((f) => f.level === 'fail');
  return `${found.length} recorded escape(s) across ${files.length} file(s); none new`;
}

export const REMEDY =
  '  -> fix each escape as its line says, or read docs/engineering/ds-usage-rules.md for the rule.\n' +
  '     The baseline only falls: `npm run check:ds-usage -- --update` records a fall and refuses a rise.';

function record(repoRoot) {
  const counts = tally(escapes(repoRoot, scopeFiles(repoRoot)));
  const ratchet = ratchetFor(repoRoot);
  const rising = ratchet.absent ? [] : ratchet.failures(counts).filter((f) => f.kind === 'new' || f.kind === 'rose');
  if (rising.length) {
    console.error(`[check:ds-usage] not recorded: ${rising.length} rule/file pair(s) rose or are new. Fix the escapes instead.`);
    process.exitCode = 1;
    return;
  }
  ratchet.update(counts, {
    seed: {
      why:
        'Escapes already in the code when a rule landed or widened, as `<rule> <path>` -> count of fail-level findings, each with the ticket that fixes it, or that it has none yet. ' +
        'The record only falls; a file a change touches is held to zero when the check runs on changed files or named paths. ' +
        '`npm run regenerate` takes a fixed one off; only a person adds one, with its ticket, in the pull request that widens the rule.',
    },
  });
  console.log(`[check:ds-usage] baseline recorded: ${Object.keys(counts).length} rule/file pair(s)`);
}

const print = (f) =>
  `${f.file}:${f.line}:${f.col}  ${f.rule}  ${f.message}\n    -> ${fixOf(f)}\n    see ${docLink(f.rule)}`;

function cli(argv) {
  const given = argv.filter((a) => !a.startsWith('--'));
  if (argv.includes('--update')) return record(REPO_ROOT);

  const all = argv.includes('--all');
  const files = all ? scopeFiles(REPO_ROOT) : given.length ? expandPaths(REPO_ROOT, given) : changedFiles(REPO_ROOT);
  const fixed = argv.includes('--fix') ? fixFiles(REPO_ROOT, files) : [];
  const found = escapes(REPO_ROOT, files, REPO_ROOT, { whole: all });
  const verdict = judge(REPO_ROOT, found, { held: !all });
  const failed = verdict.blocking.length + verdict.stale.length + (verdict.absent ? 1 : 0);

  if (argv.includes('--json')) {
    console.log(JSON.stringify({ files: files.length, ...(argv.includes('--fix') ? { fixed } : {}), blocking: verdict.blocking, warnings: verdict.warnings, stale: verdict.stale, absent: verdict.absent }, null, 2));
    process.exitCode = failed ? 1 : 0;
    return;
  }

  for (const { file, sdk, name, left } of fixed) {
    const rest = left.length ? `; no PLUS prop for ${left.map((p) => `\`${p}\``).join(', ')}` : '';
    console.log(`${file}: the ui-sdk component \`${sdk}\` is now \`${name}\`${rest}`);
  }
  for (const f of verdict.blocking) console.error(print(f));
  // On the whole scope the warnings are the estate's, not this change's: count them.
  if (!all) for (const f of verdict.warnings) console.log(`${print(f)}  (warning)`);
  for (const { key, recorded } of verdict.stale) console.error(`${key}: escapes fell (baseline held ${recorded}); run \`npm run check:ds-usage -- --update\``);
  if (verdict.absent) console.error(verdict.absent);

  const mode = all ? 'whole scope against the baseline' : given.length ? 'named paths, held to zero' : 'changed files, held to zero';
  const icons = contextOf(REPO_ROOT).freeIcons ? '' : '; solid and brands icon names unchecked (design-system/src/lib/icon-free.generated.js is missing; run npm run generate:icon-lists)';
  const line = `check:ds-usage: ${files.length} file(s), ${mode}: ${verdict.blocking.length} escape(s), ${verdict.warnings.length} warning(s)${icons}`;
  if (failed) {
    console.error(`✗ ${line}\n${REMEDY}`);
    process.exitCode = 1;
    return;
  }
  console.log(`✓ ${line}`);
}

if (isEntry(import.meta.url)) cli(process.argv.slice(2));
