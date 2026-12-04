#!/usr/bin/env node
//
// check:playwright-image — the Playwright container a workflow runs in names the
// Playwright version package-lock.json resolves. The browser in the image and the
// library that drives it are built as a pair; a dependency bump that moves one
// and not the other fails inside the browser suite with an error about a missing
// executable, minutes into the job. This says so in a second, by name.
//
// It also fails when no workflow names the image, so the check cannot pass by
// having nothing to compare.
//
// Usage:
//   npm run check:playwright-image

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { main } from './lib/findings.mjs';
import { trackedSources } from './lib/tracked-sources.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORKFLOWS = '.github/workflows';
const IMAGE = /mcr\.microsoft\.com\/playwright:v(\d+\.\d+\.\d+)-[a-z]+/g;

export const REMEDY =
  '  Set the image tag in the workflow to the version package-lock.json resolves\n' +
  '  for `playwright` (mcr.microsoft.com/playwright:v<version>-noble).';

/** The Playwright version the lockfile resolves, or null when it has none. */
export function lockedVersion(repoRoot = REPO_ROOT) {
  const file = path.join(repoRoot, 'package-lock.json');
  if (!fs.existsSync(file)) return null;
  return JSON.parse(fs.readFileSync(file, 'utf8')).packages?.['node_modules/playwright']?.version ?? null;
}

/** Every Playwright image a workflow names: `{file, line, version}`. */
export function images(repoRoot = REPO_ROOT) {
  return trackedSources(repoRoot, [WORKFLOWS], /\.ya?ml$/, { untracked: true }).flatMap(({ path: file, text }) =>
    text.split('\n').flatMap((line, i) =>
      // A comment may mention the image; only a line that sets one counts.
      /^\s*#/.test(line) ? [] : [...line.matchAll(IMAGE)].map((m) => ({ file, line: i + 1, version: m[1] }))));
}

/**
 * @param {{repoRoot?: string}} [ctx]
 * @returns {import('./lib/findings.mjs').Finding[]}
 */
export function run({ repoRoot = REPO_ROOT } = {}) {
  const locked = lockedVersion(repoRoot);
  if (!locked) return [{ message: 'package-lock.json resolves no `playwright` package', severity: 'error' }];
  const found = images(repoRoot);
  if (found.length === 0) return [{ message: `no workflow under ${WORKFLOWS} runs in a mcr.microsoft.com/playwright image`, severity: 'error' }];
  return found.filter((image) => image.version !== locked).map((image) => ({
    file: image.file,
    line: image.line,
    message: `the Playwright image is v${image.version}, and package-lock.json resolves playwright ${locked}`,
    severity: 'error',
  }));
}

/** The green line. */
export function summary({ repoRoot = REPO_ROOT } = {}) {
  return `${images(repoRoot).length} workflow image(s) at playwright ${lockedVersion(repoRoot)}`;
}

// Imported by the harness runner, so it must do nothing on import.
main(import.meta.url, 'check:playwright-image', { run, summary, remedy: REMEDY });
