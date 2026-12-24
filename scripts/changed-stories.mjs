#!/usr/bin/env node
/**
 * `npm run test:changed-stories` — the stories beside the files a change touches,
 * in a real browser. Fast feedback on a pull request; the batch runs every story.
 *
 * It follows folders, not imports: a change in a component's folder runs that
 * component's stories, and a change to a flow runs its screens. A file that every
 * story leans on (tokens, styles, `lib/`, `.storybook/`) has no folder of stories to
 * run, so it is named as not covered here rather than passed over in silence.
 *
 * Usage:
 *   npm run test:changed-stories                     against origin/main
 *   npm run test:changed-stories -- --base <commit>  against another base
 *   npm run test:changed-stories -- --list           print the plan, run nothing
 */

import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { isEntry } from './lib/findings.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = 'design-system/src/';
const STORY = /\.stories\.[jt]sx?$/;

/** Changes no story can show: the unit suite's own files, and prose. */
const IGNORED = /\.test\.[jt]sx?$|\.md$/;

/**
 * The folders whose stories show a changed file, or null when nothing narrower than
 * the whole suite does.
 *
 * @param {string} file repo-relative path
 */
export function foldersFor(file) {
  if (!file.startsWith(SRC)) return null;
  const [top, area, name, ...rest] = file.slice(SRC.length).split('/');
  if (top === 'components' && rest.length && area !== '_internal') return [`${SRC}components/${area}/${name}/`];
  if (top === 'dataviz' && rest.length) return [`${SRC}dataviz/${area}/${name}/`];
  if ((top === 'flows' || top === 'screens') && name) {
    // `flows/admin/tutors/x.jsx` is shown by `screens/admin/tutors`; `flows/home/x.jsx` by `screens/home`.
    const under = rest.length ? `${area}/${name}/` : `${area}/`;
    if (area === 'shared' || area === 'app') return null;
    return [`${SRC}flows/${under}`, `${SRC}screens/${under}`];
  }
  if (top === 'storybook-docs' && name && area !== 'lib') return [`${SRC}storybook-docs/${area}/`];
  return null;
}

/**
 * @param {string[]} changed repo-relative paths the change touches
 * @param {string[]} stories every story file in the repo
 * @returns {{run: string[], uncovered: string[]}}
 */
export function plan(changed, stories) {
  const run = new Set();
  const uncovered = [];
  for (const file of changed) {
    if (IGNORED.test(file)) continue;
    if (!file.startsWith(SRC) && !file.startsWith('.storybook/')) continue;
    const beside = STORY.test(file)
      ? stories.filter((story) => story === file)
      : stories.filter((story) => foldersFor(file)?.some((folder) => story.startsWith(folder)));
    if (beside.length) beside.forEach((story) => run.add(story));
    else uncovered.push(file);
  }
  return { run: [...run].sort(), uncovered };
}

const git = (...args) =>
  execFileSync('git', args, { cwd: REPO_ROOT, encoding: 'utf8' }).split('\n').filter(Boolean);

function main() {
  const argv = process.argv.slice(2);
  const at = argv.indexOf('--base');
  const base = at === -1 ? git('merge-base', 'origin/main', 'HEAD')[0] : argv[at + 1];
  const { run, uncovered } = plan(git('diff', '--name-only', base), git('ls-files', SRC).filter((f) => STORY.test(f)));

  const lines = [
    `${run.length} story file(s) sit beside this change.`,
    ...run.map((file) => `- ${file}`),
    ...(uncovered.length
      ? ['', `${uncovered.length} changed file(s) have no stories of their own. Only the batch tests what they affect:`,
          ...uncovered.map((file) => `- ${file}`)]
      : []),
  ];
  console.log(lines.join('\n'));
  if (process.env.GITHUB_STEP_SUMMARY) {
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## Changed stories\n\n${lines.join('\n')}\n`);
  }
  if (!run.length || argv.includes('--list')) return 0;
  return spawnSync('npx', ['vitest', 'run', '--project=storybook', ...run], { cwd: REPO_ROOT, stdio: 'inherit' }).status ?? 1;
}

if (isEntry(import.meta.url)) process.exit(main());
