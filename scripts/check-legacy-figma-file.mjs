#!/usr/bin/env node
/**
 * `npm run check:legacy-figma-file` — plus-uno links one design-system Figma file.
 *
 * The design system lives in two Figma files. PLUS Design System - Core is the
 * new system and the only one this repo references; the legacy BS4 Foundation
 * library keeps the production web app's system, which Web App Specs consumes.
 * Core began as a duplicate of the legacy file, so a copied old link still
 * opens a node, and opens it in the wrong file. The rule and its reasons live
 * in design-system/guidelines/figma/overview.md.
 *
 * WHAT IT READS. Every file in the working copy that git tracks or would
 * track (`git ls-files`, untracked included, ignored files not), as text; a
 * file holding a NUL byte is binary and skipped. Generated files count: a
 * generated file carrying the key means its source does.
 *
 * WHAT IT COUNTS: lines naming the legacy file key. The ban is hard, with no
 * baseline: any hit is a finding. The key is assembled below so this file does
 * not itself carry it.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { main } from './lib/findings.mjs';
import { trackedFiles } from './lib/tracked-sources.mjs';

export const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** The legacy BS4 Foundation library's file key, in two halves. */
export const LEGACY_KEY = ['zAecJNRdvJz', 'AUOcjV32tRX'].join('');

/** The file to link instead. */
export const CORE_KEY = 'PHmUnivNcuL93FFbW41iQO';

export const REMEDY =
  `  -> link PLUS Design System - Core (${CORE_KEY}) instead: node ids are the same in both files,\n` +
  '     so swapping the key keeps a node link. A generated file is fixed at its source, then regenerated.\n' +
  '     design-system/guidelines/figma/overview.md says why.';

/**
 * Lines naming the legacy key, per file: `{path, text}[]` in, findings out.
 *
 * @param {{path: string, text: string}[]} sources
 * @returns {import('./lib/findings.mjs').Finding[]}
 */
export function measure(sources) {
  const found = [];
  for (const { path: file, text } of sources) {
    const lines = text.split('\n').flatMap((line, i) => (line.includes(LEGACY_KEY) ? [i + 1] : []));
    if (lines.length === 0) continue;
    found.push({ file, line: lines[0], message: `legacy Figma file: ${lines.length} line(s) name the BS4 Foundation library` });
  }
  return found;
}

/**
 * Every text file in the working copy, read. git lists an untracked folder
 * holding its own repository (a checkout CI clones in) as one entry, the
 * folder; only regular files are read.
 */
export function sourcesOf(repoRoot) {
  return trackedFiles(repoRoot, [], { untracked: true }).flatMap((rel) => {
    const file = path.join(repoRoot, rel);
    if (!fs.statSync(file).isFile()) return [];
    const bytes = fs.readFileSync(file);
    return bytes.includes(0) ? [] : [{ path: rel, text: bytes.toString('utf8') }];
  });
}

/** @returns {import('./lib/findings.mjs').Finding[]} */
export function run({ repoRoot = REPO_ROOT, sources } = {}) {
  return measure(sources ?? sourcesOf(repoRoot));
}

export function summary({ repoRoot = REPO_ROOT, sources } = {}) {
  return `${(sources ?? sourcesOf(repoRoot)).length} files read, none names the legacy Figma file`;
}

main(import.meta.url, 'check:legacy-figma-file', { run, summary, remedy: REMEDY });
