/**
 * Tests for `check:build-load`: which docs it counts, what it compares them
 * with, and what it says. Each case plants its change in a small git repo, so an
 * edit to a real doc moves none of them.
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { LARGE_JUMP, measureBuildLoad, run, summary } from './check-build-load.mjs';
import { exitCodeFor, renderFindings } from './lib/findings.mjs';

const lines = (...l) => `${l.join('\n')}\n`;
/** Prose of exactly `n` bytes that points nowhere. */
const prose = (n) => `${'word '.repeat(Math.ceil(n / 5)).slice(0, n - 1)}\n`;

const AGENTS = 'AGENTS.md';
const OVERVIEW = 'design-system/guidelines/overview.md';
const CODED = 'skills/uno-prototype/references/deliverables/coded-build.md';
const INDEX = 'design-system/agent-views/components/index.md';
const EXTRA = 'docs/extra.md';

const FILES = {
  [AGENTS]: lines('# Constitution', '| Trigger | Load |', '| Figma link | `docs/figma.json` (MANDATORY) |'),
  [OVERVIEW]: lines('# Building', '', '## Before you finish', 'A screen starts from a container.', '', `Load \`${EXTRA}\` (MANDATORY).`),
  [CODED]: lines(
    '# Coded build',
    '- **Yes** → Figma: load `docs/figma.json` (MANDATORY).',
    '1. **Re-read for fit**: apply the closing re-read of',
    `   \`${INDEX}\`.`,
  ),
  [INDEX]: lines('# Components', '', `Always read \`docs/cited.md\`.`),
  [EXTRA]: prose(500),
  'docs/cited.md': prose(400),
  'docs/figma.json': '{}\n',
};

const git = (root, ...args) =>
  execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args], { cwd: root, encoding: 'utf8', stdio: 'pipe' }).trim();
const write = (root, files) => {
  for (const [rel, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    fs.writeFileSync(path.join(root, rel), text);
  }
};
const append = (root, rel, text) => fs.appendFileSync(path.join(root, rel), text);
const commit = (root) => {
  git(root, 'add', '-A');
  git(root, 'commit', '-qm', 'change');
};

const roots = [];
test.after(() => roots.forEach((root) => fs.rmSync(root, { recursive: true, force: true })));
const tempDir = () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'build-load-'));
  roots.push(root);
  return root;
};

/** A repo with one commit on `main`, checked out on a branch from it. */
function repo() {
  const root = tempDir();
  git(root, 'init', '-qb', 'main');
  write(root, FILES);
  commit(root);
  git(root, 'switch', '-qc', 'work');
  return root;
}

/** The check as the harness prints it, asserted to pass or fail. */
function printed(root, { env = {}, code = 0 } = {}) {
  const findings = run({ repoRoot: root, env });
  const text = renderFindings('check:build-load', findings);
  assert.equal(exitCodeFor(findings), code, text);
  return text;
}

const TOTAL = [AGENTS, OVERVIEW, CODED, INDEX, EXTRA].reduce((sum, rel) => sum + Buffer.byteLength(FILES[rel]), 0);
const n = (x) => x.toLocaleString('en-US');

test('it counts the three entry docs and what they mandate, not Figma reads or what a generated list cites', () => {
  const { docs, total, missing } = measureBuildLoad({ repoRoot: repo() });
  assert.deepEqual([...docs.keys()], [AGENTS, OVERVIEW, CODED, EXTRA, INDEX]);
  assert.equal(total, TOTAL);
  assert.deepEqual(missing, []);
});

test('a missing entry doc still fails; a missing doc that one names does not', () => {
  const root = repo();
  fs.rmSync(path.join(root, EXTRA));
  assert.deepEqual(run({ repoRoot: root, env: {} }), []);
  fs.rmSync(path.join(root, CODED));
  assert.match(printed(root, { code: 1 }), /coded-build\.md {2}build-path doc is missing on disk/);
});

test('nothing grew: no findings, and the green line has the total and the base with its date', () => {
  const root = repo();
  append(root, 'docs/cited.md', prose(9000)); // not on the route
  write(root, { [EXTRA]: FILES[EXTRA].replace(/\n/g, '\r\n') }); // a checkout's line endings
  assert.deepEqual(run({ repoRoot: root, env: {} }), []);
  assert.match(
    summary({ repoRoot: root, env: {} }),
    new RegExp(`the docs a coded build loads total ${n(TOTAL)} bytes, the same as on main \\([0-9a-f]{9}, \\d{4}-\\d\\d-\\d\\d\\)`),
  );
});

test('a few bytes pass with a short note: the total now, the total before, and the file', () => {
  const root = repo();
  append(root, EXTRA, 'few bytes\n');
  const text = printed(root);
  assert.match(text, new RegExp(`Slight growth: the docs a coded build loads total ${n(TOTAL + 10)} bytes, up 10 from ${n(TOTAL)} on main`));
  assert.match(text, /\+10 bytes {2}docs\/extra\.md \(500 → 510\)/);
});

test('the mark is on the route, not on one file, and a large jump lists the biggest file first and passes', () => {
  const root = repo();
  append(root, AGENTS, prose(500));
  append(root, EXTRA, prose(LARGE_JUMP - 501));
  assert.match(printed(root), /Slight growth/);
  append(root, EXTRA, 'x');
  const text = printed(root);
  assert.match(text, /Large jump: .* up 2,000 from .* This passes/);
  assert.ok(text.indexOf('extra.md (') < text.indexOf('AGENTS.md ('), text);
});

test('a doc that joins the route counts in full, committed or not', () => {
  const root = repo();
  write(root, { 'docs/new.md': prose(300) });
  append(root, OVERVIEW, '\nAlways read `docs/new.md`.\n');
  const text = printed(root);
  assert.match(text, /\+300 bytes {2}docs\/new\.md \(new on this route\)/);
  commit(root);
  assert.equal(printed(root), text);
});

test('a deleted doc makes the route shorter and pays for growth elsewhere', () => {
  const root = repo();
  fs.rmSync(path.join(root, EXTRA));
  append(root, AGENTS, prose(100));
  assert.deepEqual(run({ repoRoot: root, env: {} }), []);
  assert.match(summary({ repoRoot: root, env: {} }), /down 400 from/);
});

test('a renamed doc counts only what it gained', () => {
  const root = repo();
  git(root, 'mv', EXTRA, 'docs/moved.md');
  write(root, { [OVERVIEW]: FILES[OVERVIEW].replace(EXTRA, 'docs/moved.md') });
  append(root, 'docs/moved.md', 'ten bytes\n');
  assert.match(printed(root), /\+10 bytes {2}docs\/moved\.md \(500 → 510, was docs\/extra\.md\)/);
});

test('a reworded heading loses no doc; a reworded mandate names the doc it lost, though the total fell', () => {
  const root = repo();
  write(root, { [OVERVIEW]: FILES[OVERVIEW].replace('Before you finish', 'At the very end') });
  assert.deepEqual([...measureBuildLoad({ repoRoot: root }).docs.keys()], [AGENTS, OVERVIEW, CODED, EXTRA, INDEX]);

  write(root, { [OVERVIEW]: FILES[OVERVIEW].replace(' (MANDATORY)', ' first') });
  append(root, AGENTS, 'more\n');
  const text = printed(root);
  assert.match(text, /down \d+ from/);
  assert.match(text, /docs\/extra\.md {2}is still there, but no longer counted/);
  assert.match(text, /\+5 bytes {2}AGENTS\.md/);
});

// ── What it is compared with ─────────────────────────────────────────────────

test('on main it compares with the commit before, and with the last commit while there are edits', () => {
  const root = repo();
  git(root, 'switch', '-q', 'main');
  append(root, EXTRA, 'few bytes\n');
  assert.match(printed(root), /in the last commit \(/);
  commit(root);
  assert.match(printed(root), /in the commit before this one \(/);
});

/** The merge commit GitHub builds for a pull request, fetched the way its checkout does. */
function pullRequestCheckout(depth) {
  const origin = repo();
  append(origin, EXTRA, 'few bytes\n');
  commit(origin);
  git(origin, 'switch', '-q', 'main');
  append(origin, AGENTS, prose(5000)); // main's own growth, not this pull request's
  commit(origin);
  git(origin, 'merge', '-q', '--no-ff', '-m', 'merge', 'work');
  const root = tempDir();
  git(root, 'init', '-q');
  git(root, 'fetch', '-q', `--depth=${depth}`, `file://${origin}`, 'main');
  git(root, 'checkout', '-q', '--detach', 'FETCH_HEAD');
  return { root, origin };
}
const PULL_REQUEST = { GITHUB_EVENT_NAME: 'pull_request', GITHUB_BASE_REF: 'main' };

test('a pull request in a two-commit checkout is compared with its base branch, and a branch with where it left main', () => {
  const { root, origin } = pullRequestCheckout(2);
  git(origin, 'switch', '-q', 'work');
  git(origin, 'branch', '-qf', 'main', 'main^1'); // before the merge
  for (const text of [printed(root, { env: PULL_REQUEST }), printed(origin)]) {
    assert.match(text, /up 10 from [\d,]+ on main/);
    assert.doesNotMatch(text, /AGENTS\.md/);
  }
});

test('with no base it says growth was not checked, why, and the total', () => {
  const shallow = pullRequestCheckout(1).root;
  const cutOff = pullRequestCheckout(1).root;
  git(cutOff, 'branch', 'main');
  git(cutOff, 'switch', '-q', '--orphan', 'work');
  write(cutOff, FILES);
  commit(cutOff);
  const noMain = repo();
  git(noMain, 'branch', '-qD', 'main');
  const noGit = tempDir();
  write(noGit, FILES);
  for (const [root, env, why] of [
    [shallow, PULL_REQUEST, /without the branch it goes into/],
    [shallow, { GITHUB_REF_NAME: 'main' }, /only the newest commit of main/],
    [cutOff, {}, /cannot find where this branch left main/],
    [noMain, {}, /has no main branch/],
    [noGit, {}, /no git history/],
  ]) {
    const text = printed(root, { env });
    assert.match(text, /Growth was not checked: /);
    assert.match(text, why);
    assert.match(text, /The docs a coded build loads total [\d,]+ bytes/);
  }
});

// ── Where it is seen ─────────────────────────────────────────────────────────

test('in GitHub Actions the note names the biggest file, and the job summary has the whole report', (t) => {
  const root = repo();
  const page = path.join(tempDir(), 'summary.md');
  const log = [];
  t.mock.method(console, 'log', (line) => log.push(line));
  const env = { GITHUB_ACTIONS: 'true', GITHUB_STEP_SUMMARY: page };
  run({ repoRoot: root, env });
  assert.deepEqual(log, []);
  append(root, AGENTS, 'more\n');
  append(root, EXTRA, 'few bytes\n');
  run({ repoRoot: root, env });
  append(root, EXTRA, prose(LARGE_JUMP));
  run({ repoRoot: root, env });
  t.mock.restoreAll();
  assert.match(log[0], /^::notice .*Slight growth: .*Biggest: docs\/extra\.md, \+10 bytes\./);
  assert.match(log[1], /^::warning .*Large jump: .*Biggest: docs\/extra\.md, \+2,010 bytes\./);
  assert.match(fs.readFileSync(page, 'utf8'), /Slight growth[^]*\+10 bytes[^]*\+5 bytes[^]*Large jump/);
});
