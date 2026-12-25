#!/usr/bin/env node
/**
 * `npm run redline:changed` — the layout check on the screens a change touches,
 * before its pull request opens.
 *
 * It measures the stories beside the changed files twice, on this branch and on the
 * commit of `main` it started from, and reports only what the change adds: what was
 * already there is not this change's to fix. It fails on a rule that gates a batch.
 * Every other rule, the alignment ones among them, is listed to be looked at: too
 * many of their hits are false alarms to block on (`craft-rules.md`).
 *
 * It maps files to stories the way `test:changed-stories` does, by folder. A file
 * every story leans on has no folder of its own; it is named as not covered, and
 * `--filter <substr>` measures a chosen part of Storybook for it.
 *
 * A story that reports something new is measured again on both sides, loaded fresh,
 * and only what shows both times is kept: a screen caught mid-motion or mid-load
 * reads as a fault once and not twice.
 *
 * A finding is matched on story, rule, element and width, never on its pixels, so a
 * value that only moved is not new. A deliberate one is accepted on its story with a
 * reason (`parameters.redline.accept`).
 *
 * Usage:
 *   npm run redline:changed                          build both sides and compare
 *   npm run redline:changed -- --base <commit>       against another commit
 *   npm run redline:changed -- --filter Flows/Home   measure these instead
 *   npm run redline:changed -- --before <dir> --after <dir>   use built Storybooks
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { plan } from './changed-stories.mjs';
import { isEntry } from './lib/findings.mjs';
import { selectStories } from './lib/redline/runner.mjs';
import { runStories } from './redline-stories.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = 'design-system/src/';
const OUT = path.join(REPO_ROOT, 'dist/redline-changed');

/** Ids a library makes up differ from one build to the next. */
const steady = (selector) => String(selector ?? '').replace(/#[^\s>.]*\d[^\s>.]*/g, '#id');

const keyOf = (storyId, finding) => [storyId, finding.rule, steady(finding.selector), finding.width].join(' | ');

/**
 * The findings `after` has more of than `before`. Accepted ones are left out.
 *
 * @param {{id: string, findings: object[]}[]} before
 * @param {{id: string, findings: object[]}[]} after
 */
export function added(before, after) {
  const had = new Map();
  for (const story of before) {
    for (const finding of story.findings) {
      const key = keyOf(story.id, finding);
      had.set(key, (had.get(key) ?? 0) + 1);
    }
  }
  const fresh = [];
  for (const story of after) {
    for (const finding of story.findings) {
      if (finding.accepted) continue;
      const key = keyOf(story.id, finding);
      const left = had.get(key) ?? 0;
      if (left) had.set(key, left - 1);
      else fresh.push({ story: story.id, ...finding });
    }
  }
  return fresh;
}

/** The findings of `first` that `second` reports too. */
export function confirmed(first, second) {
  const seen = new Set(second.map((f) => keyOf(f.story, f)));
  return first.filter((f) => seen.has(keyOf(f.story, f)));
}

/** One line per story, rule and element, with the widths it shows at. */
export function report(fresh) {
  const lines = new Map();
  for (const f of fresh) {
    const key = [f.story, f.rule, f.selector].join(' | ');
    const line = lines.get(key) ?? { ...f, widths: new Set() };
    line.widths.add(f.width);
    lines.set(key, line);
  }
  return [...lines.values()].map(
    (f) =>
      `- ${f.rule} · ${f.story} · ${f.label || f.selector}\n    expected ${f.expected}; measured ${f.measured}; at ${[...f.widths].join(', ')}`,
  );
}

const git = (...args) => execFileSync('git', args, { cwd: REPO_ROOT, encoding: 'utf8' }).trim();

const build = (cwd) => execFileSync('npm', ['run', 'build-storybook'], { cwd, stdio: 'inherit' });

/** Builds Storybook as it was at `commit`, once per commit. */
function buildBefore(commit) {
  const kept = path.join(OUT, `before-${commit.slice(0, 12)}`);
  if (fs.existsSync(path.join(kept, 'index.json'))) return kept;
  const tree = fs.mkdtempSync(path.join(os.tmpdir(), 'redline-before-'));
  try {
    git('worktree', 'add', '--detach', tree, commit);
    execFileSync('npm', ['ci'], { cwd: tree, stdio: 'inherit' });
    build(tree);
    fs.cpSync(path.join(tree, 'dist/storybook'), kept, { recursive: true });
  } finally {
    execFileSync('git', ['worktree', 'remove', '--force', tree], { cwd: REPO_ROOT });
  }
  return kept;
}

async function measure(dir, side, ids, options = {}) {
  const index = JSON.parse(fs.readFileSync(path.join(dir, 'index.json'), 'utf8'));
  const present = selectStories(index).filter((story) => ids.has(story.id));
  if (!present.length) return [];
  const out = path.join(OUT, `${side}-findings`);
  const filter = new RegExp(`^(${present.map((story) => story.id).join('|')})$`);
  await runStories({ dir, out, filter, overlays: 'fail', quiet: true, ...options });
  const folder = path.join(out, 'stories');
  const results = fs.readdirSync(folder).map((file) => JSON.parse(fs.readFileSync(path.join(folder, file), 'utf8')));
  const broken = results.filter((r) => r.error);
  if (broken.length) throw new Error(`${side}: could not measure ${broken.map((r) => r.id).join(', ')}`);
  return results;
}

/** The story ids to measure: those beside the change, or those `--filter` names. */
export function chosen(index, { files, filter }) {
  if (filter) return selectStories(index, { filter }).map((story) => story.id);
  return selectStories(index)
    .filter((story) => files.includes(String(story.importPath).replace(/^\.\//, '')))
    .map((story) => story.id);
}

async function main(argv) {
  const flag = (name) => (argv.includes(name) ? argv[argv.indexOf(name) + 1] : null);
  const base = flag('--base') ?? git('merge-base', 'origin/main', 'HEAD');
  const filter = flag('--filter');

  // Against the working tree, so a change is measured before it is committed.
  const changed = [...git('diff', '--name-only', base).split('\n'), ...git('ls-files', '--others', '--exclude-standard').split('\n')].filter(Boolean);
  const stories = git('ls-files', '--cached', '--others', '--exclude-standard', SRC).split('\n').filter((f) => /\.stories\.[jt]sx?$/.test(f));
  const { run, uncovered } = plan(changed, stories);
  if (uncovered.length) {
    console.log(`Not covered: ${uncovered.length} changed file(s) have no stories of their own (use --filter):`);
    for (const file of uncovered) console.log(`- ${file}`);
  }
  if (!run.length && !filter) {
    console.log('No story sits beside this change, so nothing was measured.');
    return 0;
  }

  let after = flag('--after');
  if (!after) {
    build(REPO_ROOT);
    after = path.join(REPO_ROOT, 'dist/storybook');
  }
  const index = JSON.parse(fs.readFileSync(path.join(after, 'index.json'), 'utf8'));
  const ids = new Set(chosen(index, { files: run, filter }));
  if (!ids.size) {
    console.log('No story matched, so nothing was measured.');
    return filter ? 1 : 0;
  }
  const before = flag('--before') ?? buildBefore(base);

  const first = added(await measure(before, 'before', ids), await measure(after, 'after', ids));
  let fresh = first;
  if (first.length) {
    const again = new Set(first.map((f) => f.story));
    const options = { load: 'fresh', concurrency: 2 };
    fresh = confirmed(first, added(await measure(before, 'before', again, options), await measure(after, 'after', again, options)));
    const dropped = report(first).length - report(fresh).length;
    if (dropped) console.log(`${dropped} finding(s) did not show on a second look and are left out.`);
  }
  const lines = report(fresh);
  const blocking = report(fresh.filter((f) => f.severity === 'fail'));
  const rest = report(fresh.filter((f) => f.severity !== 'fail'));
  console.log(`\nMeasured ${ids.size} stories against ${base.slice(0, 8)}: ${lines.length} new finding(s).`);
  if (blocking.length) console.log(`\nTo fix, or accept with a reason (${blocking.length}):`);
  for (const line of blocking) console.log(line);
  if (rest.length) console.log(`\nTo look at, each may be a false alarm (${rest.length}):`);
  for (const line of rest) console.log(line);
  if (lines.length) console.log(`\nPictures with the findings drawn on: ${path.relative(REPO_ROOT, OUT)}/after-findings/overlays/`);
  return blocking.length ? 1 : 0;
}

if (isEntry(import.meta.url)) main(process.argv.slice(2)).then((code) => process.exit(code));
