#!/usr/bin/env node
/**
 * Generate the design-system stylesheet a canvas artifact attaches, and the
 * class reference that goes with it.
 *
 * WHY. A canvas (Claude Design) cannot import the design system, so agents
 * read token values from a running Storybook or an old local build and paste
 * them in as fixed values; the canvas then drifts from the system (a Tag with
 * no styles, a modifier that does not exist). One file the canvas can attach,
 * built from the same source Storybook loads, ends the pasting.
 *
 * SOURCE OF TRUTH. `design-system/src/styles/main.scss` (the token ladder, the
 * base layer and every component it loads), plus the component and template
 * stylesheets that only load when their component is imported
 * (`Tag.scss`, `StatusTag.scss`, `Card.scss`, ...), compiled by Sass into the
 * same `components` layer. `design-system/agent-views/components.json` names
 * each component's source folder; the existence list is
 * `design-system/agent-views/components/index.md`.
 *
 * OUTPUT (never edit by hand).
 *   design-system/stylesheet/plus-ds.css   one self-contained file: no
 *       `@import`, no remote `url()`. The fonts are NOT in it: link Google Sans
 *       Flex and Font Awesome Free from the page (see the reference).
 *   design-system/stylesheet/classes.md    component, root class, modifiers and
 *       parts, read from the compiled CSS.
 *
 * Usage:
 *   node scripts/generate-ds-stylesheet.mjs          (write)
 *   node scripts/generate-ds-stylesheet.mjs --check  (CI: fail if stale)
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as sass from 'sass';

import { isEntry, main } from './lib/findings.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = 'design-system/src';
export const CSS_FILE = 'design-system/stylesheet/plus-ds.css';
export const REFERENCE_FILE = 'design-system/stylesheet/classes.md';
const INDEX_FILE = 'design-system/agent-views/components/index.md';
const COMPONENTS_JSON = 'design-system/agent-views/components.json';

const compileOptions = (repoRoot) => ({
  loadPaths: [path.join(repoRoot, 'node_modules')],
  logger: sass.Logger.silent,
  style: 'expanded',
});

const read = (repoRoot, file) => fs.readFileSync(path.join(repoRoot, file), 'utf8');

/** Every component and template name in the agent-views index, sorted. */
export function indexedComponents(repoRoot = REPO_ROOT) {
  const md = read(repoRoot, INDEX_FILE);
  const names = new Set();
  for (const m of md.matchAll(/^- \[(\w+)\]\(/gm)) names.add(m[1]);
  for (const m of md.matchAll(/^\|[^|]*\| \[`(\w+)`\]\(/gm)) names.add(m[1]);
  return [...names].sort((a, b) => a.localeCompare(b));
}

/** The source folder's own files for a component: the folder, or just `Name.*` for a flat file. */
function ownFiles(repoRoot, record, ext) {
  if (!record?.source) return [];
  const dir = path.dirname(record.source);
  const own = path.basename(dir) === record.name;
  return fs
    .readdirSync(path.join(repoRoot, dir))
    .filter((f) => f.endsWith(ext) && !/\.(stories|test)\./.test(f))
    .filter((f) => (own ? true : f.startsWith(`${record.name}.`)))
    .map((f) => path.join(dir, f))
    .sort();
}

/** The non-partial `.scss` files a component owns, repo-relative, sorted. */
const stylesheetsOf = (repoRoot, record) =>
  ownFiles(repoRoot, record, '.scss').filter((f) => !path.basename(f).startsWith('_'));

/** The shared non-partial `.scss` under `lib/` that components import (FieldFrame, MenuGroup, ...),
 * repo-relative, sorted. No component owns them, so the per-component scan misses them. */
function libStylesheets(repoRoot) {
  const dir = path.join(repoRoot, SRC, 'lib');
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { recursive: true })
    .filter((f) => f.endsWith('.scss') && !path.basename(f).startsWith('_'))
    .map((f) => path.join(SRC, 'lib', f))
    .sort();
}

/** The `.scss` paths `main.scss` already loads, as repo-relative paths. */
function loadedByMain(repoRoot) {
  const main = read(repoRoot, `${SRC}/styles/main.scss`);
  const loaded = new Set();
  for (const m of main.matchAll(/^\s*@include\s+meta\.load-css\("([^"]+)"\)/gm)) {
    loaded.add(path.normalize(path.join(SRC, 'styles', `${m[1]}.scss`)));
  }
  return loaded;
}

function buildCss(repoRoot, owned) {
  const mainFile = path.join(repoRoot, SRC, 'styles/main.scss');
  const loaded = loadedByMain(repoRoot);
  const extra = [...new Set(owned.flat())].filter((f) => !loaded.has(path.normalize(f))).sort();
  const loads = extra
    .map((f) => `  @include meta.load-css("${path.relative(path.join(SRC, 'styles'), f).replace(/\.scss$/, '')}");`)
    .join('\n');
  const entry = `${fs.readFileSync(mainFile, 'utf8')}\n@layer components {\n${loads}\n}\n`;
  const out = sass.compileString(entry, { ...compileOptions(repoRoot), url: pathToFileURL(mainFile) });
  const header = [
    '/* PLUS design system stylesheet. DO NOT EDIT BY HAND.',
    ' * Generated by npm run generate:ds-stylesheet from design-system/src (tokens, base, every',
    ' * component and template). Classes: design-system/stylesheet/classes.md.',
    ' * Fonts are not in this file: link Google Sans Flex and Font Awesome Free from the page. */',
    '',
  ].join('\n');
  return `${header}${out.css}`;
}

/** Class tokens that appear in selectors of a compiled stylesheet. */
function classesIn(css) {
  const found = new Set();
  const noComments = css.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const m of noComments.matchAll(/([^{};]+)\{/g)) {
    const prelude = m[1].trim();
    if (prelude.startsWith('@')) continue;
    for (const c of prelude.matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)) found.add(c[1]);
  }
  return [...found];
}

const blockOf = (cls) => cls.split(/__|--/)[0];
const squash = (t) => t.toLowerCase().replace(/^plus-/, '').replace(/[^a-z0-9]/g, '');

/** How well a block names a component: exact beats prefix beats containing. */
function nameScore(block, name) {
  const b = squash(block);
  const n = squash(name);
  if (b === n) return 3;
  if (b.startsWith(n)) return 2;
  if (b.includes(n)) return 1;
  return 0;
}

/**
 * Root class, modifiers and parts of one component. The pool is the classes of
 * its own stylesheets plus the `plus-` classes its own markup names, kept only
 * where the full stylesheet defines them; modifiers and `__` parts of the
 * chosen root are read from the full stylesheet too.
 */
function classShape(repoRoot, record, files, allClasses) {
  const pool = new Set();
  const compiled = [];
  for (const f of files) {
    const out = sass.compile(path.join(repoRoot, f), compileOptions(repoRoot));
    compiled.push(out.css);
    for (const c of classesIn(out.css)) if (c.startsWith('plus-')) pool.add(c);
  }
  for (const f of ownFiles(repoRoot, record, '.jsx')) {
    const src = fs.readFileSync(path.join(repoRoot, f), 'utf8');
    for (const m of src.matchAll(/plus-[a-z0-9]+(?:(?:--|__|-)[a-z0-9]+)*/g)) if (allClasses.has(m[0])) pool.add(m[0]);
  }
  const blocks = new Map();
  for (const c of pool) blocks.set(blockOf(c), (blocks.get(blockOf(c)) ?? 0) + 1);
  const ranked = [...blocks.entries()].sort(
    (x, y) => nameScore(y[0], record.name) - nameScore(x[0], record.name) || y[1] - x[1] || x[0].length - y[0].length,
  );
  const root = ranked[0]?.[0] ?? null;
  if (!root) return { root: null, modifiers: [], parts: [] };
  const mine = new Set([...pool, ...[...allClasses].filter((c) => c.startsWith(`${root}--`) || c.startsWith(`${root}__`))]);
  const own = [...mine].filter((c) => c !== root && (c.startsWith(`${root}--`) || c.startsWith(`${root}__`) || c.startsWith(`${root}-`)));
  // A plain class that rides on the root (`.plus-section-message.danger`), written beside it.
  const beside = new Set();
  for (const css of compiled) {
    for (const m of css.matchAll(new RegExp(`\\.${root}\\.([a-z][\\w-]*)`, 'g'))) if (!m[1].startsWith('plus-')) beside.add(`.${m[1]}`);
  }
  return {
    root,
    modifiers: [
      ...own.filter((c) => c.startsWith(`${root}--`) && !c.includes('__')).map((c) => c.slice(root.length)).sort(),
      ...[...beside].sort(),
    ],
    parts: own.filter((c) => !c.startsWith(`${root}--`)).map((c) => c.slice(root.length)).sort(),
  };
}

function buildReference(repoRoot, names, records, ownedBy, allClasses) {
  const rows = names.map((name) => {
    const s = classShape(repoRoot, records.get(name) ?? { name }, ownedBy.get(name) ?? [], allClasses);
    if (!s.root) return `| \`${name}\` | no class of its own: built from other components | | |`;
    const mods = s.modifiers.length ? s.modifiers.map((m) => `\`${m}\``).join(' ') : '';
    const parts = s.parts.map((p) => `\`${p}\``).join(' ');
    return `| \`${name}\` | \`.${s.root}\` | ${mods} | ${parts} |`;
  });
  return [
    '<!-- DO NOT EDIT BY HAND. Generated by npm run generate:ds-stylesheet -->',
    '# PLUS design-system stylesheet: class reference',
    '',
    'Attach `design-system/stylesheet/plus-ds.css` to the page or canvas artifact. It carries the',
    'tokens (`--ds-*` color roles, spacing, type, radius, elevation) and every component\'s CSS, so',
    'style by these classes and by token role (`var(--ds-text)`), never by a pasted value.',
    '',
    'The file holds no fonts. Link them in the page `<head>`:',
    '',
    '```html',
    '<link rel="preconnect" href="https://fonts.googleapis.com">',
    '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>',
    '<link href="https://fonts.googleapis.com/css2?family=Google+Sans+Flex:opsz,wght,ROND@6..144,400..700,100&family=Google+Sans+Code:wght@400..500&display=swap" rel="stylesheet">',
    '<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@7.2.0/css/all.min.css">',
    '```',
    '',
    'A modifier or part is written after the root and added beside it: root `.plus-status` with',
    'modifier `--spacious` is the class `plus-status--spacious`; a part `__label` is',
    '`plus-status__label`, and a part `-action` of `.plus-section-message` is',
    '`plus-section-message-action`. A modifier written `.danger` is a plain class beside the root. A modifier or part not listed does not exist. Props, variants',
    'and markup come from the component\'s source and docs',
    '(`design-system/agent-views/components/index.md`).',
    '',
    '| Component | Root class | Modifiers | Parts |',
    '|---|---|---|---|',
    ...rows,
    '',
  ].join('\n');
}

/** @returns {{file: string, content: string}[]} */
export function artifacts(repoRoot = REPO_ROOT) {
  const names = indexedComponents(repoRoot);
  const records = new Map(JSON.parse(read(repoRoot, COMPONENTS_JSON)).components.map((c) => [c.name, c]));
  const ownedBy = new Map(names.map((n) => [n, stylesheetsOf(repoRoot, records.get(n))]));
  const css = buildCss(repoRoot, [...ownedBy.values(), libStylesheets(repoRoot)]);
  const allClasses = new Set(classesIn(css));
  return [
    { file: CSS_FILE, content: css },
    { file: REFERENCE_FILE, content: buildReference(repoRoot, names, records, ownedBy, allClasses) },
  ];
}

/** The drift check. Reports and never writes. */
export function run({ repoRoot = REPO_ROOT, build = artifacts } = {}) {
  const found = [];
  for (const { file, content } of build(repoRoot)) {
    const abs = path.join(repoRoot, file);
    const current = fs.existsSync(abs) ? fs.readFileSync(abs, 'utf8') : null;
    if (current === null) found.push({ file, message: `${file} is missing. Run \`npm run generate:ds-stylesheet\`.` });
    else if (current !== content) found.push({ file, message: `${file} is stale. Run \`npm run generate:ds-stylesheet\`.` });
  }
  return found;
}

export function summary({ repoRoot = REPO_ROOT } = {}) {
  const [css] = artifacts(repoRoot);
  return `design-system/stylesheet/ up to date (${Math.round(css.content.length / 1024)} KB, ${indexedComponents(repoRoot).length} components).`;
}

if (isEntry(import.meta.url)) {
  if (process.argv.includes('--check')) {
    main(import.meta.url, 'check:ds-stylesheet', { run, summary });
  } else {
    for (const { file, content } of artifacts(REPO_ROOT)) {
      fs.mkdirSync(path.dirname(path.join(REPO_ROOT, file)), { recursive: true });
      fs.writeFileSync(path.join(REPO_ROOT, file), content);
      console.log(`✓ ${file}`);
    }
  }
}
