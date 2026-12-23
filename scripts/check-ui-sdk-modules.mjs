#!/usr/bin/env node
/**
 * `npm run check:ui-sdk-modules` — every ui-sdk module the source imports is in
 * the story tests' `optimizeDeps.include`.
 *
 * Vite pre-bundles that list before the first story. A module missing from it
 * is found mid-run, Vite reloads the page, and the run can stop halfway.
 * `vite.config.js` reads the list from the source, so this fails when the
 * config stops doing that and a list kept by hand falls behind.
 *
 * It reads the config as text: evaluating it needs Vite, which the harness job
 * does not install.
 */

import fs from 'node:fs';
import path from 'node:path';

import { REPO_ROOT } from './lib/corpus.mjs';
import { byRoot, main } from './lib/findings.mjs';
import { blankComments, closeOf } from './lib/jsx-scan.mjs';
import { uiSdkImports } from './lib/ui-sdk-modules.mjs';

const CONFIG = 'vite.config.js';

export const REMEDY =
  `  -> spread \`uiSdkModules(dirname)\` (scripts/lib/ui-sdk-modules.mjs) into \`optimizeDeps.include\`\n` +
  `     on the \`storybook\` test project in ${CONFIG}, so the list follows the source.`;

/** The text between the brackets of `optimizeDeps: { include: [ … ] }`, or null without one. */
function includeList(repoRoot) {
  const text = blankComments(fs.readFileSync(path.join(repoRoot, CONFIG), 'utf8'));
  const opening = text.match(/\boptimizeDeps:\s*\{\s*include:\s*\[/);
  if (!opening) return null;
  const start = opening.index + opening[0].length - 1;
  return text.slice(start, closeOf(text, start));
}

const read = byRoot((repoRoot) => ({ list: includeList(repoRoot), imports: uiSdkImports(repoRoot) }));

/** One finding per unlisted module, at the first place it is imported. */
export function run({ repoRoot = REPO_ROOT } = {}) {
  const { list, imports } = read(repoRoot);
  if (list === null) return [{ file: CONFIG, message: 'has no `optimizeDeps: { include: [...] }`, so nothing pre-bundles ui-sdk for the stories.' }];
  if (list.includes('...uiSdkModules(dirname)')) return [];
  const seen = new Set([...list.matchAll(/(['"])(@ui-sdk\/[^'"]+)\1/g)].map((m) => m[2]));
  return imports.flatMap(({ module, file, line }) => {
    if (seen.has(module)) return [];
    seen.add(module);
    return [{ file, line, message: `imports ${module}, which \`optimizeDeps.include\` in ${CONFIG} does not list.` }];
  });
}

export function summary({ repoRoot = REPO_ROOT } = {}) {
  return `${new Set(read(repoRoot).imports.map((i) => i.module)).size} ui-sdk modules imported, all pre-bundled for the story tests`;
}

main(import.meta.url, 'check:ui-sdk-modules', { run, summary, remedy: REMEDY });
