#!/usr/bin/env node
/**
 * `npm run check:build-load` — how much an agent reads for each task, and what grew.
 *
 * A ROUTE is what one task sends an agent to: `AGENTS.md`, the docs its row
 * there names, and the docs those name in turn. The routes are read from the
 * repo's own pointers, so a doc added to a table is measured the same day:
 *
 *   - `AGENTS.md`: a row per skill (its `SKILL.md`) and a row per trigger (its
 *     `Load` cell);
 *   - every doc after that: the `Load` or `Source` column of its tables, the list
 *     under a "loads" heading, and a block that mandates a read ("MANDATORY",
 *     "Follow", "always read").
 *
 * It counts all of them, so a route is the most a task can ask for. A generated
 * list is counted and its own links are not followed.
 *
 * GROWTH WARNS AND PASSES, whatever its size; from `LARGE_JUMP` it says so in
 * plainer words. It is measured against a commit rather than a recorded number:
 * the base branch of a pull request, where a branch left main, or the commit
 * before on main. With none in reach the report says growth was not checked.
 *
 * WHAT STILL FAILS is a route that is broken: a doc a `Load` cell names that is
 * not there, or an `AGENTS.md` that names no task.
 *
 *   npm run check:build-load -- --routes    every route with its docs and sizes
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

import { GENERATED } from './checks.registry.mjs';
import { REPO_ROOT } from './lib/corpus.mjs';
import { main } from './lib/findings.mjs';
import { matches } from './lib/generated-files.mjs';

const ROUTER = 'AGENTS.md';
const AGENT_VIEWS = 'design-system/agent-views';

/** Bytes one route can gain before the report calls it a large jump. */
export const LARGE_JUMP = 2000;

export const REMEDY =
  '  -> A task sends an agent to a doc that is not there. Fix the pointer, or put the doc back.';

const n = (x) => x.toLocaleString('en-US');
const signed = (x) => (x === 0 ? '0' : `${x < 0 ? '−' : '+'}${n(Math.abs(x))}`);

// ── Reading a tree ───────────────────────────────────────────────────────────

/** Line endings are a checkout's own, so they are never growth. */
const normalize = (text) => text.replace(/\r\n/g, '\n');

function git(repoRoot, args) {
  try {
    return execFileSync('git', args, { cwd: repoRoot, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] });
  } catch {
    return null;
  }
}

/** A tree is one function: a repo path to its text, or null. */
function cached(read) {
  const seen = new Map();
  return (rel) => {
    if (!seen.has(rel)) seen.set(rel, read(rel));
    return seen.get(rel);
  };
}

/** The files as they are on disk. */
export const worktree = (repoRoot) =>
  cached((rel) => {
    const abs = path.join(repoRoot, rel);
    return fs.statSync(abs, { throwIfNoEntry: false })?.isFile() ? normalize(fs.readFileSync(abs, 'utf8')) : null;
  });

/** The files as a commit holds them. */
function committed(repoRoot, sha) {
  const files = new Set((git(repoRoot, ['ls-tree', '-r', '-z', '--name-only', sha]) ?? '').split('\0'));
  return cached((rel) => (files.has(rel) ? normalize(git(repoRoot, ['show', `${sha}:${rel}`]) ?? '') : null));
}

// ── The routes ───────────────────────────────────────────────────────────────

const isGenerated = (rel) => GENERATED.some(({ outputs }) => matches(rel, outputs));

/** Markdown as paragraphs, list items and table rows, so a wrapped list item stays whole. */
function blocksOf(text) {
  const out = [];
  for (const line of text.split('\n')) {
    if (!line.trim()) out.push('');
    else if (!out.length || !out.at(-1) || /^\s*(?:[a-z]\.|[0-9]+\.|-|\|)\s/.test(line)) out.push(line);
    else out[out.length - 1] += ` ${line.trim()}`;
  }
  return out.filter(Boolean);
}

/** The list items under a "loads" heading ("## Tier-2 loads"). */
const loadLists = (text) =>
  text
    .split(/^(?=#+ )/m)
    .filter((section) => /^#+ .*\bloads\b/i.test(section))
    .flatMap((section) => blocksOf(section).filter((block) => /^\s*-\s/.test(block)));

/** Whether a block mandates a read on every run. A read for Figma work alone does not. */
const mandates = (block) =>
  !/\bfigma\b/i.test(block) &&
  (/\bMANDATORY\b/.test(block) ||
    /(\*\*(?:Load|Follow|Re-read|Self-check|Always)\b|\b(?:must|always)\s+(?:load|read)\b|\bapply the closing\b)/i.test(block));

/** Every table row, as its cells keyed by column heading. */
function rowsOf(text) {
  const out = [];
  let heads = null;
  for (const line of text.split('\n')) {
    if (!line.startsWith('|')) {
      heads = null;
      continue;
    }
    const cells = line.split('|').slice(1, -1).map((cell) => cell.trim());
    if (!heads) heads = cells;
    else if (!cells.every((cell) => /^:?-+:?$/.test(cell))) out.push(Object.fromEntries(heads.map((head, i) => [head, cells[i] ?? ''])));
  }
  return out;
}

/**
 * The docs a piece of markdown names, resolved, and the names that resolve to
 * nothing. A name is read from beside the doc that says it, then the root, then
 * beside the doc named just before it, then the agent views, whose lists are
 * cited by their short path.
 */
function pointersIn(markdown, from, read) {
  const docs = [];
  const missing = [];
  const names = [...markdown.matchAll(/\]\(([^)\s#]+\.(?:mdx|md|json))[^)]*\)|(?<!\[)`([^`\s]+\.(?:mdx|md|json))`/g)].map((m) => m[1] ?? m[2]);
  for (const name of names) {
    if (/[<>*{}]/.test(name)) continue; // a pattern, not a doc
    const beside = docs.length ? [path.posix.dirname(docs.at(-1))] : [];
    const found = [path.posix.dirname(from), '.', ...beside, AGENT_VIEWS]
      .map((dir) => path.posix.join(dir, name))
      .find((rel) => read(rel) !== null);
    if (found) docs.push(found);
    else missing.push(name);
  }
  return { docs, missing };
}

/**
 * Every task `AGENTS.md` routes, with the docs its route can ask for.
 *
 * @param {(rel: string) => string | null} read
 * @returns {{
 *   routes: {task: string, docs: string[]}[],
 *   missing: {from: string, name: string}[],
 *   unmeasured: string[],
 * }} `unmeasured` holds the tasks whose row names a folder, a pattern or a skill rather than a doc.
 */
export function routesIn(read) {
  const missing = new Map();
  const note = (from, names) => names.forEach((name) => missing.set(`${from} ${name}`, { from, name }));

  const next = cached((rel) => {
    if (rel === ROUTER || !/\.mdx?$/.test(rel) || isGenerated(rel)) return [];
    const text = read(rel);
    const rows = rowsOf(text);
    const load = rows.map((row) => pointersIn(row.Load ?? '', rel, read));
    load.forEach((cell) => note(rel, cell.missing));
    const said = [...rows.map((row) => row.Source ?? ''), ...loadLists(text), ...blocksOf(text).filter(mandates)];
    return [...load, ...said.map((markdown) => pointersIn(markdown, rel, read))].flatMap((cell) => cell.docs);
  });

  const routes = [];
  const unmeasured = [];
  for (const row of rowsOf(read(ROUTER) ?? '')) {
    const skill = row.Skill?.match(/`(skills\/[^`]+)`/)?.[1];
    const { docs: start, missing: gone } = pointersIn(skill ? `\`${skill}/SKILL.md\`` : (row.Load ?? ''), ROUTER, read);
    note(ROUTER, gone);
    const task = skill ? path.posix.basename(skill) : row.Trigger?.replace(/\s*\(.*$/, '');
    if (!task) continue;
    if (!start.length) {
      if (!gone.length) unmeasured.push(task);
      continue;
    }
    const docs = new Set([ROUTER, ...start]);
    for (const rel of docs) next(rel).forEach((doc) => docs.add(doc));
    routes.push({ task, docs: [...docs] });
  }
  return { routes, missing: [...missing.values()], unmeasured };
}

// ── What it is compared with ─────────────────────────────────────────────────

/**
 * The commit growth is measured from, or why there is none. It asks git for
 * what the checkout already holds and fetches nothing.
 *
 * @returns {{sha: string, where: string} | {reason: string}}
 */
export function compareBase(repoRoot, env = process.env) {
  const commit = (rev) => git(repoRoot, ['rev-parse', '--verify', '--quiet', `${rev}^{commit}`])?.trim() || null;
  const head = commit('HEAD');
  if (!head) return { reason: 'this folder has no git history to compare with' };

  // GitHub checks out a merge of the pull request into its base: the first parent is the base.
  const pullRequest = env.GITHUB_EVENT_NAME === 'pull_request';
  if (pullRequest && commit('HEAD^2')) return { sha: commit('HEAD^1'), where: `on ${env.GITHUB_BASE_REF || 'main'}` };

  const main = ['origin/main', 'main'].find(commit);
  const left = main && git(repoRoot, ['merge-base', main, 'HEAD'])?.trim();
  const branch = env.GITHUB_REF_NAME ?? git(repoRoot, ['branch', '--show-current'])?.trim();
  if (branch === 'main' && (!left || left === head)) {
    if (git(repoRoot, ['status', '--porcelain', '--untracked-files=no'])) return { sha: head, where: 'in the last commit' };
    const before = commit('HEAD^1');
    return before
      ? { sha: before, where: 'in the commit before this one' }
      : { reason: 'this checkout holds only the newest commit of main' };
  }
  if (left) return { sha: left, where: 'on main' };
  return {
    reason: pullRequest
      ? 'this checkout holds the pull request without the branch it goes into'
      : 'this checkout has no main branch to compare with',
  };
}

// ── What grew ────────────────────────────────────────────────────────────────

/** New path → old path, for every route file git (or identical text) says was moved. */
function movedFrom(repoRoot, sha, joined, dropped, now, was) {
  const moved = new Map();
  if (!joined.length || !dropped.length) return moved;
  const out = git(repoRoot, ['diff', '-z', '--name-status', '--find-renames', '--diff-filter=R', sha, '--', ...joined, ...dropped]) ?? '';
  const fields = out.split('\0');
  for (let i = 0; i + 2 < fields.length; i += 3) moved.set(fields[i + 2], fields[i + 1]);
  // A move git has not been told about yet: the old file is gone and the new one says the same.
  for (const to of joined) {
    const from = dropped.find((rel) => now(rel) === null && was(rel) === now(to));
    if (from && !moved.has(to)) moved.set(to, from);
  }
  return moved;
}

/**
 * Every route now, and its growth since the base.
 *
 * `grew` holds each file that made a longer route longer, once, biggest first.
 * A route that got shorter adds none: what it cut paid for what it added.
 */
export function measure({ repoRoot = REPO_ROOT, env = process.env } = {}) {
  const now = worktree(repoRoot);
  const { routes, missing, unmeasured } = routesIn(now);
  const size = (read, rel) => Buffer.byteLength(read(rel) ?? '', 'utf8');
  const total = (read, docs) => docs.reduce((sum, rel) => sum + size(read, rel), 0);
  const measured = routes.map((route) => ({ ...route, bytes: total(now, route.docs) }));

  const base = compareBase(repoRoot, env);
  if (!base.sha) return { routes: measured, missing, unmeasured, base, grew: [] };

  const was = committed(repoRoot, base.sha);
  const old = routesIn(was).routes;
  const tasks = new Set(routes.map((route) => route.task));
  /** The same task on the base: by its name, or by the doc it starts from when the row was reworded. */
  const before = (route) =>
    old.find((o) => o.task === route.task) ?? old.find((o) => !tasks.has(o.task) && o.docs[1] === route.docs[1]);

  const grew = new Map();
  for (const route of measured) {
    const then = before(route);
    if (!then) continue;
    route.was = total(was, then.docs);
    route.growth = route.bytes - route.was;
    if (route.growth <= 0) continue;
    const joined = route.docs.filter((rel) => !then.docs.includes(rel));
    const dropped = then.docs.filter((rel) => !route.docs.includes(rel));
    const moved = movedFrom(repoRoot, base.sha, joined, dropped, now, was);
    for (const file of route.docs) {
      const from = moved.get(file) ?? (joined.includes(file) ? null : file);
      const oldSize = from ? size(was, from) : 0;
      const by = size(now, file) - oldSize;
      if (by <= 0) continue;
      const key = `${file} ${from}`;
      if (!grew.has(key)) grew.set(key, { file, from, by, was: oldSize, now: size(now, file), tasks: [] });
      grew.get(key).tasks.push(route.task);
    }
  }
  return { routes: measured, missing, unmeasured, base, grew: [...grew.values()].sort((a, b) => b.by - a.by || a.file.localeCompare(b.file)) };
}

// ── The report ───────────────────────────────────────────────────────────────

const biggest = (routes, key) => routes.reduce((top, route) => ((route[key] ?? 0) > (top[key] ?? 0) ? route : top));

/** The first sentence of the report, and whether the jump is large. */
function headline({ routes, base }) {
  if (!base.sha) {
    const longest = biggest(routes, 'bytes');
    return { text: `Growth was not checked: ${base.reason}. The longest route today is ${longest.task}, ${n(longest.bytes)} bytes.` };
  }
  const where = `${base.where} (${base.sha.slice(0, 9)})`;
  const top = biggest(routes, 'growth');
  if (!(top.growth > 0)) return { text: `No task reads more than ${where}.`, quiet: true };
  if (top.growth < LARGE_JUMP) {
    return { text: `Slightly more to read than ${where}: up to ${n(top.growth)} more bytes for one task. This passes.` };
  }
  return {
    large: true,
    text:
      `Large jump: an agent reads up to ${n(top.growth)} more bytes for one task than ${where}. ` +
      `The most: ${top.task}, ${n(top.was)} → ${n(top.bytes)} (+${((100 * top.growth) / (top.was || 1)).toFixed(1)}%). ` +
      'This passes; check that every agent needs what was added.',
  };
}

/** How one file changed: its sizes, or that it is new here, and where it was moved from. */
function change({ file, from, was, now }) {
  if (!from) return 'new on this route';
  return `${n(was)} → ${n(now)}${from === file ? '' : `, was ${from}`}`;
}

function readFor(tasks, all) {
  if (tasks.length === all) return 'every task';
  return tasks.length > 3 ? `${tasks.slice(0, 2).join('; ')} and ${tasks.length - 2} more tasks` : tasks.join('; ');
}

/** Tasks the base did not have. Their docs are a choice someone made, not growth. */
const newTasks = ({ routes, base }) => (base.sha ? routes.filter((route) => route.was === undefined) : []);

/** The report as findings. All of it is warnings, except a broken route. */
function findingsOf(m) {
  if (m.missing.length || !m.routes.length) {
    return [
      ...m.missing.map(({ from, name }) => ({ file: from, message: `sends an agent to \`${name}\`, which is not there` })),
      ...(m.routes.length ? [] : [{ file: ROUTER, message: 'names no task: no skill row and no `Load` cell leads to a doc' }]),
    ];
  }
  const { text, quiet } = headline(m);
  return [
    ...(quiet ? [] : [text]),
    ...m.grew.map((g) => `${signed(g.by)} bytes  ${g.file} (${change(g)}), read for: ${readFor(g.tasks, m.routes.length)}`),
    ...newTasks(m).map((route) => `New task: ${route.task}, ${n(route.bytes)} bytes to read`),
  ].map((message) => ({ message, severity: 'warning' }));
}

const notMeasured = (tasks) => `Not measured, because the row names no single doc: ${tasks.join('; ')}.`;

/** The report as a job-summary page. */
function pageOf(m) {
  const cell = (text) => text.replace(/\|/g, '\\|');
  const page = ['### What an agent reads', '', headline(m).text, ''];
  if (m.grew.length) {
    page.push('| Grew by | File | Bytes | Read for |', '|--:|---|---|---|');
    for (const g of m.grew) page.push(`| ${signed(g.by)} | \`${g.file}\` | ${change(g)} | ${cell(readFor(g.tasks, m.routes.length))} |`);
    page.push('');
  }
  page.push('<details><summary>Every task, and the most it can ask an agent to read</summary>', '');
  page.push('| Task | Bytes | Change | Docs |', '|---|--:|--:|--:|');
  for (const route of m.routes) {
    const moved = route.growth === undefined ? (m.base.sha ? 'new' : 'not checked') : signed(route.growth);
    page.push(`| ${cell(route.task)} | ${n(route.bytes)} | ${moved} | ${route.docs.length} |`);
  }
  if (m.unmeasured.length) page.push('', cell(notMeasured(m.unmeasured)));
  page.push('', '</details>', '');
  return page.join('\n');
}

/** In GitHub Actions a warning inside a green log goes unread, so it also goes on the run's page. */
function announce(m, env) {
  if (env.GITHUB_ACTIONS !== 'true') return;
  const { text, large, quiet } = headline(m);
  if (!quiet) console.log(`::${large ? 'warning' : 'notice'} title=What an agent reads::${text}`);
  if (!env.GITHUB_STEP_SUMMARY) return;
  try {
    fs.appendFileSync(env.GITHUB_STEP_SUMMARY, `${pageOf(m)}\n`);
  } catch {
    // A page that cannot be written decides nothing; the log has the report.
  }
}

/** @returns {import('./lib/findings.mjs').Finding[]} */
export function run({ repoRoot = REPO_ROOT, env = process.env } = {}) {
  if (worktree(repoRoot)(ROUTER) === null) return [{ file: ROUTER, message: 'is not there, so no task has a route' }];
  const measured = measure({ repoRoot, env });
  const findings = findingsOf(measured);
  if (!measured.missing.length && measured.routes.length) announce(measured, env);
  return findings;
}

export function summary({ repoRoot = REPO_ROOT, env = process.env } = {}) {
  const measured = measure({ repoRoot, env });
  const text = headline(measured).text;
  return `${measured.routes.length} tasks; ${text[0].toLowerCase()}${text.slice(1)}`;
}

/** `--routes`: every route, with its docs largest first. */
function printRoutes() {
  const read = worktree(REPO_ROOT);
  const { routes, unmeasured } = measure();
  for (const { task, bytes, docs } of routes) {
    console.log(`${task} — ${n(bytes)} bytes, ${docs.length} docs`);
    const sized = docs.map((rel) => [Buffer.byteLength(read(rel), 'utf8'), rel]).sort((a, b) => b[0] - a[0]);
    for (const [bytesOf, rel] of sized) console.log(`  ${n(bytesOf).padStart(8)}  ${rel}`);
  }
  if (unmeasured.length) console.log(notMeasured(unmeasured));
}

main(import.meta.url, 'check:build-load', { run, summary, remedy: REMEDY, flags: { '--routes': printRoutes } });
