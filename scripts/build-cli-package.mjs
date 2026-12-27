#!/usr/bin/env node
/**
 * Bakes the `@plus-uno/cli` package: `packages/cli/dist/` gets the lookup's own
 * source (the import closure of `scripts/ds.mjs` and the MCP server, at the same repo-relative paths)
 * and a snapshot of the facts it reads, so `dist/` is a repo root as far as
 * `createLookup` can tell. The snapshot is the file set the hosted `/mcp/ds` bundles
 * (netlify.toml `[functions."ds-mcp"]`), minus consumer code, which only `ds check` reads.
 * It also builds `registry/` (one item JSON per foundation and component, from `generate-registry.mjs`) for `ds add`;
 * that registry is most of the size, which is why the budget in `snapshot-budget.json` runs to megabytes.
 * Every page's links are rewritten on the way in (`lib/packed-links.mjs`), so they open without the repo.
 * Runs as the package's `prepack`; `snapshot-budget.json` holds its size.
 */
import fs from 'node:fs';
import path from 'node:path';

import { REPO_ROOT } from './lib/corpus.mjs';
import { parseDsIndex, serializeDsIndex } from './lib/ds-lookup.mjs';
import { RULES_DOC } from './lib/ds-usage.mjs';
import { isEntry } from './lib/findings.mjs';
import { packedText, releaseRef } from './lib/packed-links.mjs';
import { BAKED, PLUS_PAGES, SDK_CORE, SDK_SKILL, readSkill, withoutUpdating } from './lib/ui-sdk-skill.mjs';
import { displayScreenName } from '../design-system/src/storybook-docs/flow-parts/screenLabels.mjs';
import { generate } from './generate-registry.mjs';

export const PACKAGE_DIR = path.join(REPO_ROOT, 'packages/cli');
export const DIST = path.join(PACKAGE_DIR, 'dist');
// `ds` and `ds mcp` (the stdio server), both over the same lookup.
const ENTRIES = ['scripts/ds.mjs', 'scripts/lib/ds-mcp-server.mjs'];

/** The snapshot: [folder, extensions | null for any, extra file names] and single files, repo-relative. */
export const SNAPSHOT_DIRS = [
  ['design-system/agent-views', null],
  ['design-system/guidelines', null],
  // Generated component pages, Free icon lists and the barrels `ds check` reads; stories, MDX, styles and component source are not needed.
  ['design-system/src', ['.md', '.json'], ['index.js']],
];
export const SNAPSHOT_FILES = [
  'docs/conventions/design-system-glossary.md',
  // PLUS's rules for ui-sdk, for `ds guide ui-sdk`, and each component's PLUS twin, for `ds check`.
  ...PLUS_PAGES,
];
export const SNAPSHOT_EXCLUDED = new Set([
  // Generated for the Figma sync. The lookup never reads it, and it is the largest file under `design-system/src`.
  'design-system/src/tokens/color/figma-spec.json',
  // A Storybook Part page's props rows. The lookup never reads them.
  'design-system/src/flows/flow-part-props.json',
  // How to add a page, a picture or a generated view to this repo: a package reader can do none of them, and no answer serves them.
  'design-system/guidelines/documentation-ia.md',
  'design-system/src/assets/images/README.md',
  'design-system/agent-views/README.md',
]);
// Flow, Screen, and Part views are already embedded in ds-index.json for lookup answers.
export const SNAPSHOT_EXCLUDED_PREFIXES = ['design-system/agent-views/flows/'];

const IMPORT = /^\s*(?:import|export)[^'"\n;]*from\s*['"]([^'"]+)['"]|^\s*import\s*['"]([^'"]+)['"]/gm;

/** Every repo-relative file `entry` imports, itself included. */
export function importClosure(entry, root = REPO_ROOT, seen = new Set()) {
  const walk = (file) => {
    seen.add(file);
    for (const m of fs.readFileSync(path.join(root, file), 'utf8').matchAll(IMPORT)) {
      const spec = m[1] ?? m[2];
      if (!spec.startsWith('.')) continue;
      const target = path.relative(root, path.resolve(root, path.dirname(file), spec));
      if (!seen.has(target) && fs.existsSync(path.join(root, target)) && fs.statSync(path.join(root, target)).isFile()) walk(target);
    }
  };
  walk(entry);
  return [...seen];
}

function* files(dir, exts, names, root) {
  for (const e of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
    const rel = path.join(dir, e.name);
    if (e.isDirectory()) yield* files(rel, exts, names, root);
    else if (!exts || exts.includes(path.extname(e.name)) || names?.includes(e.name)) yield rel;
  }
}

/** Every repo-relative file the package carries, sorted. */
export function bakedFiles(root = REPO_ROOT) {
  const excluded = (file) => SNAPSHOT_EXCLUDED.has(file) || SNAPSHOT_EXCLUDED_PREFIXES.some((prefix) => file.startsWith(prefix));
  const set = new Set();
  for (const entry of ENTRIES) if (!excluded(entry)) importClosure(entry, root, set);
  for (const f of SNAPSHOT_FILES) if (fs.existsSync(path.join(root, f)) && !excluded(f)) set.add(f);
  for (const [dir, exts, names] of SNAPSHOT_DIRS) {
    for (const f of files(dir, exts, names, root)) {
      if (!excluded(f)) set.add(f);
    }
  }
  return [...set].sort();
}

/** Whether the package carries a repo-relative file, or a folder with something in it. */
function shipsOf(list) {
  const carried = new Set([BAKED]);
  for (const file of list) for (let at = file; at !== '.'; at = path.posix.dirname(at)) carried.add(at);
  return (rel) => carried.has(rel);
}

/** The index's prose, field by field, each read at the page it comes from. What the lookup only ranks on stays as it is. */
function packedIndexText(index, linked) {
  const pages = (map, from) => Object.fromEntries(Object.entries(map ?? {}).map(([key, text]) => [key, text && linked(text, from(key))]));
  return {
    ...index,
    entries: index.entries.map((entry) => (entry.text ? { ...entry, text: linked(entry.text, entry.doc) } : entry)),
    flows: (index.flows ?? []).map((record) => (record.text ? { ...record, text: linked(record.text, record.view) } : record)),
    guides: pages(index.guides, (rel) => rel),
    rules: pages(index.rules, () => RULES_DOC),
  };
}

export function build(root = REPO_ROOT, dist = DIST) {
  fs.rmSync(dist, { recursive: true, force: true });
  const list = bakedFiles(root);
  const ref = releaseRef();
  const ships = shipsOf(list);
  const linked = (text, from) => packedText(text, { from, root, ships, ref });
  for (const f of list) {
    const target = path.join(dist, f);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    if (f === 'design-system/agent-views/ds-index.json') {
      const source = fs.readFileSync(path.join(root, f), 'utf8');
      const index = packedIndexText(parseDsIndex(source), linked);
      const pruned = {
        ...index,
        // The packaged lookup renders a phase Flow's view from its record. A Screen has no renderer in the lookup,
        // so its record keeps the view text the package leaves out as a file.
        flows: (index.flows ?? []).map((record) => {
          if (record.type === 'screen') return record;
          const { text, ...flow } = record;
          // The shelf id already lives on `id`. A step whose name repeats that id
          // stores the label the app shows, so the snapshot keeps the id once.
          // `purpose` copies `story` on every phase Flow, so the snapshot keeps the story once.
          const packed = {
            ...flow,
            screens: (flow.screens ?? []).map((screen) => (
              screen.name === screen.id ? { ...screen, name: displayScreenName(screen.id) } : screen
            )),
          };
          if (packed.purpose === packed.story) delete packed.purpose;
          return packed;
        }),
      };
      fs.writeFileSync(target, serializeDsIndex(pruned));
      continue;
    }
    if (f.endsWith('.md')) {
      const page = fs.readFileSync(path.join(root, f), 'utf8');
      fs.writeFileSync(target, linked(f === PLUS_PAGES[0] ? withoutUpdating(page) : page, f));
      continue;
    }
    fs.copyFileSync(path.join(root, f), target);
  }
  // ui-sdk's own skill, for `ds guide ui-sdk`. Outside a `node_modules` folder, which npm leaves out of a tarball, and with its license, which Apache 2.0 asks for.
  if (!readSkill(root)) throw new Error(`${SDK_CORE}/${SDK_SKILL} is missing, and the package carries it. Run npm ci; if it is installed, npm run check:skill-surfaces says what moved.`);
  const skillFiles = ['package.json', 'LICENSE', SDK_SKILL];
  for (const f of skillFiles) fs.cpSync(path.join(root, SDK_CORE, f), path.join(dist, BAKED, f), { recursive: true });
  // The copy-in registry `ds add` installs from: one item JSON per foundation/component, dependencies by name.
  const { items, problems } = generate(root);
  if (problems.length) throw new Error(`registry cannot ship:\n${problems.map((x) => `  - ${x}`).join('\n')}`);
  fs.mkdirSync(path.join(dist, 'registry'), { recursive: true });
  for (const item of items) fs.writeFileSync(path.join(dist, 'registry', `${item.name}.json`), `${JSON.stringify(item)}\n`);
  // The scripts import design-system/src/lib as ESM and read the repo's package type; the lookup reads `repoRef` for the links it composes.
  fs.writeFileSync(path.join(dist, 'package.json'), `${JSON.stringify({ type: 'module', private: true, repoRef: ref })}\n`);
  return [...list, ...skillFiles.map((f) => `${BAKED}/${f}`), ...items.map((i) => `registry/${i.name}.json`)];
}

if (isEntry(import.meta.url)) {
  const list = build();
  console.log(`cli package: baked ${list.length} files into packages/cli/dist`);
}
