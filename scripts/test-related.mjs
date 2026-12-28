#!/usr/bin/env node
/**
 * `npm run test:related` — the design-system unit tests a change can reach, so
 * nobody runs the whole suite to find out. CI runs all of it on every push.
 *
 * For a file that was edited, Vitest follows the imports to every test that can
 * reach it. A new file has no user yet, so the tests in its folder are enough:
 * following it would go through the barrel to nearly every test there is. A test
 * that reads source files from disk (layer order, who calls what) has no import
 * to follow, so every such test runs too. A deleted file or a change to the
 * suite's own setup runs everything.
 *
 * An edit to a part that others import through `@/components` is most of the
 * suite: there, push and read CI's `design-system` check.
 *
 *   npm run test:related                     against origin/main
 *   npm run test:related -- --base <commit>  against another base
 *   npm run test:related -- --list           print the plan, run nothing
 */

import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { isEntry } from './lib/findings.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PACKAGE = 'design-system';

/** The suite's own setup: no import graph shows what these reach. */
const EVERYTHING = /^(design-system\/(package\.json|vite\.config\.js|vitest\.setup\.js)|package-lock\.json)$/;

/**
 * Written by `npm run regenerate` from sources that are in the change too, and
 * imported widely (the barrel, the prop index): following them runs everything.
 */
const GENERATED = /^design-system\/(src\/components\/index\.js$|agent-views\/|stylesheet\/)/;

const TEST = /\.test\.[jt]sx?$/;
const READS_SOURCE = /\b(readFileSync|readdirSync)\b|import\.meta\.glob/;

/**
 * @param {{status: string, file: string}[]} changed repo-relative, as `git diff --name-status` letters
 * @param {string[]} tests every test file in the package
 * @param {string[]} readers the tests that read source from disk
 * @returns {{all: string} | {files: string[]}} why everything runs, or the files to hand `vitest related`
 */
export function plan(changed, tests, readers) {
  for (const { status, file } of changed) {
    if (EVERYTHING.test(file)) return { all: `${file} changed` };
    if (status === 'D' && file.startsWith(`${PACKAGE}/src/`)) return { all: `${file} was deleted` };
  }
  const files = [];
  for (const { status, file } of changed) {
    if (status === 'D') continue;
    if (status === 'A') {
      const folder = `${path.posix.dirname(file)}/`;
      // A new file straight under `src/` has no folder of its own to run.
      if (folder !== `${PACKAGE}/src/`) files.push(...tests.filter((test) => test.startsWith(folder)));
    } else if (!GENERATED.test(file)) {
      files.push(file);
    }
  }
  // Prose outside the package matters only where a test imports it, which `related` follows.
  const seen = changed.some(({ file }) => file.startsWith(`${PACKAGE}/`) || /\.(md|json)$/.test(file));
  return { files: seen ? [...new Set([...files, ...readers])] : [] };
}

const git = (...args) => execFileSync('git', args, { cwd: REPO_ROOT, encoding: 'utf8' }).split('\n').filter(Boolean);

function changedSince(base) {
  const [from] = git('merge-base', base, 'HEAD');
  return [
    ...git('diff', '--name-status', '--no-renames', from).map((line) => {
      const [status, file] = line.split('\t');
      return { status, file };
    }),
    ...git('ls-files', '--others', '--exclude-standard').map((file) => ({ status: 'A', file })),
  ];
}

const testFiles = () =>
  git('ls-files', '--cached', '--others', '--exclude-standard', `${PACKAGE}/src`)
    .filter((file) => TEST.test(file) && fs.existsSync(path.join(REPO_ROOT, file)));

const readsSource = (file) => READS_SOURCE.test(fs.readFileSync(path.join(REPO_ROOT, file), 'utf8'));

function main(argv) {
  const at = argv.indexOf('--base');
  const tests = testFiles();
  const decided = plan(changedSince(at >= 0 ? argv[at + 1] : 'origin/main'), tests, tests.filter(readsSource));
  if (decided.files?.length === 0) {
    console.log('test:related: nothing changed that a design-system test reads.');
    return 0;
  }
  const args = decided.all ? ['run'] : ['related', '--run', ...decided.files.map((file) => path.join(REPO_ROOT, file))];
  console.log(decided.all ? `test:related: the whole suite, because ${decided.all}.` : `test:related: ${decided.files.length} changed and source-reading files.`);
  if (argv.includes('--list')) {
    for (const file of decided.files ?? []) console.log(`  ${file}`);
    return 0;
  }
  return spawnSync('npx', ['vitest', ...args], { cwd: path.join(REPO_ROOT, PACKAGE), stdio: 'inherit' }).status ?? 1;
}

if (isEntry(import.meta.url)) process.exitCode = main(process.argv.slice(2));
