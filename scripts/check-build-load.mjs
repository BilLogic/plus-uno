#!/usr/bin/env node
/**
 * `npm run check:build-load`: the size of the docs a coded build loads, and what grew.
 *
 * Counts the three entry docs and every doc they mandate. Growth since the base
 * commit warns and passes, whatever its size. Other tasks' docs are not counted.
 * What fails is an entry doc that is missing.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

import { REPO_ROOT } from './lib/corpus.mjs';
import { main } from './lib/findings.mjs';

const ENTRY_DOCS = [
  'AGENTS.md',
  'design-system/guidelines/overview.md',
  'skills/uno-prototype/references/deliverables/coded-build.md',
];

/** Bytes the route can gain before the report calls it a large jump. */
export const LARGE_JUMP = 2000;

const REMEDY = '  -> Put the doc back, or change ENTRY_DOCS in scripts/check-build-load.mjs if a coded build no longer starts from it.';

/** Split markdown into paragraph / list-item / table-row blocks so wrapped list items stay whole. */
function blocksOf(text) {
  const out = [];
  for (const line of text.split('\n')) {
    if (!line.trim()) out.push('');
    else if (!out.at(-1) || /^\s*(?:[a-z]\.|[0-9]+\.|-|\|)\s/.test(line)) out.push(line);
    else out[out.length - 1] += ` ${line.trim()}`;
  }
  return out;
}

/** Whether a block on the build path mandates loading a referenced doc on every build. */
function isMandatoryBuildBlock(block, fromDoc) {
  if (/\bfigma\b/i.test(block)) return false;
  if (/\bMANDATORY\b/.test(block)) return true;
  return (
    fromDoc !== 'AGENTS.md' &&
    /(\*\*(?:Load|Follow|Re-read|Self-check|Always)\b|\b(?:must|always)\s+(?:load|read)\b|\bapply the closing\b)/i.test(block)
  );
}

/** The `.md`, `.mdx` and `.json` files a block names, from the root or from beside the doc. */
function extractDocPaths(block, fromDoc, read) {
  const names = [/`([^`\s]+\.(?:md|mdx|json))`/g, /\[[^\]]+\]\(([^)\s#]+\.(?:md|mdx|json))\)/g].flatMap((re) => [...block.matchAll(re)].map((m) => m[1]));
  return names
    .filter((name) => !/[<*{]/.test(name))
    .map((name) => [name, path.posix.join(path.posix.dirname(fromDoc), name)].find((rel) => read(rel) !== null))
    .filter(Boolean);
}

/** The docs a coded build loads, each with its bytes. `read` gives a repo path's text, or null. */
export function measureBuildLoad({ repoRoot = REPO_ROOT, read = onDisk(repoRoot), entries = ENTRY_DOCS } = {}) {
  const docs = new Map();
  const missing = [];
  const queue = new Set(entries);
  for (const rel of queue) {
    const text = read(rel);
    if (text === null) {
      missing.push(rel);
      continue;
    }
    docs.set(rel, Buffer.byteLength(text));
    if (rel.startsWith('design-system/agent-views/')) continue;
    for (const block of blocksOf(text)) {
      if (isMandatoryBuildBlock(block, rel)) extractDocPaths(block, rel, read).forEach((doc) => queue.add(doc));
    }
  }
  return { docs, missing, total: [...docs.values()].reduce((sum, bytes) => sum + bytes, 0) };
}

function git(repoRoot, ...args) {
  try {
    return execFileSync('git', args, { cwd: repoRoot, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] });
  } catch {
    return null;
  }
}

/** Line endings are a checkout's own, so they are never growth. */
const normalize = (text) => text?.replace(/\r\n/g, '\n') ?? null;

const onDisk = (repoRoot) => (rel) => {
  const full = path.join(repoRoot, rel);
  return fs.statSync(full, { throwIfNoEntry: false })?.isFile() ? normalize(fs.readFileSync(full, 'utf8')) : null;
};

/** The commit growth is measured from, or why there is none. It fetches nothing. */
function compareBase(repoRoot, env) {
  const commit = (rev) => git(repoRoot, 'rev-parse', '--verify', '--quiet', `${rev}^{commit}`)?.trim() || null;
  const head = commit('HEAD');
  if (!head) return { reason: 'this folder has no git history to compare with' };

  // GitHub checks out a merge of the pull request into its base: the first parent is the base.
  const pullRequest = env.GITHUB_EVENT_NAME === 'pull_request';
  if (pullRequest && commit('HEAD^2')) return { sha: commit('HEAD^1'), where: `on ${env.GITHUB_BASE_REF || 'main'}` };

  const mainRef = ['origin/main', 'main'].find(commit);
  const left = mainRef && git(repoRoot, 'merge-base', mainRef, 'HEAD')?.trim();
  const branch = env.GITHUB_REF_NAME ?? git(repoRoot, 'branch', '--show-current')?.trim();
  if (branch === 'main' && (!left || left === head)) {
    if (git(repoRoot, 'status', '--porcelain', '--untracked-files=no')) return { sha: head, where: 'in the last commit' };
    const before = commit('HEAD^1');
    return before ? { sha: before, where: 'in the commit before this one' } : { reason: 'this checkout holds only the newest commit of main' };
  }
  if (left) return { sha: left, where: 'on main' };
  if (mainRef) return { reason: 'git cannot find where this branch left main in the history this checkout holds' };
  return { reason: pullRequest ? 'this checkout holds the pull request without the branch it goes into' : 'this checkout has no main branch to compare with' };
}

const n = (x) => x.toLocaleString('en-US');

/** The report: its headline, whether that is worth a warning, and a line per file. */
function measure({ repoRoot = REPO_ROOT, env = process.env } = {}) {
  const now = measureBuildLoad({ repoRoot });
  const size = `he docs a coded build loads total ${n(now.total)} bytes`;
  const { sha, where, reason } = compareBase(repoRoot, env);
  if (!sha) return { ...now, warn: true, headline: `Growth was not checked: ${reason}. T${size}.`, grew: [], lost: [] };

  const renames = git(repoRoot, 'diff', '-z', '--name-status', '--find-renames', '--diff-filter=R', sha)?.split('\0') ?? [];
  const oldName = new Map();
  for (let i = 0; i + 2 < renames.length; i += 3) oldName.set(renames[i + 2], renames[i + 1]);
  const nameThen = (file) => oldName.get(file) ?? file;
  const was = measureBuildLoad({ read: (rel) => normalize(git(repoRoot, 'show', `${sha}:${rel}`)), entries: ENTRY_DOCS.map(nameThen) });

  const grew = [...now.docs]
    .map(([file, bytes]) => ({ file, from: nameThen(file), bytes, before: was.docs.get(nameThen(file)) }))
    .map((doc) => ({ ...doc, by: doc.bytes - (doc.before ?? 0) }))
    .filter(({ by }) => by > 0)
    .sort((a, b) => b.by - a.by);
  const lost = [...was.docs.keys()].filter((file) => !now.docs.has(file) && onDisk(repoRoot)(file) !== null);

  const by = now.total - was.total;
  const large = by >= LARGE_JUMP;
  const base = `${where} (${sha.slice(0, 9)}, ${git(repoRoot, 'show', '-s', '--format=%cs', sha)?.trim()})`;
  const change = by ? `${by > 0 ? 'up' : 'down'} ${n(Math.abs(by))} from ${n(was.total)} ${base}` : `the same as ${base}`;
  const lead = by <= 0 ? 'T' : large ? 'Large jump: t' : 'Slight growth: t';
  const tail = by <= 0 ? '' : large ? ' This passes; check that every coded build needs what was added.' : ' This passes.';
  return { ...now, large, warn: by > 0 || lost.length > 0, headline: `${lead}${size}, ${change}.${tail}`, grew, lost };
}

/** @returns {import('./lib/findings.mjs').Finding[]} */
export function run({ repoRoot = REPO_ROOT, env = process.env } = {}) {
  const { missing, warn, large, headline, grew, lost } = measure({ repoRoot, env });
  const findings = missing.map((file) => ({ file, message: 'build-path doc is missing on disk' }));
  if (!warn) return findings;
  const report = [
    { message: headline },
    ...grew.map(({ file, from, before, bytes, by }) => ({
      message: `+${n(by)} bytes  ${file} (${before === undefined ? 'new on this route' : `${n(before)} → ${n(bytes)}`}${from === file ? '' : `, was ${from}`})`,
    })),
    ...lost.map((file) => ({ file, message: 'is still there, but no longer counted: no doc on this route mandates it now. If a build still loads it, restore the wording.' })),
  ];
  // A warning inside a green log goes unread, so in GitHub Actions it also goes on the run's page.
  if (env.GITHUB_ACTIONS === 'true') {
    const biggest = grew.length ? ` Biggest: ${grew[0].file}, +${n(grew[0].by)} bytes.` : '';
    const gone = lost.length ? ` No longer counted: ${lost.join(', ')}.` : '';
    console.log(`::${large ? 'warning' : 'notice'} title=Docs a coded build loads::${headline}${biggest}${gone}`);
    const page = report.map(({ file, message }) => `- ${file ? `${file} ` : ''}${message}\n`).join('');
    if (env.GITHUB_STEP_SUMMARY) fs.appendFileSync(env.GITHUB_STEP_SUMMARY, page);
  }
  return [...findings, ...report.map((finding) => ({ ...finding, severity: 'warning' }))];
}

export const summary = (options) => measure(options).headline.replace(/^T/, 't');

main(import.meta.url, 'check:build-load', { run, summary, remedy: REMEDY });
