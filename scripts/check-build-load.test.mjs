/**
 * Tests for `check:build-load`: which docs are on a task's route, what they are
 * compared with, and what the report says. Every case plants its change in a
 * small git repo of its own, so an edit to a real doc moves none of them.
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { LARGE_JUMP, compareBase, routesIn, run, summary, worktree } from './check-build-load.mjs';
import { exitCodeFor, renderFindings } from './lib/findings.mjs';

const lines = (...l) => `${l.join('\n')}\n`;
/** Prose of exactly `n` bytes that points nowhere. */
const prose = (n) => `${'word '.repeat(Math.ceil(n / 5)).slice(0, n - 1)}\n`;

const OVERVIEW = 'design-system/guidelines/overview.md';
const FLOWS = 'design-system/agent-views/flows/index.md'; // a generated list
const PROTOTYPE = 'skills/uno-prototype/SKILL.md';
const CODED = 'skills/uno-prototype/references/coded-build.md';
const WRITING = 'docs/conventions/writing.md';

const FILES = {
  'AGENTS.md': lines(
    '# Constitution', '',
    '| Skill | Use when |', '|---|---|',
    '| `skills/uno-prototype` | PRD to prototype |', '',
    'A rule that cites `docs/cited.md` in passing.', '',
    '| Trigger | Load |', '|---|---|',
    `| Building a screen (any) | \`${OVERVIEW}\` |`,
    '| Long-form writing | `docs/conventions/writing.md`, then `tone.md` |',
    '| Writing to a tool | `docs/connectors/<tool>/overview.md` |',
  ),
  [OVERVIEW]: lines(
    '# Building', '',
    '| Stage | Settles | Source |', '|---|---|---|',
    '| 1 | the shell | [`flows/index.md`](../agent-views/flows/index.md) · `components/index.md` |', '',
    '| Task | Read |', '|---|---|',
    '| One narrow question | `docs/cited.md` |',
  ),
  [FLOWS]: lines('# Flows', '| Name | Source |', '|---|---|', '| Home | `docs/cited.md` |'),
  'design-system/agent-views/components/index.md': lines('# Components', '- Button'),
  [PROTOTYPE]: lines('# Prototype', '', '| When | Load |', '|---|---|', '| coded | `references/coded-build.md` |', '', '## Tier-2 loads', '- `docs/tier-2.md`: a card'),
  [CODED]: lines(
    '# Coded build', '',
    `c. **Follow the staged build** (\`${OVERVIEW}\`).`, '',
    '- Figma: load `docs/cited.md` (MANDATORY).',
  ),
  [WRITING]: prose(2000),
  'docs/conventions/tone.md': prose(500),
  'docs/tier-2.md': prose(200),
  'docs/cited.md': prose(400),
};

const git = (root, ...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: 'pipe' }).trim();
const write = (root, files) => {
  for (const [rel, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    fs.writeFileSync(path.join(root, rel), text);
  }
};
const commit = (root, message) => {
  git(root, 'add', '-A');
  git(root, '-c', 'user.name=t', '-c', 'user.email=t@example.com', 'commit', '-qm', message, '--allow-empty');
};

const roots = [];
test.after(() => roots.forEach((root) => fs.rmSync(root, { recursive: true, force: true })));
const tempDir = () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'build-load-'));
  roots.push(root);
  return root;
};

/** A repo with one commit on `main`, checked out on a branch from it. */
function repo(files = FILES) {
  const root = tempDir();
  git(root, 'init', '-qb', 'main');
  write(root, files);
  commit(root, 'start');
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

const append = (root, rel, text) => fs.appendFileSync(path.join(root, rel), text);

// ── The route ────────────────────────────────────────────────────────────────

test('a route is AGENTS.md, the docs its row names, and what their own load tables and mandates name', () => {
  const { routes, missing, unmeasured } = routesIn(worktree(repo()));
  assert.deepEqual(missing, []);
  assert.deepEqual(unmeasured, ['Writing to a tool']);
  assert.deepEqual(Object.fromEntries(routes.map((r) => [r.task, r.docs])), {
    'uno-prototype': ['AGENTS.md', PROTOTYPE, CODED, 'docs/tier-2.md', OVERVIEW, FLOWS, 'design-system/agent-views/components/index.md'],
    'Building a screen': ['AGENTS.md', OVERVIEW, FLOWS, 'design-system/agent-views/components/index.md'],
    'Long-form writing': ['AGENTS.md', WRITING, 'docs/conventions/tone.md'],
  });
});

test('a generated list is counted and its own tables are not followed', () => {
  const { routes } = routesIn(worktree(repo()));
  assert.ok(routes.every((r) => !r.docs.includes('docs/cited.md')));
});

test('a doc a route names that is not there still fails, and so does an AGENTS.md with no routes', () => {
  const root = repo();
  fs.rmSync(path.join(root, CODED));
  assert.match(printed(root, { code: 1 }), /uno-prototype\/SKILL\.md {2}sends an agent to `references\/coded-build\.md`, which is not there/);

  write(root, { 'AGENTS.md': '# Constitution\n' });
  assert.match(printed(root, { code: 1 }), /AGENTS\.md {2}names no task/);
  fs.rmSync(path.join(root, 'AGENTS.md'));
  assert.match(printed(root, { code: 1 }), /AGENTS\.md {2}is not there/);
});

// ── Growth ───────────────────────────────────────────────────────────────────

test('nothing grew: no findings, and the green line says what it was compared with', () => {
  const root = repo();
  append(root, 'docs/cited.md', prose(9000)); // on no route
  assert.deepEqual(run({ repoRoot: root, env: {} }), []);
  assert.match(summary({ repoRoot: root, env: {} }), /no task reads more than on main \([0-9a-f]{9}\)/);
});

test('a few bytes warn, pass and name the file', () => {
  const root = repo();
  append(root, WRITING, 'few bytes\n');
  const text = printed(root);
  assert.match(text, /^✓/);
  assert.match(text, /Slightly more to read than on main \([0-9a-f]{9}\): up to 10 more bytes for one task\. This passes\./);
  assert.match(text, /\+10 bytes {2}docs\/conventions\/writing\.md \(2,000 → 2,010\), read for: Long-form writing/);
  assert.doesNotMatch(text, /Large jump/);
});

test('a large jump warns in its own words, names the task, and passes', () => {
  const root = repo();
  append(root, WRITING, prose(LARGE_JUMP));
  append(root, 'docs/conventions/tone.md', prose(20));
  const text = printed(root);
  assert.match(text, /Large jump: an agent reads up to 2,020 more bytes for one task than on main/);
  assert.match(text, /The most: Long-form writing, [\d,]+ → [\d,]+ \(\+\d+\.\d%\)/);
  assert.ok(text.indexOf('writing.md (') < text.indexOf('tone.md ('), 'the biggest file is first');
});

test('one byte under the mark is slight, and the mark itself is large', () => {
  const root = repo();
  append(root, WRITING, prose(LARGE_JUMP - 1));
  assert.doesNotMatch(printed(root), /Large jump/);
  append(root, WRITING, 'x');
  assert.match(printed(root), /Large jump/);
});

test('growth across several files adds up to one large jump', () => {
  const root = repo();
  append(root, WRITING, prose(LARGE_JUMP / 2));
  append(root, 'docs/conventions/tone.md', prose(LARGE_JUMP / 2));
  assert.match(printed(root), /Large jump/);
});

test('a file on every route is one line', () => {
  const root = repo();
  append(root, 'AGENTS.md', 'More.\n');
  const text = printed(root);
  assert.equal(text.match(/bytes {2}AGENTS\.md/g).length, 1);
  assert.match(text, /read for: every task/);
});

test('a new file on the route is named as new, committed or not', () => {
  const root = repo();
  write(root, { 'docs/extra.md': prose(300) });
  append(root, OVERVIEW, '\nAlways read `docs/extra.md`.\n');
  const uncommitted = printed(root);
  assert.match(uncommitted, /\+300 bytes {2}docs\/extra\.md \(new on this route\), read for: uno-prototype; Building a screen/);
  commit(root, 'grow');
  assert.equal(printed(root), uncommitted);
});

test('a file that was already in the repo and joins a route counts in full', () => {
  const root = repo();
  append(root, OVERVIEW, '\nAlways read `docs/cited.md`.\n');
  assert.match(printed(root), /\+400 bytes {2}docs\/cited\.md \(new on this route\)/);
});

test('a deleted file makes the route shorter, and pays for growth elsewhere on it', () => {
  const root = repo();
  fs.rmSync(path.join(root, 'docs/conventions/tone.md'));
  const agents = FILES['AGENTS.md'].replace(', then `tone.md`', '');
  write(root, { 'AGENTS.md': agents });
  append(root, WRITING, prose(100));
  assert.deepEqual(run({ repoRoot: root, env: {} }), []);
});

test('a renamed file is not a new one: only what it gained is growth', () => {
  for (const how of ['staged', 'committed', 'not staged']) {
    const root = repo();
    fs.renameSync(path.join(root, WRITING), path.join(root, 'docs/conventions/prose.md'));
    write(root, { 'AGENTS.md': FILES['AGENTS.md'].replace('writing.md', 'prose.md') });
    if (how === 'staged') git(root, 'add', '-A');
    if (how === 'committed') commit(root, 'move');
    assert.deepEqual(run({ repoRoot: root, env: {} }), [], how);

    if (how === 'not staged') continue; // git pairs an edited move only once the new file is added
    append(root, 'docs/conventions/prose.md', 'ten bytes\n');
    assert.match(printed(root), /\+10 bytes {2}docs\/conventions\/prose\.md \(2,000 → 2,010, was docs\/conventions\/writing\.md\)/, how);
  }
});

test('a reworded task is the same route, and a new task is said without counting as growth', () => {
  const root = repo();
  write(root, { 'AGENTS.md': FILES['AGENTS.md'].replace('Long-form writing', 'Prose of length') });
  assert.deepEqual(run({ repoRoot: root, env: {} }), []);

  write(root, { 'docs/new-task.md': prose(9000) });
  append(root, 'AGENTS.md', '| A new task | `docs/new-task.md` |\n');
  const text = printed(root);
  assert.match(text, /New task: A new task, [\d,]+ bytes to read/);
  assert.doesNotMatch(text, /Large jump/);
});

test('Windows line endings are not growth', () => {
  const root = repo();
  write(root, { [OVERVIEW]: FILES[OVERVIEW].replace(/\n/g, '\r\n') });
  assert.deepEqual(run({ repoRoot: root, env: {} }), []);
});

// ── What it is compared with ─────────────────────────────────────────────────

test('on main it compares with the commit before, and with the last commit while there are edits', () => {
  const root = repo();
  git(root, 'switch', '-q', 'main');
  append(root, WRITING, 'few bytes\n');
  assert.match(printed(root), /than in the last commit/);
  commit(root, 'grow');
  assert.match(printed(root), /than in the commit before this one/);
});

test('a branch is compared with where it left main, not with what main did since', () => {
  const root = repo();
  append(root, WRITING, 'few bytes\n');
  commit(root, 'grow');
  git(root, 'switch', '-q', 'main');
  fs.writeFileSync(path.join(root, WRITING), prose(100));
  commit(root, 'main cuts it');
  git(root, 'switch', '-q', 'work');
  assert.match(printed(root), /\(2,000 → 2,010\)/);
});

/** The merge commit GitHub builds for a pull request, cloned the way its checkout does. */
function pullRequestCheckout(depth) {
  const origin = repo();
  append(origin, WRITING, 'few bytes\n');
  commit(origin, 'grow');
  git(origin, 'switch', '-q', 'main');
  append(origin, 'docs/conventions/tone.md', prose(5000)); // main's own growth, not this pull request's
  commit(origin, 'main moves on');
  git(origin, '-c', 'user.name=t', '-c', 'user.email=t@example.com', 'merge', '-q', '--no-ff', '-m', 'merge', 'work');
  const root = tempDir();
  git(root, 'init', '-q');
  git(root, 'fetch', '-q', `--depth=${depth}`, `file://${origin}`, 'main');
  git(root, 'checkout', '-q', '--detach', 'FETCH_HEAD');
  return root;
}
const PULL_REQUEST = { GITHUB_ACTIONS: 'true', GITHUB_EVENT_NAME: 'pull_request', GITHUB_BASE_REF: 'main' };

test('a pull request in a two-commit checkout is compared with its base branch', () => {
  const text = printed(pullRequestCheckout(2), { env: PULL_REQUEST });
  assert.match(text, /than on main/);
  assert.match(text, /writing\.md/);
  assert.doesNotMatch(text, /tone\.md/);
});

test('with no base in reach it says so, warns, passes, and does not claim nothing grew', () => {
  const shallow = pullRequestCheckout(1);
  const orphan = repo();
  git(orphan, 'branch', '-qD', 'main');
  const noGit = tempDir();
  write(noGit, FILES);
  for (const [root, env] of [[shallow, PULL_REQUEST], [shallow, {}], [orphan, {}], [noGit, {}]]) {
    const text = printed(root, { env });
    assert.match(text, /Growth was not checked: /);
    assert.match(text, /The longest route today is /);
    assert.doesNotMatch(text, /no task reads more|Slightly|Large jump/);
    assert.ok(compareBase(root, env).reason);
  }
});

test('a checkout that holds only the newest commit of main has no base either', () => {
  const root = pullRequestCheckout(1);
  assert.match(printed(root, { env: { GITHUB_ACTIONS: 'true', GITHUB_REF_NAME: 'main' } }), /Growth was not checked/);
});

test('a two-commit checkout of main compares with the commit before; of another branch it has no base', () => {
  const root = pullRequestCheckout(2);
  assert.match(printed(root, { env: { GITHUB_ACTIONS: 'true', GITHUB_REF_NAME: 'main' } }), /than in the commit before this one/);
  assert.match(printed(root, { env: { GITHUB_ACTIONS: 'true', GITHUB_REF_NAME: 'work' } }), /Growth was not checked/);
});

// ── Where it is seen ─────────────────────────────────────────────────────────

/** What a run in GitHub Actions writes to the job summary and to the log. */
function inActions(root, t) {
  const file = path.join(tempDir(), 'summary.md');
  const log = [];
  t.mock.method(console, 'log', (line) => log.push(line));
  run({ repoRoot: root, env: { GITHUB_ACTIONS: 'true', GITHUB_STEP_SUMMARY: file } });
  t.mock.restoreAll();
  return { page: fs.readFileSync(file, 'utf8'), log: log.join('\n') };
}

test('the job summary carries the headline, one row per file, and every task with its size', (t) => {
  const root = repo();
  append(root, WRITING, 'few bytes\n');
  append(root, 'docs/conventions/tone.md', prose(40));
  const slight = inActions(root, t);
  assert.match(slight.page, /### What an agent reads/);
  assert.match(slight.page, /Slightly more to read/);
  assert.ok(slight.page.indexOf('| +40 | `docs/conventions/tone.md`') < slight.page.indexOf('| +10 | `docs/conventions/writing.md`'));
  assert.match(slight.page, /\| Building a screen \| [\d,]+ \| 0 \| 4 \|/);
  assert.match(slight.page, /Not measured, because the row names no single doc: Writing to a tool\./);
  assert.match(slight.log, /^::notice /);

  append(root, WRITING, prose(LARGE_JUMP));
  assert.match(inActions(root, t).log, /^::warning /);
});

test('the job summary says when nothing grew, and when nothing could be compared', (t) => {
  assert.match(inActions(repo(), t).page, /No task reads more than on main/);
  const orphan = repo();
  git(orphan, 'branch', '-qD', 'main');
  assert.match(inActions(orphan, t).page, /Growth was not checked/);
});

test('outside GitHub Actions nothing is written, and a summary file that cannot be written changes nothing', () => {
  const root = repo();
  append(root, WRITING, 'few bytes\n');
  const file = path.join(tempDir(), 'summary.md');
  printed(root, { env: { GITHUB_STEP_SUMMARY: file } });
  assert.equal(fs.existsSync(file), false);
  printed(root, { env: { GITHUB_ACTIONS: 'true', GITHUB_STEP_SUMMARY: path.join(root, 'no/such/dir/s.md') } });
});
