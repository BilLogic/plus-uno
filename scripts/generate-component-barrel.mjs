#!/usr/bin/env node
/**
 * Generate `design-system/src/components/index.js` — the public component
 * barrel — from the folder shape, rather than a hand-maintained list.
 *
 * SOURCE OF TRUTH: the directory tree under `design-system/src/components/`.
 * Every immediate subdirectory of `components/` is a group, except `_internal`
 * (never a public import surface). Within a group, every immediate
 * subdirectory with an `index.js` is a component folder: its default export
 * becomes the barrel's `<Name>` export, and any OTHER named export its own
 * `index.js` exposes (tracing one `export * from './X'` hop into the
 * component's own file, the usual shape) comes along too —
 * `TagContext`/`useTagContext`, `ToastContainer`, the `Table` sub-parts.
 * A folder whose `index.js` has no default export (`Table`: three kinds and
 * their shared parts) names no `<Name>` and exports only the named parts.
 * `<Name>` itself is never duplicated: a component whose own file both
 * default- and named-exports itself (`Button`) gets one `Button` binding, not
 * two.
 *
 * A FLAT `Name.jsx` SIBLING FILE COUNTS TOO, the folder shape's debt where
 * one remains (`Fieldset` in `forms-and-inputs` today) — this script does not
 * sweep that convergence (coding.md § Folder shape), but it cannot drop a real
 * component from the public barrel while it waits. A PascalCase `.jsx` file directly in
 * a group, with no folder of the same name, is read exactly like a folder's
 * `index.js` would be. A lowercase file (`choiceItem.jsx`, a private part) or
 * a compound suffix (`.stories.jsx`, `.test.jsx`) is not a component and is
 * left alone.
 *
 * EVERY COMPONENT GETS ITS OWN LINE, ONE HOP FROM ITS FOLDER. A group re-export
 * (`export * from '@/components/<group>'`) is a second hop through that
 * file's own `export { default as X } from './X'` lines, and a star re-export
 * chained two deep lost Button's and IconButton's default binding under this
 * toolchain (#1702) — reproducible, not theoretical. One hop per component,
 * straight from its own folder, is what the rest of this barrel already does,
 * and it is what actually works.
 *
 * This is why `_internal` leaking into the barrel is a thing of the past
 * (#1702): a component that should be public lives in a group folder and is
 * picked up for free; a component that should stay private lives under
 * `_internal` and this script never looks at it.
 *
 * `@/dataviz` and `@/sound` are siblings of `design-system/src/components/`,
 * not groups inside it, so they stay hand-written trailing lines, same as the
 * stylesheet and one-press side-effect imports at the top.
 *
 * A PART FOLDER INSIDE A COMPONENT'S FOLDER COUNTS TOO (`containers/Page/PageHeader`):
 * a PascalCase subfolder with its own `index.js` and `<Part>.jsx` is exported
 * under its own name, one hop from its own folder, like any component.
 *
 * Usage:
 *   node scripts/generate-component-barrel.mjs          (write)
 *   node scripts/generate-component-barrel.mjs --check  (CI: fail if stale)
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { isEntry, main } from './lib/findings.mjs';
import { partFolders } from './lib/part-folders.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const COMPONENTS_DIR = path.join(REPO_ROOT, 'design-system/src/components');
const OUT = 'design-system/src/components/index.js';

const isDir = (p) => fs.existsSync(p) && fs.statSync(p).isDirectory();
const hasFile = (p) => fs.existsSync(p) && fs.statSync(p).isFile();

/** Resolve a relative specifier (`./X`) against the file that imports it, to a real file. */
function resolveRelative(fromFile, specifier) {
  const base = path.resolve(path.dirname(fromFile), specifier);
  const candidates = [base, `${base}.jsx`, `${base}.js`, `${base}.tsx`, path.join(base, 'index.js')];
  return candidates.find(hasFile) ?? null;
}

/**
 * The named (non-default) export identifiers visible on a module, following
 * one level of relative `export * from` re-exports. Non-relative specifiers
 * (`@/...`, package names) are not followed: they point outside the component
 * folder, and the component's own index.js is the only file this needs to
 * understand to know its public surface.
 */
function namedExportsOf(file, seen = new Set()) {
  const names = new Set();
  if (!file || seen.has(file)) return names;
  seen.add(file);
  const src = fs.readFileSync(file, 'utf8');

  for (const m of src.matchAll(/export\s*\{([^}]*)\}\s*(?:from\s*['"][^'"]+['"])?\s*;/g)) {
    for (const item of m[1].split(',').map((s) => s.trim()).filter(Boolean)) {
      const parts = item.split(/\s+as\s+/).map((s) => s.trim());
      const exported = parts[parts.length - 1];
      if (exported && exported !== 'default') names.add(exported);
    }
  }
  for (const m of src.matchAll(/^export\s+(?:const|function|class)\s+(\w+)/gm)) {
    names.add(m[1]);
  }
  for (const m of src.matchAll(/export\s*\*\s*from\s*['"](\.[^'"]+)['"]\s*;/g)) {
    const resolved = resolveRelative(file, m[1]);
    for (const n of namedExportsOf(resolved, seen)) names.add(n);
  }
  return names;
}

/**
 * Whether a module exposes a default export, directly (`export default`) or
 * through a re-export (`export { default } from './X'`, `export { X as default }`).
 * A folder that only gathers parts and kinds (`Table`) has none, and the barrel
 * then names no component after the folder.
 */
function hasDefaultExport(file) {
  if (!file) return false;
  const src = fs.readFileSync(file, 'utf8');
  if (/^export\s+default\b/m.test(src)) return true;
  for (const m of src.matchAll(/export\s*\{([^}]*)\}/g)) {
    if (m[1].split(',').some((item) => /^(?:default|\w+\s+as\s+default)$/.test(item.trim()))) return true;
  }
  return false;
}

function groupBlock(group) {
  const groupDir = path.join(COMPONENTS_DIR, group);
  const entries = fs.readdirSync(groupDir);

  const folderNames = entries
    .filter((name) => name !== '_internal' && isDir(path.join(groupDir, name)))
    .filter((name) => hasFile(path.join(groupDir, name, 'index.js')));

  const flatNames = entries
    .map((entry) => entry.match(/^([A-Z]\w*)\.jsx$/)?.[1])
    .filter((name) => name && !folderNames.includes(name));

  const components = [
    ...folderNames.map((name) => ({ name, dir: name, sourceFile: path.join(groupDir, name, 'index.js') })),
    ...flatNames.map((name) => ({ name, dir: name, sourceFile: path.join(groupDir, `${name}.jsx`) })),
    ...folderNames.flatMap((parent) => partFolders(path.join(groupDir, parent)).map((name) => ({ name, dir: `${parent}/${name}`, sourceFile: path.join(groupDir, parent, name, 'index.js') }))),
  ].sort((a, b) => a.name.localeCompare(b.name));

  return components.map(({ name, dir, sourceFile }) => {
    const extra = [...namedExportsOf(sourceFile)].filter((n) => n !== name).sort((a, b) => a.localeCompare(b));
    const binding = [...(hasDefaultExport(sourceFile) ? [`default as ${name}`] : []), ...extra].join(', ');
    return `export { ${binding} } from '@/components/${group}/${dir}';`;
  });
}

/** @returns {{file: string, content: string}[]} */
export function artifacts(repoRoot = REPO_ROOT) {
  const componentsDir = path.join(repoRoot, 'design-system/src/components');
  const groups = fs
    .readdirSync(componentsDir)
    .filter((name) => name !== '_internal' && isDir(path.join(componentsDir, name)))
    .sort((a, b) => a.localeCompare(b));

  let content = `// DO NOT EDIT BY HAND. Generated by npm run generate:component-barrel\n`;
  content += `// from design-system/src/components/<group>/<Name>/index.js — one folder shape, no _internal exports.\n\n`;
  content += `import '../styles/main.scss';\n`;
  content += `import '@/lib/onePress';\n`;
  content += `import '@/lib/scrollbarReveal';\n`;
  content += `import '@/lib/scrollFade';\n\n`;
  for (const group of groups) {
    content += groupBlock(group).join('\n') + '\n\n';
  }
  content += `// Siblings of components/, not groups inside it.\n`;
  content += `export * from '@/dataviz';\n`;
  content += `export * from '@/sound';\n`;
  content += `export {\n`;
  content += `    AreaStage,\n`;
  content += `    DrillStack,\n`;
  content += `    useDrillStack,\n`;
  content += `    SlideViews,\n`;
  content += `    StepStage,\n`;
  content += `    scrollToSpot,\n`;
  content += `    callAttention,\n`;
  content += `} from '@/lib/navigationMotion';\n`;
  content += `export { SwapInPlace } from '@/lib/swapMotion';\n`;
  content += `export { LoadThenReveal, LoadRevealSlot } from '@/lib/loadRevealMotion';\n`;
  content += `export { PresenceSlot } from '@/lib/listMotion';\n`;
  content += `export { useMotionReduced } from '@/lib/motionPreference';\n`;
  content += `export { useBlockedSubmit } from '@/lib/blockedSubmit';\n`;
  content += `export { useShowMore } from '@/lib/useShowMore';\n`;
  content += `export { SPRINGS } from '@/tokens/ladder/springs.generated';\n`;

  return [{ file: OUT, content, counts: { groups: groups.length } }];
}

/** The drift check. Reports and never writes. */
export function run({ repoRoot = REPO_ROOT } = {}) {
  const found = [];
  for (const { file, content } of artifacts(repoRoot)) {
    const abs = path.join(repoRoot, file);
    const current = fs.existsSync(abs) ? fs.readFileSync(abs, 'utf8') : '';
    if (current !== content) {
      found.push({ file, message: `${file} is stale. Run \`npm run regenerate\`.` });
    }
  }
  return found;
}

/** The green line, which carries what the artifact was measured to hold. */
export function summary({ repoRoot = REPO_ROOT } = {}) {
  const [{ counts }] = artifacts(repoRoot);
  return `design-system/src/components/index.js up to date (${counts.groups} groups).`;
}

if (isEntry(import.meta.url)) {
  if (process.argv.includes('--check')) {
    main(import.meta.url, 'check:component-barrel', { run, summary });
  } else {
    const [{ file, content, counts }] = artifacts(REPO_ROOT);
    fs.writeFileSync(path.join(REPO_ROOT, file), content);
    console.log(`✓ ${file} (${counts.groups} groups)`);
  }
}
