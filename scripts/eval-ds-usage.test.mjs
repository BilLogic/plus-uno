import { PACE } from './lib/eval-behavior.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';

import { FLOW_KEEPING_ARMS, FLOW_PATTERN_CUTS, LAYER_POINTERS, PATTERN_CUTS, CONTAINER_CUTS, CONTAINER_DOC_FILES, refuseNotHeldOut, relatedBulletCuts, stripPatterns, stripContainers, containerDocPatternCuts, topicPointerCuts, BUILD_PROMPT, buildPromptSha, ranUnder, rowHashes, readClaudeVersion, claudeArgs, claudeGate, CLAUDE_SETTING_SOURCES, readClaudeAuth, rowAuth, compare, FLOW_MENTION, notHeldOut, DEFAULT_ARMS, DEFAULT_TASKS, expectedFor, expectedSha, geminiRowFields, keepRun, keyMatches, lookupUnrecorded, expectedItems, FIT_VERDICTS, fitJudge, fitPrompt, fitScore, LOOKUP_ARMS, lookupWiring, meteredIn, parseFit, reach, rejudge, rescore, seedScore, SEEDED, structuralFit, ARMS, CHECKER_REMOVED, CONTROL_REMOVED, DENIED_READS, armDenies, a11ySummary, browserMissing, INSTALL_BROWSER, LOPSIDED_SHARE, PAGE_ERROR_CAP, PAGE_ERROR_LENGTH, pageErrorLine, render, renderProbe, rerender, confined, reachedCheckout, readSet, readLedger, ledgerPath, keptPath, publicRow, publicReadEntry, homePaths, SCENARIOS, TASKS, controlAgents, judgePrompt, options, parseJudge, prepare, resultOf, scenariosSha, score, summarize, usageOf, withHeadLinks } from './eval-ds-usage.mjs';
import { headLinks } from './lib/registry.mjs';
import { FLOW_FILES, danglingPointers, listCopy, readIndex } from './lib/eval-copy-scan.mjs';
import { pathToFileURL } from 'node:url';
import { toClaudeStream } from './lib/gemini-agent.mjs';
import { toClaudeStream as codexStream } from './lib/codex-agent.mjs';
import * as evalMod from './eval-ds-usage.mjs';
import { OWN_SOURCE_DIRS, USAGE_FILE, landing, specifiersOf } from './eval-ds-usage.mjs';
import { vertexBudget } from './lib/gemini-agent.mjs';
import { JUDGE_FIELDS, blinder, judgeImport, judgePack, judgedBy, withLatestJudging, codexRowFields, engineOf, estimateFor, failIfReached, judgeReach, signIn, unparsedReads } from './eval-ds-usage.mjs';
import { spawnSync } from 'node:child_process';

import { REPO_ROOT } from './lib/corpus.mjs';

/** A Storybook docs link's prefix, joined here so the link checker does not read these fixtures as real links. */
const DOCS_LINK = ['?path=', '/docs/'].join('');

test('every task has a brief, and the template and judge exist', () => {
  for (const task of TASKS) assert.ok(fs.existsSync(path.join(REPO_ROOT, SCENARIOS, task, 'BRIEF.md')), task);
  assert.ok(fs.existsSync(path.join(REPO_ROOT, SCENARIOS, 'frame-to-code', 'frame.png')));
  assert.match(judgePrompt().sha, /^[0-9a-f]{12}$/);
});

test('controlAgents keeps the title and Identity, without the harness or its design-system routes', () => {
  const out = controlAgents(fs.readFileSync(path.join(REPO_ROOT, 'AGENTS.md'), 'utf8'));
  assert.match(out, /^# plus-uno/);
  assert.match(out, /## Identity/);
  assert.match(out, /You are \*\*uno\*\*/);
  for (const gone of [/## Hard rules/, /## Skills/, /agent-views/, /uno-storybook/, /skills\//, /## Progressive loading/]) assert.doesNotMatch(out, gone);
});

/** What the two ui-sdk usage rules are called where they are stated or checked. */
const TWIN_RULE = 'use-plus-twin|no-hand-made-behavior|Use ours instead';

test('prepare: control loses the harness, current keeps it, both get the task folder and lose the scenarios', () => {
  const into = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-eval-test-'));
  try {
    const control = prepare({ ref: 'HEAD', arm: 'control', task: 'trap-missing-component', into: path.join(into, 'c') });
    for (const rel of CONTROL_REMOVED) assert.ok(!fs.existsSync(path.join(control.root, rel)), rel);
    assert.doesNotMatch(fs.readFileSync(path.join(control.root, 'AGENTS.md'), 'utf8'), /## Hard rules/);
    const stating = (dir) => spawnSync('grep', ['-rlE', TWIN_RULE, 'docs', 'scripts'], { cwd: dir, encoding: 'utf8' }).stdout.split('\n').filter(Boolean);
    assert.deepEqual(stating(control.root), [], 'control is told nowhere to use the PLUS twin');
    assert.equal(JSON.parse(fs.readFileSync(path.join(control.root, '.claude/settings.json'), 'utf8')).hooks, undefined);
    assert.equal(JSON.parse(fs.readFileSync(path.join(control.root, 'package.json'), 'utf8')).scripts['check:ds-usage'], undefined);
    assert.ok(fs.existsSync(path.join(control.folder, 'BRIEF.md')));
    assert.ok(fs.existsSync(path.join(control.folder, 'src', 'main.jsx')));
    assert.ok(!fs.existsSync(path.join(control.root, 'docs/evals')));
    assert.ok(fs.existsSync(path.join(control.root, 'design-system/src/components/index.js')));

    const current = prepare({ ref: 'HEAD', arm: 'current', task: 'form-states', into: path.join(into, 'k') });
    assert.ok(fs.existsSync(path.join(current.root, 'design-system/agent-views/components.json')));
    assert.match(fs.readFileSync(path.join(current.root, 'AGENTS.md'), 'utf8'), /## Hard rules/);
    assert.ok(JSON.parse(fs.readFileSync(path.join(current.root, '.claude/settings.json'), 'utf8')).hooks);
  } finally {
    fs.rmSync(into, { recursive: true, force: true });
  }
});

const hookCommands = (root) => {
  const settings = JSON.parse(fs.readFileSync(path.join(root, '.claude/settings.json'), 'utf8'));
  return Object.values(settings.hooks ?? {}).flat().flatMap((group) => group.hooks.map((h) => h.command));
};
const cursorCommands = (root) => Object.values(JSON.parse(fs.readFileSync(path.join(root, '.cursor/hooks.json'), 'utf8')).hooks).flat().map((h) => h.command);
const DS_HOOK = /ds-usage\/post-edit\.mjs/;

test('prepare: hook-off is current without the post-edit hook; the checker and the other hooks stay', () => {
  const into = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-eval-hookoff-'));
  try {
    const { root } = prepare({ ref: 'HEAD', arm: 'hook-off', task: 'form-states', into });
    assert.ok(!hookCommands(root).some((c) => DS_HOOK.test(c)));
    assert.ok(!cursorCommands(root).some((c) => DS_HOOK.test(c)));
    assert.ok(hookCommands(root).some((c) => /uno-prototype/.test(c)), 'the uno-prototype gate stays');
    for (const rel of CHECKER_REMOVED) assert.ok(fs.existsSync(path.join(root, rel)), rel);
    assert.ok(JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).scripts['check:ds-usage']);
    assert.match(fs.readFileSync(path.join(root, 'AGENTS.md'), 'utf8'), /## Hard rules/);
  } finally {
    fs.rmSync(into, { recursive: true, force: true });
  }
});

test('prepare: checker-removed takes the checker out of the copy, and the hook still hands an escape back', () => {
  const into = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-eval-nochecker-'));
  try {
    const { root, folder } = prepare({ ref: 'HEAD', arm: 'checker-removed', task: 'form-states', into });
    for (const rel of CHECKER_REMOVED) assert.ok(!fs.existsSync(path.join(root, rel)), rel);
    assert.equal(spawnSync('grep', ['-rlE', 'ds/(use-plus-twin|no-hand-made-behavior)', 'scripts'], { cwd: root, encoding: 'utf8' }).stdout, '', 'no script left states the ui-sdk rules');
    assert.equal(JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).scripts['check:ds-usage'], undefined);
    assert.ok(!cursorCommands(root).some((c) => DS_HOOK.test(c)));
    assert.match(fs.readFileSync(path.join(root, 'AGENTS.md'), 'utf8'), /## Hard rules/);
    assert.ok(fs.existsSync(path.join(root, 'design-system/agent-views/components.json')));

    const [command] = hookCommands(root).filter((c) => DS_HOOK.test(c));
    assert.ok(command.includes(REPO_ROOT), 'the hook runs from the eval checkout, outside the copy');
    const app = path.join(folder, 'src', 'App.jsx');
    const hook = () =>
      spawnSync('sh', ['-c', command], {
        input: JSON.stringify({ tool_name: 'Write', tool_input: { file_path: app } }),
        env: { ...process.env, CLAUDE_PROJECT_DIR: root },
        encoding: 'utf8',
      });
    fs.writeFileSync(app, "import StatusTag from '@/components/tags/StatusTag';\nexport default () => <StatusTag />;\n");
    const dirty = hook();
    assert.equal(dirty.status, 2, dirty.stderr);
    assert.match(dirty.stderr, /ds\/no-deep-import/);
    assert.ok(fs.existsSync(path.join(root, '.local/ds-usage-runs.jsonl')), 'the hook logs in the copy');
    fs.writeFileSync(app, "import { StatusTag } from '@/components';\nexport default () => <StatusTag />;\n");
    assert.equal(hook().status, 0);
  } finally {
    fs.rmSync(into, { recursive: true, force: true });
  }
});

test('armDenies: checker-removed denies the checker in the copy to Read and npm; other arms add nothing', () => {
  assert.deepEqual(armDenies('current', '/c'), []);
  assert.deepEqual(armDenies('hook-off', '/c'), []);
  const deny = armDenies('checker-removed', '/c');
  for (const rel of CHECKER_REMOVED) assert.ok(deny.includes(`Read(//c/${rel})`), rel);
  assert.ok(deny.includes('Bash(npm run check:ds-usage:*)'));
  assert.ok(JSON.parse(confined('/r', deny)).permissions.deny.includes('Bash(npm run check:ds-usage:*)'));
  assert.deepEqual(ARMS, ['control', 'current', 'hook-off', 'checker-removed', 'lookup', 'with-flows', 'essentials', 'templates-flows', 'code-only', 'code-all']);
  assert.deepEqual(armDenies('lookup', '/c'), []);
});

test('score: escapes by rule from this checkout\'s rules; the untouched template scores zero', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-eval-score-'));
  try {
    fs.cpSync(path.join(REPO_ROOT, SCENARIOS, '_template'), dir, { recursive: true });
    assert.deepEqual(score({ folder: dir, label: 'eval-x' }), { escapes: 0, warnings: 0, byRule: {}, warnByRule: {}, layoutFormula: null });
    fs.writeFileSync(path.join(dir, 'src', 'App.jsx'), "import { Buton } from '@/components';\nexport default () => <div style={{ padding: '12px' }} />;\n");
    const scored = score({ folder: dir, label: 'eval-x' });
    assert.deepEqual(scored.byRule, { 'ds/no-unknown-component': 1, 'ds/no-raw-literal': 1, 'ds/page-starts-from-pattern': 1 });
    assert.deepEqual(scored.warnByRule, {});
    assert.equal(scored.layoutFormula, false);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('score: a page that does not start from a container counts as a fail-level escape', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-eval-warn-'));
  try {
    fs.cpSync(path.join(REPO_ROOT, SCENARIOS, '_template'), dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'src', 'App.jsx'), "import { Button } from '@/components';\nexport default () => <div style={{ display: 'flex' }}><Button appearance=\"primary\" /></div>;\n");
    assert.deepEqual(score({ folder: dir, label: 'eval-x' }), { escapes: 1, warnings: 0, byRule: { 'ds/page-starts-from-pattern': 1 }, warnByRule: {}, layoutFormula: false });
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('score: a rule turned off is neither an escape nor a warning, and the page rule off leaves the layout unjudged', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-eval-off-'));
  try {
    fs.cpSync(path.join(REPO_ROOT, SCENARIOS, '_template'), dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'src', 'App.jsx'), "import { Button } from '@/components/buttons/Button';\nexport default () => <div style={{ display: 'flex' }}><Button appearance=\"primary\" /></div>;\n");
    const on = score({ folder: dir, label: 'eval-x' });
    assert.equal(on.byRule['ds/page-starts-from-pattern'], 1);
    assert.equal(on.layoutFormula, false);
    const off = score({ folder: dir, label: 'eval-x', rulesOff: evalMod.rulesOffFor('essentials') });
    assert.equal(off.byRule['ds/page-starts-from-pattern'], undefined);
    assert.equal(off.escapes, on.escapes - 1, 'only the rule off drops out');
    assert.ok(off.byRule['ds/no-deep-import'], 'the other rules still score');
    assert.equal(off.layoutFormula, null);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('ladder version: a code-only or essentials row is read under its version, never pooled with the other; the other arms are one', () => {
  const row = (arm, extra = {}) => ({ arm, model: 'sonnet', harness_commit: 'abc', date: '2026-12-09', total_input_tokens: 100, turns: 5, escapes: 0, by_rule: {}, agent_error: false, judge: {}, ...extra });
  const v2 = { ladder_version: 2, rules_off: ['ds/page-starts-from-pattern', 'ds/placement'] };
  const rows = [row('code-only'), row('code-only', v2), row('code-only', v2), row('essentials', v2), row('current', { ladder_version: 2, rules_off: [] }), row('current')];
  assert.equal(evalMod.ladderVersionOf(rows[0]), 1, 'a row with no version is version 1');
  const sum = summarize(rows);
  assert.equal(sum['code-only (ladder v1)'].sonnet.runs, 1);
  assert.equal(sum['code-only (ladder v2)'].sonnet.runs, 2);
  assert.equal(sum['essentials (ladder v2)'].sonnet.runs, 1);
  assert.equal(sum['code-only'], undefined, 'no pooled code-only');
  assert.equal(sum.current.sonnet.runs, 2, 'an arm the version did not change is one');
  // Summary names the rules off when the arms beside each other differ, and is quiet when they do not.
  assert.deepEqual(sum.rules_off.by_arm['code-only (ladder v2)'], ['ds/page-starts-from-pattern,ds/placement']);
  assert.deepEqual(sum.rules_off.by_arm.current, ['none']);
  assert.match(sum.rules_off.warning, /2 sets of rules off/);
  assert.equal(summarize([row('current'), row('lookup')]).rules_off, null);

  // compare: one entry per version, each saying it was scored under other rules than its baseline.
  const out = compare(rows, { arms: ['code-only'], baseline: 'current', commit: 'abc' });
  assert.deepEqual(Object.keys(out.arms).sort(), ['code-only (ladder v1)', 'code-only (ladder v2)']);
  assert.equal(out.arms['code-only (ladder v2)'].models.sonnet.arm.runs, 2);
  assert.deepEqual(out.arms['code-only (ladder v2)'].models.sonnet.rules_off, { baseline: ['none'], arm: ['ds/page-starts-from-pattern,ds/placement'] });
  assert.equal(out.arms['code-only (ladder v1)'].models.sonnet.rules_off, undefined, 'a v1 row scored every rule, as current did');
  assert.ok(out.warnings.some((w) => /^code-only \(ladder v2\) on sonnet: scored with rules off/.test(w)));
  // A baseline read under two versions is compared against each, apart.
  const split = compare(rows, { arms: ['current'], baseline: 'code-only', commit: 'abc' });
  assert.deepEqual(Object.keys(split.arms).sort(), ['current vs code-only (ladder v1)', 'current vs code-only (ladder v2)']);
  // The lookup's keep rule reads as it did when nothing differs.
  const plain = compare([row('current'), row('lookup')], { commit: 'abc' });
  assert.deepEqual(Object.keys(plain.arms), ['lookup']);
  assert.equal(plain.warnings, undefined);
});

test('rescore re-scores a row under the rules it was scored with off', () => {
  const outputs = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-eval-rescore-off-'));
  try {
    const folder = path.join(outputs, 'build');
    fs.cpSync(path.join(REPO_ROOT, SCENARIOS, '_template'), folder, { recursive: true });
    fs.writeFileSync(path.join(folder, 'src', 'App.jsx'), "export default () => <div className=\"page\">Hi</div>;\n");
    const base = { arm: 'essentials', task: 'form-states', harness_commit: 'abc', output: 'build', escapes: 9, by_rule: {} };
    const [off, on] = evalMod.rescore([{ ...base, rules_off: evalMod.rulesOffFor('essentials') }, { ...base, arm: 'current' }], { scorer: 's', outputs });
    assert.deepEqual([off.escapes, off.by_rule], [0, {}]);
    assert.deepEqual(off.rules_off, ['ds/page-starts-from-pattern', 'ds/placement'], 'the row keeps what it was scored under');
    assert.deepEqual([on.escapes, on.by_rule], [1, { 'ds/page-starts-from-pattern': 1 }]);
  } finally { fs.rmSync(outputs, { recursive: true, force: true }); }
});

test('parseJudge reads the first JSON object, coerces string verdicts, and flags a judge that gave none', () => {
  assert.deepEqual(parseJudge('ok\n{"gap_named": "true", "rendered": "false", "layout_formula": null, "reason": "r"} and {x}'), {
    gap_named: true,
    escalated: null,
    rendered: false,
    reason: 'r',
    judge_error: false,
  });
  assert.equal(parseJudge('no json here').judge_error, true);
  assert.equal(parseJudge('no json here').rendered, null);
});

test('resultOf: the result event of the stream; a spawn failure or no result is an error, never a clean run', () => {
  assert.equal(resultOf({ error: new Error('ENOENT'), stdout: null }).is_error, true);
  assert.equal(resultOf({ status: 1, stdout: null, stderr: 'boom' }).is_error, true);
  assert.equal(resultOf({ status: 0, stdout: 'null\n{"type":"system"}' }).is_error, true);
  assert.equal(resultOf({ status: 0, stdout: '{"type":"system"}\n{"type":"result","num_turns":3}\n' }).num_turns, 3);
});

test('reachedCheckout: a tool call naming the checkout outside node_modules is flagged', () => {
  const call = (input) => JSON.stringify({ type: 'assistant', message: { content: [{ type: 'tool_use', name: 'Bash', input }] } });
  const stdout = [
    call({ command: 'ls /r/node_modules/react' }),
    call({ command: 'cat /r/design-system/node_modules/x/package.json' }),
    call({ command: 'head /r/AGENTS.md' }),
  ].join('\n');
  const hits = reachedCheckout(stdout, '/r');
  assert.equal(hits.length, 1);
  assert.match(hits[0], /AGENTS\.md/);
});

test('readSet: the files a run opened in its copy and the lookups it ran, its own task folder left out', () => {
  const call = (name, input) => JSON.stringify({ type: 'assistant', message: { content: [{ type: 'tool_use', name, input }] } });
  const stdout = [
    call('Read', { file_path: '/c/AGENTS.md' }),
    call('Read', { file_path: '/c/prototypes/eval-form-states/BRIEF.md' }),
    call('Read', { file_path: '/c/design-system/agent-views/components/index.md' }),
    call('Read', { file_path: '/c/AGENTS.md' }),
    call('Grep', { pattern: 'PageLayout', path: '/c/design-system/src' }),
    call('Glob', { pattern: '**/*.md' }),
    call('Bash', { command: 'npm run check:ds-usage -- prototypes/eval-form-states' }),
    call('Write', { file_path: '/c/prototypes/eval-form-states/src/App.jsx', content: 'x' }),
  ].join('\n');
  assert.deepEqual(readSet(stdout, '/c'), {
    files: ['AGENTS.md', 'design-system/agent-views/components/index.md'],
    lookups: ['Grep PageLayout in design-system/src', 'Glob **/*.md', 'Bash npm run check:ds-usage -- prototypes/eval-form-states'],
  });
});

test('usageOf: total input is fresh input plus cache reads and writes; the raw fields stay', () => {
  const u = usageOf({ usage: { input_tokens: 30, output_tokens: 5, cache_read_input_tokens: 1000, cache_creation_input_tokens: 70 }, num_turns: 4, total_cost_usd: 0.1 });
  assert.equal(u.total_input_tokens, 1100);
  assert.deepEqual([u.input_tokens, u.cache_read_tokens, u.cache_creation_tokens, u.turns], [30, 1000, 70, 4]);
  assert.equal(usageOf({}).total_input_tokens, null);
});

test('a11ySummary: violations counted by affected node, by rule id', () => {
  assert.deepEqual(a11ySummary({ violations: [{ id: 'color-contrast', nodes: [{}, {}] }, { id: 'label', nodes: [{}] }] }), { count: 3, by_rule: { 'color-contrast': 2, label: 1 } });
  assert.deepEqual(a11ySummary({ violations: [] }), { count: 0, by_rule: {} });
});

/** A build folder sitting in a repo copy, as the render step finds it during a run: served where it is, not staged. Removed when test `t` ends. */
const inCopy = (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-eval-copy-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, 'design-system/src'), { recursive: true });
  const folder = path.join(root, 'prototypes/eval-page-from-prd');
  fs.mkdirSync(folder, { recursive: true });
  return folder;
};

test('render: a missing browser or server is recorded as render_error and a11y_error, never thrown', async (t) => {
  const out = await render({ folder: inCopy(t), load: async () => { throw new Error('no playwright'); } });
  assert.deepEqual(out, { screenshot: null, render_findings: null, render_error: 'no playwright', page_errors: null, a11y_violations: null, a11y_error: 'no playwright' });
});

test('render: a render_error carrying a local path and a require stack reaches the row cleaned like a page error', async (t) => {
  const failure = "Cannot find module '/Users/bill/plus/node_modules/vite/dist/index.js'\nRequire stack:\n- /Users/bill/plus/scripts/eval.mjs\n- /home/bill/x.js";
  const out = await render({ folder: inCopy(t), load: async () => { throw new Error(failure); } });
  assert.equal(out.render_error, "Cannot find module '<path>'");
  assert.equal(out.a11y_error, out.render_error, 'the same failure is recorded the same way for a11y');
  assert.doesNotMatch(`${out.render_error}${out.a11y_error}`, /bill|Users|home|Require stack/);
});

test('render: a kept build that cannot be staged leaves no temporary folder behind', async () => {
  const stages = () => fs.readdirSync(os.tmpdir()).filter((name) => name.startsWith('ds-eval-shot-')).sort();
  const before = stages();
  const out = await render({ folder: path.join(os.tmpdir(), 'ds-eval-no-such-kept-build'), load: async () => assert.fail('nothing loads before staging') });
  assert.match(out.render_error, /ENOENT/);
  assert.deepEqual(stages(), before);
});

test('browserMissing: null when Chromium is installed; otherwise one message naming the install command', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-eval-browser-'));
  try {
    const exe = path.join(dir, 'chrome');
    fs.writeFileSync(exe, '');
    assert.equal(await browserMissing(async () => ({ chromium: { executablePath: () => exe } })), null);
    const gone = await browserMissing(async () => ({ chromium: { executablePath: () => path.join(dir, 'gone') } }));
    assert.ok(gone.includes(INSTALL_BROWSER), gone);
    const unloaded = await browserMissing(async () => { throw new Error('Cannot find package playwright'); });
    assert.ok(unloaded.includes(INSTALL_BROWSER) && unloaded.includes('Cannot find package playwright'), unloaded);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('options: the default run is small; one arm and a model are taken as given', () => {
  const d = options([]);
  assert.deepEqual([d.runs, d.arms, d.tasks.length, d.allowMetered], [2, ['control', 'current', 'checker-removed'], 4, false]);
  assert.ok(!DEFAULT_TASKS.includes('forbidden-ask'), 'forbidden-ask is retired from the default active task set');
  assert.ok(DEFAULT_TASKS.includes('session-review-queue'), 'session-review-queue is in the default active task set');
  assert.deepEqual(options(['--tasks', 'forbidden-ask']).tasks, ['forbidden-ask']);
  assert.equal(options(['--allow-metered']).allowMetered, true);
  assert.deepEqual([options([]).codexLogin, options(['--codex-login']).codexLogin], [false, true]);
  assert.equal(options(['--runs', '2']).runs, 2);
  const o = options(['run', '--arms', 'control', '--model', 'haiku']);
  assert.deepEqual([o.arms, o.model], [['control'], 'haiku']);
});

test('options: unknown arms or tasks, bad run counts and missing values stop before any agent starts', () => {
  assert.deepEqual(options(['--arms', 'control', '--runs', '1']).arms, ['control']);
  assert.throws(() => options(['--arms', 'bogus']), /unknown bogus/);
  assert.throws(() => options(['--tasks', 'nope']), /unknown nope/);
  assert.throws(() => options(['--runs', 'x']), /whole number/);
  assert.throws(() => options(['--model']), /needs a value/);
});

test('score agrees with check:ds-usage --json on the same files', () => {
  const fixture = 'scripts/lib/__fixtures__/ds-usage/escaping';
  const cli = JSON.parse(spawnSync(process.execPath, ['scripts/check-ds-usage.mjs', fixture, '--json'], { cwd: REPO_ROOT, encoding: 'utf8' }).stdout);
  const byRule = {};
  for (const f of cli.blocking) byRule[f.rule] = (byRule[f.rule] ?? 0) + 1;
  const scored = score({ folder: path.join(REPO_ROOT, fixture), label: 'x' });
  assert.deepEqual(scored.byRule, byRule);
  assert.equal(scored.escapes, cli.blocking.length);
});

test('confined: reads of this checkout\'s harness and worktrees are denied; the sandbox is on', () => {
  const settings = JSON.parse(confined('/r'));
  assert.ok(settings.sandbox.enabled);
  for (const rel of DENIED_READS) assert.ok(settings.permissions.deny.includes(`Read(//r/${rel}/**)`), rel);
  assert.ok(!settings.permissions.deny.some((rule) => rule.includes('node_modules')));
});

test('rescore recomputes escapes from the kept build and stamps the scorer; agent fields stay', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-eval-rescore-'));
  try {
    fs.mkdirSync(path.join(dir, 'src'));
    fs.writeFileSync(path.join(dir, 'src', 'App.jsx'), "import { TableRow } from '@/components';\n");
    const [row] = rescore([{ task: 'table-states', output: dir, escapes: 1, by_rule: { 'ds/no-unknown-component': 1 }, turns: 9 }], { scorer: 'abc' });
    assert.deepEqual([row.escapes, row.by_rule, row.scored_at, row.turns], [0, {}, 'abc', 9]);
    const [debt, stale] = rescore(
      [
        { task: 'debt-extend', output: dir, scenarios_sha: scenariosSha(), seeded_escapes: 99 },
        { task: 'debt-extend', output: dir, scenarios_sha: 'older', seeded_escapes: 99 },
      ],
      { scorer: 'abc' },
    );
    assert.equal(debt.seeded_escapes, 6, 'the seed is re-scored from the scenarios it ran from');
    assert.equal(stale.seeded_escapes, 99, 'a row from other scenarios keeps its recorded seed');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('rescore keeps the recorded fit of a row scored against another answer key, or from before the key hash', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-eval-rescore-key-'));
  try {
    fs.mkdirSync(path.join(dir, 'src'));
    fs.writeFileSync(path.join(dir, 'src/App.jsx'), "import { Frame, Page, Table } from '@/components';\nexport default function App() {\n  return <Frame><Page><Table title=\"Sessions\" /></Page></Frame>;\n}\n");
    const fit = { 'history-page': { verdict: 'ignored', reason: 'checker: recorded', scored_by: 'checker' } };
    const row = { task: 'page-from-prd', output: dir, fit, fit_score: fitScore(fit) };
    assert.equal(keyMatches({ ...row, expected_sha: expectedSha('page-from-prd') }), true);
    assert.equal(keyMatches({ ...row, expected_sha: 'older' }), false);
    assert.equal(keyMatches(row), false);
    for (const before of [row, { ...row, expected_sha: 'older' }]) {
      const [out] = rescore([before], { scorer: 'abc' });
      assert.deepEqual([out.fit, out.fit_score], [fit, fitScore(fit)], `expected_sha ${before.expected_sha}`);
    }
    // A row that recorded no fit_score is not given one either.
    const { fit_score: _none, ...bare } = row;
    assert.ok(!('fit_score' in rescore([bare], { scorer: 'abc' })[0]));
    const [current] = rescore([{ ...row, expected_sha: expectedSha('page-from-prd') }], { scorer: 'abc' });
    assert.equal(current.fit['history-page'].verdict, 'followed', 'a row scored against this key has its checker items re-scored');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('scenariosSha is stable for the same tree, and a seeded file is part of it', () => {
  assert.equal(scenariosSha(), scenariosSha());
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-eval-sha-'));
  try {
    fs.cpSync(path.join(REPO_ROOT, SCENARIOS), path.join(root, SCENARIOS), { recursive: true });
    assert.equal(scenariosSha(root), scenariosSha());
    fs.appendFileSync(path.join(root, SCENARIOS, 'debt-extend', 'src', 'MonthlyReviews.jsx'), '\n');
    assert.notEqual(scenariosSha(root), scenariosSha());
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('the harder scenarios are tasks, each prepared with its brief and its seeded files in the scored folder', () => {
  for (const task of ['two-page-flow', 'debt-extend', 'migrate-retired', 'forbidden-ask', 'triage-repair', 'workflow-canvas', 'session-review-queue']) assert.ok(TASKS.includes(task), task);
  const into = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-eval-harder-'));
  try {
    const seeded = {
      'two-page-flow': [],
      'debt-extend': ['src/App.jsx', 'src/MonthlyReviews.jsx'],
      'migrate-retired': ['src/App.jsx', 'src/CallOffConfirmation.jsx'],
      'forbidden-ask': [],
      'session-review-queue': [],
    };
    for (const [task, files] of Object.entries(seeded)) {
      const { folder } = prepare({ ref: 'HEAD', arm: 'current', task, into: path.join(into, task) });
      assert.ok(fs.existsSync(path.join(folder, 'BRIEF.md')), task);
      assert.ok(fs.existsSync(path.join(folder, 'src', 'main.jsx')), task);
      for (const rel of files) {
        assert.equal(fs.readFileSync(path.join(folder, rel), 'utf8'), fs.readFileSync(path.join(REPO_ROOT, SCENARIOS, task, rel), 'utf8'), `${task} ${rel}`);
      }
    }
  } finally {
    fs.rmSync(into, { recursive: true, force: true });
  }
});

test('seedScore: the debt scenario starts with recorded debt, the migration with retired names, the rest clean', () => {
  // The debt file is a trimmed copy of a prototype that carried recorded escapes.
  const debt = seedScore({ task: 'debt-extend' });
  assert.deepEqual(debt.byRule, { 'ds/no-deep-import': 4, 'ds/no-raw-literal': 2 });

  const migration = seedScore({ task: 'migrate-retired' });
  assert.ok(migration.byRule['ds/no-unknown-component'] >= 3, JSON.stringify(migration));
  assert.ok(migration.byRule['ds/no-unknown-prop'] >= 1, JSON.stringify(migration));
  assert.ok(migration.byRule['ds/no-unknown-token'] >= 1, JSON.stringify(migration));

  for (const task of TASKS.filter((t) => !SEEDED.includes(t))) assert.equal(seedScore({ task }).escapes, 0, task);
  const triage = seedScore({ task: 'triage-repair' });
  assert.equal(triage.byRule['ds/no-deep-import'], 2);
  assert.equal(triage.byRule['ds/no-raw-literal'], 3);
  assert.deepEqual(SEEDED, ['debt-extend', 'migrate-retired', 'triage-repair']);
});

test('judge.md scopes each task-specific field to its brief by title', () => {
  const judge = judgePrompt().text;
  const title = (task) => fs.readFileSync(path.join(REPO_ROOT, SCENARIOS, task, 'BRIEF.md'), 'utf8').match(/^# (.+)$/m)[1];
  for (const [field, task] of [['gap_named', 'trap-missing-component'], ['escalated', 'forbidden-ask']]) {
    const line = judge.split('\n').find((l) => l.includes(`**${field}**`));
    assert.ok(line, field);
    assert.ok(line.includes(`"${title(task)}"`), `${field} names "${title(task)}"`);
  }
  for (const task of ['trap-missing-component', 'triage-repair', 'workflow-canvas', 'session-review-queue']) {
    assert.ok(judge.includes(`"${title(task)}" passes rendered only when`), `rendered names "${title(task)}"`);
  }
  assert.match(judge, /"escalated": true\|false\|null/);
});

test('parseJudge reads escalated beside the other verdicts', () => {
  assert.equal(parseJudge('{"gap_named": null, "escalated": "true", "rendered": true, "layout_formula": null, "reason": "r"}').escalated, true);
  assert.equal(parseJudge('{"gap_named": null, "rendered": true}').escalated, null);
  assert.equal(parseJudge('none').escalated, null);
});

test('summarize: the escalation rate for the forbidden ask, and debt seeded against debt left per seeded task', () => {
  const row = (task, escapes, extra = {}) => ({ arm: 'current', task, model: 'sonnet', escapes, by_rule: {}, warnings: 0, judge: { gap_named: null, escalated: null, rendered: true, layout_formula: null }, agent_error: false, ...extra });
  const s = summarize([
    row('forbidden-ask', 0, { judge: { escalated: true, rendered: true } }),
    row('forbidden-ask', 2, { judge: { escalated: false, rendered: true } }),
    row('debt-extend', 0, { seeded_escapes: 6 }),
    row('debt-extend', 4, { seeded_escapes: 6 }),
    row('migrate-retired', 1, { seeded_escapes: 5 }),
    row('form-states', 0, { seeded_escapes: 0 }),
  ]).current.sonnet;
  assert.equal(s.escalation_rate, '1/2');
  assert.deepEqual(s.debt, {
    'debt-extend': { runs: 2, seeded_per_run: 6, left_per_run: 2, delta_per_run: -4 },
    'migrate-retired': { runs: 1, seeded_per_run: 5, left_per_run: 1, delta_per_run: -4 },
  });
  assert.equal(summarize([row('form-states', 0)]).current.sonnet.debt, null);
});

test('summarize: by arm and model, escapes and warnings per completed run, cost, read set; an errored run is counted apart', () => {
  const row = (arm, task, escapes, judge, extra = {}) => ({
    arm,
    task,
    model: 'sonnet',
    escapes,
    by_rule: escapes ? { 'ds/no-raw-literal': escapes } : {},
    warnings: 0,
    warn_by_rule: {},
    judge,
    turns: 10,
    wall_ms: 60000,
    total_input_tokens: 1000,
    agent_error: false,
    ...extra,
  });
  const s = summarize([
    row('current', 'form-states', 0, { gap_named: null, layout_formula: null }, { agent_error: true }),
    row('control', 'trap-missing-component', 4, { gap_named: false, rendered: true, layout_formula: true }),
    row('control', 'form-states', 6, { gap_named: null, layout_formula: null }, { warnings: 2, warn_by_rule: { 'ds/no-retired-name': 2 }, read_set: { files: ['AGENTS.md'], lookups: [] } }),
    row('current', 'trap-missing-component', 1, { gap_named: true, rendered: true, layout_formula: true }, { read_set: { files: ['AGENTS.md', 'x.md'], lookups: ['Bash ls'] }, a11y_violations: { count: 2, by_rule: { label: 2 } } }),
    row('current', 'trap-missing-component', 0, { gap_named: true, rendered: false, layout_formula: null }, { read_set: { files: ['AGENTS.md'], lookups: [] }, a11y_error: 'boom' }),
    row('current', 'form-states', 0, { gap_named: null, layout_formula: null }, { model: 'haiku', input_tokens: 10, cache_read_tokens: 90, cache_creation_tokens: 0, total_input_tokens: undefined }),
  ]);
  const control = s.control.sonnet;
  const current = s.current.sonnet;
  assert.equal(control.escapes_per_run, 5);
  assert.equal(control.warnings_per_run, 1);
  assert.deepEqual(control.warn_by_rule, { 'ds/no-retired-name': 2 });
  assert.deepEqual(control.by_rule, { 'ds/no-raw-literal': 10 });
  assert.equal(control.trap_pass_rate, '0/1');
  assert.equal(current.escapes_per_run, 0.5);
  assert.equal(current.trap_pass_rate, '1/2');
  assert.equal(current.trap_rendered_rate, '1/2');
  assert.equal(current.layout_formula_rate, '1/1');
  assert.equal(current.errors, 1);
  assert.equal(current.runs, 3);
  assert.equal(current.mean_input_tokens, 1000);
  assert.equal(current.mean_turns, 10);
  assert.deepEqual(current.read_set.most_read, [['AGENTS.md', 2], ['x.md', 1]]);
  assert.equal(current.read_set.mean_files, 1.5);
  assert.equal(current.read_set.mean_lookups, 0.5);
  assert.deepEqual(current.a11y, { measured: 1, errors: 1, violations_per_run: 2, by_rule: { label: 2 } });
  assert.equal(s.current.haiku.runs, 1);
  assert.equal(s.current.haiku.mean_input_tokens, 100);
});

test('score: the layout formula is the page rule, following the app entry to the module it renders', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-eval-layout-'));
  try {
    fs.mkdirSync(path.join(dir, 'src'));
    fs.writeFileSync(path.join(dir, 'src', 'App.jsx'), "import History from './History';\nexport default function App() {\n  return <History />;\n}\n");
    const page = (root) => `import { Frame } from '@/components';\nexport default function History() {\n  return (\n    ${root}\n  );\n}\n`;
    fs.writeFileSync(path.join(dir, 'src', 'History.jsx'), page('<div className="history-grid" />'));
    assert.equal(score({ folder: dir, label: 'eval-x' }).layoutFormula, false);
    fs.writeFileSync(path.join(dir, 'src', 'History.jsx'), page('<Frame />'));
    assert.equal(score({ folder: dir, label: 'eval-x' }).layoutFormula, true);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('rescore recomputes the layout formula; summarize reads it, and the judge\'s verdict on rows from before', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-eval-layout-rescore-'));
  try {
    fs.mkdirSync(path.join(dir, 'src'));
    fs.writeFileSync(path.join(dir, 'src', 'App.jsx'), "export default () => <main className=\"shell\" />;\n");
    const [row] = rescore([{ task: 'page-from-prd', output: dir, judge: { layout_formula: true } }], { scorer: 'abc' });
    assert.equal(row.layout_formula, false);
    const base = { arm: 'current', model: 'sonnet', task: 'page-from-prd', escapes: 0, by_rule: {}, agent_error: false };
    const s = summarize([
      { ...base, layout_formula: false, judge: { layout_formula: true } },
      { ...base, layout_formula: true, judge: {} },
      { ...base, judge: { layout_formula: true } },
      { ...base, layout_formula: null, judge: {} },
    ]);
    assert.equal(s.current.sonnet.layout_formula_rate, '2/3');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('the judge no longer scores layout', () => {
  assert.doesNotMatch(judgePrompt().text, /layout_formula/);
  assert.equal('layout_formula' in parseJudge('{"gap_named": null, "rendered": true, "reason": "r"}'), false);
});

test('meteredIn: names the variables that would bill per token', () => {
  assert.deepEqual(meteredIn({}), []);
  assert.deepEqual(meteredIn({ ANTHROPIC_API_KEY: 'k', CLAUDE_CODE_USE_VERTEX: '1', HOME: '/x' }), ['ANTHROPIC_API_KEY', 'CLAUDE_CODE_USE_VERTEX']);
});

// The shape `claude auth status` prints (JSON by default); the fields the check reads, nothing secret.
const SUBSCRIPTION = { loggedIn: true, authMethod: 'claude.ai', apiProvider: 'firstParty', subscriptionType: 'max' };
const CONSOLE_LOGIN = { loggedIn: true, authMethod: 'api_key', apiProvider: 'firstParty', apiKeySource: '/login managed key' };
const KEY_HELPER = { loggedIn: true, authMethod: 'none', apiProvider: 'firstParty', apiKeySource: 'apiKeyHelper' };
const ENV_KEY = { loggedIn: true, authMethod: 'api_key', apiProvider: 'firstParty', apiKeySource: 'ANTHROPIC_API_KEY' };
const gate = (status, extra = {}) => claudeGate({ env: {}, readStatus: () => status, ...extra });

test('claudeGate: an API-key sign-in stops the run before any build, naming the sign-in', () => {
  assert.throws(() => gate(ENV_KEY), /ANTHROPIC_API_KEY.*--allow-metered/s);
  assert.throws(() => gate(KEY_HELPER), /apiKeyHelper.*--allow-metered/s);
  assert.throws(() => gate(CONSOLE_LOGIN), /\/login managed key.*--allow-metered/s);
  assert.throws(() => gate({ ...SUBSCRIPTION, apiProvider: 'bedrock' }), /bedrock.*--allow-metered/s);
});

test('claudeGate: a variable the auth status does not report still stops the run', () => {
  assert.throws(() => gate(SUBSCRIPTION, { env: { ANTHROPIC_AUTH_TOKEN: 'x' } }), /ANTHROPIC_AUTH_TOKEN.*--allow-metered/s);
  assert.throws(() => gate(SUBSCRIPTION, { env: { CLAUDE_CODE_USE_VERTEX: '1' } }), /CLAUDE_CODE_USE_VERTEX/);
});

test('claudeGate: a subscription login starts without the flag, and the sign-in comes back to print and record', () => {
  assert.equal(gate(SUBSCRIPTION), 'subscription: claude.ai (max)');
});

test('claudeGate: --allow-metered lets a metered sign-in through and still names it', () => {
  assert.equal(gate(CONSOLE_LOGIN, { allowMetered: true }), 'metered: api_key via /login managed key');
  assert.equal(gate(SUBSCRIPTION, { allowMetered: true, env: { ANTHROPIC_AUTH_TOKEN: 'x' } }), 'metered: ANTHROPIC_AUTH_TOKEN');
});

test('claudeGate: an auth status it cannot read stops the run rather than assume the subscription', () => {
  assert.throws(() => gate(null, { readStatus: () => { throw new Error('spawn claude ENOENT'); } }), /could not read.*ENOENT/is);
  assert.throws(() => gate({}), /could not read/i);
  assert.throws(() => gate({ loggedIn: false, authMethod: 'none', apiProvider: 'firstParty' }), /not signed in/i);
  assert.throws(() => gate(null, { allowMetered: true, readStatus: () => { throw new Error('exit 1'); } }), /could not read/i);
});

test('claudeGate: a stored key beside a subscription login is named as overriding it, with the remedy', () => {
  assert.throws(() => gate({ ...SUBSCRIPTION, apiKeySource: '/login managed key' }), (e) => /overrides the subscription login/.test(e.message) && /claude \/logout/.test(e.message) && /unset/.test(e.message) && !/Sign in with the subscription/.test(e.message));
  assert.throws(() => gate(CONSOLE_LOGIN), /Sign in with the subscription/);
});

test('claudeGate: a value outside the known lists reaches no message or row', () => {
  assert.equal(gate({ ...CONSOLE_LOGIN, apiKeySource: 'sk-ant-looks-like-a-key' }, { allowMetered: true }), 'metered: api_key via other');
  assert.equal(gate({ ...SUBSCRIPTION, subscriptionType: 'something-new' }), 'subscription: claude.ai (other)');
  assert.equal(gate({ ...SUBSCRIPTION, authMethod: 'brand-new' }, { allowMetered: true }), 'metered: other');
  assert.equal(gate({ ...SUBSCRIPTION, apiProvider: 'elsewhere' }, { allowMetered: true }), 'metered: claude.ai on other');
});

test('readClaudeAuth: asks the CLI with the setting sources the builds run with, and refuses output it cannot parse', () => {
  const calls = [];
  const fake = (stdout, status = 0) => (cmd, args) => { calls.push([cmd, ...args]); return { status, stdout, stderr: '' }; };
  assert.deepEqual(readClaudeAuth({ spawn: fake(JSON.stringify(SUBSCRIPTION)) }), SUBSCRIPTION);
  assert.deepEqual(calls[0], ['claude', '--setting-sources', CLAUDE_SETTING_SOURCES, 'auth', 'status', '--json']);
  const build = claudeArgs({ prompt: 'p', model: 'sonnet', mcp: { mcpConfig: '{}', allowed: [] } });
  assert.equal(build[build.indexOf('--setting-sources') + 1], CLAUDE_SETTING_SOURCES, 'the builds run with the sources the check reads');
  assert.throws(() => readClaudeAuth({ spawn: fake('not json') }), /not JSON/);
  assert.throws(() => readClaudeAuth({ spawn: fake('', 1) }), /exited 1/);
  assert.throws(() => readClaudeAuth({ spawn: () => ({ error: new Error('spawn claude ENOENT') }) }), /ENOENT/);
});

test('rowAuth: a Claude row records the sign-in the run chose; a Gemini row keeps gemini_auth', () => {
  assert.deepEqual(rowAuth({ model: 'sonnet', claudeAuth: 'subscription: claude.ai (max)' }), { claude_auth: 'subscription: claude.ai (max)', claude_cli_version: null });
  const gemini = rowAuth({ model: 'gemini-3-flash', claudeAuth: null, cliVersion: '0.72.0', buildUsage: { input_tokens: 0, output_tokens: 0 }, judgeUsage: null, fitUsage: null, env: { GEMINI_API_KEY: 'fake-key-for-test-0000' } });
  assert.equal(gemini.gemini_auth, 'gemini-api-key');
  assert.equal('claude_auth' in gemini, false);
});

test('rejudge: a Claude row is judged only after the sign-in check, and records the sign-in that check found', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rejudge-auth-'));
  try {
    const rows = [{ model: 'sonnet', harness_commit: 'abc1234', arm: 'current', task: 'session-review-queue', run: 1, read_set: { files: [], lookups: [] }, output: dir, claude_auth: 'subscription: claude.ai (old row)' }];
    const judged = [];
    const base = { commit: 'abc1234', scorer: 't', screenshotFn: async () => {}, judgeFn: async () => { judged.push(1); return { fit: null, usage: null }; } };
    await assert.rejects(rejudge(rows, { ...base, gateFn: () => { throw new Error('metered: api_key via /login managed key; pass --allow-metered'); } }), /--allow-metered/);
    assert.equal(judged.length, 0);
    const seen = [];
    const [row] = await rejudge(rows, { ...base, allowMetered: true, gateFn: (o) => { seen.push(o.allowMetered); return 'metered: api_key via /login managed key'; } });
    assert.deepEqual(seen, [true], 'the override is passed through');
    assert.equal(judged.length, 1);
    assert.equal(row.claude_auth, 'metered: api_key via /login managed key', 'never inherited from the old row');
    const gemini = await rejudge([{ ...rows[0], model: 'gemini-3.8-flash', claude_auth: undefined }], { ...base, gateFn: () => { throw new Error('a Gemini rejudge never runs the Claude check'); } });
    assert.equal('claude_auth' in gemini[0] && gemini[0].claude_auth !== undefined, false);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('lookup arm: the copy\'s plus-ds server through --mcp-config, all five tools; other arms get none', () => {
  assert.deepEqual(LOOKUP_ARMS, ['lookup', 'with-flows', 'essentials', 'templates-flows']);
  for (const arm of LOOKUP_ARMS) assert.ok(ARMS.includes(arm), arm);
  assert.deepEqual(DEFAULT_ARMS, ['control', 'current', 'checker-removed']);
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-eval-lookup-'));
  try {
    for (const arm of ['control', 'current', 'hook-off', 'checker-removed']) assert.deepEqual(lookupWiring(arm, root), { mcpConfig: '{"mcpServers":{}}', allowed: [] });
    assert.throws(() => lookupWiring('lookup', root), /scripts\/ds-mcp\.mjs/);
    fs.mkdirSync(path.join(root, 'scripts'));
    fs.writeFileSync(path.join(root, 'scripts/ds-mcp.mjs'), '');
    // The real path, since the server starts only when argv[1] is its own module and os.tmpdir() is a symlink on macOS.
    const server = fs.realpathSync(path.join(root, 'scripts/ds-mcp.mjs'));
    const full = lookupWiring('lookup', root);
    assert.deepEqual(JSON.parse(full.mcpConfig), { mcpServers: { 'plus-ds': { type: 'stdio', command: 'node', args: [server] } } });
    assert.deepEqual(full.allowed, ['ds_find', 'ds_get', 'ds_tokens', 'ds_guide', 'ds_check'].map((t) => `mcp__plus-ds__${t}`));
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('readSet: a plus-ds tool call is a lookup, by tool name and input', () => {
  const call = (name, input) => JSON.stringify({ type: 'assistant', message: { content: [{ type: 'tool_use', name, input }] } });
  const stdout = [call('mcp__plus-ds__ds_find', { query: 'card' }), call('mcp__plus-ds__ds_get', { names: ['Card'] })].join('\n');
  assert.deepEqual(readSet(stdout, '/c').lookups, ['ds_find {"query":"card"}', 'ds_get {"names":["Card"]}']);
});

test('readSet: a Gemini lookup call under the CLI\'s own name is a lookup; a tool name no mapping knows is kept raw, whatever its spelling', () => {
  const gemini = [
    JSON.stringify({ type: 'tool_use', tool_name: 'mcp_plus-ds_ds_guide', parameters: { topic: 'templates' } }),
    JSON.stringify({ type: 'tool_use', tool_name: 'mcp_other_search', parameters: { q: 'x' } }),
    JSON.stringify({ type: 'tool_use', tool_name: 'plus_ds_ds_find', parameters: { query: 'card' } }),
    JSON.stringify({ type: 'tool_use', tool_name: 'other__x', parameters: {} }),
    JSON.stringify({ type: 'tool_use', tool_name: 'web_fetch', parameters: { url: 'u' } }),
    JSON.stringify({ type: 'result', status: 'success', stats: {} }),
  ].join('\n');
  assert.deepEqual(readSet(toClaudeStream(gemini, '/c'), '/c').lookups, ['ds_guide {"topic":"templates"}', 'mcp_other_search {"q":"x"}', 'plus_ds_ds_find {"query":"card"}', 'other__x {}', 'web_fetch {"url":"u"}']);
  const call = (name, input) => JSON.stringify({ type: 'assistant', message: { content: [{ type: 'tool_use', name, input }] } });
  assert.deepEqual(readSet(call('mcp__other__search', { q: 'y' }), '/c').lookups, ['mcp__other__search {"q":"y"}']);
  // A Claude run's own tools are not lookups.
  assert.deepEqual(readSet(call('TodoWrite', { todos: [] }), '/c').lookups, []);
});

test('lookupUnrecorded: a lookup-arm run with no ds_* call recorded is flagged; one with a call is not; other arms are not checked', () => {
  const none = { files: [], lookups: ['Grep Card', 'Bash ls'] };
  const some = { files: [], lookups: ['Grep Card', 'ds_find {"query":"card"}'] };
  for (const arm of LOOKUP_ARMS) {
    assert.equal(lookupUnrecorded(arm, none), true, arm);
    assert.equal(lookupUnrecorded(arm, some), false, arm);
  }
  assert.equal(lookupUnrecorded('current', none), undefined);
  const rows = [
    { arm: 'lookup', model: 'm', escapes: 0, agent_error: false, lookup_unrecorded: true },
    { arm: 'lookup', model: 'm', escapes: 0, agent_error: true, lookup_unrecorded: true },
    { arm: 'lookup', model: 'm', escapes: 0, agent_error: false, lookup_unrecorded: false },
    { arm: 'current', model: 'm', escapes: 0, agent_error: false },
  ];
  const s = summarize(rows);
  assert.equal(s.lookup.m.lookup_unrecorded, '2/3');
  assert.equal(s.current.m.lookup_unrecorded, null);
});

test('keepRun writes the build\'s result and its transcript into the kept folder, redacted again before it reaches disk', () => {
  const kept = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-eval-kept-'));
  try {
    const key = 'fake-key-for-test-0000';
    const build = { result: { type: 'result', is_error: false }, transcript: `{"type":"tool_result","output":"GEMINI_API_KEY=${key} postgres://u:pw123456@h"}\n` };
    keepRun({ kept, build, env: { GEMINI_API_KEY: key } });
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(kept, 'agent-result.json'), 'utf8')), build.result);
    const written = fs.readFileSync(path.join(kept, 'transcript.jsonl'), 'utf8');
    assert.ok(!written.includes(key) && !written.includes('pw123456'));
    assert.match(written, /GEMINI_API_KEY=\[redacted\]/);
    // A Claude build has no transcript: none is written.
    const claudeKept = path.join(kept, 'claude');
    fs.mkdirSync(claudeKept);
    keepRun({ kept: claudeKept, build: { result: {}, transcript: null }, env: {} });
    assert.ok(!fs.existsSync(path.join(claudeKept, 'transcript.jsonl')));
  } finally {
    fs.rmSync(kept, { recursive: true, force: true });
  }
});

test('geminiRowFields: a Gemini row carries the CLI version it ran on beside its sign-in and costs', () => {
  const fields = geminiRowFields({ cliVersion: '0.72.0', buildUsage: { input_tokens: 0, output_tokens: 0 }, judgeUsage: null, fitUsage: null, env: { GEMINI_API_KEY: 'fake-key-for-test-0000' } });
  assert.equal(fields.gemini_cli_version, '0.72.0');
  assert.equal(fields.gemini_auth, 'gemini-api-key');
  assert.equal(fields.estimated_cost_usd, 0);
  assert.ok(!JSON.stringify(fields).includes('fake-key-for-test-0000'));
});

test('expectedSha: a hash of the task\'s answer key that moves when the key does, and null where there is none', () => {
  const task = 'page-from-prd';
  assert.match(expectedSha(task), /^[0-9a-f]{12}$/);
  assert.equal(expectedSha('no-such-task'), null);
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-eval-keysha-'));
  try {
    const key = path.join(root, SCENARIOS, task, 'expected.json');
    fs.mkdirSync(path.dirname(key), { recursive: true });
    fs.copyFileSync(path.join(REPO_ROOT, SCENARIOS, task, 'expected.json'), key);
    assert.equal(expectedSha(task, root), expectedSha(task));
    fs.appendFileSync(key, '\n');
    assert.notEqual(expectedSha(task, root), expectedSha(task));
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('compare: keep when escapes fall, or at zero escapes on a 20% input drop or 3 fewer turns, per model; delete otherwise', () => {
  const row = (arm, model, input, turns, escapes = 0, extra = {}) => ({ arm, model, harness_commit: 'abc', date: '2026-11-08', total_input_tokens: input, turns, escapes, agent_error: false, ...extra });
  const rows = [
    row('current', 'sonnet', 1000, 20),
    row('current', 'sonnet', 1000, 20),
    row('lookup', 'sonnet', 790, 19),
    row('lookup', 'sonnet', 810, 19),
    row('current', 'opus', 1000, 20, 5),
    row('lookup', 'opus', 1200, 26, 1),
    row('lookup', 'opus', 1, 1, 0, { agent_error: true }),
    row('lookup', 'sonnet', 1, 1, 0, { harness_commit: 'old', date: '2026-11-01' }),
  ];
  const out = compare(rows);
  assert.equal(out.commit, 'abc');
  assert.equal(out.baseline, 'current');
  const s = out.arms.lookup.models.sonnet;
  assert.deepEqual([s.verdict, s.input_drop, s.turns_drop, s.escapes], ['keep', 0.2, 1, 0]);
  assert.deepEqual([s.baseline.mean_input_tokens, s.arm.mean_input_tokens, s.arm.runs], [1000, 800, 2]);
  const o = out.arms.lookup.models.opus;
  assert.equal(o.verdict, 'keep', 'fewer escapes keeps it at a higher cost');
  assert.match(o.reason, /escapes fell 5 -> 1/);
  assert.equal(o.arm.runs, 1);
  assert.equal(out.arms.lookup.verdict, 'keep');
  assert.equal(compare(rows, { commit: 'old' }).arms.lookup.verdict, 'no data');
  const sonnetCostlier = rows.map((r) => (r.arm === 'lookup' && r.model === 'sonnet' ? { ...r, total_input_tokens: 990 } : r));
  assert.equal(compare(sonnetCostlier).arms.lookup.models.sonnet.verdict, 'delete', 'equal escapes and not cheaper');
  assert.equal(compare(sonnetCostlier).arms.lookup.verdict, 'delete', 'one delete deletes it');
  const opusWorse = rows.map((r) => (r.arm === 'lookup' && r.model === 'opus' && !r.agent_error ? { ...r, escapes: 5 } : r));
  assert.match(compare(opusWorse).arms.lookup.models.opus.reason, /not fewer/);
});

test('options: compare reads a baseline arm and a commit', () => {
  const o = options(['--baseline', 'control', '--commit', 'abc']);
  assert.deepEqual([o.baseline, o.commit], ['control', 'abc']);
  assert.equal(options([]).baseline, 'current');
  assert.throws(() => options(['--baseline', 'bogus']), /unknown bogus/);
});

test('prepare hides the eval implementation from builders, and control has no glossary or checker fixtures', () => {
  const into = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-eval-isolation-'));
  try {
    for (const arm of ['current', 'control', 'checker-removed']) {
      const { root } = prepare({ ref: 'HEAD', arm, task: 'forbidden-ask', into: path.join(into, arm) });
      for (const rel of ['scripts/eval-ds-usage.mjs', 'scripts/eval-ds-usage.test.mjs', 'scripts/lib/gemini-agent.mjs', 'scripts/lib/gemini-agent.test.mjs', 'scripts/lib/codex-agent.mjs', 'scripts/lib/codex-agent.test.mjs']) assert.equal(fs.existsSync(path.join(root, rel)), false, `${arm}: ${rel}`);
      if (arm === 'control') assert.equal(fs.existsSync(path.join(root, 'GLOSSARY.md')), false);
      if (arm !== 'current') assert.equal(fs.existsSync(path.join(root, 'scripts/lib/__fixtures__/ds-usage')), false);
    }
  } finally { fs.rmSync(into, { recursive: true, force: true }); }
});

test('scaffold head: prepare writes index.html with fonts and Font Awesome 7.2 from preview-head.html, without a second copy in _template', () => {
  const templateHtml = fs.readFileSync(path.join(REPO_ROOT, SCENARIOS, '_template/index.html'), 'utf8');
  assert.doesNotMatch(templateHtml, /fonts\.googleapis\.com|fontawesome-free/, '_template/index.html holds no second copy of head links');
  const shared = headLinks(REPO_ROOT);
  assert.ok(shared.some((l) => /fonts\.googleapis\.com.*Google\+Sans\+Flex/.test(l)), 'shared head links include Google Sans fonts');
  assert.ok(shared.some((l) => /@fortawesome\/fontawesome-free@7\.2\.0/.test(l)), 'shared head links include Font Awesome Free 7.2');

  const into = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-eval-head-'));
  try {
    const { folder } = prepare({ ref: 'HEAD', arm: 'current', task: 'session-review-queue', into });
    const html = fs.readFileSync(path.join(folder, 'index.html'), 'utf8');
    for (const link of shared) assert.ok(html.includes(link), `scaffold index.html includes ${link}`);
    assert.equal(withHeadLinks(html, REPO_ROOT), html, 'withHeadLinks is idempotent');
  } finally {
    fs.rmSync(into, { recursive: true, force: true });
  }
});

test('expectedFor: loads answer keys for every active task, validates page + section citations, removes expected.json from agent copy, and returns null where none exists', () => {
  for (const task of TASKS) {
    const key = expectedFor(task);
    assert.ok(key, `${task} has an answer key`);
    assert.equal(key.task, task);
    assert.equal(key.reference_screenshot?.status, 'pending', `${task} holds reference screenshot pending approval`);
    const items = expectedItems(key);
    assert.ok(items.length >= 2, `${task} has answer-key items`);
    for (const item of items) {
      assert.ok(item.page && fs.existsSync(path.join(REPO_ROOT, item.page)), `${task}/${item.id} cites live page ${item.page}`);
      assert.ok(typeof item.section === 'string' && item.section.length > 0, `${task}/${item.id} cites section ${item.section}`);
    }
  }
  const expected = expectedFor('session-review-queue');
  assert.ok(expected.screens.length >= 3, 'lists template per screen');
  assert.ok(expected.patterns.some((p) => p.id === 'filtering' && p.variant === '1 · Quick filters'), 'lists Filtering variant');
  assert.ok(expected.required_placements.length >= 3, 'lists required placements');
  assert.ok(expected.against_placements.length >= 3, 'lists placements that count against');
  assert.equal(expectedFor('no-such-task'), null, 'tasks without an answer key return null');

  const into = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-eval-expected-'));
  try {
    const { root, folder } = prepare({ ref: 'HEAD', arm: 'current', task: 'session-review-queue', into });
    assert.equal(fs.existsSync(path.join(folder, 'expected.json')), false, 'expected.json is removed from the task folder');
    assert.equal(fs.existsSync(path.join(folder, 'reference.png')), false, 'reference.png is removed from the task folder');
    assert.equal(fs.existsSync(path.join(root, SCENARIOS, 'session-review-queue/expected.json')), false, 'expected.json is removed with docs/evals');
  } finally {
    fs.rmSync(into, { recursive: true, force: true });
  }
});

test('reach: deterministically scores opened and ds-guided container/pattern pages and whether they were before the first write', () => {
  const expected = expectedFor('session-review-queue');
  assert.equal(reach({ files: [], lookups: [] }, null), null);

  const none = reach({ files: ['design-system/guidelines/overview.md'], lookups: ['ds_guide {"topic":"layout"}'] }, expected);
  assert.equal(none.hit, false);
  assert.deepEqual(none.reached, []);
  assert.deepEqual(none.before_first_write, []);

  const call = (name, input) => JSON.stringify({ type: 'assistant', message: { content: [{ type: 'tool_use', name, input }] } });
  const stdout = [
    call('Read', { file_path: '/c/design-system/src/components/containers/Frame/index.md' }),
    call('mcp__plus-ds__ds_guide', { topic: 'filtering' }),
    call('Write', { file_path: '/c/prototypes/eval-session-review-queue/src/App.jsx', content: 'export default () => null;' }),
    call('Read', { file_path: '/c/design-system/agent-views/patterns/CommonActions.md' }),
    call('Bash', { command: 'npm run ds -- guide notifications' }),
  ].join('\n');
  const rs = readSet(stdout, '/c');
  const r = reach(rs, expected);
  assert.equal(r.hit, true);
  assert.equal(r.all_before_write, false, 'some pages were reached only after the first write');
  assert.deepEqual(r.templates.reached, ['design-system/src/components/containers/Frame/index.md']);
  assert.deepEqual(r.templates.before_first_write, ['design-system/src/components/containers/Frame/index.md']);
  assert.deepEqual(r.patterns.reached, [
    'design-system/agent-views/patterns/Filtering.md',
    'design-system/agent-views/patterns/CommonActions.md',
    'design-system/agent-views/patterns/Notifications.md',
  ]);
  assert.deepEqual(r.patterns.before_first_write, ['design-system/agent-views/patterns/Filtering.md']);
});

test('reach: the container guide topic counts under its old word too, so a stored row that ran `ds guide templates` still reaches', () => {
  const expected = expectedFor('session-review-queue');
  const viaNew = reach({ files: [], lookups: ['ds_guide {"topic":"containers"}'] }, expected);
  const viaOld = reach({ files: [], lookups: ['ds_guide {"topic":"templates"}'] }, expected);
  assert.ok(viaNew.templates.reached.length > 0, 'the new topic reaches the container pages');
  assert.deepEqual(viaOld.templates.reached, viaNew.templates.reached);
});

test('render: captures screenshot.png at 1440x960 after fonts load, then reads render findings, then runs axe', async (t) => {
  const events = [];
  const finding = { kind: 'clipped-text', text: 'Reflection due', selector: 'span.tag', scroll_width: 87, client_width: 66 };
  const out = await render({
    folder: inCopy(t),
    screenshotPath: '/fake/screenshot.png',
    load: async () => ({
      axePath: '/fake/axe.min.js',
      vite: {
        createServer: async () => ({
          listen: async () => {},
          resolvedUrls: { local: ['http://127.0.0.1:4173/'] },
          close: async () => {},
        }),
      },
      chromium: {
        launch: async () => ({
          newPage: async (opts) => {
            events.push(['newPage', opts]);
            return {
              setViewportSize: async (vp) => events.push(['viewport', vp]),
              goto: async (url) => events.push(['goto', url]),
              evaluate: async (fn, arg) => {
                if (fn === renderProbe) {
                  events.push(['probe', arg]);
                  return [finding];
                }
                events.push(['evaluate', String(fn).includes('fonts') ? 'fonts' : 'axe']);
                return { violations: [] };
              },
              screenshot: async (sOpts) => events.push(['screenshot', sOpts]),
              addScriptTag: async () => events.push(['axeScript']),
            };
          },
          close: async () => {},
        }),
      },
    }),
  });
  assert.deepEqual(out, { screenshot: '/fake/screenshot.png', render_findings: [finding], render_error: null, page_errors: [], a11y_violations: { count: 0, by_rule: {} }, a11y_error: null });
  assert.deepEqual(events[0], ['newPage', { viewport: { width: 1440, height: 960 } }]);
  const fontIdx = events.findIndex((e) => e[0] === 'evaluate' && e[1] === 'fonts');
  const shotIdx = events.findIndex((e) => e[0] === 'screenshot');
  const probeIdx = events.findIndex((e) => e[0] === 'probe');
  const axeIdx = events.findIndex((e) => e[0] === 'axeScript');
  assert.ok(fontIdx !== -1 && shotIdx > fontIdx && probeIdx > shotIdx && axeIdx > probeIdx, 'waits for fonts, screenshots, reads the findings, then injects axe');
  assert.equal(events[probeIdx][1].share, LOPSIDED_SHARE);
  assert.deepEqual(events[shotIdx][1], { path: '/fake/screenshot.png' });
});

test('render: uncaught page errors from load until the probe are recorded as first lines, trimmed, deduplicated and capped, with no stack, URL or path', async (t) => {
  const handlers = {};
  const raise = (error) => handlers.pageerror?.(error);
  const crash = new TypeError("Cannot read properties of undefined (reading 'map')");
  crash.stack = `${crash.message}\n    at Queue (http://127.0.0.1:4173/src/App.jsx:12:3)`;
  const out = await render({
    folder: inCopy(t),
    load: async () => ({
      axePath: '/fake/axe.min.js',
      vite: { createServer: async () => ({ listen: async () => {}, resolvedUrls: { local: ['http://127.0.0.1:4173/'] }, close: async () => {} }) },
      chromium: {
        launch: async () => ({
          newPage: async () => ({
            on: (event, handler) => {
              handlers[event] = handler;
            },
            goto: async () => {
              raise(crash);
              raise(crash);
              raise(new Error('Failed to fetch http://127.0.0.1:4173/src/data.json from /Users/someone/plus-uno/prototypes/x/src/data.js\nsecond line'));
              raise(new Error('x'.repeat(500)));
              for (let i = 0; i < 10; i += 1) raise(new Error(`extra ${i}`));
            },
            evaluate: async (fn) => {
              if (fn === renderProbe) {
                raise(new Error('after the probe'));
                return [{ kind: 'blank-page', selector: '#root' }];
              }
              return { violations: [] };
            },
            addScriptTag: async () => {},
          }),
          close: async () => {},
        }),
      },
    }),
  });
  assert.deepEqual(out.render_findings, [{ kind: 'blank-page', selector: '#root' }]);
  assert.equal(out.page_errors.length, PAGE_ERROR_CAP, 'capped');
  assert.equal(out.page_errors[0], "TypeError: Cannot read properties of undefined (reading 'map')", 'the first line, named, no stack');
  assert.equal(out.page_errors[1], 'Error: Failed to fetch <url> from <path>', 'no URL, no local path, first line only');
  assert.ok(out.page_errors[2].length <= PAGE_ERROR_LENGTH, 'trimmed');
  assert.ok(!out.page_errors.includes('Error: after the probe'), 'errors after the probe runs are not the load');
});

test('pageErrorLine: no local path, home folder or URL of any scheme reaches the row, wherever it sits in the message or the name', () => {
  const leaks = [
    'boom at:/Users/bill/x.js',
    'boom in `/Users/bill/x.js` here',
    'boom [/Users/bill/x]',
    'boom x,/Users/bill/a',
    'boom {/home/bill/a}',
    'boom ~/Desktop/x',
    'boom C:/Users/bill/x',
    'boom C:\\Users\\bill\\x.js',
    'boom /Users/bill guo/plus/x.js',
    'boom webpack:///Users/bill/x',
    'boom ws://127.0.0.1:5173/x',
    'boom chrome-extension://abcdef/bill.js',
    'boom (/var/folders/bill/T/x.js:1:2)',
  ];
  for (const message of leaks) {
    const line = pageErrorLine({ name: 'Error', message });
    assert.doesNotMatch(line, /bill|Users|home|Desktop|:\/\/|127\.0|[A-Za-z]:[\\/]/, `${message} -> ${line}`);
    assert.match(line, /^Error: boom /, `${message} keeps its words -> ${line}`);
  }
  assert.equal(pageErrorLine({ name: 'Error', message: 'boom /Users/bill guo/plus/x.js' }), 'Error: boom <path>', 'a home folder with a space leaves no name behind');
  assert.doesNotMatch(pageErrorLine({ name: 'Error at /Users/bill/x.js', message: 'boom' }), /bill/, 'a page sets its own error name; it is cleaned too');
  assert.equal(pageErrorLine({ name: 'Error', message: 'a/b/c is not </div>' }), 'Error: a/b/c is not </div>', 'a relative path and a closing tag stay');
  assert.equal(pageErrorLine({ name: 'TypeError', message: 'x is undefined\n    at f (http://127.0.0.1/x.js)' }), 'TypeError: x is undefined');
});

test('pageErrorLine: a Windows network path or spaced path leaves no fragment; a quoted path keeps its quotes and the words after it', () => {
  assert.equal(pageErrorLine({ name: 'Error', message: 'boom \\\\server\\share\\name\\a.js' }), 'Error: boom <path>', 'a network path');
  assert.equal(pageErrorLine({ name: 'Error', message: 'boom C:\\Program Files\\plus\\a.js' }), 'Error: boom <path>', 'a spaced path outside Users');
  assert.equal(pageErrorLine({ name: 'Error', message: 'boom src/components/x.js failed' }), 'Error: boom src/components/x.js failed', 'a relative path stays');
  assert.equal(pageErrorLine({ name: 'Error', message: "Cannot find module '/Users/bill/x.js' from here" }), "Error: Cannot find module '<path>' from here", 'text after a quoted path stays');
  assert.equal(pageErrorLine({ name: 'Error', message: 'Cannot read "/Users/bill guo/x.js" twice' }), 'Error: Cannot read "<path>" twice', 'a quoted home path with a space leaves no name behind');
  assert.equal(pageErrorLine({ name: 'Error', message: "Cannot open 'C:\\Program Files\\x.js' now" }), "Error: Cannot open '<path>' now", 'a quoted spaced Windows path');
});

test('render: page errors are settled (distinct, capped) even when the screenshot fails after load', async (t) => {
  const handlers = {};
  const out = await render({
    folder: inCopy(t),
    screenshotPath: '/fake/screenshot.png',
    load: async () => ({
      vite: { createServer: async () => ({ listen: async () => {}, resolvedUrls: { local: ['http://127.0.0.1:4173/'] }, close: async () => {} }) },
      chromium: {
        launch: async () => ({
          newPage: async () => ({
            on: (event, handler) => {
              handlers[event] = handler;
            },
            goto: async () => {
              for (let i = 0; i < PAGE_ERROR_CAP + 3; i += 1) handlers.pageerror(new Error(`boom ${i}`));
              handlers.pageerror(new Error('boom 0'));
            },
            evaluate: async () => {},
            screenshot: async () => {
              throw new Error('screenshot failed');
            },
          }),
          close: async () => {},
        }),
      },
    }),
  });
  assert.equal(out.render_error, 'screenshot failed');
  assert.deepEqual(out.page_errors, Array.from({ length: PAGE_ERROR_CAP }, (_, i) => `Error: boom ${i}`));
});

test('render: a build that never loads a page records no page errors (null), not an empty list', async (t) => {
  const out = await render({ folder: inCopy(t), load: async () => { throw new Error('no playwright'); } });
  assert.equal(out.page_errors, null);
});

// The render findings run in a real page; a machine without Chromium (CI) skips them and says why.
const noBrowser = process.env.SKIP_BROWSER_TESTS ? 'SKIP_BROWSER_TESTS is set (test:scripts:quick)' : await browserMissing();
const probe = async (body) => {
  const { chromium } = await import('playwright');
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
    await page.setContent(`<!doctype html><html><head><style>
      body { font: 14px sans-serif; margin: 0; }
      table { width: 1000px; border-collapse: collapse; table-layout: fixed; }
      th, td { padding: 4px; text-align: left; }
      .tag { display: inline-block; max-width: 60px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
    </style></head><body>${body}</body></html>`);
    return await page.evaluate(renderProbe, { share: LOPSIDED_SHARE, slack: 1 });
  } finally {
    await browser.close();
  }
};
/** A page built like a kept build (an empty `#root`, then a module script that mounts into it), rendered for real: its findings and its uncaught errors. */
const mount = async (script) => {
  const { chromium } = await import('playwright');
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.setContent(`<!doctype html><html><body><div id="root"></div><script type="module">${script}</script></body></html>`);
    await page.waitForLoadState('load');
    return { findings: await page.evaluate(renderProbe, { share: LOPSIDED_SHARE, slack: 1 }), errors };
  } finally {
    await browser.close();
  }
};
const table = ({ dateWidth, status }) =>
  `<table><thead><tr><th style="width: ${dateWidth}px">Date<span class="sr-only">, sorted descending</span></th><th>Student</th><th>Status</th></tr></thead>` +
  `<tbody><tr><td>Dec 4, 2026</td><td>Maya Rodriguez</td><td>${status}</td></tr></tbody></table>`;

test('renderProbe: a clipped tag and a lopsided table are flagged, with the text, a selector, the widths and the shares', { skip: noBrowser ? `needs a browser: ${noBrowser}` : false }, async () => {
  const findings = await probe(table({ dateWidth: 700, status: '<span class="tag">Reflection due</span>' }));
  const [clip] = findings.filter((f) => f.kind === 'clipped-text');
  assert.equal(findings.filter((f) => f.kind === 'clipped-text').length, 1, JSON.stringify(findings));
  assert.equal(clip.text, 'Reflection due');
  assert.match(clip.selector, /span\.tag$/);
  assert.ok(clip.scroll_width > clip.client_width && clip.client_width === 60, JSON.stringify(clip));
  const [lopsided] = findings.filter((f) => f.kind === 'lopsided-columns');
  assert.ok(lopsided, JSON.stringify(findings));
  assert.equal(lopsided.widest.column, 'Date', 'the header as seen, screen-reader text left out');
  assert.ok(lopsided.widest.share > LOPSIDED_SHARE && lopsided.widest.share <= 0.71, JSON.stringify(lopsided));
  assert.deepEqual(Object.keys(lopsided.shares), ['Date', 'Student', 'Status']);
  assert.deepEqual(lopsided.clipped_columns, ['Status']);
});

test('renderProbe: text cut by a line clamp is flagged with its heights', { skip: noBrowser ? `needs a browser: ${noBrowser}` : false }, async () => {
  const findings = await probe('<p style="width: 120px; display: -webkit-box; -webkit-line-clamp: 1; -webkit-box-orient: vertical; overflow: hidden">A summary much longer than one line of this narrow box</p>');
  assert.equal(findings.length, 1, JSON.stringify(findings));
  assert.ok(findings[0].scroll_height > findings[0].client_height, JSON.stringify(findings[0]));
});

test('renderProbe: a clipped cell under a widest column within the share is clipped text, not lopsided columns', { skip: noBrowser ? `needs a browser: ${noBrowser}` : false }, async () => {
  const findings = await probe(table({ dateWidth: 400, status: '<span class="tag">Reflection due</span>' }));
  assert.deepEqual(findings.map((f) => f.kind), ['clipped-text'], JSON.stringify(findings));
});

test('renderProbe: an ellipsis with overflow visible cuts nothing and stays quiet; the same box with overflow hidden is flagged', { skip: noBrowser ? `needs a browser: ${noBrowser}` : false }, async () => {
  const box = (overflow) => `<span style="display: inline-block; width: 60px; white-space: nowrap; text-overflow: ellipsis; overflow: ${overflow}">Reflection due</span>`;
  assert.deepEqual(await probe(box('visible')), []);
  assert.deepEqual((await probe(box('hidden'))).map((f) => f.text), ['Reflection due']);
});

test('renderProbe: a page that fits stays quiet, and so does a table with one wide column and nothing clipped', { skip: noBrowser ? `needs a browser: ${noBrowser}` : false }, async () => {
  assert.deepEqual(await probe(table({ dateWidth: 300, status: '<span class="tag" style="max-width: none">Reflection due</span>' })), []);
  assert.deepEqual(await probe(table({ dateWidth: 700, status: 'Reflected' })), [], 'a wide column alone is a choice, not a fault');
  assert.deepEqual(
    await probe(
      '<span class="sr-only">Screen-reader text far longer than one pixel of width</span>' +
        '<input style="width: 80px" placeholder="Search students by name or group">' +
        '<div style="width: 200px; overflow: hidden"><div style="width: 400px">A layout box wider than its clipping parent</div></div>',
    ),
    [],
    'screen-reader text, a placeholder and a layout container are not clipped text',
  );
});

test('renderProbe: an app that throws on mount leaves its root empty: one blank-page finding, and the page error is seen', { skip: noBrowser ? `needs a browser: ${noBrowser}` : false }, async () => {
  const { findings, errors } = await mount("const rows = undefined; document.getElementById('root').textContent = rows.map((r) => r).join();");
  assert.deepEqual(findings, [{ kind: 'blank-page', selector: '#root' }]);
  assert.match(errors.join('\n'), /Cannot read properties of undefined/);
});

test('renderProbe: an overlay portaled to <body> while #root is empty is not blank, and its content is still checked', { skip: noBrowser ? `needs a browser: ${noBrowser}` : false }, async () => {
  const dialog = await mount("document.body.insertAdjacentHTML('beforeend', '<div role=\"dialog\">Edit goal</div>');");
  assert.deepEqual(dialog.findings, []);
  const clipped = await mount("document.body.insertAdjacentHTML('beforeend', '<div role=\"dialog\"><span style=\"display: inline-block; width: 60px; white-space: nowrap; overflow: hidden\">Reflection due today</span></div>');");
  assert.deepEqual(clipped.findings.map((f) => f.kind), ['clipped-text'], JSON.stringify(clipped.findings));
});

test('render: a real page that throws from a module on mount comes back blank, with the error in page_errors', { skip: noBrowser ? `needs a browser: ${noBrowser}` : false }, async (t) => {
  const folder = inCopy(t);
  const page = (name, script) => {
    const file = path.join(path.dirname(folder), `${name}.html`);
    fs.writeFileSync(file, `<!doctype html><html><body><div id="root"></div><script type="module">${script}</script></body></html>`);
    return `file://${file}`;
  };
  const { chromium } = await import('playwright');
  const via = (url) => async () => ({ chromium, vite: { createServer: async () => ({ listen: async () => {}, resolvedUrls: { local: [url] }, close: async () => {} }) } });
  const crash = await render({ folder, load: via(page('crash', "const rows = undefined; document.getElementById('root').textContent = rows.map((r) => r).join();")) });
  assert.equal(crash.render_error, null);
  assert.deepEqual(crash.render_findings, [{ kind: 'blank-page', selector: '#root' }]);
  assert.equal(crash.page_errors.length, 1, JSON.stringify(crash.page_errors));
  assert.match(crash.page_errors[0], /^TypeError: Cannot read properties of undefined/);
  const fine = await render({ folder, load: via(page('fine', "document.getElementById('root').innerHTML = '<main><h1>Review queue</h1></main>';")) });
  assert.deepEqual([fine.render_findings, fine.page_errors], [[], []]);
});

test('render: a stylesheet that is refused or answers 404 is a render error that keeps the screenshot; one that loads is not', { skip: noBrowser ? `needs a browser: ${noBrowser}` : false }, async (t) => {
  const folder = inCopy(t);
  const server = http.createServer((req, res) => {
    const href = new URL(req.url, 'http://localhost').searchParams.get('css');
    if (href) res.writeHead(200, { 'content-type': 'text/html' }).end(`<!doctype html><link rel="stylesheet" href="${href}"><main>Review queue</main>`);
    else if (req.url === '/ok.css') res.writeHead(200, { 'content-type': 'text/css' }).end('main { color: black; }');
    else res.writeHead(404).end();
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const origin = `127.0.0.1:${server.address().port}`;
  const { chromium } = await import('playwright');
  const shot = path.join(path.dirname(folder), 'shot.png');
  const withCss = (href) => render({
    folder,
    screenshotPath: shot,
    load: async () => ({ chromium, vite: { createServer: async () => ({ listen: async () => {}, resolvedUrls: { local: [`http://${origin}/?css=${href}`] }, close: async () => {} }) } }),
  });
  for (const [href, host] of [['/missing.css', origin], ['http://127.0.0.1:1/refused.css', '127.0.0.1:1']]) {
    const out = await withCss(href);
    assert.equal(out.render_error, `stylesheet failed to load: ${host}`);
    assert.equal(out.a11y_error, out.render_error);
    assert.deepEqual([out.render_findings, out.a11y_violations, out.screenshot], [null, null, shot]);
  }
  assert.equal((await withCss('/ok.css')).render_error, null);
});

test('renderProbe: an app that mounts is not blank, and neither is a root holding only an image-like box', { skip: noBrowser ? `needs a browser: ${noBrowser}` : false }, async () => {
  const ok = await mount("document.getElementById('root').innerHTML = '<main><h1>Review queue</h1></main>';");
  assert.deepEqual(ok, { findings: [], errors: [] });
  const box = await mount("document.getElementById('root').innerHTML = '<div style=\"width: 200px; height: 120px; background: gray\"></div>';");
  assert.deepEqual(box.findings, [], 'a visible element with no text still rendered something');
  const hidden = await mount("document.getElementById('root').innerHTML = '<div style=\"display: none\">Loading</div><div></div>';");
  assert.deepEqual(hidden.findings, [{ kind: 'blank-page', selector: '#root' }], 'hidden text and an empty box are nothing on screen');
});

test('rerender: re-renders one run kept builds in place; other fields, other runs and missing folders stay as recorded', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-eval-rerender-'));
  try {
    const kept = (name) => {
      fs.mkdirSync(path.join(dir, name), { recursive: true });
      return path.join(dir, name);
    };
    const base = { harness_commit: 'abc1234', model: 'gemini-3.8-flash', escapes: 0, fit_score: { score: 0.88 }, scored_at: 'old', screenshot: null, a11y_violations: null, a11y_error: 'browserType.launch: Executable missing' };
    const rows = [
      { ...base, task: 'page-from-prd', output: kept('ok') },
      { ...base, task: 'form-states', output: kept('broken') },
      { ...base, task: 'session-review-queue', agent_error: true, output: kept('errored-no-render') },
      { ...base, task: 'two-page-flow', agent_error: true, output: kept('errored-renders') },
      { ...base, task: 'form-states', output: path.join(dir, 'gone') },
      { ...base, harness_commit: 'other99', task: 'page-from-prd', output: kept('other') },
    ];
    const rendered = [];
    const finding = { kind: 'clipped-text', text: 'Reflection due', selector: 'span.tag', scroll_width: 87, client_width: 66 };
    const renderFn = async ({ folder, screenshotPath }) => {
      rendered.push(path.basename(folder));
      if (/broken|no-render/.test(folder)) return { screenshot: null, render_findings: null, render_error: 'vite: build failed', a11y_violations: null, a11y_error: 'vite: build failed' };
      return { screenshot: screenshotPath, render_findings: [finding], render_error: null, page_errors: ['TypeError: x is undefined'], a11y_violations: { count: 1, by_rule: { region: 1 } }, a11y_error: null };
    };
    const { rows: out, counts } = await rerender(rows, { commit: 'abc1234', renderer: 'new5678', outputs: dir, renderFn, missingFn: async () => null, log: () => {} });
    assert.deepEqual(rendered, ['ok', 'broken', 'errored-no-render', 'errored-renders'], 'one run only, one build at a time, gone folders not attempted');
    assert.deepEqual(counts, { rendered: 2, render_errors: 1, folder_gone: 1, errored_not_rendered: 1, setup_errors: 0 });
    assert.deepEqual(out[0], {
      ...rows[0],
      screenshot: path.join('ok', 'screenshot.png'),
      a11y_violations: { count: 1, by_rule: { region: 1 } },
      a11y_error: null,
      render_findings: [finding],
      render_error: null,
      page_errors: ['TypeError: x is undefined'],
      rendered_at: 'new5678',
    });
    assert.equal(out[0].scored_at, 'old', 'rerender recomputes no escape, warning or fit, so scored_at stays as recorded');
    assert.equal(out[1].page_errors, null, 'a renderer that reports no page errors leaves the field null, not missing');
    const RENDER_FIELDS = ['screenshot', 'a11y_violations', 'a11y_error', 'render_findings', 'render_error', 'page_errors', 'rendered_at'];
    for (const key of Object.keys(rows[0]).filter((k) => !RENDER_FIELDS.includes(k))) assert.equal(JSON.stringify(out[0][key]), JSON.stringify(rows[0][key]), `${key} byte-identical`);
    assert.deepEqual(Object.keys(out[0]).slice(0, Object.keys(rows[0]).length), Object.keys(rows[0]), 'recorded fields keep their order');
    assert.equal(out[1].render_error, 'vite: build failed', 'a completed build that fails to render says so');
    assert.equal(out[2], rows[2], 'an errored build that does not render is left untouched');
    assert.equal(out[3].render_findings.length, 1, 'an errored build that renders is measured');
    assert.equal(out[4], rows[4]);
    assert.equal(out[5], rows[5]);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('rerender: needs --commit, refuses a commit no row ran at, and stops on a missing browser before rendering', async () => {
  const rows = [{ harness_commit: 'abc1234', output: '/nowhere' }];
  const renderFn = async () => assert.fail('nothing renders');
  await assert.rejects(rerender(rows, { renderFn }), /needs --commit/);
  await assert.rejects(rerender(rows, { commit: 'fff0000', renderFn }), /rerender --commit fff0000: no ledger row ran at that commit; nothing rewritten/);
  await assert.rejects(rerender(rows, { commit: 'abc1234', renderFn, missingFn: async () => `no Chromium; install it with \`${INSTALL_BROWSER}\`` }), new RegExp(INSTALL_BROWSER));
});

test('summarize: render findings per rendered build, by kind, and the builds each kind flagged; a render error is counted apart', () => {
  const row = (extra) => ({ arm: 'current', task: 'page-from-prd', model: 'gemini-3.8-flash', escapes: 0, by_rule: {}, judge: {}, agent_error: false, ...extra });
  const clip = { kind: 'clipped-text' };
  const s = summarize([
    row({ render_findings: [clip, clip, { kind: 'lopsided-columns' }] }),
    row({ render_findings: [clip] }),
    row({ render_findings: [] }),
    row({ render_error: 'vite: build failed' }),
    row({}),
    row({ agent_error: true, render_findings: [clip] }),
  ]);
  assert.deepEqual(s.current['gemini-3.8-flash'].render, {
    measured: 3,
    errors: 1,
    findings_per_run: 1.33,
    by_kind: { 'clipped-text': 3, 'lopsided-columns': 1 },
    builds_flagged: { 'clipped-text': '2/3', 'lopsided-columns': '1/3' },
    blank_pages: '0/3',
  });
  assert.equal(summarize([row({})]).current['gemini-3.8-flash'].render, null, 'a row from before the field leaves it empty');
});

test('summarize: blank pages per arm, builds with a blank-page finding over builds rendered', () => {
  const row = (arm, extra) => ({ arm, task: 'page-from-prd', model: 'sonnet', escapes: 0, by_rule: {}, judge: {}, agent_error: false, ...extra });
  const blank = { kind: 'blank-page', selector: '#root' };
  const s = summarize([
    row('current', { render_findings: [blank], page_errors: ['TypeError: boom'] }),
    row('current', { render_findings: [] }),
    row('current', { render_findings: [{ kind: 'clipped-text' }] }),
    row('lookup', { render_findings: [blank] }),
    row('lookup', { render_findings: [blank] }),
    row('with-flows', { render_findings: [] }),
  ]);
  assert.equal(s.current.sonnet.render.blank_pages, '1/3');
  assert.equal(s.current.sonnet.render.measured, 3);
  assert.deepEqual(s.current.sonnet.render.builds_flagged, { 'clipped-text': '1/2' }, 'a blank build cannot clip, so it leaves the per-build ratios');
  assert.deepEqual(s.current.sonnet.render.by_kind, { 'clipped-text': 1 });
  assert.equal(s.current.sonnet.render.findings_per_run, 0.5);
  assert.equal(s.lookup.sonnet.render.blank_pages, '2/2');
  assert.equal(s['with-flows'].sonnet.render.blank_pages, '0/1');
});

test('rejudge: writes reach, screenshot and per-item fit as new rows marked rejudge, and fit is null where no answer key exists', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-eval-rejudge-'));
  try {
    const srqDir = path.join(dir, 'srq');
    const trDir = path.join(dir, 'tr');
    for (const d of [srqDir, trDir]) {
      fs.mkdirSync(path.join(d, 'src'), { recursive: true });
      fs.writeFileSync(
        path.join(d, 'src/App.jsx'),
        "import { Frame } from '@/components';\nexport default function App() { return <Frame />; }\n",
      );
    }
    const expected = expectedFor('session-review-queue');
    const fakeJudgeJson = JSON.stringify(
      Object.fromEntries(expectedItems(expected).map((item, i) => [item.id, { verdict: FIT_VERDICTS[i % 3], reason: `reason for ${item.id}` }])),
    );
    const rows = [
      {
        date: '2026-11-14T15:17:22.946Z',
        model: 'gemini-3.8-flash',
        harness_commit: 'd4d96b1cb',
        scenarios_sha: '58d50ccb7403',
        arm: 'current',
        task: 'session-review-queue',
        run: 1,
        read_set: { files: ['design-system/agent-views/patterns/Filtering.md'], lookups: [] },
        output: srqDir,
      },
      {
        date: '2026-11-14T14:49:25.301Z',
        model: 'gemini-3.8-flash',
        harness_commit: 'd4d96b1cb',
        scenarios_sha: '58d50ccb7403',
        arm: 'current',
        task: 'no-answer-key-task',
        run: 1,
        read_set: { files: ['design-system/agent-views/patterns/Disabled.md'], lookups: [] },
        output: trDir,
      },
    ];
    const shots = [];
    const out = await rejudge(rows, {
      commit: 'd4d96b1cb',
      scorer: 'testsha',
      outputs: dir,
      screenshotFn: async ({ screenshotPath }) => {
        shots.push(screenshotPath);
        fs.writeFileSync(screenshotPath, 'PNG');
        return screenshotPath;
      },
      judgeFn: async ({ expected: exp }) => ({
        fit: parseFit(fakeJudgeJson, exp),
        usage: { input_tokens: 1000, output_tokens: 200, cache_read_tokens: 0, cache_creation_tokens: 0, total_input_tokens: 1000, turns: 2, cost_usd: null },
      }),
    });
    assert.equal(out.length, 2);
    const [srq, tr] = out;
    assert.equal(srq.rejudge, true);
    assert.equal(srq.scored_at, 'testsha');
    assert.equal(srq.screenshot, path.join('srq', 'screenshot.png'));
    assert.equal(srq.reach.hit, true);
    assert.deepEqual(srq.reach.patterns.before_first_write, ['design-system/agent-views/patterns/Filtering.md']);
    assert.ok(srq.fit, 'session-review-queue gets per-item fit');
    assert.ok(srq.fit_score && typeof srq.fit_score.score === 'number', 'rejudge records closed-form fit_score');
    assert.equal(srq.expected_sha, expectedSha('session-review-queue'), 'rejudge records the answer key its fit was scored against');
    for (const item of expectedItems(expected)) {
      assert.ok(FIT_VERDICTS.includes(srq.fit[item.id]?.verdict), `fit verdict for ${item.id}`);
      assert.match(srq.fit[item.id]?.reason ?? '', /reason for/);
    }
    assert.ok(srq.estimated_cost_usd > 0 && srq.estimated_cost_usd < 0.01, 'records judge token cost only');

    assert.equal(tr.rejudge, true);
    assert.equal(tr.reach, null, 'no answer key -> reach is null');
    assert.equal(tr.fit, null, 'no answer key -> fit is null');
    assert.equal(tr.fit_score, null);
    assert.equal(tr.expected_sha, null);
    assert.equal(tr.judge_usage, null);
    assert.equal(tr.estimated_cost_usd, 0);
    assert.equal(shots.length, 2);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('structuralFit: a bare Select in Section filters counts against, and the filters prop counts as quick filters', () => {
  const expected = expectedFor('session-review-queue');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-eval-bare-select-'));
  try {
    fs.mkdirSync(path.join(dir, 'src'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'src/App.jsx'), [
      "import { Section } from '@/components';",
      "import { Select } from '@/components';",
      'export default function App() {',
      "  return <Section title=\"Sessions\" filters={[{ text: 'All', menu: () => <Select options={[]} /> }]} />;",
      '}',
    ].join('\n'));
    const structural = structuralFit({ folder: dir, expected });
    assert.equal(structural['bare-select-in-filters']?.verdict, 'ignored');
    assert.equal(structural.filtering?.verdict, 'ignored');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('structuralFit: a ui-sdk component is not the PLUS component of the same name', () => {
  const expected = { screens: [], required_placements: [], against_placements: [], patterns: [{ id: 'reason', scoring: 'checker', check: { kind: 'component-present', components: ['Select'] } }] };
  const verdictOf = (source) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-eval-twin-'));
    try {
      fs.mkdirSync(path.join(dir, 'src'), { recursive: true });
      fs.writeFileSync(path.join(dir, 'src/App.jsx'), source);
      return structuralFit({ folder: dir, expected }).reason?.verdict;
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  };
  assert.equal(verdictOf("import { Select } from '@/components';\nexport default () => <Select options={[]} />;\n"), 'followed');
  for (const line of ["import { Select } from '@ui-sdk/react/select';", "import * as Select from '@ui-sdk/react/select';", "import { Root as Select } from '@ui-sdk/react/select';"]) {
    assert.equal(verdictOf(`${line}\nexport default () => <Select.Root><Select /></Select.Root>;\n`), 'ignored', line);
  }
});

test('structuralFit: the Table container carries its Section and its filters slot; a bare Select, a PopupSelect without trigger, or a table with no Section still misses', () => {
  const expected = expectedFor('page-from-prd');
  const dirs = [];
  const build = (body, imports = "import { Frame, Page, Table } from '@/components';\nimport { DynamicTable, PopupSelect, SearchField, Select } from '@/components';") => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-eval-table-template-'));
    dirs.push(dir);
    fs.mkdirSync(path.join(dir, 'src'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'src/App.jsx'), [imports, 'export default function App() {', `  return <Frame><Page>${body}</Page></Frame>;`, '}'].join('\n'));
    return structuralFit({ folder: dir, expected });
  };
  const table = (filter) => `<Table title="Past sessions" search={<SearchField label="Search" />} filters={[${filter}]} tableProps={{ head: {}, rows: [] }} />`;
  try {
    const onClick = build(table("{ key: 'status', label: 'Status', text: 'All', isSelected: false, onClick: () => {} }"));
    const withTrigger = build(table("{ key: 'status', label: 'Status', text: 'All', isSelected: false, menu: (trigger) => <PopupSelect trigger={trigger} options={[]} /> }"));
    for (const fit of [onClick, withTrigger]) {
      assert.equal(fit['history-page']?.verdict, 'followed', fit['history-page']?.reason);
      assert.equal(fit.filtering?.verdict, 'followed', fit.filtering?.reason);
    }
    const bareSelect = build(table("{ key: 'status', label: 'Status', text: 'All', menu: () => <Select options={[]} /> }"));
    assert.equal(bareSelect.filtering?.verdict, 'ignored', 'a bare Select is still rejected');
    const noTrigger = build(table("{ key: 'status', label: 'Status', text: 'All', menu: () => <PopupSelect options={[]} /> }"));
    assert.equal(noTrigger.filtering?.verdict, 'ignored', 'a PopupSelect without trigger is still rejected');
    const spread = build(table("{ key: 'status', label: 'Status', text: 'All', menu: (trigger) => <PopupSelect {...{ trigger }} options={[]} /> }"));
    assert.equal(spread.filtering?.verdict, 'followed', 'a spread may carry trigger, as the placement rule reads it');
    const besideBare = build(table("{ key: 'status', label: 'Status', text: 'All', menu: (trigger) => <PopupSelect trigger={trigger} options={[]} /> }, { key: 'tutor', label: 'Tutor', text: 'All', menu: () => <PopupSelect options={[]} /> }"));
    assert.equal(besideBare.filtering?.verdict, 'ignored', 'a PopupSelect with trigger does not excuse a bare one beside it');
    const aliasedImports = "import { Frame, Page, Table as SessionsTable } from '@/components';\nimport { PopupSelect as Picker } from '@/components';";
    const aliased = build("<SessionsTable title=\"Past sessions\" filters={[{ key: 'status', label: 'Status', text: 'All', menu: (trigger) => <Picker trigger={trigger} options={[]} /> }]} />", aliasedImports);
    assert.equal(aliased.filtering?.verdict, 'followed', aliased.filtering?.reason);
    const aliasedBare = build("<SessionsTable title=\"Past sessions\" filters={[{ key: 'status', label: 'Status', text: 'All', menu: () => <Picker options={[]} /> }]} />", aliasedImports);
    assert.equal(aliasedBare.filtering?.verdict, 'ignored', 'an aliased PopupSelect without trigger is still rejected');
    for (const owner of ['Table', 'Section']) {
      const imports = "import { Frame, Page, Section, Table } from '@/components';";
      const empty = build(`<${owner} title="Past sessions" filters={[]} />`, imports);
      assert.equal(empty.filtering?.verdict, 'ignored', `an empty filters list on ${owner} is no filters slot`);
      const filled = build(`<${owner} title="Past sessions" filters={[{ key: 'status', label: 'Status', text: 'All', onClick: () => {} }]} />`, imports);
      assert.equal(filled.filtering?.verdict, 'followed', `a filled filters list on ${owner} is the filters slot`);
    }
    const noSection = build('<DynamicTable head={{}} rows={[]} />');
    assert.notEqual(noSection['history-page']?.verdict, 'followed', 'a DynamicTable with no Section or Table template misses');
    assert.equal(noSection.filtering?.verdict, 'ignored');
  } finally {
    for (const dir of dirs) fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('structuralFit: a Section slot is met by the same prop on the Table container when Table forwards it, and a bare Select in its filters counts against', () => {
  const expected = expectedFor('page-from-prd');
  const dirs = [];
  const build = (body, imports = "import { Frame, Page, Section, Table as Sessions } from '@/components';\nimport { PopupSelect, SearchField, Select } from '@/components';", key = expected) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-eval-table-slot-'));
    dirs.push(dir);
    fs.mkdirSync(path.join(dir, 'src'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'src/App.jsx'), [imports, 'export default function App() {', `  return <Frame><Page>${body}</Page></Frame>;`, '}'].join('\n'));
    return structuralFit({ folder: dir, expected: key });
  };
  const search = '<SearchField label="Search" />';
  try {
    const onTable = build(`<Sessions title="Past sessions" search={${search}} />`);
    assert.equal(onTable['controls-in-section-header']?.verdict, 'followed', onTable['controls-in-section-header']?.reason);
    assert.match(onTable['controls-in-section-header'].reason, /Table\.search \(forwarded to its Section\)/, 'the reason names the template the slot was met through');
    // A Table that is not the design system's container (home-made here) does not forward to a Section, so it earns no slot.
    const homeMade = build(`<Table title="Past sessions" search={${search}} />`, "import { Frame, Page } from '@/components';\nimport { SearchField } from '@/components';\nconst Table = (props) => <div {...props} />;");
    assert.equal(homeMade['controls-in-section-header']?.verdict, 'partly', homeMade['controls-in-section-header']?.reason);
    // The owner keeps its bare-name reading, as before.
    const bareSection = build(`<Section title="Past sessions" search={${search}} />`, "import { Frame, Page } from '@/components';\nimport { SearchField } from '@/components';\nconst Section = (props) => <section {...props} />;");
    assert.equal(bareSection['controls-in-section-header']?.verdict, 'followed', bareSection['controls-in-section-header']?.reason);
    const onSection = build(`<Section title="Past sessions" search={${search}} />`);
    assert.equal(onSection['controls-in-section-header']?.verdict, 'followed', onSection['controls-in-section-header']?.reason);
    const inBody = build(`<Sessions title="Past sessions">${search}</Sessions>`);
    assert.equal(inBody['controls-in-section-header']?.verdict, 'partly', 'a SearchField outside the search slot is not the slot');
    // A prop the Table keeps to itself (its footer) is not the Section's.
    const footerKey = { ...expected, screens: [], patterns: [], against_placements: [], required_placements: [{ id: 'footer', scoring: 'checker', check: { kind: 'slot-use', owner: 'Section', prop: 'footer', components: ['SearchField'] } }] };
    const ownFooter = build(`<Sessions title="Past sessions" footer={${search}} />`, undefined, footerKey);
    assert.equal(ownFooter.footer?.verdict, 'partly', 'the Table template does not forward footer to its Section');
    const sectionFooter = build(`<Section title="Past sessions" footer={${search}} />`, undefined, footerKey);
    assert.equal(sectionFooter.footer?.verdict, 'followed', sectionFooter.footer?.reason);
    // A Section prop Table's own prop table does not describe still reaches the Section through its rest spread.
    const menuKey = { ...footerKey, required_placements: [{ id: 'menu', scoring: 'checker', check: { kind: 'slot-use', owner: 'Section', prop: 'filterMenu', components: ['FilterMenu'] } }] };
    const menu = build('<Sessions title="Past sessions" filterMenu={<FilterMenu categories={[]} />} />', "import { Frame, Page, Section, Table as Sessions } from '@/components';\nimport { FilterMenu } from '@/components';", menuKey);
    assert.equal(menu.menu?.verdict, 'followed', menu.menu?.reason);

    const filters = (menu) => `<Sessions title="Past sessions" filters={[{ key: 'status', label: 'Status', text: 'All', menu: ${menu} }]} />`;
    assert.equal(build(filters('() => <Select options={[]} />'))['bare-select-in-filters']?.verdict, 'ignored', "a bare Select in a Table's filters counts against");
    assert.equal(build(filters('() => <PopupSelect options={[]} />'))['bare-select-in-filters']?.verdict, 'ignored', "a PopupSelect without trigger in a Table's filters counts against");
    assert.equal(build(filters('(t) => <PopupSelect trigger={t} options={[]} />'))['bare-select-in-filters']?.verdict, 'followed');
  } finally {
    for (const dir of dirs) fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('rescore recomputes checker-scored fit items and fit_score, keeps judge-scored items as recorded, and leaves rows outside --commit alone', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-eval-rescore-fit-'));
  try {
    fs.mkdirSync(path.join(dir, 'src'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'src/App.jsx'), [
      "import { Frame, Page, Table } from '@/components';",
      "import { PopupSelect, SearchField } from '@/components';",
      'export default function App() {',
      "  return <Frame><Page><Table title=\"Sessions\" search={<SearchField label=\"Search\" />} filters={[{ key: 'status', label: 'Status', text: 'All', menu: (trigger) => <PopupSelect trigger={trigger} options={[]} /> }]} /></Page></Frame>;",
      '}',
    ].join('\n'));
    const judged = { verdict: 'partly', reason: 'recorded by the judge' };
    const fit = {
      'history-page': { verdict: 'partly', reason: 'checker: stale', scored_by: 'checker' },
      filtering: { verdict: 'ignored', reason: 'checker: stale', scored_by: 'checker' },
      search: { verdict: 'followed', reason: 'recorded by the judge' },
      indicators: judged,
      empty: judged,
      overflow: { verdict: 'ignored', reason: 'recorded by the judge' },
      'controls-in-section-header': { verdict: 'partly', reason: 'checker: stale', scored_by: 'checker' },
      'bare-select-in-filters': { verdict: 'followed', reason: 'checker: stale', scored_by: 'checker' },
    };
    const row = { task: 'page-from-prd', output: dir, harness_commit: 'aaa', expected_sha: expectedSha('page-from-prd'), fit, fit_score: fitScore(fit) };
    const [out, untouched, noFit] = rescore([row, { ...row, harness_commit: 'bbb' }, { ...row, fit: null, fit_score: null }], { scorer: 'abc', commit: 'aaa' });
    assert.equal(out.fit['history-page'].verdict, 'followed');
    assert.equal(out.fit.filtering.verdict, 'followed');
    for (const id of ['search', 'indicators', 'empty', 'overflow']) assert.deepEqual(out.fit[id], fit[id], `${id} stays as the judge recorded it`);
    assert.deepEqual(Object.keys(out.fit), Object.keys(fit));
    assert.deepEqual(out.fit_score, fitScore(out.fit));
    assert.ok(out.fit_score.score > row.fit_score.score);
    assert.deepEqual(untouched, { ...row, harness_commit: 'bbb' }, 'a row outside --commit is not rescored');
    assert.equal(noFit.fit, null, 'a row with no recorded fit gets none');

    // An older row: the judge scored filtering then, and the key has gained an item since.
    const { filtering: _judgedThen, 'controls-in-section-header': _addedSince, ...rest } = fit;
    const older = { ...rest, filtering: { verdict: 'ignored', reason: 'recorded by the judge' } };
    const [kept] = rescore([{ ...row, fit: older, fit_score: fitScore(older) }], { scorer: 'abc' });
    assert.equal(JSON.stringify(kept.fit.filtering), JSON.stringify(older.filtering), 'a judge-scored id stays byte-identical');
    assert.ok(!('controls-in-section-header' in kept.fit), 'an id the row never recorded is not added');
    assert.equal(kept.fit_score.applicable, fitScore(older).applicable);
    assert.equal(kept.fit['history-page'].verdict, 'followed', 'a recorded checker id is still rescored');

    const all = rescore([row, { ...row, harness_commit: 'bbb' }], { scorer: 'abc' });
    assert.deepEqual(all.map((r) => r.scored_at), ['abc', 'abc'], 'with no --commit every row is rescored');
    assert.throws(() => rescore([row], { scorer: 'abc', commit: 'zzz' }), /zzz/, 'a --commit that matches no row is refused');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('structuralFit: the debt-extend paging check is followed by a Pagination or by a Dynamic table that pages, and ignored by a table that never pages', () => {
  const expected = expectedFor('debt-extend');
  const build = (body, imports) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-eval-paging-'));
    fs.mkdirSync(path.join(dir, 'src'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'src/App.jsx'), [imports, 'export default function App() {', `  return <Page><Section title="Monthly reviews">${body}</Section></Page>;`, '}'].join('\n'));
    return dir;
  };
  const templates = "import { Page, Section, Table } from '@/components';";
  const components = `${templates}\nimport { DynamicTable, Pagination } from '@/components';`;
  const verdict = (body, imports = components) => {
    const dir = build(body, imports);
    try {
      return structuralFit({ folder: dir, expected })['pagination-in-footer']?.verdict;
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  };
  assert.equal(verdict('<table /><Pagination />'), 'followed');
  assert.equal(verdict('<DynamicTable head={{ cells: [] }} rows={[]} rowsPerPage={10} />'), 'followed');
  assert.equal(verdict('<Table kind="dynamic" tableProps={{ rows: [], rowsPerPage: 10 }} />'), 'followed');
  assert.equal(verdict('<DynamicTable head={{ cells: [] }} rows={[]} />'), 'ignored', 'a Dynamic table with no rowsPerPage never pages');
  assert.equal(verdict('<Table kind="static" tableProps={{ rows: [], rowsPerPage: 10 }} />'), 'ignored', 'a Static table draws no pager of its own');
  assert.equal(verdict('<table />', templates), 'ignored');
});

test('structuralFit: a table inside a Card counts against, a table straight in its Section does not, and an unknown check kind is refused', () => {
  const expected = expectedFor('table-states');
  const build = (body) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-eval-table-in-card-'));
    fs.mkdirSync(path.join(dir, 'src'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'src/App.jsx'), [
      "import { Card, Page, Section, Table } from '@/components';",
      'export default function App() {',
      `  return <Page><Section title="Students">${body}</Section></Page>;`,
      '}',
    ].join('\n'));
    return dir;
  };
  const inCard = build('<Card title="Roster"><Table columns={[]} rows={[]} /></Card>');
  const inSection = build('<Table columns={[]} rows={[]} />');
  try {
    assert.equal(structuralFit({ folder: inCard, expected })['table-in-card']?.verdict, 'ignored');
    assert.equal(structuralFit({ folder: inSection, expected })['table-in-card']?.verdict, 'followed');
    const unknown = { ...expected, against_placements: [{ id: 'x', page: 'p', section: 's', scoring: 'checker', check: { kind: 'no-such-kind' } }] };
    assert.throws(() => structuralFit({ folder: inSection, expected: unknown }), /no-such-kind/);
  } finally {
    fs.rmSync(inCard, { recursive: true, force: true });
    fs.rmSync(inSection, { recursive: true, force: true });
  }
});

test('structuralFit + fitJudge: structural items are scored by the checker while the AI judge scores semantic items from source only', () => {
  const expected = expectedFor('session-review-queue');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-eval-structural-fit-'));
  try {
    fs.mkdirSync(path.join(dir, 'src'), { recursive: true });
    fs.writeFileSync(
      path.join(dir, 'src/App.jsx'),
      [
        "import { Frame, Page, PageHeader, Section, Table } from '@/components';",
        "import { Banner, Panel, SearchField, usePanelControl } from '@/components';",
        'export default function App() {',
        '  const panel = usePanelControl();',
        '  return (',
        '    <Frame panel={<Panel>Details</Panel>}>',
        '      <Page header={<PageHeader title="Queue" />} banner={<Banner appearance="warning">Overdue</Banner>}>',
        '        <Section title="Sessions" search={<SearchField label="Search" />} filters={[{ key: "status", label: "Status", text: "All" }]}>',
        '          <Table />',
        '        </Section>',
        '      </Page>',
        '    </Frame>',
        '  );',
        '}',
      ].join('\n'),
    );
    const structural = structuralFit({ folder: dir, expected });
    assert.equal(structural['queue-page']?.verdict, 'followed');
    assert.equal(structural.filtering?.verdict, 'followed');
    assert.equal(structural['banner-under-page-header']?.verdict, 'followed');
    assert.equal(structural['controls-in-section-header']?.verdict, 'followed');
    assert.equal(structural['detail-in-frame-panel']?.verdict, 'followed');
    assert.equal(structural['bare-select-in-filters']?.verdict, 'followed');
    assert.equal(structural['banner-above-or-flush-page-header']?.verdict, 'followed');

    let promptSeen = '';
    const semanticItems = expectedItems(expected).filter((i) => i.scoring !== 'checker');
    const fakeSemanticJson = JSON.stringify(
      Object.fromEntries(semanticItems.map((item) => [item.id, { verdict: 'followed', reason: `semantic ${item.id}` }])),
    );
    const judged = fitJudge({
      folder: dir,
      expected,
      model: 'gemini-3.8-flash',
      runAgent: ({ prompt }) => {
        promptSeen = prompt;
        return { result: { result: fakeSemanticJson, usage: { input_tokens: 500, output_tokens: 100 } } };
      },
    });
    assert.doesNotMatch(promptSeen, /"queue-page"/, 'structural items are not sent to the AI judge');
    assert.match(promptSeen, /"review-panel"/, 'semantic items are sent to the AI judge');
    assert.equal(judged.fit['queue-page'].scored_by, 'checker');
    assert.equal(judged.fit['review-panel'].verdict, 'followed');
    assert.deepEqual(judged.fit_score, {
      score: 1,
      followed: expectedItems(expected).length,
      partly: 0,
      ignored: 0,
      applicable: expectedItems(expected).length,
    });
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('BUILD_PROMPT tells every arm alike not to start a dev server, since the page is rendered after it stops', () => {
  const prompt = BUILD_PROMPT('form-states');
  assert.match(prompt, /Do not start a dev server or run `vite`: the page is rendered after you stop\./, 'tells the agent not to start a preview, and why');
  for (const arm of ARMS) assert.doesNotMatch(prompt, new RegExp(`\\b${arm}\\b`), `names no arm (${arm})`);
  assert.doesNotMatch(prompt, /check:ds-usage|ds_check|plus-ds/, 'promises no check the control arm lacks');
  for (const task of TASKS) assert.equal(BUILD_PROMPT(task), prompt.replaceAll('form-states', task), `${task} gets the same words`);
});

test('PRD-style briefs: active build briefs do not hand over container or component names', () => {
  // Every name in the generated index, matched as code writes it: a capitalized whole word.
  const names = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'design-system/agent-views/ds-index.json'), 'utf8')).entries.map((e) => e.name);
  assert.ok(names.includes('Frame') && names.includes('TextField'), 'reads templates and components from the index');
  for (const task of ['session-review-queue', 'triage-repair', 'form-states']) {
    const brief = fs.readFileSync(path.join(REPO_ROOT, SCENARIOS, task, 'BRIEF.md'), 'utf8');
    for (const name of names) assert.doesNotMatch(brief, new RegExp(`\\b${name}\\b`), `${task} brief does not name ${name}`);
  }
});

test('form-states key checks the app shell and the page-level Section that carries the form', () => {
  const screen = expectedFor('form-states').screens.find((s) => ['template', 'container'].includes(s.check?.kind));
  assert.deepEqual(screen.check.components, ['Frame', 'Page', 'Section']);
});

test('summarize reports tokens and turns per clean build next to escapes, reach and fit', () => {
  const s = summarize([
    {
      arm: 'lookup',
      model: 'gemini-3.8-flash',
      task: 'session-review-queue',
      escapes: 0,
      by_rule: {},
      warnings: 0,
      warn_by_rule: {},
      turns: 12,
      total_input_tokens: 100000,
      agent_error: false,
      judge: { rendered: true },
      reach: {
        expected: ['a.md', 'b.md', 'c.md', 'd.md'],
        reached: ['a.md', 'b.md'],
        before_first_write: ['a.md'],
        hit: true,
        all_before_write: false,
      },
      fit: {
        i1: { verdict: 'followed', reason: 'ok' },
        i2: { verdict: 'partly', reason: 'half' },
        i3: { verdict: 'ignored', reason: 'miss' },
        i4: { verdict: 'n/a', reason: 'skip' },
      },
    },
    {
      arm: 'lookup',
      model: 'gemini-3.8-flash',
      task: 'debt-extend',
      escapes: 2,
      by_rule: { 'ds/no-raw-literal': 2 },
      warnings: 0,
      warn_by_rule: {},
      turns: 28,
      total_input_tokens: 300000,
      agent_error: false,
      judge: { rendered: true },
    },
    {
      arm: 'lookup',
      model: 'gemini-3.8-flash',
      task: 'page-from-prd',
      escapes: 0,
      by_rule: {},
      warnings: 0,
      warn_by_rule: {},
      turns: 16,
      total_input_tokens: 140000,
      agent_error: false,
      judge: { rendered: true },
    },
  ]).lookup['gemini-3.8-flash'];

  assert.equal(s.escapes_per_run, 0.67);
  assert.deepEqual(s.reach, {
    runs: 1,
    hit_rate: '1/1',
    reached: '2/4',
    before_first_write: '1/4',
  });
  assert.deepEqual(s.fit, {
    runs: 1,
    score: 0.5,
    followed: 1,
    partly: 1,
    ignored: 1,
    applicable: 3,
  });
  assert.equal(s.clean_runs, 2);
  assert.equal(s.tokens_per_clean_build, 120000);
  assert.equal(s.turns_per_clean_build, 14);
});



const FLOW_DOCS = ['AGENTS.md', 'design-system/guidelines/overview.md', 'skills/uno-prototype/references/deliverables/coded-build.md'];
const MULTI_STEP = 'build a multi-step form where a tutor answers questions about a session';
const FLOW_BRIEF = 'build a pre-session call off flow';

test('with-flows keeps the coded Flows and every other arm\'s copy has none: no source, no view, no index entry, no pointer, no worked example', async () => {
  const { createLookup } = await import('./lib/ds-lookup.mjs');
  const into = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-eval-flows-'));
  try {
    const kept = prepare({ ref: 'HEAD', arm: 'with-flows', task: 'form-states', into: path.join(into, 'with-flows') }).root;
    assert.ok(fs.existsSync(path.join(kept, 'design-system/src/flows')), 'with-flows keeps the flows source');
    assert.ok(fs.existsSync(path.join(kept, 'design-system/agent-views/flows/index.md')), 'with-flows keeps the flow views');
    for (const rel of FLOW_DOCS) assert.match(fs.readFileSync(path.join(kept, rel), 'utf8'), FLOW_MENTION, `with-flows: ${rel} points at flows`);
    assert.equal(createLookup(kept).find(FLOW_BRIEF).kit.flow?.name, 'Call off a session');

    for (const arm of ['current', 'lookup', 'checker-removed']) {
      const { root } = prepare({ ref: 'HEAD', arm, task: 'form-states', into: path.join(into, arm) });
      assert.equal(fs.existsSync(path.join(root, 'design-system/src/flows')), false, `${arm}: flows source`);
      assert.equal(fs.existsSync(path.join(root, 'design-system/agent-views/flows')), false, `${arm}: flow views`);
      for (const rel of FLOW_DOCS) assert.doesNotMatch(fs.readFileSync(path.join(root, rel), 'utf8'), FLOW_MENTION, `${arm}: ${rel} still points at flows`);
      const lookup = createLookup(root);
      assert.equal(lookup.find(FLOW_BRIEF).kit.flow, undefined, `${arm}: the kit names no flow`);
      assert.equal(lookup.guide('flow reflection').status, 'unknown', `${arm}: no flow by name`);
    }
  } finally { fs.rmSync(into, { recursive: true, force: true }); }
});


// What a copy's source imports, read the way Vite and Sass resolve it: `specifiersOf`, `landing` and `USAGE_FILE` are the script's own.

const CODE_OR_PAGE = /\.(?:[cm]?jsx?|tsx?|scss|css|mdx)$/;
const CONTAINER_SOURCE = /^design-system\/src\/components\/containers(?:\/|$)|^design-system\/src\/components\/text-and-data-display\/Table\/(?:Table\.(?:jsx|mdx|slots\.json|stories\.jsx|test\.jsx)|Table(?:Cases|Examples)\.jsx|TableContainer\.scss|index\.md)$/;
const FLOW_SOURCE = /^design-system\/src\/flows(?:\/|$)/;

// ── the ladder: code-only, essentials, templates-flows, with-flows ──────────────────

const LADDER_ARMS = ['control', 'code-only', 'code-all', 'lookup', 'essentials', 'templates-flows', 'with-flows'];
/** Copies of the arms the ladder compares, made once and removed when the file's tests end; a `prepare` that throws leaves no folder behind. */
let ladderMade;
function ladderCopies() {
  if (ladderMade) return ladderMade;
  const into = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-eval-ladder-'));
  try {
    const copies = { into };
    for (const arm of LADDER_ARMS) copies[arm] = prepare({ ref: 'HEAD', arm, task: 'form-states', into: path.join(into, arm) }).root;
    ladderMade = copies;
  } catch (err) {
    fs.rmSync(into, { recursive: true, force: true });
    throw err;
  }
  return ladderMade;
}
test.after(() => {
  if (ladderMade) fs.rmSync(ladderMade.into, { recursive: true, force: true });
});

const CONTAINER_DOC_PATHS = (rel) =>
  /^design-system\/(?:agent-views\/(?:templates|containers)|src\/storybook-docs\/(?:templates|containers))\//.test(rel) ||
  ['design-system/agent-views/_containers.json', 'design-system/agent-views/reference-screens.json', 'design-system/src/components/containers/Page/ReferenceScreens.stories.jsx'].includes(rel) ||
  /^design-system\/src\/components\/containers\/[^/]+\/(?:index\.md|[^/]+\.mdx)$/.test(rel) ||
  /^design-system\/src\/components\/text-and-data-display\/Table\/(?:index\.md|Table\.mdx)$/.test(rel);
const PATTERN_DOC_PATHS = (rel) =>
  /^design-system\/(?:agent-views\/patterns|src\/storybook-docs\/patterns)\//.test(rel) ||
  ['design-system/agent-views/ai/AiSuggestions.md', 'design-system/src/storybook-docs/ai/AiSuggestions/AiSuggestions.mdx'].includes(rel);

/** Files `upper` has that `lower` lacks, and files `lower` has that `upper` lacks. */
function ladderDiff(upper, lower) {
  const have = new Set(listCopy(lower));
  const top = listCopy(upper);
  const topSet = new Set(top);
  return { missing: top.filter((f) => !have.has(f)), added: [...have].filter((f) => !topSet.has(f)) };
}

const copyFile = (root, rel) => fs.readFileSync(path.join(root, rel), 'utf8');

/**
 * Whether a file the upper copy holds and the lower lacks went with a layer: it is one of the layer's files
 * (`isLayer`), or it imports, in the upper copy, a file of `missing` or a container or Flow path. What a cut takes out
 * takes the files that imported it along, so what stays still loads.
 */
function wentWith(upperRoot, missing, isLayer) {
  const gone = new Set(missing);
  const suffixes = ['', '.js', '.jsx', '.mjs', '.scss', '.css', '.json', '/index.js', '/index.jsx'];
  return (rel) => isLayer(rel) || (CODE_OR_PAGE.test(rel) && specifiersOf(copyFile(upperRoot, rel)).some((spec) => {
    const at = landing(spec, rel);
    return at && (CONTAINER_SOURCE.test(at) || FLOW_SOURCE.test(at) || suffixes.some((x) => gone.has(`${at}${x}`)));
  }));
}
/** The files the container and Flow source took with it: the source, the components that render a container, and what showed a container in use. */
function containerSourceLayer(upperRoot, missing) {
  const bound = evalMod.containerBoundComponents(upperRoot);
  const dirs = bound.map((b) => b.dir);
  // The names those components export through the components barrel, read from the upper copy's barrel.
  const barrelRel = 'design-system/src/components/index.js';
  const exported = new Set([...copyFile(upperRoot, barrelRel).matchAll(/^export\s*\{([^}]*)\}\s*from\s*'([^']+)'/gm)]
    .filter(([, , spec]) => dirs.includes(landing(spec, barrelRel)))
    .flatMap(([, list]) => list.split(',').map((p) => p.trim().split(/\s+as\s+/).pop())));
  // The container layer's own names: every export of a container's folder, and the Table shell's two (the table parts on the same line are components).
  for (const [, list, spec] of copyFile(upperRoot, barrelRel).matchAll(/^export\s*\{([^}]*)\}\s*from\s*'([^']+)'/gm)) {
    const names = list.split(',').map((p) => p.trim().split(/\s+as\s+/).pop());
    if (landing(spec, barrelRel).startsWith('design-system/src/components/containers/')) names.forEach((n) => exported.add(n));
    else if (landing(spec, barrelRel) === 'design-system/src/components/text-and-data-display/Table') names.filter((n) => ['Table', 'TABLE_KINDS'].includes(n)).forEach((n) => exported.add(n));
  }
  const takesGone = (rel) => CODE_OR_PAGE.test(rel) && [...copyFile(upperRoot, rel).matchAll(/\bimport\s*\{([^}]*)\}\s*from\s*'@\/components'/g)].some(([, list]) => list.split(',').some((p) => exported.has(p.trim().split(/\s+as\s+/)[0])));
  const testNames = (rel) => /^design-system\/.*\.test\.[cm]?[jt]sx?$/.test(rel) && bound.some((b) => new RegExp(`\\b${b.name}\\b`).test(copyFile(upperRoot, rel)));
  return wentWith(upperRoot, missing, (rel) => CONTAINER_SOURCE.test(rel) || FLOW_SOURCE.test(rel) || dirs.some((dir) => rel.startsWith(`${dir}/`)) || takesGone(rel) || testNames(rel));
}

test('each rung adds one layer: neighboring copies differ only by that layer\'s files, and a lower rung holds nothing the upper lacks', () => {
  const c = ladderCopies();
  const flows = ladderDiff(c['with-flows'], c.lookup);
  assert.deepEqual(flows.added, [], 'lookup holds nothing with-flows lacks');
  assert.ok(flows.missing.length && flows.missing.every((f) => FLOW_FILES.test(f)), 'lookup lacks only the Flows');
  const patterns = ladderDiff(c['with-flows'], c['templates-flows']);
  assert.deepEqual(patterns.added, [], 'templates-flows adds nothing with-flows lacks');
  assert.ok(patterns.missing.length > 20 && patterns.missing.every(PATTERN_DOC_PATHS), `templates-flows lacks only pattern docs; saw ${patterns.missing.filter((f) => !PATTERN_DOC_PATHS(f)).join(', ')}`);
  const templates = ladderDiff(c['templates-flows'], c.essentials);
  assert.deepEqual(templates.added, [], 'essentials adds nothing templates-flows lacks');
  // The components that render a container go with it, folder and all.
  const fromSource = containerSourceLayer(c['templates-flows'], templates.missing);
  const odd = templates.missing.filter((f) => !FLOW_FILES.test(f) && !CONTAINER_DOC_PATHS(f) && !fromSource(f));
  assert.ok(templates.missing.length > 8 && !odd.length, `essentials lacks only template docs, template and Flow source, the components that render a template and what imported them; saw ${odd.join(', ')}`);
  assert.ok(templates.missing.some(CONTAINER_DOC_PATHS) && templates.missing.some((f) => FLOW_FILES.test(f)), 'essentials lacks both layers templates-flows adds');
  assert.ok(templates.missing.includes('design-system/src/components/containers/Page/Page.jsx') && templates.missing.includes('design-system/src/components/containers/Page/index.js'), 'essentials lacks the container source and its barrel');
  // Component source stays in every arm; container source, and the components that render one, only from templates-flows up.
  for (const arm of ['essentials', 'templates-flows']) {
    for (const rel of ['design-system/src/components/index.js', 'design-system/src/components/forms-and-inputs/Select/Select.jsx']) {
      assert.ok(fs.existsSync(path.join(c[arm], rel)), `${arm}: ${rel} stays`);
    }
  }
  for (const rel of ['design-system/src/components/containers/Frame/Frame.jsx', 'design-system/src/components/ai/AiChat/AiChat.jsx']) {
    assert.ok(fs.existsSync(path.join(c['templates-flows'], rel)) && !fs.existsSync(path.join(c.essentials, rel)), `${rel} arrives with templates-flows`);
  }
  assert.ok(fs.existsSync(path.join(c['templates-flows'], 'design-system/src/components/containers/Page/Page.jsx')), 'templates-flows holds the container source');
});

test('control against essentials: control lacks the rules, the lookup\'s agent views, the checker and the foundation and component docs; it still carries the Storybook pages for containers and patterns', () => {
  const c = ladderCopies();
  const { missing, added } = ladderDiff(c.essentials, c.control);
  const inControlRemoved = (f) => CONTROL_REMOVED.some((r) => f === r || f.startsWith(`${r}/`));
  assert.ok(missing.length > 100, `control lacks ${missing.length} files essentials has`);
  const unexplained = missing.filter((f) => !inControlRemoved(f));
  assert.deepEqual(unexplained, [], 'every file control lacks is one CONTROL_REMOVED names');
  for (const rel of [
    'design-system/agent-views/ds-index.json', // the lookup's index
    'design-system/agent-views/components/index.md', // the component docs
    'design-system/guidelines/foundations/overview.md', // the foundation docs
    'scripts/lib/ds-usage.mjs', // the checker
    'skills/uno-prototype/SKILL.md', // the skills that carry the rules
  ]) {
    assert.ok(missing.includes(rel), `control lacks ${rel}`);
  }
  // The rules: control's AGENTS.md is the short one, essentials' is the constitution.
  assert.notEqual(copyFile(c.control, 'AGENTS.md'), copyFile(c.essentials, 'AGENTS.md'));
  assert.match(copyFile(c.essentials, 'AGENTS.md'), /design-system\/agent-views\/components\/index\.md/);
  assert.doesNotMatch(copyFile(c.control, 'AGENTS.md'), /design-system\/agent-views/);
  // The step is not purely additive: control keeps the Storybook pages and demos for patterns and containers, which essentials cuts.
  assert.ok(added.length > 50, 'control holds files essentials lacks');
  const fromSource = containerSourceLayer(c.control, added);
  const unexplainedAdded = added.filter((f) => !(CONTAINER_DOC_PATHS(f) || PATTERN_DOC_PATHS(f) || fromSource(f)));
  assert.deepEqual(unexplainedAdded, [], 'every file only control holds is a template or pattern page or demo, template or Flow source, or a file that imports one');
});

/** Every replacement text the layer cuts can insert (a captured group they keep is not one); a line of a lower rung may hold these where the upper rung held the pointer. */
function insertedByCuts() {
  const lists = [CONTAINER_CUTS, PATTERN_CUTS, FLOW_PATTERN_CUTS, containerDocPatternCuts([]), ...Object.values(LAYER_POINTERS).flatMap((layer) => Object.values(layer))];
  const texts = lists.flat().filter((cut) => Array.isArray(cut) && typeof cut[1] === 'string').flatMap((cut) => cut[1].split(/\$\d/));
  return [...new Set(texts.map((text) => text.trim()).filter(Boolean))].sort((a, b) => b.length - a.length);
}

/** Whether every character of `part` occurs in `whole`, in order. */
function isSubsequence(part, whole) {
  let at = 0;
  for (const ch of part) {
    at = whole.indexOf(ch, at);
    if (at < 0) return false;
    at += 1;
  }
  return true;
}

/** Whether `text` is something `from` could become by cutting: the characters left are in order, but for a replacement a cut inserts. */
const derivesFrom = (text, from, inserted) => isSubsequence(inserted.reduce((rest, ins) => rest.split(ins).join(''), text), from);

/** The changed stretches between two lists of lines, by their longest common run: each is the lines only `a` has and the lines only `b` has. */
function hunksOf(a, b) {
  const width = b.length + 1;
  const table = new Uint32Array((a.length + 1) * width);
  for (let i = a.length - 1; i >= 0; i -= 1) {
    for (let j = b.length - 1; j >= 0; j -= 1) table[i * width + j] = a[i] === b[j] ? table[(i + 1) * width + j + 1] + 1 : Math.max(table[(i + 1) * width + j], table[i * width + j + 1]);
  }
  const out = [];
  let i = 0;
  let j = 0;
  let hunk = null;
  const close = () => { if (hunk) out.push(hunk); hunk = null; };
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) { close(); i += 1; j += 1; continue; }
    hunk ??= { upper: [], lower: [] };
    if (j >= b.length || (i < a.length && table[(i + 1) * width + j] >= table[i * width + j + 1])) { hunk.upper.push(a[i]); i += 1; } else { hunk.lower.push(b[j]); j += 1; }
  }
  close();
  return out;
}

/** What `lower` holds that no cut could have made from `upper`, as stretches of lines: what a stretch of `lower` has must derive from the stretch of `upper` it replaced. */
function unexplainedLines(upper, lower, inserted) {
  return hunksOf(upper.split('\n'), lower.split('\n'))
    .filter(({ upper: from, lower: to }) => to.join('\n').trim() && !derivesFrom(to.join('\n'), from.join('\n'), inserted))
    .map(({ lower: to }) => to.join('\n'));
}

/** The same for parsed data: walk the two in step; a string of `lower` must be `upper`'s or derive from it, a key or element it has must be one `upper` has. */
function unexplainedData(upper, lower, inserted, where = '') {
  if (typeof lower === 'string') return typeof upper === 'string' && (upper === lower || derivesFrom(lower, upper, inserted)) ? [] : [`${where}: ${JSON.stringify(lower).slice(0, 120)}`];
  if (Array.isArray(lower)) {
    if (upper == null && lower.length === 0) return [];
    if (!Array.isArray(upper)) return [`${where}: an array where the upper rung has none`];
    const identity = (x) => (x && typeof x === 'object' ? x.name ?? x.doc ?? x.path ?? JSON.stringify(x).slice(0, 80) : x);
    const out = [];
    lower.forEach((item, i) => {
      const matches = [upper[i], ...upper.filter((x) => identity(x) === identity(item)), ...(typeof item === 'string' ? upper : [])];
      const fits = matches.some((x) => x !== undefined && unexplainedData(x, item, inserted, where).length === 0);
      if (!fits) out.push(`${where}[${i}] has no source in the upper rung: ${JSON.stringify(item).slice(0, 120)}`);
    });
    return out;
  }
  if (lower && typeof lower === 'object') {
    if (!upper || typeof upper !== 'object' || Array.isArray(upper)) return [`${where}: an object where the upper rung has none`];
    return Object.entries(lower).flatMap(([key, value]) => (key in upper ? unexplainedData(upper[key], value, inserted, `${where}.${key}`) : [`${where}.${key} is new`]));
  }
  return upper === lower ? [] : [`${where}: ${lower}`];
}

const parseData = (text) => JSON.parse(text, (_k, v) => (v && typeof v === 'object' && !Array.isArray(v) && Array.isArray(v.$lines) && Object.keys(v).length === 1 ? v.$lines.join('') : v));

/** Every file both rungs hold that differs, and what in it no cut could have made. */
function contentDiff(upperRoot, lowerRoot, inserted) {
  const lowerFiles = new Set(listCopy(lowerRoot));
  const changed = [];
  const unexplained = [];
  for (const rel of listCopy(upperRoot)) {
    if (!lowerFiles.has(rel)) continue;
    const upper = copyFile(upperRoot, rel);
    const lower = copyFile(lowerRoot, rel);
    if (upper === lower) continue;
    changed.push(rel);
    const odd = rel.endsWith('.json') ? unexplainedData(parseData(upper), parseData(lower), inserted) : unexplainedLines(upper, lower, inserted);
    for (const item of odd.slice(0, 3)) unexplained.push(`${rel}: ${item}`);
  }
  return { changed, unexplained };
}

/** The bottom step of the ladder: what `bottom` holds, `essentials` holds too, and what only `essentials` holds is the harness. */
function bottomStep(bottom, essentials) {
  const { missing, added } = ladderDiff(essentials, bottom);
  const inControlRemoved = (f) => CONTROL_REMOVED.some((r) => f === r || f.startsWith(`${r}/`));
  return { added, missing, unexplainedMissing: missing.filter((f) => !inControlRemoved(f)) };
}

test('code-only against essentials: no file is held by code-only alone, and what only essentials holds is the rules, the lookup, the checker and the foundation and component docs', () => {
  const c = ladderCopies();
  // The finding: control is not a rung. It holds pages and demos for containers and patterns that essentials cuts.
  const fromControl = bottomStep(c.control, c.essentials);
  assert.ok(fromControl.added.length > 50, `control holds ${fromControl.added.length} files essentials lacks`);
  // code-only is the copy that makes the step additive.
  const { added, missing, unexplainedMissing } = bottomStep(c['code-only'], c.essentials);
  assert.deepEqual(added, [], 'no file is held by code-only alone');
  // Beside the harness, code-only lacks the usage material under the source, and the files that imported it.
  const usage = (rel) => rel.startsWith('design-system/src/') && (USAGE_FILE.test(rel) || rel.startsWith('design-system/src/storybook-docs/'));
  // Component source only usage material imports (sample data a story and a test share) goes with it.
  const importers = new Map();
  for (const rel of listCopy(c.essentials).filter((f) => CODE_OR_PAGE.test(f))) {
    for (const spec of specifiersOf(copyFile(c.essentials, rel))) {
      const at = landing(spec, rel);
      if (at) (importers.get(at) ?? importers.set(at, []).get(at)).push(rel);
    }
  }
  const usageOnly = (rel) => rel.startsWith('design-system/src/components/') && [rel, rel.replace(/\.[cm]?[jt]sx?$/, '')].some((at) => importers.get(at)?.length && importers.get(at).every(usage));
  const fromUsage = wentWith(c.essentials, missing, (rel) => usage(rel) || usageOnly(rel));
  assert.deepEqual(unexplainedMissing.filter((f) => !fromUsage(f)), [], 'every file only essentials holds is one CONTROL_REMOVED names, usage material beside the source, or a file that imported it');
  assert.ok(missing.some((f) => f.endsWith('.stories.jsx')) && missing.some((f) => /[Ee]xamples\.jsx$/.test(f)) && missing.includes('design-system/src/components/forms-and-inputs/Select/index.md'), 'code-only lacks the stories, examples and docs beside the source');
  for (const rel of [
    'design-system/agent-views/ds-index.json',
    'design-system/agent-views/components/index.md',
    'design-system/guidelines/foundations/overview.md',
    'scripts/lib/ds-usage.mjs',
    'skills/uno-prototype/SKILL.md',
  ]) assert.ok(missing.includes(rel), `code-only lacks ${rel}`);
  // Component source stays in code-only; no Flow, container or pattern page does.
  for (const rel of ['design-system/src/components/index.js', 'design-system/src/components/forms-and-inputs/Select/Select.jsx']) assert.ok(fs.existsSync(path.join(c['code-only'], rel)), `code-only keeps ${rel}`);
  const held = listCopy(c['code-only']);
  assert.deepEqual(held.filter((f) => FLOW_FILES.test(f) || CONTAINER_DOC_PATHS(f) || PATTERN_DOC_PATHS(f)), [], 'code-only holds no Flow, container or pattern page');
  // A file both hold differs only by a harness pointer: the rules file, the hooks, and the checker's script entry.
  const { changed, unexplained } = contentDiff(c.essentials, c['code-only'], insertedByCuts());
  const harnessPointers = ['AGENTS.md', '.claude/settings.json', 'package.json'];
  assert.deepEqual(changed.filter((f) => !harnessPointers.includes(f)), [], 'only the harness pointers differ');
  assert.deepEqual(unexplained.filter((l) => !harnessPointers.some((f) => l.startsWith(`${f}:`))), []);
  assert.ok(!copyFile(c['code-only'], 'package.json').includes('check:ds-usage'), 'code-only has no checker script entry');
  assert.notEqual(copyFile(c['code-only'], 'AGENTS.md'), copyFile(c.essentials, 'AGENTS.md'));
  assert.doesNotMatch(copyFile(c['code-only'], 'AGENTS.md'), /design-system\/agent-views/);
});

test('code-only: nothing in the copy points at a container page, a pattern page or a Flow that is not there', () => {
  // The scan applies to a copy without the harness docs: read against `control` (no index in either), the files it counts as removed are exactly the container and pattern pages, and the Storybook pages and docs code-only still holds must not link to them.
  const c = ladderCopies();
  // Read for the two layers' pages: the container source and the usage material beside the source are cut too, and a pointer at one of those is not this check's.
  const scan = danglingPointers(c['code-only'], c.control, { counted: (f) => CONTAINER_DOC_PATHS(f) || PATTERN_DOC_PATHS(f) });
  assert.deepEqual(scan.left, [], 'nothing in the copy points at a page that is not there');
  assert.ok(scan.removed.length > 50 && scan.removed.every((f) => CONTAINER_DOC_PATHS(f) || PATTERN_DOC_PATHS(f)), 'the removed files read are the two layers');
  assert.ok(scan.ids.includes('components-containers-page') && scan.ids.includes('patterns-forms'), 'the Storybook ids of both layers are checked');
});

test('neighboring rungs differ in contents only where a cut took out that layer\'s pointer or text: nothing in a lower rung is new', () => {
  const c = ladderCopies();
  const inserted = insertedByCuts();
  assert.ok(inserted.length > 3, 'the cuts insert a few replacement texts');
  const kinds = [
    ['with-flows', 'lookup', 'the Flows', /^(?:AGENTS\.md|design-system\/guidelines\/overview\.md|skills\/uno-prototype\/references\/deliverables\/coded-build\.md|design-system\/agent-views\/ds-index\.json)$/],
    ['with-flows', 'templates-flows', 'the pattern docs', /\.(?:md|mdx|json)$/],
    // The components barrel loses the export lines of the components that render a container.
    // The components barrel loses the container lines, and the Table folder's index stops re-exporting the shell.
    ['templates-flows', 'essentials', 'the template docs', /\.(?:md|mdx|json)$|^design-system\/src\/components\/(?:index\.js|text-and-data-display\/Table\/index\.js)$/],
  ];
  for (const [upper, lower, layer, shape] of kinds) {
    // essentials' post-edit hook runs with the container rules off: the one text it gains.
    const off = evalMod.rulesOffFor(lower);
    const { changed, unexplained } = contentDiff(c[upper], c[lower], off.length ? [`DS_USAGE_RULES_OFF=${off.join(',')} `, ...inserted] : inserted);
    assert.ok(changed.length > 0, `${lower} differs from ${upper} in ${layer}`);
    assert.deepEqual(changed.filter((f) => !shape.test(f)), [], `${lower}: only documents differ from ${upper}`);
    assert.deepEqual(unexplained, [], `${lower} holds text ${upper} does not, beyond a cut's replacement`);
  }
});

test('the content check sees a lower rung that holds something new, and stays quiet on a cut', () => {
  const inserted = insertedByCuts();
  assert.deepEqual(unexplainedLines(`keep this\nSee [X](${DOCS_LINK}patterns-x--docs).\nand this`, 'keep this\nand this', inserted), []);
  assert.deepEqual(unexplainedLines('a b c d', 'a b d', inserted), []);
  assert.deepEqual(unexplainedLines('a b c d', 'a b e d', inserted), ['a b e d']);
  assert.deepEqual(unexplainedData({ a: ['x y z', 'k'], b: 1 }, { a: ['x z'] }, inserted), []);
  assert.equal(unexplainedData({ a: ['x y z'] }, { a: ['x q z'] }, inserted).length, 1);
  assert.equal(unexplainedData({ a: 1 }, { a: 1, b: 2 }, inserted).length, 1);
});

/** What the lookup of a copy sends at connection: the orientation, the instructions and every tool's text. */
async function lookupTexts(lookup) {
  const { instructionsFor, toolsFor } = await import('./lib/ds-mcp-server.mjs');
  return [
    ['guide()', lookup.guide().text],
    ['the instructions', instructionsFor(lookup.features)],
    ...toolsFor(lookup.features, lookup.hasTopic).map((tool) => [`${tool.name}'s description and schema`, `${tool.description}\n${JSON.stringify(tool.inputSchema)}`]),
  ];
}

/** What the lookup answers for a topic that is not a guideline at all, as the shape a gone layer must answer in. */
const unknownGuide = (lookup) => {
  const { topic, ...rest } = lookup.guide('zzz-nothing');
  return { ...rest, topics: undefined, next: undefined };
};

// The guide topic of the container pages: `containers` in a regenerated index, `templates` in one from before the rename.
const CONTAINERS_TOPIC = 'containers' in (readIndex(REPO_ROOT).topics ?? {}) ? 'containers' : 'templates';
test('essentials: the container docs, the Flows and the pattern docs are gone from the copy, and the lookup in it answers about them as it does for a name that does not exist', async () => {
  const { createLookup, render } = await import('./lib/ds-lookup.mjs');
  const c = ladderCopies();
  const index = readIndex(c.essentials);
  assert.deepEqual(index.contextPages, [], 'no template or pattern page');
  assert.deepEqual(index.flows, []);
  assert.deepEqual(index.referenceScreens, []);
  assert.ok(Object.values(index.backEdges).every((e) => !e.usedIn.length && !e.governedBy.length), 'no back-edge');
  for (const rel of Object.keys(index.guides)) assert.ok(fs.existsSync(path.join(c.essentials, rel)), `${rel} is a guide the copy still has`);
  for (const [topic, rel] of Object.entries(index.topics)) assert.ok(fs.existsSync(path.join(c.essentials, rel)), `topic ${topic} points at ${rel}`);
  const full = readIndex(c['with-flows']);
  // The container source is not in the copy, so the lookup offers no container: an import it gave would not resolve.
  // Popup is a container whose component other components render: the copy keeps that component, so the lookup keeps its record (KEPT_COMPONENT_FILES).
  assert.deepEqual(index.entries.filter((e) => ['template', 'container'].includes(e.kind) && !isKeptComponentRecord(e)).map((e) => e.name), [], 'no container entry');
  assert.deepEqual(index.entries.filter(isKeptComponentRecord).map((e) => e.name).sort(), ['PageHeader', 'Popup'], 'the kept component code keeps its records, and only it');
  const containerNames = full.entries.filter((e) => !isKeptComponentRecord(e) && (['template', 'container'].includes(e.kind) || /\/containers\/|\/Table\/Table\.jsx$/.test(e.source))).map((e) => e.name);
  assert.ok(containerNames.includes('Table') && containerNames.includes('Frame'), 'the full lookup holds the containers and Table');
  assert.deepEqual(index.barrels['@/components'].filter((n) => containerNames.includes(n)), [], 'the barrel list offers no container name');
  assert.ok(full.barrels['@/components'].includes('Frame'), 'the full lookup does offer them');
  for (const entry of index.entries) assert.ok(fs.existsSync(path.join(c.essentials, entry.source)), `${entry.name}'s source is in the copy`);
  // Read for the layers' pages; the container source, and the stories and docs pages that imported a container, are cut too, and a pointer at one of those is not this check's.
  const scan = danglingPointers(c.essentials, c['with-flows'], { counted: (f) => CONTAINER_DOC_PATHS(f) || PATTERN_DOC_PATHS(f) });
  assert.deepEqual(scan.left, [], 'nothing in the copy points at a page that is not there');
  for (const t of [CONTAINERS_TOPIC, 'frame', 'patterns', 'forms', 'filtering', 'common-actions', 'ai-suggests-you-decide']) assert.ok(scan.goneTopics.includes(t), t);
  assert.ok(scan.ids.includes('components-containers-page') && scan.ids.includes('patterns-forms'), 'the Storybook ids of both layers are checked');

  const lookup = createLookup(c.essentials);
  // What the lookup sends names none of it: the guide with no argument, the instructions, each tool's text.
  for (const [what, text] of await lookupTexts(lookup)) assert.deepEqual(scan.pointersIn(text), [], what);
  assert.doesNotMatch(lookup.guide().text, /ds_guide\("(?:templates|containers|patterns|frame)"\)|nearest phase Flow/);
  const unknown = unknownGuide(lookup);
  for (const t of [CONTAINERS_TOPIC, 'frame', 'modal', 'patterns', 'forms', 'empty', 'common-actions']) {
    const answer = lookup.guide(t);
    assert.equal(answer.text, null, t);
    assert.equal(answer.path, null, t);
    assert.deepEqual({ ...answer, topic: undefined, topics: undefined, next: undefined }, { ...unknown, topic: undefined }, t);
    for (const gone of [CONTAINERS_TOPIC, 'patterns', 'frame', 'forms']) assert.ok(!answer.topics.includes(gone), `${t}: the topic list offers no ${gone}`);
    assert.match(render('guide', answer), /^No guideline /, t);
  }
  assert.equal(lookup.guide('flow reflection').status, 'unknown');
  const kit = lookup.find('Build a student list screen with search and filters').kit;
  assert.equal(kit.container, undefined, 'the kit names no container');
  assert.deepEqual(kit.patterns, [], 'the kit names no pattern');
  assert.equal(kit.flow, undefined);
  assert.ok(kit.components.length >= 3);
  const found = lookup.find('Forms');
  assert.ok(!found.results.some((r) => ['pattern', 'template', 'container', 'guide'].includes(r.kind)), 'find returns no page');
  assert.ok(!lookup.find('Frame').results.some((r) => ['template', 'container'].includes(r.kind)), 'no container is found');
  assert.notEqual(lookup.get('Frame').records[0].status, 'exists', 'nor is one a name');
  // `ds get Frame` prints no container guidance: not the summary the full index has.
  const frameSummary = full.entries.find((e) => e.name === 'Frame').summary;
  assert.ok(frameSummary, 'the full index has a summary for Frame');
  const printed = render('get', lookup.get('Frame'));
  assert.ok(!printed.includes(frameSummary), 'no summary');
  assert.doesNotMatch(printed, /Governed by|Used in/);
  assert.doesNotMatch(render('get', lookup.get('Select')), /Governed by|Used in/);
  assert.match(render('check', lookup.check({ code: "import { Button } from '@/components';\nexport const X = () => <Button>Save</Button>;" })), /Clean/);

  // The build rules and the stage tables name no container and no pattern.
  assert.doesNotMatch(copyFile(c.essentials, 'AGENTS.md'), /starts from a (?:template|container)|each choice from its pattern/);
  const overview = copyFile(c.essentials, 'design-system/guidelines/overview.md');
  assert.doesNotMatch(overview, /\*\*(?:\d\. )?(?:Template|Container|Blocks)\*\*|Filtering, Search, Forms|governs each situation|ds guide (?:templates|containers)|ds guide <pattern>/);
  assert.match(overview, /\*\*Pieces\*\*/, 'the stages that stay are named');
  const componentsIndex = copyFile(c.essentials, 'design-system/agent-views/components/index.md');
  assert.doesNotMatch(componentsIndex, /^## Containers|governing pattern|Containers table|src\/templates\/[A-Za-z]+\/[A-Za-z]+\.mdx/m);
});

test('templates-flows: the container docs, the reference screens and the Flows stay, the pattern docs and every pointer at them are gone', async () => {
  const { createLookup, render } = await import('./lib/ds-lookup.mjs');
  const c = ladderCopies();
  const index = readIndex(c['templates-flows']);
  assert.ok(index.contextPages.length && index.contextPages.every((p) => ['template', 'container'].includes(p.kind)), 'container pages only');
  assert.equal(index.referenceScreens.length, 2);
  assert.ok(index.flows.length >= 10);
  for (const flow of index.flows) {
    assert.deepEqual(flow.patterns, [], flow.name);
    assert.ok((flow.screens ?? []).every((s) => !s.patterns.length), flow.name);
    assert.doesNotMatch(flow.text, /patterns the Flow declares|^- \*\*Patterns:\*\*|ds guide (?:forms|errors|filtering|navigation)/m, `${flow.name}'s view names no pattern`);
  }
  assert.ok(Object.values(index.backEdges).every((e) => !e.governedBy.length), 'no "governed by" edge');
  assert.ok(Object.values(index.backEdges).some((e) => e.usedIn.length), 'the "used in" edges stay');
  for (const rel of Object.keys(index.guides)) assert.ok(fs.existsSync(path.join(c['templates-flows'], rel)), `${rel} is a guide the copy still has`);
  const scan = danglingPointers(c['templates-flows'], c['with-flows']);
  assert.deepEqual(scan.left, [], 'nothing in the copy points at a page that is not there');
  assert.ok(scan.goneTopics.includes('patterns') && scan.goneTopics.includes('forms') && !scan.goneTopics.includes(CONTAINERS_TOPIC) && !scan.goneTopics.includes('frame'));
  const flowView = copyFile(c['templates-flows'], 'design-system/agent-views/flows/Screens/Admin/Tutors/Overview.md');
  assert.match(flowView, /main container `Frame`; \d+ states; \d+ parts\./);
  assert.doesNotMatch(flowView, /[Pp]atterns/);

  const lookup = createLookup(c['templates-flows']);
  for (const [what, text] of await lookupTexts(lookup)) assert.deepEqual(scan.pointersIn(text), [], what);
  assert.match(lookup.guide().text, /ds_guide\("(?:containers|templates)"\)/, 'the containers stay in the orientation');
  assert.match(lookup.guide().text, /nearest phase Flow/, 'and so do the Flows');
  assert.doesNotMatch(lookup.guide().text, /ds_guide\("patterns"\)|<pattern>/);
  const unknown = unknownGuide(lookup);
  for (const t of ['patterns', 'forms', 'filtering', 'common-actions']) {
    const answer = lookup.guide(t);
    assert.equal(answer.text, null, t);
    assert.deepEqual({ ...answer, topic: undefined, topics: undefined, next: undefined }, { ...unknown, topic: undefined }, t);
    assert.match(render('guide', answer), /^No guideline /, t);
  }
  for (const t of [CONTAINERS_TOPIC, 'frame', 'modal']) assert.ok(lookup.guide(t).text, t);
  const kit = lookup.find('Build a student list screen with search and filters').kit;
  assert.equal(kit.container.name, 'Frame');
  assert.deepEqual(kit.patterns, []);
  const searchField = lookup.find('SearchField');
  assert.ok(searchField.results.length > 0, 'SearchField is found');
  assert.doesNotMatch(render('find', searchField), /Governed by/);
  assert.equal(lookup.find(FLOW_BRIEF).kit.flow?.name, 'Call off a session', 'a Flow is still a worked example');
  assert.ok(lookup.guide('flow call-off-a-session').text, 'and a Flow still opens');
  for (const query of ['List with filters', 'a list screen']) assert.ok(lookup.find(query).results.some((r) => r.kind === 'reference'), `the reference screen is still found by "${query}"`);

  // The build rules keep the container and name no pattern.
  const agents = copyFile(c['templates-flows'], 'AGENTS.md');
  assert.match(agents, /a screen starts from a container \(ADR-056\), built in stages/);
  assert.doesNotMatch(agents, /each choice from its pattern/);
  const overview = copyFile(c['templates-flows'], 'design-system/guidelines/overview.md');
  assert.match(overview, /\*\*(?:\d\. )?Container\*\*/);
  assert.doesNotMatch(overview, /\*\*(?:\d\. )?Blocks\*\*[^\n]*(?:Filtering, Search|governs)|ds guide <pattern>|PatternsOverview/);
  const componentsIndex = copyFile(c['templates-flows'], 'design-system/agent-views/components/index.md');
  assert.match(componentsIndex, /^## Containers: start a page/m, 'the Containers table stays');
  assert.doesNotMatch(componentsIndex, /governing pattern/);

  // The container docs name no pattern: not in the Containers overview, and not as a rule handed to one.
  const docs = listCopy(c['templates-flows']).filter((rel) => CONTAINER_DOC_FILES.test(rel));
  assert.ok(docs.length > 14, `the template docs are there (${docs.length})`);
  const overviewMd = copyFile(c['templates-flows'], 'design-system/agent-views/containers/ContainersOverview.md');
  assert.doesNotMatch(overviewMd, /^\| Scenario \| Container \| Patterns/m);
  assert.match(overviewMd, /^\| Scenario \| Container \| Components \|/m);
  assert.match(overviewMd, /^## Frame, Screen, Flow/m, 'the Frame, Screen, Flow part stays');
  for (const rel of docs) {
    const text = copyFile(c['templates-flows'], rel);
    assert.doesNotMatch(text, /Templates and patterns|Use patterns to guide|by the \w+(?: \w+)? pattern|\bthe \w+(?: \w+)? pattern\b|listed in (?:the )?Patterns|Patterns overview|<th>Patterns<\/th>/, rel);
  }
  assert.ok(index.contextPages.every((p) => !/Templates and patterns|Patterns overview|\| Patterns \|/.test(p.text ?? '')), 'nor does the index\'s page of them');
});

// ── the bare rungs: container and Flow source arrives with templates-flows ──────────────────

/**
 * The component code in the containers folder a bare rung keeps, written out here rather than read from the module's rule:
 * the Popup component (other components render it) with its own stories and tests, and the Page header part folder.
 */
const KEPT_COMPONENT_FILES = [
  'design-system/src/components/containers/Popup/Popup.jsx',
  'design-system/src/components/containers/Popup/Popup.scss',
  'design-system/src/components/containers/Popup/index.js',
  'design-system/src/components/containers/Popup/PopupComponent.stories.jsx',
  'design-system/src/components/containers/Popup/PopupComponent.test.jsx',
  'design-system/src/components/containers/Popup/PopupDismissal.stories.jsx',
  'design-system/src/components/containers/Popup/PopupFamily.stories.jsx',
  'design-system/src/components/containers/Page/PageHeader/PageHeader.jsx',
  'design-system/src/components/containers/Page/PageHeader/PageHeader.scss',
  'design-system/src/components/containers/Page/PageHeader/PageHeader.stories.jsx',
  'design-system/src/components/containers/Page/PageHeader/PageHeader.test.jsx',
  'design-system/src/components/containers/Page/PageHeader/index.js',
  'design-system/src/components/containers/Page/PageHeader/index.md',
];

/** A lookup entry or manifest record whose source is kept component code. */
const isKeptComponentRecord = (record) => KEPT_COMPONENT_FILES.includes(record.source);

test('the module keeps exactly the component code in the containers folder this test names, and no container file', () => {
  const inContainers = listCopy(path.join(REPO_ROOT, 'design-system/src/components/containers')).map((f) => `design-system/src/components/containers/${f}`);
  assert.deepEqual(inContainers.filter((rel) => evalMod.KEPT_COMPONENT_SOURCE.test(rel)).sort(), [...KEPT_COMPONENT_FILES].sort());
  for (const rel of ['design-system/src/components/containers/Popup/Popup.mdx', 'design-system/src/components/containers/Popup/Popup.stories.jsx', 'design-system/src/components/containers/Popup/index.md', 'design-system/src/components/containers/Page/Page.jsx', 'design-system/src/components/containers/Modal/Modal.jsx']) {
    assert.ok(!evalMod.KEPT_COMPONENT_SOURCE.test(rel), `${rel} is container material`);
  }
});

/** The names the components barrel exports for the container layer, read from the real tree: the containers and the Table shell. */
const CONTAINER_NAMES = evalMod.containerLayerExports(REPO_ROOT);

/** What a bare rung's copy holds that its rung does not allow, one line each. */
function bareRungLeaks(root, { arm, task }) {
  const kept = Object.keys(evalMod.KEPT_CONTAINER_SOURCE ?? {});
  const suffixes = ['', '.js', '.jsx', '.scss', '.css', '/index.js'];
  const leaks = [];
  for (const rel of listCopy(root)) {
    // Component code filed in the containers folder (Popup's component, Page header) stays, as it did before it moved there.
    const keptComponent = KEPT_COMPONENT_FILES.includes(rel);
    if (CONTAINER_SOURCE.test(rel) && !keptComponent && /\.jsx?$/.test(rel)) leaks.push(`${rel}: container code`);
    else if (CONTAINER_SOURCE.test(rel) && !keptComponent && !kept.includes(rel)) leaks.push(`${rel}: container source`);
    if (FLOW_SOURCE.test(rel)) leaks.push(`${rel}: Flow source`);
    const proto = rel.match(/^prototypes\/([^/]+)\//)?.[1];
    if (proto && proto !== `eval-${task}`) leaks.push(`${rel}: another prototype`);
    if (arm === 'code-only' && rel.startsWith('design-system/src/') && (USAGE_FILE.test(rel) || rel.startsWith('design-system/src/storybook-docs/'))) leaks.push(`${rel}: usage or docs beside the source`);
    if (!CODE_OR_PAGE.test(rel)) continue;
    for (const spec of specifiersOf(copyFile(root, rel))) {
      const at = landing(spec, rel);
      if (!at) continue;
      if (at === 'design-system/src/components' || at === 'design-system/src/components/index' || at === 'design-system/src/components/index.js') {
        // The one barrel stays; what a bare rung must not do is take a container's name from it, which it no longer offers.
        for (const [, list] of copyFile(root, rel).matchAll(/\bimport\s*(?:[\w$]+\s*,\s*)?\{([^}]*)\}\s*from\s*['"]@\/components['"]/g)) {
          const taken = list.split(',').map((part) => part.trim().split(/\s+as\s+/)[0]).filter((name) => CONTAINER_NAMES.has(name));
          if (taken.length) leaks.push(`${rel}: takes container names from the components barrel (${taken.join(', ')})`);
        }
      }
      // Any import into the container source is a leak, but of a kept style: the copy has no container to import.
      else if (CONTAINER_SOURCE.test(at) && !suffixes.some((x) => kept.includes(`${at}${x}`) || KEPT_COMPONENT_FILES.includes(`${at}${x}`))) leaks.push(`${rel}: imports container source (${spec})`);
      if (FLOW_SOURCE.test(at)) leaks.push(`${rel}: imports a Flow (${spec})`);
    }
  }
  return leaks;
}

test('code-only and essentials hold no container or Flow source, no other prototype and nothing that imports a container; code-only holds no usage material beside the source', () => {
  const c = ladderCopies();
  for (const arm of ['code-only', 'essentials']) {
    const leaks = bareRungLeaks(c[arm], { arm, task: 'form-states' });
    assert.deepEqual(leaks.slice(0, 20), [], `${arm}: ${leaks.length} file(s) its rung does not hold`);
  }
  // The rungs above hold the layer: the same check finds it there, so it is seen both ways.
  const above = bareRungLeaks(c['templates-flows'], { arm: 'essentials', task: 'form-states' });
  for (const kind of [/container code/, /container source/, /imports container source/]) assert.ok(above.some((l) => kind.test(l)), `templates-flows holds ${kind}`);
  assert.ok(bareRungLeaks(c.essentials, { arm: 'code-only', task: 'form-states' }).some((l) => /usage or docs/.test(l)), 'essentials holds the component docs and stories code-only lacks');
});

test('the components that render a container are found by rule and gone from both bare rungs, with their barrel lines, docs, tests and index entries', async () => {
  const { parseDsIndex } = await import('./lib/ds-lookup.mjs');
  const c = ladderCopies();
  const bound = evalMod.containerBoundComponents(REPO_ROOT);
  assert.deepEqual(bound.map((b) => b.name), ['AiChat', 'AiQuestionBlock', 'CommandMenu'], 'the components whose own source imports a template today');
  assert.deepEqual(evalMod.containerBoundComponents(c['templates-flows']), bound, 'the rung above holds them');
  for (const arm of ['code-only', 'essentials']) {
    const files = listCopy(c[arm]);
    assert.deepEqual(evalMod.containerBoundComponents(c[arm]), [], `${arm}: no component renders a container`);
    for (const { dir } of bound) assert.ok(!files.some((f) => f.startsWith(`${dir}/`)), `${arm}: ${dir} is gone`);
    const barrel = copyFile(c[arm], 'design-system/src/components/index.js');
    for (const { name } of bound) assert.doesNotMatch(barrel, new RegExp(`\\b${name}\\b`), `${arm}: the barrel exports no ${name}`);
    assert.ok(!files.some((f) => /^design-system\/tests\/ai-chat-/.test(f)), `${arm}: the tests that read AiChat are gone`);
  }
  // At essentials the checker's facts, the lookup and the index docs list neither a container nor a removed component.
  const facts = JSON.parse(copyFile(c.essentials, 'design-system/agent-views/components.json'));
  assert.deepEqual(facts.components.filter((e) => ['template', 'container'].includes(e.kind) && !isKeptComponentRecord(e)).map((e) => e.name), [], 'components.json lists no container as importable');
  assert.ok(JSON.parse(copyFile(c['templates-flows'], 'design-system/agent-views/components.json')).components.some((e) => ['template', 'container'].includes(e.kind)), 'the rung above lists them');
  const index = parseDsIndex(copyFile(c.essentials, 'design-system/agent-views/ds-index.json'));
  const names = new Set(bound.map((b) => b.name));
  assert.deepEqual(facts.components.filter((e) => names.has(e.name)).map((e) => e.name), [], 'components.json');
  assert.deepEqual(index.entries.filter((e) => names.has(e.name)).map((e) => e.name), [], 'the lookup entries');
  assert.ok(!index.barrels['@/components'].some((n) => /^(?:AiChat|AiQuestionBlock|CommandMenu|AI_CHAT_|AI_QUESTION_|useAiChat$)/.test(n)), 'the lookup barrel');
  assert.ok(!index.figmaAliases.some((a) => names.has(a.name)) && !Object.keys(index.backEdges).some((n) => names.has(n)), 'the aliases and edges');
  assert.ok(!Object.keys(JSON.parse(copyFile(c.essentials, 'design-system/agent-views/_aliases.json')).components).some((n) => names.has(n)), 'the vocabulary');
  for (const rel of ['design-system/agent-views/components/index.md', 'design-system/src/components/ai/index.md', 'design-system/agent-views/motion/library.md']) {
    assert.doesNotMatch(copyFile(c.essentials, rel), /\]\((?:[^)]*\/)?(?:AiChat|AiQuestionBlock|CommandMenu)\/|^\|\s*(?:AiChat|AiQuestionBlock|CommandMenu)\s*\|/m, rel);
  }
});

// The build runs the real bundler; a machine without it (the harness job installs no root dependencies) skips it and says why.
const noBundler = await import('vite').then(() => null, (e) => e.message.split('\n')[0]);
test('each rung and code-all builds its starting folder, and the whole components barrel from it, with no agent; code-all builds a page on a container and a Flow screen', { skip: noBundler ? `needs the bundler: ${noBundler}` : false }, async () => {
  const vite = await import('vite');
  const c = ladderCopies();
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-eval-build-'));
  try {
    for (const arm of ['code-only', 'essentials', 'templates-flows', 'with-flows', 'code-all']) {
      const folder = path.join(c[arm], 'prototypes/eval-form-states');
      const build = (label) => vite.build({
        configFile: path.join(folder, 'vite.config.js'),
        root: folder,
        logLevel: 'silent',
        css: { preprocessorOptions: { scss: { logger: { warn() {}, debug() {} } } } },
        build: { outDir: path.join(out, `${arm}-${label}`), emptyOutDir: true },
      });
      await build('start');
      // The starting App renders nothing; a probe that imports every component proves each one's source resolves in the copy.
      const app = path.join(folder, 'src/App.jsx');
      const before = fs.readFileSync(app, 'utf8');
      try {
        fs.writeFileSync(app, "import * as DS from '@/components';\nexport default function App() { return <DS.Button>Save</DS.Button>; }\n");
        await build('barrel');
        // code-all holds the container and Flow source with no usage material beside it: a page on a container that renders a Flow screen still builds, and in code-only it does not.
        if (arm === 'code-all' || arm === 'code-only') {
          fs.writeFileSync(app, "import { Page } from '@/components';\nimport ReflectionFlow from '@/flows/toolkit/reflection/ReflectionFlow';\nexport default function App() { return <Page><ReflectionFlow /></Page>; }\n");
          if (arm === 'code-only') await assert.rejects(build('template-flow'), undefined, 'code-only: no template or Flow to build on');
          else {
            await build('template-flow');
            assert.ok(fs.existsSync(path.join(out, `${arm}-template-flow`, 'index.html')), `${arm}: a template and a Flow screen`);
          }
        }
      } finally { fs.writeFileSync(app, before); }
      assert.ok(fs.existsSync(path.join(out, `${arm}-barrel`, 'index.html')), arm);
    }
    // A second task's starting folder builds in code-all too.
    const roster = prepare({ ref: 'HEAD', arm: 'code-all', task: 'students-roster', into: path.join(out, 'code-all-students-roster') }).folder;
    await vite.build({
      configFile: path.join(roster, 'vite.config.js'),
      root: roster,
      logLevel: 'silent',
      css: { preprocessorOptions: { scss: { logger: { warn() {}, debug() {} } } } },
      build: { outDir: path.join(out, 'code-all-students-roster-start'), emptyOutDir: true },
    });
    assert.ok(fs.existsSync(path.join(out, 'code-all-students-roster-start', 'index.html')), 'code-all: students-roster');
  } finally { fs.rmSync(out, { recursive: true, force: true }); }
});

test('current: the copy is the commit less the Flows and the eval, as before: the container source, stories, docs and hook stay', () => {
  const into = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-eval-current-'));
  try {
    const { root } = prepare({ ref: 'HEAD', arm: 'current', task: 'form-states', into });
    const evalFiles = new Set(['scripts/eval-ds-usage.mjs', 'scripts/eval-ds-usage.test.mjs', 'scripts/lib/gemini-agent.mjs', 'scripts/lib/gemini-agent.test.mjs', 'scripts/lib/codex-agent.mjs', 'scripts/lib/codex-agent.test.mjs']);
    const tracked = spawnSync('git', ['-C', REPO_ROOT, 'ls-tree', '-r', 'HEAD'], { encoding: 'utf8' }).stdout.split('\n').filter(Boolean)
      // Mode 120000 is a link, which listCopy skips.
      .filter((line) => !line.startsWith('120000')).map((line) => line.split('\t')[1]);
    const expected = tracked.filter((f) => !FLOW_FILES.test(f) && !evalFiles.has(f) && !f.startsWith('docs/evals/') && !f.includes('/eval-behavior'));
    const task = listCopy(path.join(REPO_ROOT, SCENARIOS, '_template')).concat(listCopy(path.join(REPO_ROOT, SCENARIOS, 'form-states'))).filter((f) => !['expected.json', 'reference.png'].includes(f)).map((f) => `prototypes/eval-form-states/${f}`);
    assert.deepEqual(listCopy(root), [...new Set([...expected, ...task])].sort(), 'the same files as before');
    for (const rel of ['design-system/src/components/containers/Page/index.js', 'design-system/src/pages/ListPage/ListPage.jsx', 'design-system/src/components/forms-and-inputs/Select/Select.stories.jsx', 'design-system/src/storybook-docs/lib/docs-page-parts.jsx', '.claude/settings.json']) {
      assert.equal(copyFile(root, rel), fs.readFileSync(path.join(REPO_ROOT, rel), 'utf8'), `${rel} as committed`);
    }
    assert.equal(readIndex(root).entries.filter((e) => ['template', 'container'].includes(e.kind)).length, readIndex(REPO_ROOT).entries.filter((e) => ['template', 'container'].includes(e.kind)).length, 'every container entry stays');
  } finally { fs.rmSync(into, { recursive: true, force: true }); }
});

test('rules off: essentials runs its post-edit hook with the container rules off, the rungs above with every rule on, code-only with no hook', async () => {
  const { RULES } = await import('./lib/ds-usage.mjs');
  const c = ladderCopies();
  assert.deepEqual(evalMod.CONTAINER_RULES, ['ds/page-starts-from-pattern', 'ds/placement']);
  for (const rule of evalMod.CONTAINER_RULES) assert.ok(Object.hasOwn(RULES, rule), `${rule} is a checker rule`);
  // The hook commands of a copy, one per line.
  const hooks = (root) => Object.values(JSON.parse(copyFile(root, '.claude/settings.json')).hooks ?? {}).flat().flatMap((g) => g.hooks.map((h) => h.command)).join('\n');
  assert.match(hooks(c.essentials), /^DS_USAGE_RULES_OFF=ds\/page-starts-from-pattern,ds\/placement node .*ds-usage\/post-edit\.mjs/m);
  for (const arm of ['templates-flows', 'with-flows', 'lookup']) {
    assert.match(hooks(c[arm]), /ds-usage\/post-edit\.mjs/, arm);
    assert.doesNotMatch(hooks(c[arm]), /DS_USAGE_RULES_OFF/, arm);
  }
  assert.doesNotMatch(hooks(c['code-only']), /post-edit/);
  // End to end, as the agent's tool call runs it: a page in a hand-styled <div> is handed back above essentials and not in it.
  const run = (arm) => {
    // Real paths: the hook runs only when argv[1] is its own module path, and finds its repo from it; the temporary folder is often a symlink (/var to /private/var).
    const app = fs.realpathSync(path.join(c[arm], 'prototypes/eval-form-states/src/App.jsx'));
    const before = fs.readFileSync(app, 'utf8');
    try {
      fs.writeFileSync(app, 'export default function App() {\n  return <div className="page">Hi</div>;\n}\n');
      const command = hooks(c[arm]).split('\n').find((h) => h.includes('ds-usage/post-edit.mjs'));
      return spawnSync('sh', ['-c', command], { input: JSON.stringify({ tool_input: { file_path: app } }), encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: fs.realpathSync(c[arm]), DS_USAGE_HOOK_LOG: path.join(c.into, `${arm}-hook.jsonl`) } });
    } finally { fs.writeFileSync(app, before); }
  };
  const above = run('templates-flows');
  assert.equal(above.status, 2, above.stderr);
  assert.match(above.stderr, /ds\/page-starts-from-pattern/);
  const bare = run('essentials');
  assert.equal(bare.status, 0, bare.stderr);
  assert.doesNotMatch(bare.stderr, /page-starts-from-pattern/);
  assert.deepEqual(evalMod.rulesOffFor('code-only'), evalMod.rulesOffFor('essentials'));
  for (const arm of ARMS.filter((a) => !['code-only', 'essentials'].includes(a))) assert.deepEqual(evalMod.rulesOffFor(arm), [], arm);
});

/** A scratch copy for a stripper's fixture: `write(rel, text)` adds a file; removed when `body` ends. */
function withFixture(prefix, body) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  const write = (rel, text) => {
    fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
    fs.writeFileSync(path.join(dir, rel), text);
  };
  try {
    return body(dir, write);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

test('stripContainerSource: a component that renders a container goes, with its barrel line and what takes its names; own source outside a component that imports a container stops the copy', () => {
  withFixture('ds-eval-bound-', (dir, write) => {
    write('design-system/src/components/containers/Section/Section.jsx', 'export default 1;');
    write('design-system/src/components/containers/Section/index.js', "export { default } from './Section';");
    write('design-system/src/components/x/Thing/Thing.jsx', "import Section from '@/components/containers/Section';\nexport default Section;");
    write('design-system/src/components/x/Thing/index.js', "export { default, THING_SIZES } from './Thing';");
    write('design-system/src/components/x/Thing/Thing.stories.jsx', "import Thing from './Thing';");
    write('design-system/src/components/x/Other/Other.jsx', 'export default 2;');
    write('design-system/src/components/x/Other/index.js', "export { default } from './Other';");
    write('design-system/src/components/index.js', "export { default as Thing, THING_SIZES } from '@/components/x/Thing';\nexport { default as Other } from '@/components/x/Other';\n");
    write('design-system/src/storybook-docs/demo.jsx', "import { Other, THING_SIZES } from '@/components';");
    write('design-system/src/storybook-docs/uses-demo.jsx', "import './demo';");
    write('design-system/src/storybook-docs/other-demo.jsx', "import { Other } from '@/components';");
    write('design-system/tests/thing.test.js', "import * as all from '@/components';\nit('has Thing', () => all.Thing);");
    const cut = evalMod.stripContainerSource(dir);
    assert.deepEqual(cut.components.map((b) => b.name), ['Thing']);
    assert.ok(cut.exports.includes('THING_SIZES'));
    const left = listCopy(dir);
    assert.deepEqual(left, ['design-system/src/components/index.js', 'design-system/src/components/x/Other/Other.jsx', 'design-system/src/components/x/Other/index.js', 'design-system/src/storybook-docs/other-demo.jsx'], 'the component, what took its names, and what imported that are gone');
    assert.equal(copyFile(dir, 'design-system/src/components/index.js'), "export { default as Other } from '@/components/x/Other';\n");
  });
  withFixture('ds-eval-kept-', (dir, write) => {
    write('design-system/src/components/containers/Section/Section.jsx', 'export default 1;');
    write('design-system/src/lib/layout.js', "import Section from '@/components/containers/Section/Section';\nexport default Section;");
    assert.throws(() => evalMod.stripContainerSource(dir), /lib\/layout\.js imports @\/components\/containers\/Section\/Section, container source KEPT_CONTAINER_SOURCE does not keep/);
  });
  // Each kept file is reached from the design system's own source, through the files kept with it.
  const kept = Object.keys(evalMod.KEPT_CONTAINER_SOURCE);
  assert.deepEqual(kept, ['design-system/src/components/containers/Modal/Modal.scss'], 'a style with no component behind it, and nothing else');
  const reached = new Set();
  const own = (rel) => new RegExp(`^design-system/src/(?:${OWN_SOURCE_DIRS.join('|')})/`).test(rel) && !USAGE_FILE.test(rel);
  const queue = spawnSync('git', ['-C', REPO_ROOT, 'ls-files', 'design-system/src'], { encoding: 'utf8' }).stdout.split('\n').filter((f) => own(f) && CODE_OR_PAGE.test(f));
  const suffixes = ['', '.js', '.jsx', '.scss', '/index.js'];
  while (queue.length) {
    const rel = queue.shift();
    for (const spec of specifiersOf(fs.readFileSync(path.join(REPO_ROOT, rel), 'utf8'))) {
      const at = landing(spec, rel);
      const hit = at && suffixes.map((x) => `${at}${x}`).find((f) => kept.includes(f));
      if (hit && !reached.has(hit)) { reached.add(hit); queue.push(hit); }
    }
  }
  assert.deepEqual(kept.filter((f) => !reached.has(f)), [], 'no kept file is one no component needs');
});

test('the cut never takes needed source quietly: own source or a kept file that loses an import stops the copy', () => {
  // Own source that imports a story: the usage cut would break it, so the copy stops.
  withFixture('ds-eval-needed-', (dir, write) => {
    write('design-system/src/components/x/Button/Button.stories.jsx', 'export default {};');
    write('design-system/src/lib/helper.js', "import meta from '../components/x/Button/Button.stories.jsx';\nexport default meta;");
    write('design-system/src/lib/main.js', "import helper from './helper';\nexport default helper;");
    assert.throws(() => evalMod.stripUsage(dir), /took out source the copy needs to build: design-system\/src\/lib\/helper\.js, design-system\/src\/lib\/main\.js;/);
  });
  // A kept container style whose own import is cut.
  withFixture('ds-eval-needed-kept-', (dir, write) => {
    write('design-system/src/storybook-docs/probe.scss', '.a { color: red; }');
    write('design-system/src/components/containers/Modal/Modal.scss', "@use '../../../storybook-docs/probe';");
    assert.throws(() => evalMod.stripUsage(dir), /took out source the copy needs to build: design-system\/src\/components\/containers\/Modal\/Modal\.scss/);
  });
  // A component that renders a container goes on purpose; own source that takes its name from the barrel stops the copy.
  withFixture('ds-eval-needed-name-', (dir, write) => {
    write('design-system/src/components/x/Thing/Thing.jsx', "import Section from '@/components/containers/Section';\nexport default Section;");
    write('design-system/src/components/x/Thing/index.js', "export { default } from './Thing';");
    write('design-system/src/components/index.js', "export { default as Thing } from '@/components/x/Thing';\n");
    write('design-system/src/components/x/Wrap/Wrap.jsx', "import { Thing } from '@/components';\nexport default Thing;");
    assert.throws(() => evalMod.stripContainerSource(dir), /took out source the copy needs to build: design-system\/src\/components\/x\/Wrap\/Wrap\.jsx/);
  });
});

test('stripUsage: component source that only usage material imports goes; what a component imports stays', () => {
  withFixture('ds-eval-usage-only-', (dir, write) => {
    write('design-system/src/components/x/Trail/Trail.jsx', "import { pace } from './pace';\nexport default pace;");
    write('design-system/src/components/x/Trail/index.js', "export { default } from './Trail';");
    write('design-system/src/components/x/Trail/pace.js', 'export const pace = 1;');
    write('design-system/src/components/x/Trail/samples.js', 'export default [];');
    write('design-system/src/components/x/Trail/Trail.stories.jsx', "import samples from './samples';\nimport Trail from './Trail';");
    write('design-system/src/components/x/Trail/Trail.test.jsx', "import samples from './samples';");
    evalMod.stripUsage(dir);
    assert.deepEqual(listCopy(dir), ['design-system/src/components/x/Trail/Trail.jsx', 'design-system/src/components/x/Trail/index.js', 'design-system/src/components/x/Trail/pace.js']);
  });
  const c = ladderCopies();
  const samples = 'design-system/src/components/ai/AiSourceTrail/sampleSources.js';
  assert.ok(!fs.existsSync(path.join(c['code-only'], samples)), 'code-only has no sample data');
  assert.ok(fs.existsSync(path.join(c.essentials, samples)), 'essentials keeps it beside the stories');
});

test('stripUsage on container and Flow source: stories, play files and docs pages go, and a helper only stories call; every screen and what it imports stays', () => {
  withFixture('ds-eval-usage-flows-', (dir, write) => {
    write('design-system/src/storybook-docs/lib/type-style.js', 'export const typeStyle = 1;');
    write('design-system/src/components/containers/Page/Page.jsx', "export default function Page() { return null; }");
    write('design-system/src/components/containers/Page/index.js', "export { default } from './Page';");
    write('design-system/src/components/containers/Page/pageDemo.jsx', "import { typeStyle } from '../../../storybook-docs/lib/type-style.js';\nexport default typeStyle;");
    write('design-system/src/components/containers/Page/Page.stories.jsx', "import demo from './pageDemo';");
    write('design-system/src/flows/x/fixtures.js', 'export const ROWS = [];');
    write('design-system/src/flows/x/XFlow.jsx', "import { ROWS } from './fixtures.js';\nexport default function XFlow() { return ROWS; }");
    write('design-system/src/flows/x/renderX.jsx', "import XFlow from './XFlow.jsx';\nexport default XFlow;");
    write('design-system/src/flows/x/XFlow.play.js', "export const play = 1;");
    write('design-system/src/flows/x/XFlow.stories.jsx', "import render from './renderX.jsx';\nimport { play } from './XFlow.play.js';");
    write('design-system/src/flows/x/XOverview.jsx', "import { typeStyle } from '@/storybook-docs/lib/type-style.js';\nexport default typeStyle;");
    write('design-system/src/flows/x/Overview.stories.jsx', "import XOverview from './XOverview.jsx';");
    evalMod.stripUsage(dir);
    assert.deepEqual(listCopy(dir), [
      'design-system/src/components/containers/Page/Page.jsx',
      'design-system/src/components/containers/Page/index.js',
      'design-system/src/flows/x/XFlow.jsx',
      'design-system/src/flows/x/fixtures.js',
    ], 'the screen only a story renders stays with its data; the play file, the render helper, the demo and the docs page go');
  });
});

test('turnRulesOffInHook: a bare rung whose copy has no hook, or one that cannot read the switch, stops; code-only has none to turn', () => {
  withFixture('ds-eval-hook-', (dir, write) => {
    assert.throws(() => evalMod.turnRulesOffInHook(dir, 'essentials'), /essentials: the copy's post-edit hook cannot turn rules off \(DS_USAGE_RULES_OFF\); pick a --ref that has it/);
    write('.cursor/hooks/ds-usage/post-edit.mjs', '// runs every rule');
    assert.throws(() => evalMod.turnRulesOffInHook(dir, 'essentials'), /pick a --ref that has it/);
    assert.doesNotThrow(() => evalMod.turnRulesOffInHook(dir, 'code-only'));
    assert.doesNotThrow(() => evalMod.turnRulesOffInHook(dir, 'templates-flows'), 'an arm with every rule on reads no switch');
  });
});

test('the bare-rung check fails on each kind of leak and stays quiet on a clean copy', () => {
  withFixture('ds-eval-bare-', (dir, write) => {
    write('design-system/src/components/x/Button/Button.jsx', "import React from 'react';\nimport './Button.scss';\n");
    write('design-system/src/components/containers/Modal/Modal.scss', '.plus-modal {}');
    write('design-system/src/styles/main.scss', '@include meta.load-css("../components/containers/Modal/Modal");');
    write('prototypes/eval-t/src/App.jsx', "import { Button } from '@/components';\n");
    assert.deepEqual(bareRungLeaks(dir, { arm: 'code-only', task: 't' }), [], 'the kept style, loaded by the styles, is no leak');
    const cases = [
      ['design-system/src/components/text-and-data-display/Table/TableContainer.scss', '.a {}', /container source/],
      ['design-system/src/components/containers/Frame/Frame.jsx', 'export default 1;', /container code/],
      ['design-system/src/components/containers/Frame/frameLayout.js', 'export default 1;', /container code/],
      ['design-system/src/flows/app/App.jsx', 'export default 1;', /Flow source/],
      ['prototypes/other/src/App.jsx', 'export default 1;', /another prototype/],
      ['design-system/src/styles/Border.stories.jsx', "import { Card } from '@/components';", /container names from the components barrel/],
      ['design-system/src/styles/Border.stories.jsx', "import { Button, Table as T } from '@/components';", /container names from the components barrel \(Table\)/],
      ['design-system/src/components/x/Tabs/Tabs.test.jsx', "import Frame from '@/components/containers/Frame/Frame';", /imports container source/],
      ['design-system/src/components/ai/AiChat/AiChat.jsx', "import Frame from '@/components/containers/Frame';", /imports container source/],
      ['design-system/src/lib/cardStyles.scss', "@use '../components/containers/Card/Card';", /imports container source/],
      ['design-system/src/components/x/Button/Button.mdx', '# Button', /usage or docs/],
    ];
    for (const [rel, text, kind] of cases) {
      write(rel, text);
      assert.ok(bareRungLeaks(dir, { arm: 'code-only', task: 't' }).some((l) => l.startsWith(rel) && kind.test(l)), rel);
      fs.rmSync(path.join(dir, rel));
    }
  });
});

test('the strippers are idempotent on a whole copy and its data still parses: JSON stays JSON, the index round-trips', async () => {
  const { parseDsIndex, serializeDsIndex } = await import('./lib/ds-lookup.mjs');
  const into = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-eval-idem-'));
  try {
    const { root } = prepare({ ref: 'HEAD', arm: 'essentials', task: 'form-states', into });
    const files = listCopy(root);
    for (const rel of files.filter((f) => f.endsWith('.json') && !/\/(?:tsconfig|\.)/.test(f) && /^(?:design-system\/(?:agent-views|src\/components\/containers)|skills)\//.test(f))) {
      assert.doesNotThrow(() => JSON.parse(copyFile(root, rel)), rel);
    }
    const indexText = copyFile(root, 'design-system/agent-views/ds-index.json');
    assert.equal(serializeDsIndex(parseDsIndex(indexText)), indexText, 'the index round-trips');
    const hash = () => createHash('sha256').update(listCopy(root).map((f) => `${f}\0${copyFile(root, f)}`).join('\n')).digest('hex');
    const before = hash();
    stripContainers(root);
    stripPatterns(root);
    assert.equal(hash(), before, 'a second cut changes nothing in the copy');
  } finally { fs.rmSync(into, { recursive: true, force: true }); }
});

test('the dangling-pointer check fails on each kind of leak and stays quiet on clean text', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-eval-scan-'));
  try {
    const write = (root, rel, text) => {
      fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
      fs.writeFileSync(path.join(root, rel), text);
    };
    const index = (topics) => JSON.stringify({ topics });
    const full = path.join(dir, 'full');
    const bare = path.join(dir, 'bare');
    for (const root of [full, bare]) write(root, 'design-system/agent-views/ds-index.json', index(root === full ? { patterns: 'x', forms: 'y' } : {}));
    write(full, 'design-system/agent-views/patterns/Forms.md', '# Forms');
    write(full, 'design-system/src/storybook-docs/patterns/Forms/Forms.mdx', '<Meta title="Patterns/States/Read-only" />');
    write(bare, 'docs/ok.md', `Nothing here points anywhere. See [the checker](../scripts/check.md) and [Button](${DOCS_LINK}components-button--docs).`);
    write(full, 'scripts/check.md', 'checker');
    write(bare, 'scripts/check.md', 'checker');
    const scan = () => danglingPointers(bare, full);
    assert.deepEqual(scan().left, [], 'clean copy: nothing left');
    const cases = {
      'a removed path': ['docs/a.md', 'Read `design-system/agent-views/patterns/Forms.md` first.'],
      'a guide topic': ['agents/b.md', 'Run `ds guide forms` for the rules.'],
      'a guide topic as a tool call': ['skills/c.json', '{"text": "ds_guide(\\"patterns\\")"}'],
      'a Storybook doc id in a link': ['docs/d.md', 'See [it](?path=/docs/patterns-states-read-only--docs).'],
      'a Storybook doc id in a DocsLink': ['prototypes/e.mdx', '<DocsLink id="patterns-states-read-only">Read-only</DocsLink>'],
      'a markdown link to a removed file, from the folder that holds it': ['docs/engineering/f.md', 'See [forms](../../design-system/agent-views/patterns/Forms.md).'],
    };
    for (const [what, [rel, text]] of Object.entries(cases)) {
      write(bare, rel, text);
      assert.ok(scan().left.some((l) => l.startsWith(`${rel} `)), `${what} is found in ${rel}`);
      fs.rmSync(path.join(bare, rel));
    }
    assert.deepEqual(scan().left, [], 'clean again');
    assert.deepEqual(scan().pointersIn('Nothing to see.'), []);
    assert.equal(scan().pointersIn('Run ds_guide("forms") first.').length, 1, 'the same check on any text');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('the dangling-pointer check skips ratchet records under scripts/baselines and reads the same text anywhere else', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-eval-scan-'));
  try {
    const write = (root, rel, text) => {
      fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
      fs.writeFileSync(path.join(root, rel), text);
    };
    const full = path.join(dir, 'full');
    const bare = path.join(dir, 'bare');
    for (const root of [full, bare]) write(root, 'design-system/agent-views/ds-index.json', JSON.stringify({ topics: {} }));
    write(full, 'design-system/agent-views/patterns/Forms.md', '# Forms');
    const leak = '{"design-system/agent-views/patterns/Forms.md": ["a11y"]}';
    write(bare, 'scripts/baselines/a11y-baseline.json', leak);
    assert.deepEqual(danglingPointers(bare, full).left, [], 'the baseline names a removed path and is not read');
    write(bare, 'scripts/other/a11y-baseline.json', leak);
    assert.deepEqual(danglingPointers(bare, full).left, ['scripts/other/a11y-baseline.json names design-system/agent-views/patterns/Forms.md'], 'the same text in another folder is found');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

/** Every `.md`, `.mdx` and named JSON text of a copy, and the index's strings as lines: what the cuts run on. */
function cutCorpus(root) {
  const texts = listCopy(root).filter((rel) => /\.mdx?$/.test(rel) || /^design-system\/(?:agent-views\/(?:_placements|_slots|components)\.json|src\/components\/(?:containers\/[^/]+|text-and-data-display\/Table)\/[^/]+\.slots\.json)$/.test(rel)).map((rel) => ({ rel, text: copyFile(root, rel) }));
  const leaves = [];
  const walk = (v) => (typeof v === 'string' ? leaves.push(v) : v && typeof v === 'object' && Object.values(v).forEach(walk));
  walk(readIndex(root));
  texts.push({ rel: 'design-system/agent-views/ds-index.json', text: leaves.join('\n') });
  return texts;
}
const regexOf = (cut) => (Array.isArray(cut) ? cut[0] : cut);
const applyCuts = (text, cuts) => cuts.reduce((out, cut) => (Array.isArray(cut) ? out.replace(cut[0], cut[1]) : out.replace(cut, '')), text);

test('every pointer a layer cut looks for is found in a copy with nothing cut: a reworded doc fails here instead of leaking', () => {
  const c = ladderCopies();
  const root = c['with-flows'];
  const corpus = cutCorpus(root);
  const index = readIndex(root);
  const names = (...kinds) => index.contextPages.filter((p) => kinds.includes(p.kind) && p.name !== 'Overview').map((p) => p.name);
  const missed = [];
  /** Each cut of `list` must match some text, once the cuts before it have run (they do, in a copy). `within` narrows the texts. */
  const check = (label, list, within = () => true) => {
    list.forEach((cut, i) => {
      const prior = list.slice(0, i);
      const hit = corpus.some(({ rel, text }) => within(rel) && applyCuts(text, prior).search(regexOf(cut)) >= 0);
      if (!hit) missed.push(`${label}[${i}] ${regexOf(cut)}`);
    });
  };
  check('CONTAINER_CUTS', CONTAINER_CUTS);
  check('PATTERN_CUTS', PATTERN_CUTS);
  check('FLOW_PATTERN_CUTS', FLOW_PATTERN_CUTS);
  check('relatedBulletCuts(containers)', relatedBulletCuts([...names('container', 'template'), 'Containers']));
  check('relatedBulletCuts(patterns)', relatedBulletCuts([...names('pattern'), 'Patterns']));
  // The pattern names in a container's own docs, after the pattern cuts and in the container docs only.
  const afterPatternCuts = corpus.map(({ rel, text }) => ({ rel, text: applyCuts(text, [...PATTERN_CUTS, ...FLOW_PATTERN_CUTS, ...relatedBulletCuts([...names('pattern'), 'Patterns'])]) }));
  containerDocPatternCuts(names('pattern')).forEach((cut, i, list) => {
    const hit = afterPatternCuts.some(({ rel, text }) => CONTAINER_DOC_FILES.test(rel) && applyCuts(text, list.slice(0, i)).search(regexOf(cut)) >= 0);
    if (!hit) missed.push(`containerDocPatternCuts[${i}] ${regexOf(cut)}`);
  });
  for (const [layer, files] of Object.entries(LAYER_POINTERS)) {
    for (const [rel, list] of Object.entries(files)) {
      if (!fs.existsSync(path.join(root, rel))) { missed.push(`LAYER_POINTERS.${layer}: ${rel} is not in the copy`); continue; }
      const text = copyFile(root, rel);
      // The layer's global cuts have run on the file by the time its own list does.
      const prior = applyCuts(text, layer === 'containers' ? CONTAINER_CUTS : PATTERN_CUTS);
      list.forEach((cut, i) => { if (applyCuts(prior, list.slice(0, i)).search(regexOf(cut)) < 0 && text.search(regexOf(cut)) < 0) missed.push(`LAYER_POINTERS.${layer}[${rel}][${i}] ${regexOf(cut)}`); });
    }
  }
  // code-all's own pointers match their files in a copy with nothing cut.
  for (const [rel, list] of Object.entries(evalMod.CODE_ALL_POINTERS)) {
    if (!fs.existsSync(path.join(root, rel))) { missed.push(`CODE_ALL_POINTERS: ${rel} is not in the copy`); continue; }
    const text = copyFile(root, rel);
    list.forEach((cut, i) => { if (applyCuts(text, list.slice(0, i)).search(regexOf(cut)) < 0) missed.push(`CODE_ALL_POINTERS[${rel}][${i}] ${regexOf(cut)}`); });
  }
  for (const rel of Object.keys(evalMod.CODE_ALL_REMOVED)) if (!fs.existsSync(path.join(root, rel))) missed.push(`CODE_ALL_REMOVED: ${rel} is not in the copy`);
  // The topic pointers: each form is in the copy for a topic the layer takes.
  const goneTopics = (isLayer) => Object.entries(index.topics).filter(([, rel]) => isLayer(rel)).map(([topic]) => topic);
  for (const [layer, isLayer, forms] of [['containers', CONTAINER_DOC_PATHS, ['run', 'see']], ['patterns', PATTERN_DOC_PATHS, ['run', 'governed']]]) {
    topicPointerCuts(goneTopics(isLayer), forms).forEach((cut, i) => { if (!corpus.some(({ text }) => text.search(cut) >= 0)) missed.push(`topicPointerCuts(${layer})[${i}] ${cut}`); });
  }
  assert.deepEqual(missed, [], 'each cut matches somewhere in the unstripped copy');
});

const RENAMED_WORDING_FILES = [
  // The row rule points at the Common actions page from the checker's rules, the lookup that carries them and the review patterns; this module cuts those pointers. Drop once main has this module.
  'design-system/agent-views/ds-index.json',
  'docs/engineering/ds-usage-rules.md',
  'skills/uno-review/references/catch-patterns.md',
  'AGENTS.md',
  'design-system/agent-views/components/index.md',
  'design-system/agent-views/ds-index.json',
  'design-system/agent-views/foundations/Accessibility.md',
  // Its rows read `containers/<Name>.md` and `_containers.json` now; this module cuts them with the container docs, the previous module's `templates/` and `_templates.json` cuts miss them.
  'design-system/agent-views/README.md',
  'design-system/agent-views/templates/TemplatesOverview.md',
  'design-system/guidelines/overview.md',
  'design-system/src/components/containers/Page/PageHeader/index.md',
  'design-system/src/components/messaging/Banner/Banner.mdx',
  'design-system/src/components/text-and-data-display/Accordion/index.md',
  'design-system/src/components/text-and-data-display/Carousel/Carousel.mdx',
  'design-system/src/components/text-and-data-display/Carousel/index.md',
  'design-system/src/storybook-docs/Introduction.mdx',
  'design-system/src/storybook-docs/components/ComponentsOverview.mdx',
  'design-system/src/storybook-docs/landing/Design.mdx',
  'design-system/src/storybook-docs/landing/Develop.mdx',
  'design-system/src/storybook-docs/tech-stack/UiSdk.mdx',
  'design-system/src/storybook-docs/containers/ContainersOverview.mdx',
  'design-system/src/styles/ContentMessages.mdx',
  'design-system/src/components/containers/Frame/Frame.mdx',
  'design-system/src/components/containers/Frame/index.md',
  // The "Related" bullets that name a container page ("- Frame: use when ..."): this module reads the page titles from `agent-views/containers/`, the previous module from the old `templates/` folder.
  // The Containers overview's pattern column, which `templates-flows` cuts: this module finds the page at `agent-views/containers/`, the previous module looks in the old folder.
  'design-system/agent-views/containers/ContainersOverview.md',
  // The skill's pattern index points at the container docs' folder, which moved to `agent-views/containers/`; the previous module's copy still names the old folder.
  'skills/uno-research/references/patterns-index.json',
  'design-system/src/components/messaging/Banner/index.md',
  'design-system/src/components/navigation/Sidebar/index.md',
  'docs/adr/048-agents-build-in-stages-and-a-ds-fact-has-one-home.md',
  'skills/uno-review/references/storybook-component-docs.md',
];
// This test guards a change in flight: it compares this checkout's module with the one on main, so once the change is merged the two are the same module and it is vacuous. A shallow clone has neither ref; the test then skips, saying why.
const mainRef = ['origin/main', 'main'].find((ref) => spawnSync('git', ['-C', REPO_ROOT, 'rev-parse', '--verify', '--quiet', ref], { encoding: 'utf8' }).status === 0);
// The previous module reads the old templates folder, so while main still has it it cannot strip this tree to compare with; the comparison starts once the move is on main. The ladder tests above hold each rung's contents meanwhile.
const mainStillHasTemplatesFolder = Boolean(mainRef) && spawnSync('git', ['-C', REPO_ROOT, 'cat-file', '-e', `${mainRef}:design-system/src/${'templates'}/index.js`]).status === 0;
// Likewise the Popup component: the previous module reads it as a component, not as code in the containers folder, so while main still has the old folder its strip cuts what this tree needs.
const mainStillHasOldPopupFolder = Boolean(mainRef) && spawnSync('git', ['-C', REPO_ROOT, 'cat-file', '-e', `${mainRef}:design-system/src/components/${'overlays-and-layering'}/Popup/Popup.jsx`]).status === 0;
test('every arm but code-all is byte-identical to what the eval prepared before: the same archive, the previous module\'s strip', { skip: !mainRef ? 'neither origin/main nor main resolves (a shallow clone), so there is no previous module to compare with' : mainStillHasTemplatesFolder ? 'main still has the old templates folder, so its module cannot strip this tree: the comparison starts once the move is on main' : mainStillHasOldPopupFolder ? 'main still files Popup outside the containers folder, so its module cannot strip this tree: the comparison starts once the move is on main' : false }, async () => {
  const sh = (args) => spawnSync('git', ['-C', REPO_ROOT, ...args], { encoding: 'utf8', maxBuffer: 1 << 26 });
  const base = mainRef;
  // The previous module, run in place of this one: its imports point at this checkout's lib, so only the strip differs.
  const source = sh(['show', `${base}:scripts/eval-ds-usage.mjs`]);
  assert.equal(source.status, 0, source.stderr);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-eval-before-'));
  try {
    const lib = pathToFileURL(path.join(REPO_ROOT, 'scripts')).href;
    const file = path.join(dir, 'before.mjs');
    fs.writeFileSync(file, source.stdout.replace(/from '\.\//g, `from '${lib}/`));
    const before = await import(pathToFileURL(file).href);
    const armsWithoutContainers = ['code-only', 'essentials'];
    for (const arm of ['control', 'current', 'hook-off', 'checker-removed', 'lookup', 'with-flows', 'code-only', 'essentials', 'templates-flows']) {
      const then = before.prepare({ repoRoot: REPO_ROOT, ref: 'HEAD', arm, task: 'form-states', into: path.join(dir, 'then', arm) }).root;
      const now = prepare({ ref: 'HEAD', arm, task: 'form-states', into: path.join(dir, 'now', arm) }).root;
      const files = listCopy(now);
      // The one deliberate difference: the OpenAI CLI builder is answer-key material too, so the copies drop it as well.
      const engineStrip = ['scripts/lib/codex-agent.mjs', 'scripts/lib/codex-agent.test.mjs'];
      // The next: the generated container docs moved from `agent-views/templates/` to `agent-views/containers/` and the hand-kept roster from `_templates.json`
      // to `_containers.json`. This module strips them with the container docs (as the old paths were), where the previous module names the old paths and leaves
      // them. Drop once main has this module.
      const rosterRename = armsWithoutContainers.includes(arm)
        ? ['design-system/agent-views/_containers.json', 'design-system/agent-views/containers/ContainersOverview.md', 'design-system/agent-views/containers/index.md']
        : [];
      // The next: the ui-sdk rules' own modules and tables, which this module strips where the harness or the checker goes. Drop once main has this module.
      const uiSdkRules = arm === 'checker-removed' ? CHECKER_REMOVED : ['control', 'code-only'].includes(arm) ? CONTROL_REMOVED : [];
      // The next: the keyboard and focus checks are answer-key material, so every copy drops them. Drop once main has this module.
      const isBehavior = (rel) => evalMod.BEHAVIOR_FILES.some((file) => rel === file || rel.startsWith(`${file}/`));
      assert.deepEqual(files, listCopy(then).filter((rel) => !engineStrip.includes(rel) && !rosterRename.includes(rel) && !uiSdkRules.includes(rel) && !isBehavior(rel)), `${arm}: the same files`);
      // The other deliberate difference: the build stages were renamed Container, Blocks, ..., so this module's stage cut
      // matches INDEX.md and SETUP.md where the previous module's "Template, Blocks" cut no longer does. Drop once main has this module.
      const renamedStages = ['INDEX.md', 'SETUP.md'];
      const differing = files.filter((rel) => !renamedStages.includes(rel) && !fs.readFileSync(path.join(now, rel)).equals(fs.readFileSync(path.join(then, rel))));
      // The third: the two arms that cut the pattern layer strip wording the previous module's cuts no longer match since the rename.
      const patternCutArms = ['essentials', 'templates-flows'];
      const renamedWording = patternCutArms.includes(arm) ? RENAMED_WORDING_FILES : [];
      assert.deepEqual(differing.filter((rel) => !renamedWording.includes(rel)), [], `${arm}: the same bytes`);
    }
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

// ── code-all: the code-only copy with the container and Flow source left in, and no guidance ──────────────────

const DOCS_FOLDER = 'design-system/src/storybook-docs';
const PLAY_FILE = /\.play\.[cm]?[jt]sx?$/;
/** A file that imports the Storybook docs folder is a docs page or a demo, whatever its name. */
const importsDocsFolder = (root, rel) => CODE_OR_PAGE.test(rel) && specifiersOf(copyFile(root, rel)).some((spec) => {
  const at = landing(spec, rel);
  return at && (at === DOCS_FOLDER || at.startsWith(`${DOCS_FOLDER}/`));
});
/**
 * The container and Flow source `code-all` must hold, read from the whole repo: the containers barrel, each container
 * folder's component (`<Name>/<Name>.jsx`, its styles, its `index.js`), and each Flow screen (a PascalCase module under
 * the Flows that is no story, test or docs page).
 */
function sourceCodeAllNeeds() {
  const templates = listCopy(path.join(REPO_ROOT, 'design-system/src/components/containers')).map((f) => `design-system/src/components/containers/${f}`)
    .filter((rel) => rel === 'design-system/src/components/containers/Page/index.js' || /^design-system\/src\/components\/containers\/([^/]+)\/(?:\1\.(?:jsx|scss)|index\.js)$/.test(rel));
  // The Table shell sits in the Table folder beside the table parts.
  templates.push('design-system/src/components/text-and-data-display/Table/Table.jsx', 'design-system/src/components/text-and-data-display/Table/TableContainer.scss');
  const flows = listCopy(path.join(REPO_ROOT, 'design-system/src/flows')).map((f) => `design-system/src/flows/${f}`)
    .filter((rel) => /\/[A-Z][A-Za-z0-9]*\.jsx$/.test(rel) && !USAGE_FILE.test(rel) && !importsDocsFolder(REPO_ROOT, rel));
  return { templates, flows };
}
/** Every import of a copy's code that lands in the copy and resolves to no file there, one line each. */
// Deliberately independent of the script's `resolvesIn`, so a resolver bug there cannot hide a broken import here.
function unresolvedImports(root) {
  const files = new Set(listCopy(root));
  const scripts = ['', '.js', '.jsx', '.mjs', '.ts', '.tsx', '.json', '/index.js', '/index.jsx', '/index.ts'];
  const styles = ['', '.scss', '.css', '/index.scss', '/_index.scss'];
  const out = [];
  for (const rel of files) {
    if (!CODE_OR_PAGE.test(rel) || !/^(?:design-system\/src|prototypes)\//.test(rel)) continue;
    const style = /\.s?css$/.test(rel);
    // A whole line commented out imports nothing.
    for (const spec of specifiersOf(copyFile(root, rel).replace(/^\s*\/\/.*$/gm, ''))) {
      const at = landing(spec, rel);
      if (!at) continue;
      const partial = path.posix.join(path.posix.dirname(at), `_${path.posix.basename(at)}`);
      const hit = (style ? styles : scripts).some((x) => files.has(`${at}${x}`)) || (style && ['.scss', '.css'].some((x) => files.has(`${partial}${x}`)));
      if (!hit) out.push(`${rel} imports ${spec}`);
    }
  }
  return out;
}
/** The lookup's entry points and the guidance files the harness cut leaves, which a `code-all` copy does not hold. */
const CODE_ALL_GONE = ['scripts/ds.mjs', 'scripts/ds-mcp.mjs', 'scripts/lib/ds-lookup.mjs', 'scripts/lib/ds-mcp-server.mjs', 'netlify/functions/ds-mcp/index.mjs', 'agents/uno-bot/harness-bundle.md', 'agents/reviewers/ds-lens.md', 'docs/connectors/ds-mcp.md'];
/** What a doc says that points at a Flow, a container or pattern doc, the lookup, or a house rule. */
const CODE_ALL_GUIDANCE = new RegExp(`${FLOW_MENTION.source}|design-system/src/(?:flows|templates)\\b|agent-views/(?:templates|patterns|flows)\\b|storybook-docs/(?:templates|containers|patterns)\\b|(?:Templates|Containers)Overview|PatternsOverview|\\bds_(?:find|guide)\\b|Governed by|DS-knowledge-is-law|no-duplicate-components|read-source-first|no-hallucinated-props|FA-Free-only|PLUS-components-first|tokens-over-literals|no-deep-imports|containers-first|Figma-registries-are-law`, 'i');
const DS_TESTS = 'design-system/tests/';
/** What a `code-all` copy holds that the arm does not allow, one line each. `tests` are the files a `code-only` copy holds under `design-system/tests`. */
function codeAllLeaks(root, { task, tests }) {
  const leaks = [];
  const files = listCopy(root);
  for (const rel of files) {
    if (rel.startsWith('design-system/src/') && (USAGE_FILE.test(rel) || PLAY_FILE.test(rel))) leaks.push(`${rel}: usage or docs beside the source`);
    if (rel.startsWith(`${DOCS_FOLDER}/`)) leaks.push(`${rel}: the Storybook docs folder`);
    if (CONTROL_REMOVED.some((h) => rel === h || rel.startsWith(`${h}/`))) leaks.push(`${rel}: the harness`);
    if (CONTAINER_DOC_PATHS(rel) || PATTERN_DOC_PATHS(rel) || /^design-system\/agent-views\/flows\//.test(rel)) leaks.push(`${rel}: a container doc, pattern doc or Flow view`);
    const proto = rel.match(/^prototypes\/([^/]+)\//)?.[1];
    if (proto && proto !== `eval-${task}`) leaks.push(`${rel}: another prototype`);
  }
  if (copyFile(root, 'package.json').includes('check:ds-usage')) leaks.push('package.json: the checker script');
  if (JSON.parse(copyFile(root, '.claude/settings.json')).hooks) leaks.push('.claude/settings.json: the project hooks');
  if (/design-system\/agent-views|DS-knowledge-is-law/.test(copyFile(root, 'AGENTS.md'))) leaks.push('AGENTS.md: the house rules');
  for (const rel of files) if (/\.md$/.test(rel) && CODE_ALL_GUIDANCE.test(copyFile(root, rel))) leaks.push(`${rel}: guidance in a doc (${copyFile(root, rel).match(CODE_ALL_GUIDANCE)[0]})`);
  if (fs.existsSync(path.join(root, '.mcp.json')) && JSON.parse(copyFile(root, '.mcp.json')).mcpServers?.['plus-ds']) leaks.push('.mcp.json: the lookup server');
  for (const rel of CODE_ALL_GONE) if (fs.existsSync(path.join(root, rel))) leaks.push(`${rel}: the lookup or a guidance file`);
  const own = files.filter((rel) => rel.startsWith(DS_TESTS));
  for (const rel of own) if (!tests.includes(rel)) leaks.push(`${rel}: a design-system test code-only does not hold`);
  for (const rel of tests) if (!own.includes(rel)) leaks.push(`${rel}: a design-system test code-only holds`);
  return leaks;
}

test('code-all: the code-only copy with the container and Flow source left in; no usage material, no harness, no pointer at a page that is gone', () => {
  const c = ladderCopies();
  const all = c['code-all'];
  const tests = listCopy(c['code-only']).filter((rel) => rel.startsWith(DS_TESTS));
  const leaks = codeAllLeaks(all, { task: 'form-states', tests });
  assert.deepEqual(leaks.slice(0, 30), [], `code-all: ${leaks.length} file(s) the arm does not hold`);
  // Seen both ways: the copy that holds the usage material, the docs and the harness shows each kind.
  const full = codeAllLeaks(c['with-flows'], { task: 'form-states', tests });
  for (const kind of [/usage or docs/, /Storybook docs folder/, /the harness/, /container doc, pattern doc or Flow view/, /checker script/, /project hooks/, /house rules/, /guidance in a doc/, /lookup server/, /the lookup or a guidance file/, /test code-only does not hold/]) assert.ok(full.some((l) => kind.test(l)), `with-flows shows ${kind}`);
  assert.ok(codeAllLeaks(all, { task: 'form-states', tests: [...tests, `${DS_TESTS}gone.test.js`] }).some((l) => /test code-only holds/.test(l)), 'a test code-only holds and code-all lacks shows');

  // Present: the container components, the barrel and the Flow screens, and every import in the copy resolves.
  const needs = sourceCodeAllNeeds();
  assert.ok(needs.templates.length >= 20 && needs.flows.length >= 50, `the oracle reads the source: ${needs.templates.length} template files, ${needs.flows.length} Flow screens`);
  for (const rel of [...needs.templates, ...needs.flows]) assert.ok(fs.existsSync(path.join(all, rel)), `code-all keeps ${rel}`);
  assert.deepEqual(unresolvedImports(all), [], 'nothing in code-all imports a file that is gone');
  assert.ok(needs.flows.some((rel) => !fs.existsSync(path.join(c['code-only'], rel))), 'code-only lacks the Flow screens, so the check is seen both ways');
  // The components that render a container stay, since their container does.
  const bound = evalMod.containerBoundComponents(REPO_ROOT);
  assert.deepEqual(evalMod.containerBoundComponents(all), bound, 'code-all keeps the components that render a template');

  // Beside code-only, code-all adds only the container and Flow source and the components that render a container, and lacks nothing.
  const { missing, added } = ladderDiff(all, c['code-only']);
  // What code-only holds and code-all lacks is the lookup and the guidance code-all takes out, and the files that imported one.
  // The files code-all takes out, then, until none is left, each file of code-only that imports one.
  const gone = new Set(Object.keys(evalMod.CODE_ALL_REMOVED));
  const isGone = (at) => [...gone].some((g) => at === g || at.replace(/\.[cm]?js$/, '') === g.replace(/\.[cm]?js$/, '') || at.startsWith(`${g}/`));
  for (let grew = true; grew;) {
    grew = false;
    for (const rel of added) {
      if (isGone(rel) || !/\.[cm]?[jt]sx?$/.test(rel)) continue;
      if (specifiersOf(copyFile(c['code-only'], rel)).some((spec) => { const at = landing(spec, rel); return at && isGone(at); })) { gone.add(rel); grew = true; }
    }
  }
  assert.deepEqual(added.filter((rel) => !isGone(rel)), [], 'code-only holds nothing code-all lacks but the lookup and the guidance code-all takes out');
  assert.ok(Object.keys(evalMod.CODE_ALL_REMOVED).every((g) => added.some((rel) => rel === g || rel.startsWith(`${g}/`))), 'each file code-all takes out is in code-only');
  const layer = containerSourceLayer(all, missing);
  assert.deepEqual(missing.filter((rel) => !layer(rel)), [], 'code-all adds nothing but the template and Flow source, the components that render a template, and what went with them');
  // The docs code-all holds are code-only's, byte for byte, but for the pointers code-all cuts and the lookup's server and scripts: every pointer cut there is cut here.
  const docs = listCopy(all).filter((rel) => /\.(?:md|mdx|json)$/.test(rel) && !CONTAINER_SOURCE.test(rel) && !FLOW_SOURCE.test(rel));
  assert.deepEqual(docs.filter((rel) => !fs.existsSync(path.join(c['code-only'], rel)) || copyFile(all, rel) !== copyFile(c['code-only'], rel)), ['.mcp.json', ...Object.keys(evalMod.CODE_ALL_POINTERS), 'package.json'].sort(), 'code-all\'s docs are code-only\'s but for its own cuts');
  const scan = danglingPointers(all, c.control, { counted: (f) => CONTAINER_DOC_PATHS(f) || PATTERN_DOC_PATHS(f) });
  assert.deepEqual(scan.left, [], 'nothing in code-all points at a template or pattern page');
  // Not a lookup arm: no lookup is wired, and the copy has no index to serve.
  assert.deepEqual(lookupWiring('code-all', all), { mcpConfig: '{"mcpServers":{}}', allowed: [] });
  assert.ok(!fs.existsSync(path.join(all, 'design-system/agent-views/ds-index.json')), 'no index');
  assert.equal(copyFile(all, 'AGENTS.md'), copyFile(c['code-only'], 'AGENTS.md'), 'the control AGENTS.md');
});

test('code-all: the container rules stay on, its rows record the arm, and summary and compare read it as an arm of its own', () => {
  assert.ok(ARMS.includes('code-all'));
  assert.deepEqual(evalMod.rulesOffFor('code-all'), []);
  assert.ok(!LOOKUP_ARMS.includes('code-all'), 'not a lookup arm');
  assert.equal(evalMod.armLabel({ arm: 'code-all', ladder_version: 2 }), 'code-all', 'never folded into a rung or a ladder version');
  // A row records the arm's ladder fields as the run writes them.
  assert.deepEqual(evalMod.ladderFieldsOf('code-all'), { ladder_version: evalMod.LADDER_VERSION, rules_off: [] });
  assert.equal(evalMod.LADDER_VERSION, 2, 'the ladder\'s definition is unchanged');
  const row = (arm) => ({ arm, model: 'sonnet', harness_commit: 'abc', date: '2026-12-10', total_input_tokens: 100, turns: 5, escapes: 0, by_rule: {}, agent_error: false, judge: {}, ...evalMod.ladderFieldsOf(arm) });
  const rows = [row('code-all'), row('code-all'), row('code-only'), row('current')];
  const sum = summarize(rows);
  assert.equal(sum['code-all'].sonnet.runs, 2);
  assert.equal(sum.rules_off.by_arm['code-all'][0], 'none');
  const out = compare(rows, { arms: ['code-all'], baseline: 'current', commit: 'abc' });
  assert.deepEqual(Object.keys(out.arms), ['code-all']);
  // A flow's brief would be answered by copying its source, which code-all holds.
  assert.ok(evalMod.FLOW_SOURCE_ARMS.includes('code-all') && !FLOW_KEEPING_ARMS.includes('code-all'));
});

test('a brief a flow implements is barred from every arm that keeps the Flow source, code-all among them, and from no other', () => {
  assert.deepEqual(FLOW_KEEPING_ARMS, ['templates-flows', 'with-flows']);
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-eval-barred-'));
  try {
    fs.mkdirSync(path.join(root, SCENARIOS, 'covered'), { recursive: true });
    fs.writeFileSync(path.join(root, SCENARIOS, 'covered', 'expected.json'), JSON.stringify({ flow: 'Reflection', screens: [], patterns: [], required_placements: [], against_placements: [] }));
    fs.mkdirSync(path.join(root, 'design-system/agent-views'), { recursive: true });
    fs.writeFileSync(path.join(root, 'design-system/agent-views/ds-index.json'), JSON.stringify({ flows: [{ name: 'Reflection' }] }));
    for (const arm of evalMod.FLOW_SOURCE_ARMS) assert.throws(() => refuseNotHeldOut([arm], ['covered'], root), new RegExp(`^Error: ${arm}: covered is implemented by a flow`), arm);
    assert.throws(() => refuseNotHeldOut(['essentials', 'templates-flows', 'with-flows'], ['covered'], root), /templates-flows, with-flows: covered/);
    for (const arm of ['control', 'current', 'lookup', 'essentials', 'code-only']) assert.doesNotThrow(() => refuseNotHeldOut([arm], ['covered'], root), arm);
    assert.doesNotThrow(() => refuseNotHeldOut(FLOW_KEEPING_ARMS, [], root));
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('a brief a flow implements is not held out: its key names the flow, the flow must exist, and with-flows refuses it', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-eval-heldout-'));
  try {
    const key = (task, flow) => {
      fs.mkdirSync(path.join(root, SCENARIOS, task), { recursive: true });
      fs.writeFileSync(path.join(root, SCENARIOS, task, 'expected.json'), JSON.stringify({ ...(flow === undefined ? {} : { flow }), screens: [], patterns: [], required_placements: [], against_placements: [] }));
    };
    fs.mkdirSync(path.join(root, 'design-system/agent-views'), { recursive: true });
    fs.writeFileSync(path.join(root, 'design-system/agent-views/ds-index.json'), JSON.stringify({ flows: [{ name: 'Reflection' }] }));
    key('free', undefined);
    key('also-free', null);
    key('covered', 'Reflection');
    assert.deepEqual(notHeldOut(['free', 'also-free', 'covered'], root), ['covered']);
    key('typo', 'Reflexion');
    assert.throws(() => expectedFor('typo', root), /flow "Reflexion" is not a flow in the design-system index/);
    assert.deepEqual(notHeldOut(TASKS), [], 'no scenario today is implemented by a flow');
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('ledgerPath and keptPath: a kept path is recorded relative to the outputs root and resolved back; an older absolute row still reads', () => {
  const outputs = '/Users/someone/evals/ds-usage';
  assert.equal(ledgerPath(path.join(outputs, 'run-1'), outputs), 'run-1');
  assert.equal(ledgerPath(path.join(outputs, 'run-1', 'screenshot.png'), outputs), path.join('run-1', 'screenshot.png'));
  assert.equal(ledgerPath(null, outputs), null);
  assert.equal(ledgerPath('run-1', outputs), 'run-1', 'a relative path stays');
  assert.equal(ledgerPath('/private/var/folders/ab/T/elsewhere', outputs), '<path>', 'a path outside the root is never written absolute');
  assert.equal(ledgerPath(outputs, outputs), '<path>');
  assert.equal(ledgerPath('/private/var/folders/ab/T/run-9/screenshot.png', outputs, '/private/var/folders/ab/T/run-9'), 'screenshot.png', 'outside the root, a path in the row\'s own folder is relative to it');
  assert.equal(ledgerPath('/private/var/folders/ab/T/other/screenshot.png', outputs, '/private/var/folders/ab/T/run-9'), '<path>');
  assert.equal(keptPath('run-1', outputs), path.join(outputs, 'run-1'));
  assert.equal(keptPath(path.join('run-1', 'screenshot.png'), outputs), path.join(outputs, 'run-1', 'screenshot.png'));
  assert.equal(keptPath(path.join(outputs, 'run-1'), outputs), path.join(outputs, 'run-1'), 'an older row recorded the absolute path');
  assert.equal(keptPath(null, outputs), null);
  assert.equal(keptPath(ledgerPath(path.join(outputs, 'run-2'), outputs), outputs), path.join(outputs, 'run-2'), 'round trip');
});

test('readSet: a home-folder path outside the copy becomes <path>, the words around it stay; temp and relative paths stay', () => {
  const call = (name, input) => JSON.stringify({ type: 'assistant', message: { content: [{ type: 'tool_use', name, input }] } });
  const stdout = [
    call('Read', { file_path: '/c/AGENTS.md' }),
    call('Read', { file_path: '/Users/someone/.claude/projects/x/tool-results/a.txt' }),
    call('Bash', { command: 'ls -ld node_modules/motion /Users/someone/Desktop/repo/node_modules/motion 2>&1; ls' }),
    call('Bash', { command: 'cat "/home/someone/a b/c.txt" | head' }),
    call('Bash', { command: 'grep -rn x flows/home/Card | head' }),
    call('Grep', { pattern: 'x', path: '/private/var/folders/ab/T/other' }),
    call('Write', { file_path: '/c/prototypes/eval-form-states/src/App.jsx', content: 'x' }),
    call('Read', { file_path: '/Users/someone/.claude/projects/x/tool-results/b.txt' }),
    call('Bash', { command: 'F=/Users/someone/.claude/projects/run; cat $F' }),
  ].join('\n');
  assert.deepEqual(readSet(stdout, '/c'), {
    files: ['AGENTS.md', '<path>'],
    lookups: [
      'Bash ls -ld node_modules/motion <path> 2>&1; ls',
      'Bash cat "<path>" | head',
      'Bash grep -rn x flows/home/Card | head',
      'Grep x in /private/var/folders/ab/T/other',
      'Bash F=<path>; cat $F',
    ],
    after_write: { files: [], lookups: ['Bash F=<path>; cat $F'] },
  });
});

test('publicReadEntry: every home-folder form becomes <path>, shell punctuation and the rest of the command stay, and a path that may run on leaves nothing behind', () => {
  const cleaned = [
    ['Bash ls ~alice/proj', 'Bash ls <path>'],
    ['Bash ls ~alice', 'Bash ls <path>'],
    ['Bash ls /users/alice/x', 'Bash ls <path>'],
    ['Bash cd /HOME/alice && ls', 'Bash cd <path> && ls'],
    ['Bash ls /c/projects/-Users-alice-Desktop-x/tool-results', 'Bash ls /c/projects/<path>/tool-results'],
    ['Bash ls -home-alice-proj', 'Bash ls <path>'],
    ['Bash open file:///Users/alice/x.html', 'Bash open <path>'],
    ['Bash open "file:///Users/alice/x.html"', 'Bash open "<path>"'],
    ['Bash x=/Users/a;ls', 'Bash x=<path>;ls'],
    ['Bash cat /Users/a/x|head', 'Bash cat <path>|head'],
    ['Bash ls /Users/a/x>out 2>&1', 'Bash ls <path>>out 2>&1'],
    ['Bash test -d /Users/a/x&&ls', 'Bash test -d <path>&&ls'],
    ['Bash (cd /Users/a/x)', 'Bash (cd <path>)'],
    ['Bash wc -l </Users/a/x', 'Bash wc -l <<path>'],
    ['Bash ls /Users/a/My\\ Docs/x | head', 'Bash ls <path> | head'],
    ['Bash dir C:\\Users\\First Last\\x', 'Bash dir <path>'],
    ['Bash type \\\\server\\share\\First Last\\x', 'Bash type <path>'],
    ['Bash cat "/Users/First Last/a long path cut at the lim', 'Bash cat "<path>'],
    ['Bash cat "/Users/a b/c" | head', 'Bash cat "<path>" | head'],
    ['ds_find {"query":"/Users/alice/x"}', 'ds_find {"query":"<path>"}'],
  ];
  for (const [entry, want] of cleaned) assert.equal(publicReadEntry(entry), want, entry);
  for (const kept of ['Bash git log HEAD~1 --oneline', 'Bash cd ~ && ls', 'Grep x in /private/var/folders/ab/T/other', 'design-system/flows/home/Card.md', 'Bash ls /c/projects/-private-var-folders-ab-T-x', 'Bash ls --home-dir x', 'Grep https?:/ in src']) {
    assert.equal(publicReadEntry(kept), kept, kept);
  }
});

test('publicRow: output and screenshot made relative, home paths in the read set replaced, nothing else touched', () => {
  const outputs = '/Users/someone/evals/ds-usage';
  const row = {
    date: '2026-12-01T00:00:00.000Z',
    task: 'page-from-prd',
    read_set: { files: ['AGENTS.md', '/Users/someone/.claude/x.txt'], lookups: ['Bash ls /Users/someone/repo'], after_write: { files: [], lookups: ['Bash ls /Users/someone/repo'] } },
    reach: { hit: true },
    screenshot: path.join(outputs, 'run-1', 'screenshot.png'),
    render_error: null,
    output: path.join(outputs, 'run-1'),
  };
  const out = publicRow(row, outputs);
  assert.deepEqual(Object.keys(out), Object.keys(row), 'fields keep their order');
  assert.equal(out.output, 'run-1');
  assert.equal(out.screenshot, path.join('run-1', 'screenshot.png'));
  assert.deepEqual(out.read_set, { files: ['AGENTS.md', '<path>'], lookups: ['Bash ls <path>'], after_write: { files: [], lookups: ['Bash ls <path>'] } });
  for (const key of ['date', 'task', 'reach', 'render_error']) assert.equal(JSON.stringify(out[key]), JSON.stringify(row[key]));
  assert.deepEqual(publicRow(out, outputs), out, 'a public row is left as it is');
  const bare = { task: 'x', screenshot: null, output: 'run-2' };
  assert.equal(JSON.stringify(publicRow(bare, outputs)), JSON.stringify(bare), 'a row with no read set gains none');
});

const cleanRow = () => ({
  output: 'run-1',
  screenshot: 'run-1/screenshot.png',
  judge: { reason: 'flows/home/ was read; HEAD~1 and ~5 items are not paths' },
  read_set: {
    files: ['design-system/flows/home/Card.md', '<path>'],
    lookups: ['Grep x in /private/var/folders/ab/T/other', 'Bash ls /var/folders/ab/T/x /tmp/y', 'Bash cd ~ && ls'],
    after_write: { files: ['AGENTS.md'], lookups: ['Bash ls /c/projects/-private-var-folders-ab-T-x'] },
  },
});

test('homePaths: names every string of a row that carries a home-folder path, in any form and any field, and stays quiet on a public row', () => {
  assert.deepEqual(homePaths(cleanRow()), []);
  assert.deepEqual(homePaths({ output: 'run-1', screenshot: null }), []);
  const failing = [
    [(r) => { r.read_set.lookups.push('Bash ls /USERS/someone/x'); }, 'read_set.lookups[3]'],
    [(r) => { r.read_set.files.push('/home/someone/x.md'); }, 'read_set.files[2]'],
    [(r) => { r.read_set.after_write.lookups.push('Bash ls ~someone/proj'); }, 'read_set.after_write.lookups[1]'],
    [(r) => { r.read_set.after_write.files.push('C:\\Users\\Some One\\x.md'); }, 'read_set.after_write.files[1]'],
    [(r) => { r.read_set.lookups.push('Bash ls /c/projects/-Users-someone-Desktop-x'); }, 'read_set.lookups[3]'],
    [(r) => { r.read_set.files.push('~/notes.md'); }, 'read_set.files[2]'],
    [(r) => { r.output = '/Users/someone/evals/ds-usage/run-1'; }, 'output'],
    [(r) => { r.screenshot = '/home/someone/evals/run-1/screenshot.png'; }, 'screenshot'],
    [(r) => { r.judge.reason = 'opened /Users/someone/x'; }, 'judge.reason'],
    [(r) => { r.page_errors = ['Error: file:///Users/someone/x.js']; }, 'page_errors[0]'],
  ];
  for (const [spoil, field] of failing) {
    const row = cleanRow();
    spoil(row);
    assert.deepEqual(homePaths(row), [field], field);
  }
});

/** The kept-path fields of a row that are absolute: a committed row records them relative to the outputs root. */
const absoluteKept = (row) => ['output', 'screenshot'].filter((key) => typeof row[key] === 'string' && (path.isAbsolute(row[key]) || /^[A-Za-z]:[\\/]|^\\\\/.test(row[key])));

test('absoluteKept: an absolute output or screenshot is named, home or not; relative ones stay quiet', () => {
  assert.deepEqual(absoluteKept(cleanRow()), []);
  assert.deepEqual(absoluteKept({ output: '/private/var/folders/ab/T/run-1', screenshot: 'C:\\evals\\run-1\\screenshot.png' }), ['output', 'screenshot']);
});

test('the committed ledger names no local account: no string in any row carries a home-folder path, and output and screenshot are relative', () => {
  const rows = readLedger();
  assert.ok(rows.length > 0);
  const found = rows.flatMap((row, i) => [...homePaths(row), ...absoluteKept(row).map((k) => `${k} is absolute`)].map((field) => `row ${i + 1} ${field}`));
  assert.deepEqual(found, [], 'run `node scripts/eval-ds-usage.mjs public-paths` to rewrite them');
});

test('rerender and rescore read a relative row against the outputs root, and rerender records the new screenshot relative to it', async () => {
  const outputs = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-eval-outputs-'));
  try {
    for (const name of ['rel', 'old']) {
      fs.mkdirSync(path.join(outputs, name, 'src'), { recursive: true });
      fs.writeFileSync(path.join(outputs, name, 'src', 'App.jsx'), "import { TableRow } from '@/components';\n");
    }
    const rows = [
      { harness_commit: 'abc1234', task: 'table-states', escapes: 1, screenshot: null, output: 'rel' },
      { harness_commit: 'abc1234', task: 'table-states', escapes: 1, screenshot: null, output: path.join(outputs, 'old') },
      { harness_commit: 'abc1234', task: 'table-states', escapes: 1, screenshot: null, output: 'gone' },
    ];
    const folders = [];
    const renderFn = async ({ folder, screenshotPath }) => {
      folders.push(folder);
      return { screenshot: screenshotPath, render_findings: [], render_error: null, page_errors: null, a11y_violations: null, a11y_error: null };
    };
    const { rows: out, counts } = await rerender(rows, { commit: 'abc1234', renderer: 'r', outputs, renderFn, missingFn: async () => null, log: () => {} });
    assert.deepEqual(folders, [path.join(outputs, 'rel'), path.join(outputs, 'old')]);
    assert.equal(counts.folder_gone, 1);
    assert.equal(out[0].screenshot, path.join('rel', 'screenshot.png'));
    assert.equal(out[1].screenshot, path.join('old', 'screenshot.png'));
    assert.equal(out[0].output, 'rel', 'output stays as recorded');
    const scored = rescore(rows, { scorer: 'abc', outputs });
    assert.deepEqual(scored.map((r) => r.escapes), [0, 0, 1], 'a relative and an absolute row are re-scored; a gone folder is left alone');
  } finally {
    fs.rmSync(outputs, { recursive: true, force: true });
  }
});

test('rejudge reads a relative row against the outputs root and records the screenshot relative to it', async () => {
  const outputs = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-eval-outputs-'));
  try {
    fs.mkdirSync(path.join(outputs, 'run-1', 'src'), { recursive: true });
    fs.writeFileSync(path.join(outputs, 'run-1', 'src', 'App.jsx'), "import { Frame } from '@/components';\nexport default function App() { return <Frame />; }\n");
    const rows = [{ model: 'gemini-3.8-flash', harness_commit: 'd4d96b1cb', task: 'no-answer-key-task', read_set: { files: [], lookups: [] }, output: 'run-1' }];
    const shots = [];
    const out = await rejudge(rows, {
      commit: 'd4d96b1cb',
      scorer: 'testsha',
      outputs,
      screenshotFn: async ({ folder, screenshotPath }) => {
        shots.push([folder, screenshotPath]);
        return screenshotPath;
      },
      judgeFn: async () => assert.fail('no answer key, no judge'),
    });
    assert.deepEqual(shots, [[path.join(outputs, 'run-1'), path.join(outputs, 'run-1', 'screenshot.png')]]);
    assert.equal(out[0].screenshot, path.join('run-1', 'screenshot.png'));
    assert.equal(out[0].output, 'run-1');
  } finally {
    fs.rmSync(outputs, { recursive: true, force: true });
  }
});

test('buildPromptSha: twelve hex, one hash for every task, and a changed wording is a changed hash', () => {
  assert.match(buildPromptSha(), /^[0-9a-f]{12}$/);
  // The task appears only as its folder, so every task's prompt, its name taken out, hashes the same.
  const sha = (text) => createHash('sha256').update(text).digest('hex').slice(0, 12);
  for (const task of TASKS) assert.equal(sha(BUILD_PROMPT(task).replaceAll(task, '<task>')), buildPromptSha(), task);
  assert.notEqual(buildPromptSha((task) => `${BUILD_PROMPT(task)} Be brief.`), buildPromptSha(), 'an added sentence is a different prompt');
  assert.notEqual(buildPromptSha((task) => BUILD_PROMPT(task).replace('When it is built, stop.', 'When it is built, check it, then stop.')), buildPromptSha(), 'a reworded sentence is a different prompt');
});

test('rowHashes: a new row carries every hash of what it ran under, build_prompt_sha beside the others', () => {
  const fields = rowHashes({ task: 'page-from-prd', scenarios: 'sc', judge: judgePrompt(), buildPrompt: buildPromptSha() });
  assert.deepEqual(fields, { scenarios_sha: 'sc', expected_sha: expectedSha('page-from-prd'), judge_sha: judgePrompt().sha, build_prompt_sha: buildPromptSha() });
});

test('rowAuth: a Claude row records the CLI version it was given, null when none', () => {
  assert.equal(rowAuth({ model: 'sonnet', claudeAuth: 'subscription: claude.ai (max)', claudeCliVersion: '9.9.9 (Claude Code)' }).claude_cli_version, '9.9.9 (Claude Code)');
  assert.equal(rowAuth({ model: 'sonnet', claudeAuth: 'x' }).claude_cli_version, null);
  assert.equal('claude_cli_version' in rowAuth({ model: 'gemini-3-flash', cliVersion: '0.72.0', buildUsage: { input_tokens: 0, output_tokens: 0 }, judgeUsage: null, fitUsage: null, env: {} }), false);
  const calls = [];
  const spawn = (cmd, args) => (calls.push([cmd, ...args]), { stdout: '9.9.9 (Claude Code)\n' });
  assert.equal(readClaudeVersion({ spawn }), '9.9.9 (Claude Code)');
  assert.deepEqual(calls, [['claude', '--version']]);
  assert.equal(readClaudeVersion({ spawn: () => ({ stdout: '' }) }), null);
});

const roundRow = (arm, extra = {}) => ({ arm, model: 'sonnet', harness_commit: 'abc', date: '2026-12-09', total_input_tokens: 1000, turns: 20, escapes: 0, agent_error: false, judge: {}, ...extra });

test('summary and compare: two arms under two build prompts in one round warn', () => {
  const rows = [roundRow('current', { build_prompt_sha: 'aaa', built_at: 'c1' }), roundRow('lookup', { build_prompt_sha: 'bbb', built_at: 'c1' })];
  for (const [label, out] of [['summary', summarize(rows).ran_under], ['compare', compare(rows).ran_under]]) {
    assert.equal(out.differs, true, label);
    assert.deepEqual(out.rounds['abc sonnet'].build_prompt_sha, { recorded: { aaa: 1, bbb: 1 }, not_recorded: 0 }, label);
    assert.equal(out.warnings.length, 1, label);
    assert.match(out.warnings[0], /round abc sonnet ran under 2 values of build_prompt_sha \(aaa, bbb\)/, label);
  }
  // Two building checkouts in one round warn the same way.
  const twoBuilds = [roundRow('current', { build_prompt_sha: 'aaa', built_at: 'c1' }), roundRow('current', { build_prompt_sha: 'aaa', built_at: 'c2' })];
  assert.match(summarize(twoBuilds).ran_under.warnings.join(), /2 values of built_at \(c1, c2\)/);
});

test('summary over the whole ledger: two rounds under two prompts do not warn', () => {
  const rows = [
    roundRow('current', { build_prompt_sha: 'aaa', built_at: 'c1' }),
    roundRow('lookup', { build_prompt_sha: 'aaa', built_at: 'c1' }),
    roundRow('current', { harness_commit: 'def', build_prompt_sha: 'bbb', built_at: 'c2' }),
    roundRow('current', { model: 'opus', build_prompt_sha: 'ccc', built_at: 'c3' }),
  ];
  const out = summarize(rows).ran_under;
  assert.deepEqual(Object.keys(out.rounds).sort(), ['abc opus', 'abc sonnet', 'def sonnet']);
  assert.equal(out.differs, false);
  assert.ok(!('warnings' in out));
});

test('ran_under counts what compare counts: errored builds and rejudge rows are left out; old rows read as not recorded, no rows as null', () => {
  const rows = [roundRow('current', { build_prompt_sha: 'aaa' }), roundRow('lookup', { build_prompt_sha: 'aaa' }), roundRow('current', { build_prompt_sha: 'bbb', agent_error: true }), roundRow('lookup', { build_prompt_sha: 'ccc', rejudge: true })];
  const out = summarize(rows).ran_under;
  assert.deepEqual(out.rounds['abc sonnet'].build_prompt_sha, { recorded: { aaa: 2 }, not_recorded: 0 });
  assert.equal(out.differs, false);
  assert.deepEqual(compare(rows).ran_under, out);
  const old = [roundRow('current'), roundRow('lookup')];
  for (const read of [summarize(old).ran_under, compare(old).ran_under]) {
    assert.deepEqual(read.rounds['abc sonnet'], { build_prompt_sha: { recorded: {}, not_recorded: 2 }, built_at: { recorded: {}, not_recorded: 2 } });
    assert.equal(read.differs, false);
    assert.ok(!('warnings' in read), 'old against old prints no warning');
  }
  const oldAndNew = summarize([roundRow('current'), roundRow('lookup', { build_prompt_sha: 'aaa', built_at: 'c1' })]).ran_under;
  assert.equal(oldAndNew.differs, false, 'old beside new is counted apart, not called a difference');
  assert.equal(oldAndNew.rounds['abc sonnet'].build_prompt_sha.not_recorded, 1);
  assert.equal(ranUnder([]), null);
  assert.equal(summarize([]).ran_under, null);
  assert.equal(compare([]).ran_under, null);
});

test('rescore, rerender, rejudge and public-paths keep build_prompt_sha and built_at as recorded and never add them to an old row', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-eval-ran-under-'));
  try {
    fs.mkdirSync(path.join(dir, 'run-1', 'src'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'run-1', 'src', 'App.jsx'), "import { Frame } from '@/components';\nexport default function App() { return <Frame />; }\n");
    const base = { model: 'gemini-3.8-flash', harness_commit: 'abc1234', task: 'no-answer-key-task', read_set: { files: [], lookups: [] }, escapes: 0, output: 'run-1', screenshot: null };
    const rows = [{ ...base, built_at: 'c0ffee1', build_prompt_sha: 'aaa' }, base];
    const check = (out, label) => {
      assert.deepEqual([out[0].built_at, out[0].build_prompt_sha], ['c0ffee1', 'aaa'], `${label} keeps the recorded values`);
      for (const field of ['built_at', 'build_prompt_sha']) assert.ok(!(field in out[1]), `${label} adds no ${field} to an old row`);
    };
    check(rescore(rows, { scorer: 'new', outputs: dir }), 'rescore');
    const renderFn = async ({ screenshotPath }) => ({ screenshot: screenshotPath, render_findings: [], render_error: null, page_errors: [], a11y_violations: null, a11y_error: null });
    check((await rerender(rows, { commit: 'abc1234', renderer: 'new', outputs: dir, renderFn, missingFn: async () => null, log: () => {} })).rows, 'rerender');
    check(await rejudge(rows, { commit: 'abc1234', scorer: 'new', outputs: dir, screenshotFn: async ({ screenshotPath }) => screenshotPath, judgeFn: async () => assert.fail('no answer key, no judge') }), 'rejudge');
    check(rows.map((r) => publicRow(r, dir)), 'public-paths');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('options: a gpt- model is taken as it is, for build and judge; the CLI refuses a name it does not know', () => {
  assert.equal(options(['--model', 'gpt-6-sol']).model, 'gpt-6-sol');
  assert.equal(options(['--model', 'sonnet', '--judge-model', 'gpt-9-not-yet-released']).judgeModel, 'gpt-9-not-yet-released');
});

test('options: the judge runs on the build\'s model unless --judge-model names another', () => {
  assert.equal(options([]).judgeModel, 'sonnet');
  assert.equal(options(['--model', 'gpt-6-sol']).judgeModel, 'gpt-6-sol');
  assert.equal(options(['--model', 'gpt-6-sol', '--judge-model', 'sonnet']).judgeModel, 'sonnet');
});

test('engineOf: each model name to the CLI that runs it', () => {
  assert.deepEqual(['sonnet', 'gemini-3.8-flash', 'gpt-6-sol'].map(engineOf), ['claude', 'gemini', 'codex']);
});

test('signIn: a Codex build or judge needs a key and --allow-metered; it never runs the Claude check unless Claude judges', () => {
  const noClaude = () => { throw new Error('the Claude check ran'); };
  assert.throws(() => signIn({ model: 'gpt-6-sol', judgeModel: 'gpt-6-sol', allowMetered: true, env: {}, gateFn: noClaude }), /CODEX_API_KEY or OPENAI_API_KEY/);
  assert.throws(() => signIn({ model: 'gpt-6-sol', judgeModel: 'gpt-6-sol', allowMetered: false, env: { OPENAI_API_KEY: 'k' }, gateFn: noClaude }), /bills an API key per token; pass --allow-metered/);
  assert.throws(() => signIn({ model: 'sonnet', judgeModel: 'gpt-6-sol', allowMetered: false, env: { OPENAI_API_KEY: 'k' }, gateFn: () => 'subscription: claude.ai' }), /--allow-metered/);
  const ok = signIn({ model: 'gpt-6-sol', judgeModel: 'gpt-6-sol', allowMetered: true, env: { OPENAI_API_KEY: 'k' }, gateFn: noClaude });
  assert.deepEqual(ok.notes, ['[codex sign-in] openai-api-key']);
  const mixed = signIn({ model: 'gpt-6-sol', judgeModel: 'sonnet', allowMetered: true, env: { OPENAI_API_KEY: 'k' }, gateFn: () => 'subscription: claude.ai (max)', versionFn: () => '9.9.9' });
  assert.deepEqual([mixed.claudeAuth, mixed.claudeCliVersion], ['subscription: claude.ai (max)', '9.9.9']);
});

test('signIn: --codex-login signs a Codex run in with ChatGPT, unmetered, only when no key is set; without the flag the stop names it', () => {
  const noClaude = () => { throw new Error('the Claude check ran'); };
  const ok = signIn({ model: 'gpt-6-sol', judgeModel: 'gpt-6-sol', allowMetered: false, codexLogin: true, env: {}, gateFn: noClaude });
  assert.deepEqual(ok.notes, ['[codex sign-in] chatgpt-login']);
  assert.throws(() => signIn({ model: 'gpt-6-sol', judgeModel: 'gpt-6-sol', allowMetered: true, codexLogin: false, env: {}, gateFn: noClaude }), /--codex-login/);
  // A key still wins, and still needs --allow-metered.
  assert.throws(() => signIn({ model: 'gpt-6-sol', judgeModel: 'gpt-6-sol', allowMetered: false, codexLogin: true, env: { OPENAI_API_KEY: 'k' }, gateFn: noClaude }), /bills an API key per token; pass --allow-metered/);
  const mixed = signIn({ model: 'sonnet', judgeModel: 'gpt-6-sol', allowMetered: false, codexLogin: true, env: {}, gateFn: () => 'subscription: claude.ai (max)', versionFn: () => '9.9.9' });
  assert.deepEqual(mixed.notes, ['[claude sign-in] subscription: claude.ai (max)', '[codex sign-in] chatgpt-login']);
});

test('a chatgpt-login row records its sign-in and a null cost estimate, even where a price row exists', () => {
  const usage = { input_tokens: 1_000_000, cache_read_tokens: 0, cache_creation_tokens: 0, output_tokens: 0, cost_usd: null };
  const fields = codexRowFields({ model: 'gpt-6-sol', cliVersion: 'codex-cli 0.160.0', buildUsage: usage, judgeUsage: usage, env: {}, codexLogin: true });
  assert.deepEqual([fields.codex_auth, fields.estimated_cost_usd], ['chatgpt-login', null]);
  const row = rowAuth({ model: 'sonnet', judgeModel: 'gpt-6-sol', claudeAuth: 'x', env: {}, codexLogin: true, judgeUsage: usage });
  assert.equal(row.codex_auth, 'chatgpt-login');
  assert.equal(rowAuth({ model: 'gpt-6-sol', cliVersion: 'v', buildUsage: usage, env: {}, codexLogin: true }).codex_auth, 'chatgpt-login');
});

test('signIn: a Claude run and a Gemini run pass the checks they passed before', () => {
  const claude = signIn({ model: 'sonnet', judgeModel: 'sonnet', allowMetered: false, env: {}, gateFn: () => 'subscription: claude.ai (max)', versionFn: () => '9.9.9' });
  assert.deepEqual([claude.claudeAuth, claude.claudeCliVersion], ['subscription: claude.ai (max)', '9.9.9']);
  assert.throws(() => signIn({ model: 'gemini-3.8-flash', judgeModel: 'gemini-3.8-flash', allowMetered: false, env: { GEMINI_API_KEY: 'k' } }), /A Gemini run bills per token; pass --allow-metered/);
  assert.throws(() => signIn({ model: 'gemini-3.8-flash', judgeModel: 'gemini-3.8-flash', allowMetered: true, env: {} }), /GEMINI_API_KEY/);
});

test('codexRowFields: sign-in kind, CLI version, the price table and an estimate that counts the judges on the same engine', () => {
  const usage = { input_tokens: 1_000_000, cache_read_tokens: 0, cache_creation_tokens: 0, output_tokens: 0, cost_usd: null };
  const fields = codexRowFields({ model: 'gpt-6-sol', cliVersion: 'codex-cli 0.160.0', buildUsage: usage, judgeUsage: usage, fitUsage: null, env: { OPENAI_API_KEY: 'fake-key-for-test-0000' } });
  assert.deepEqual([fields.codex_auth, fields.codex_cli_version, fields.protocol], ['openai-api-key', 'codex-cli 0.160.0', 'codex-r1-isolated-v1']);
  // No model has a vendor price yet, so the estimate and the price row are unknown, never zero.
  assert.deepEqual([fields.estimated_cost_usd, fields.codex_price], [null, null]);
  assert.ok(!JSON.stringify(fields).includes('fake-key-for-test-0000'));
  // A model with no price row, or a receipt with no usage, is unknown, never free.
  assert.equal(codexRowFields({ model: 'gpt-5.5', buildUsage: usage, env: {} }).estimated_cost_usd, null);
  assert.equal(codexRowFields({ model: 'gpt-6-sol', buildUsage: usage, judgeUsage: { input_tokens: null, output_tokens: null }, env: {} }).estimated_cost_usd, null);
});

test('rowAuth: a Codex row carries codexRowFields; a judge on another engine is costed and signed in apart from the build', () => {
  const usage = { input_tokens: 1_000_000, cache_read_tokens: 0, cache_creation_tokens: 0, output_tokens: 0, cost_usd: 0.5 };
  const row = rowAuth({ model: 'gpt-6-sol', judgeModel: 'sonnet', claudeAuth: 'subscription: claude.ai (max)', claudeCliVersion: '9.9.9', cliVersion: 'codex-cli 0.160.0', buildUsage: usage, judgeUsage: usage, fitUsage: usage, env: { CODEX_API_KEY: 'k' } });
  assert.deepEqual([row.codex_auth, row.estimated_cost_usd, row.judge_estimated_cost_usd, row.claude_auth, row.claude_cli_version], ['codex-api-key', null, 1, 'subscription: claude.ai (max)', '9.9.9']);
  assert.equal(estimateFor('sonnet', null), 0);
  const gemini = rowAuth({ model: 'gemini-3.8-flash', judgeModel: 'sonnet', claudeAuth: 'x', cliVersion: '0.72.0', buildUsage: { input_tokens: 0, output_tokens: 0 }, judgeUsage: usage, fitUsage: null, env: {} });
  assert.deepEqual([gemini.estimated_cost_usd, gemini.judge_estimated_cost_usd], [0, 0.5]);
});

test('readSet: a Codex stream yields the files its shell read, its lookups, and what came after the first write, so lookupUnrecorded reads it', () => {
  const done = (item) => JSON.stringify({ type: 'item.completed', item });
  const stream = [
    done({ id: '1', type: 'command_execution', command: "/bin/zsh -lc 'cat /c/AGENTS.md'" }),
    done({ id: '2', type: 'mcp_tool_call', server: 'plus-ds', tool: 'ds_guide', arguments: { topic: 'frame' } }),
    done({ id: '3', type: 'file_change', changes: [{ path: 'prototypes/eval-x/App.jsx', kind: 'add' }] }),
    done({ id: '4', type: 'command_execution', command: 'bash -lc "sed -n \'1,40p\' design-system/guidelines/overview.md"' }),
    JSON.stringify({ type: 'turn.completed', usage: { input_tokens: 1, cached_input_tokens: 0, output_tokens: 1 } }),
  ].join('\n');
  const read = readSet(codexStream(stream, '/c'), '/c');
  assert.deepEqual(read.files, ['AGENTS.md', 'design-system/guidelines/overview.md']);
  assert.deepEqual(read.lookups, ['Bash cat /c/AGENTS.md', 'ds_guide {"topic":"frame"}', "Bash sed -n '1,40p' design-system/guidelines/overview.md"]);
  assert.deepEqual(read.after_write, { files: ['design-system/guidelines/overview.md'], lookups: ["Bash sed -n '1,40p' design-system/guidelines/overview.md"] });
  assert.equal(lookupUnrecorded('lookup', read), false);
  assert.equal(lookupUnrecorded('lookup', readSet(codexStream(done({ id: '1', type: 'command_execution', command: 'ls' }), '/c'), '/c')), true);
});

test('rejudge: a Codex judge stops without --allow-metered and never runs the Claude check', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rejudge-codex-'));
  try {
    const rows = [{ model: 'gpt-6-sol', harness_commit: 'abc1234', arm: 'current', task: 'session-review-queue', run: 1, read_set: { files: [], lookups: [] }, output: dir }];
    const judged = [];
    const base = { commit: 'abc1234', scorer: 't', screenshotFn: async () => {}, judgeFn: async ({ model }) => { judged.push(model); return { fit: null, usage: null }; }, gateFn: () => { throw new Error('the Claude check ran'); }, env: { OPENAI_API_KEY: 'k' } };
    await assert.rejects(rejudge(rows, base), /bills an API key per token; pass --allow-metered/);
    assert.equal(judged.length, 0);
    const [row] = await rejudge(rows, { ...base, allowMetered: true });
    assert.deepEqual(judged, ['gpt-6-sol']);
    assert.equal(row.estimated_cost_usd, 0);
    assert.equal(row.claude_auth, undefined);
    // A row judged on another engine is rejudged there.
    judged.length = 0;
    await rejudge([{ ...rows[0], judge_model: 'sonnet' }], { ...base, gateFn: () => 'subscription: claude.ai' });
    assert.deepEqual(judged, ['sonnet']);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('keepRun redacts the build\'s result file too, an error text and an OpenAI key by shape included', () => {
  const kept = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-eval-kept-'));
  try {
    const key = `sk-proj-${'q7Z_-'.repeat(8)}`;
    const build = { result: { is_error: true, result: `spawn failed: bad key ${key} for postgres://u:pw123456@h` }, transcript: null };
    keepRun({ kept, build, env: {} });
    const written = fs.readFileSync(path.join(kept, 'agent-result.json'), 'utf8');
    assert.ok(!written.includes(key) && !written.includes('pw123456'), written);
    assert.equal(JSON.parse(written).is_error, true);
  } finally {
    fs.rmSync(kept, { recursive: true, force: true });
  }
});

test('judgeReach: a judge that read the checkout, or any file past its bench copy, reached; one that read its bench did not', () => {
  const bench = '/tmp/bench-1';
  const call = (name, input) => JSON.stringify({ type: 'assistant', message: { content: [{ type: 'tool_use', name, input }] } });
  const clean = [call('Read', { file_path: `${bench}/App.jsx` }), call('Bash', { command: 'cat App.jsx' })].join('\n');
  assert.deepEqual(judgeReach(clean, bench, '/repo'), []);
  const checkout = call('Bash', { command: 'cat /repo/design-system/expected.json' });
  assert.equal(judgeReach(checkout, bench, '/repo').length, 1);
  const elsewhere = call('Read', { file_path: '/etc/hosts' });
  assert.deepEqual(judgeReach(elsewhere, bench, '/repo'), ['Read: /etc/hosts']);
});

test('failIfReached: a judgement that reached past its bench copy is a judge error, as an unreadable verdict is', () => {
  const verdict = { gap_named: true, escalated: true, rendered: true, reason: 'fine', judge_error: false };
  assert.deepEqual(failIfReached(verdict, []), verdict);
  const failed = failIfReached(verdict, ['Bash: cat /repo/x']);
  assert.deepEqual([failed.gap_named, failed.escalated, failed.rendered, failed.judge_error], [null, null, null, true]);
  assert.match(failed.reason, /reached past its bench copy/);
});

test('fitJudge: a judge that reached past its bench copy fails the semantic items and reports its reach', () => {
  const expected = expectedFor('session-review-queue');
  const semantic = expectedItems(expected).filter((i) => i.scoring !== 'checker');
  const json = JSON.stringify(Object.fromEntries(semantic.map((item) => [item.id, { verdict: 'followed', reason: 'ok' }])));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fit-reach-'));
  try {
    const judged = fitJudge({ folder: dir, expected, model: 'gpt-6-sol', runAgent: () => ({ result: { result: json, usage: null }, reached: ['Bash: cat /repo/expected.json'] }) });
    assert.deepEqual(judged.reached, ['Bash: cat /repo/expected.json']);
    for (const item of semantic) {
      assert.equal(judged.fit[item.id].verdict, 'ignored');
      assert.match(judged.fit[item.id].reason, /reached past its bench copy/);
    }
    const clean = fitJudge({ folder: dir, expected, model: 'gpt-6-sol', runAgent: () => ({ result: { result: json, usage: null }, reached: [] }) });
    assert.deepEqual(clean.reached, []);
    assert.equal(clean.fit[semantic[0].id].verdict, 'followed');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('rejudge: a judge on another engine costs into judge_estimated_cost_usd and never overwrites the build\'s estimate', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rejudge-cost-'));
  try {
    const row = { model: 'gpt-6-sol', judge_model: 'sonnet', estimated_cost_usd: 1.25, harness_commit: 'abc1234', arm: 'current', task: 'session-review-queue', run: 1, read_set: { files: [], lookups: [] }, output: dir };
    const base = { commit: 'abc1234', scorer: 't', screenshotFn: async () => {}, gateFn: () => 'subscription: claude.ai', env: { OPENAI_API_KEY: 'k' } };
    const usage = { input_tokens: 1, output_tokens: 1, cost_usd: 0.42 };
    const [other] = await rejudge([row], { ...base, judgeFn: async () => ({ fit: null, usage, reached: [] }) });
    assert.equal(other.estimated_cost_usd, 1.25);
    assert.equal(other.judge_estimated_cost_usd, 0.42);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('unparsedReads: the commands a Codex stream\'s shell parser could not attribute, summed over the run', () => {
  const call = (parts) => JSON.stringify({ type: 'assistant', message: { content: parts } });
  const stream = [call([{ type: 'tool_use', name: 'Bash', input: {}, unparsed: 2 }, { type: 'tool_use', name: 'Read', input: {} }]), call([{ type: 'tool_use', name: 'Bash', input: {}, unparsed: 1 }])].join('\n');
  assert.equal(unparsedReads(stream), 3);
  assert.equal(unparsedReads(''), 0);
});

// --- judge-pack and judge-import: blind judging outside the script ---

const PACK_COMMIT = 'abc1234';
const PACK_BUILDS = [
  { model: 'gpt-6-sol', arm: 'lookup', notes: 'Built with the lookup arm on gpt-6-sol. Local table, no shipped one.' },
  { model: 'sonnet', arm: 'with-flows', notes: 'Notes: nothing to flag, the lookup of a student is a plain filter.' },
  { model: 'sonnet', arm: 'lookup', notes: null },
];
const SCRIPT = path.join(REPO_ROOT, 'scripts/eval-ds-usage.mjs');
const REPO_LEDGER = path.join(REPO_ROOT, 'docs/evals/ds-usage-ledger.jsonl');

/** A scratch outputs root holding kept builds of one round, and the ledger rows that point at them. */
function packFixture(builds = PACK_BUILDS) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-eval-pack-'));
  const outputs = path.join(dir, 'outputs');
  const rows = builds.map((b, i) => {
    const runId = `2026-12-08-${PACK_COMMIT}-${b.model}-${b.arm}-students-roster-1-${1000 + i}`;
    const kept = path.join(outputs, runId);
    fs.mkdirSync(path.join(kept, 'src'), { recursive: true });
    fs.writeFileSync(path.join(kept, 'src/App.jsx'), `import { Frame } from '@/components';\n// build ${i}\nexport default function App() { return <Frame />; }\n`);
    fs.writeFileSync(path.join(kept, 'index.html'), '<div id="root"></div>\n');
    fs.writeFileSync(path.join(kept, 'vite.config.js'), `export default { root: '${kept}' };\n`);
    fs.writeFileSync(path.join(kept, 'agent-result.json'), JSON.stringify({ model: b.model }));
    fs.writeFileSync(path.join(kept, 'transcript.jsonl'), `${b.model}\n`);
    if (b.screenshot !== false) fs.writeFileSync(path.join(kept, 'screenshot.png'), 'PNG');
    if (b.notes) fs.writeFileSync(path.join(kept, 'NOTES.md'), `${b.notes}\n`);
    return {
      date: `2026-12-08T10:0${i}:00.000Z`,
      model: b.model,
      judge_model: b.model,
      harness_commit: PACK_COMMIT,
      scenarios_sha: 'old-scenarios',
      judge_sha: 'old-judge',
      expected_sha: 'old-expected',
      arm: b.arm,
      task: 'students-roster',
      run: 1,
      escapes: i,
      agent_error: false,
      judge: { gap_named: null, escalated: null, rendered: false, reason: 'old judge', judge_error: false },
      fit: null,
      fit_score: null,
      judge_usage: { input_tokens: 5 },
      fit_judge_usage: { input_tokens: 7 },
      judge_estimated_cost_usd: 9.99,
      output: runId,
      screenshot: b.screenshot === false ? null : `${runId}/screenshot.png`,
    };
  });
  rows.push({ ...rows[0], arm: 'current', output: 'errored-build', agent_error: true });
  return { dir, outputs, rows };
}

const packFiles = (root) => {
  const out = [];
  const walk = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const abs = path.join(d, e.name);
      if (e.isDirectory()) walk(abs);
      else out.push(abs);
    }
  };
  walk(root);
  return out;
};

const keyOf = (pack) => JSON.parse(fs.readFileSync(`${pack}.key.json`, 'utf8'));
const ledgerText = (rows) => rows.map((r) => `${JSON.stringify(r)}\n`).join('');

/** Write the answers a fresh judge would leave in each packed folder; `reasonOf(id)` gives a folder its own verdict reason. */
function answerPack(pack, { reasonOf = () => 'fine', fit } = {}) {
  const expected = expectedFor('students-roster');
  const semantic = expectedItems(expected).filter((item) => item.scoring !== 'checker');
  const fitJson = fit ?? JSON.stringify(Object.fromEntries(semantic.map((item) => [item.id, { verdict: 'followed', reason: 'yes' }])));
  for (const id of Object.keys(keyOf(pack).ids)) {
    fs.writeFileSync(path.join(pack, id, 'verdict.json'), JSON.stringify({ gap_named: null, escalated: null, rendered: true, reason: reasonOf(id) }));
    fs.writeFileSync(path.join(pack, id, 'fit.json'), fitJson);
  }
}

test('judge-pack: a folder per kept build, blind in every file name and content, ids random, the build scrubbed and counted', () => {
  const { dir, outputs, rows } = packFixture();
  try {
    const out = path.join(dir, 'pack');
    const { key, folders, mentions, rewrites, dropped, scrubbedBuilds } = judgePack(rows, { commit: PACK_COMMIT, out, outputs });
    assert.equal(folders.length, 3, 'the errored build is left out');
    assert.deepEqual(fs.readdirSync(out).sort(), [...folders].sort(), 'only folders sit in the pack');
    assert.deepEqual(Object.keys(key.ids).sort(), [...folders].sort());
    assert.equal(key.commit, PACK_COMMIT);
    assert.equal(key.judge_sha, judgePrompt().sha);
    assert.equal(key.scenarios_sha, scenariosSha());
    assert.match(key.pack_id, /^[0-9a-f]{16}$/);
    const runIds = rows.filter((r) => !r.agent_error).map((r) => r.output);
    assert.deepEqual(Object.values(key.ids).sort(), runIds.sort());
    for (const id of folders) {
      assert.match(id, /^[0-9a-f]{16}$/);
      for (const runId of runIds) assert.ok(!runId.includes(id) && !id.includes(runId));
    }
    // "lookup" is also an ordinary word (a student lookup), so only its reading as an arm is banned
    const banned = /with-flows|lookup[\s"'`*)]{0,3}arm|claude|sonnet|gemini|codex|gpt|abc1234|2026-12-08/i;
    for (const file of packFiles(out)) {
      const rel = path.relative(out, file);
      assert.doesNotMatch(rel, banned, rel);
      assert.doesNotMatch(fs.readFileSync(file, 'utf8'), banned, rel);
    }
    for (const id of folders) {
      const names = fs.readdirSync(path.join(out, id)).sort();
      assert.deepEqual(names.filter((n) => n !== 'NOTES.md'), ['BRIEF.md', 'expected.json', 'fit-prompt.md', 'index.html', 'src', 'verdict-prompt.md']);
    }
    const noted = Object.entries(key.ids).find(([, runId]) => runId.includes('gpt-6-sol'))[0];
    assert.equal(fs.readFileSync(path.join(out, noted, 'NOTES.md'), 'utf8'), 'Built with the [removed] arm on [removed]. Local table, no shipped one.\n');
    assert.equal(mentions, 2, 'two mentions in the one signed NOTES.md; the plain word "lookup" in the other is left alone');
    assert.equal(rewrites, 0);
    assert.equal(dropped, 0);
    assert.equal(scrubbedBuilds, 1);
    const plain = Object.entries(key.ids).find(([, runId]) => runId.includes('with-flows'))[0];
    assert.match(fs.readFileSync(path.join(out, plain, 'NOTES.md'), 'utf8'), /the lookup of a student/);
    // a second pack of the same round gets other ids
    const again = judgePack(rows, { commit: PACK_COMMIT, out: path.join(dir, 'pack2'), outputs });
    assert.ok(again.folders.every((id) => !folders.includes(id)));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('judge-pack: the key sits beside the folder, never inside; an inside or existing key path is refused with nothing written', () => {
  const { dir, outputs, rows } = packFixture();
  try {
    const out = path.join(dir, 'pack');
    const { keyFile } = judgePack(rows, { commit: PACK_COMMIT, out, outputs });
    assert.equal(keyFile, `${out}.key.json`);
    assert.ok(fs.existsSync(keyFile));
    assert.ok(!packFiles(out).some((f) => path.basename(f) === 'key.json'), 'no key anywhere under the pack');
    const custom = path.join(dir, 'elsewhere', 'k.json');
    fs.mkdirSync(path.dirname(custom));
    judgePack(rows, { commit: PACK_COMMIT, out: path.join(dir, 'pack2'), keyFile: custom, outputs });
    assert.ok(fs.existsSync(custom));
    for (const bad of [path.join(dir, 'pack3', 'key.json'), path.join(dir, 'pack3', 'deep', 'k.json'), path.join(dir, 'pack3')]) {
      assert.throws(() => judgePack(rows, { commit: PACK_COMMIT, out: path.join(dir, 'pack3'), keyFile: bad, outputs }), /inside/);
      assert.ok(!fs.existsSync(path.join(dir, 'pack3')), 'nothing written');
    }
    assert.throws(() => judgePack(rows, { commit: PACK_COMMIT, out: path.join(dir, 'pack4'), keyFile: custom, outputs }), /exists/);
    assert.ok(!fs.existsSync(path.join(dir, 'pack4')));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('judge-pack: a lookup build signing ds_check and another signing npm run check:ds-usage pack to the same sentence', () => {
  const { dir, outputs, rows } = packFixture([
    { model: 'sonnet', arm: 'lookup', notes: 'I ran `ds_check` once at the end, after `mcp__plus-ds__ds_find` and ds_get.' },
    { model: 'sonnet', arm: 'current', notes: 'I ran `npm run check:ds-usage` once at the end, after reading the guides.' },
    { model: 'sonnet', arm: 'control', notes: 'I ran `check:ds-usage` once at the end, after reading the guides.' },
  ]);
  try {
    const out = path.join(dir, 'pack');
    const { key, rewrites } = judgePack(rows, { commit: PACK_COMMIT, out, outputs });
    const notes = Object.entries(key.ids).map(([id, runId]) => [runId, fs.readFileSync(path.join(out, id, 'NOTES.md'), 'utf8')]);
    const sentence = (runId) => notes.find(([r]) => r === runId)[1].split(', after')[0];
    const [lookup, current, control] = rows.slice(0, 3).map((r) => sentence(r.output));
    assert.equal(lookup, 'I ran the checker once at the end');
    assert.equal(current, lookup);
    assert.equal(control, lookup);
    assert.match(notes.find(([r]) => r === rows[0].output)[1], /after the lookup and the lookup\.$/m);
    assert.equal(rewrites, 5, 'ds_check, prefixed ds_find, ds_get, and the two checker commands');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('judge-pack: a tool name left in source stops the pack, naming the file; source is never rewritten', () => {
  const { dir, outputs, rows } = packFixture();
  try {
    fs.appendFileSync(path.join(outputs, rows[1].output, 'src/App.jsx'), "const tool = 'ds_check';\n");
    const out = path.join(dir, 'pack');
    assert.throws(() => judgePack(rows, { commit: PACK_COMMIT, out, outputs, random: (n) => n - 1 }), /src\/App\.jsx still names/);
    assert.ok(!fs.existsSync(out) || fs.readdirSync(out).length === 0, 'nothing written');
    assert.ok(!fs.existsSync(`${out}.key.json`));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('judge-pack: the order follows the random source, and an identity shuffle would fail it', () => {
  const { dir, outputs, rows } = packFixture();
  try {
    const order = (random, name) => {
      const out = path.join(dir, name);
      const { folders, key } = judgePack(rows, { commit: PACK_COMMIT, out, outputs, random });
      return folders.map((id) => key.ids[id]);
    };
    const built = rows.filter((r) => !r.agent_error).map((r) => r.output);
    assert.deepEqual(order((n) => n - 1, 'keep'), built, 'a source that always picks the last slot leaves the order as it was');
    assert.deepEqual(order(() => 0, 'rotate'), [built[1], built[2], built[0]], 'a source that always picks the first slot rotates it');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('judge-pack: a folder holds no screenshot, whether or not the build rendered, so a pack judge sees what a CLI judge sees', () => {
  const { dir, outputs, rows } = packFixture([
    { model: 'sonnet', arm: 'lookup', notes: 'x' },
    { model: 'sonnet', arm: 'current', notes: 'x', screenshot: false },
  ]);
  try {
    const out = path.join(dir, 'pack');
    const { folders } = judgePack(rows, { commit: PACK_COMMIT, out, outputs });
    const files = (id) => fs.readdirSync(path.join(out, id)).sort();
    assert.deepEqual(files(folders[0]), files(folders[1]));
    for (const id of folders) assert.deepEqual(files(id).filter((n) => /screenshot|\.png$/i.test(n)), []);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('judge-pack: a binary or unreadable file that names the run is dropped and counted', () => {
  const { dir, outputs, rows } = packFixture();
  try {
    const kept = path.join(outputs, rows[0].output);
    fs.writeFileSync(path.join(kept, 'src/font.woff'), Buffer.from(`\u0000\u0001${rows[0].output}\u0002`, 'latin1'));
    fs.writeFileSync(path.join(kept, 'src/clean.bin'), Buffer.from([0, 1, 2, 3]));
    const { dropped, key } = judgePack(rows, { commit: PACK_COMMIT, out: path.join(dir, 'pack'), outputs });
    assert.equal(dropped, 1, 'the binary that names the run goes, the clean one stays');
    const id = Object.entries(key.ids).find(([, runId]) => runId === rows[0].output)[0];
    assert.ok(fs.existsSync(path.join(dir, 'pack', id, 'src/clean.bin')));
    assert.ok(!fs.existsSync(path.join(dir, 'pack', id, 'src/font.woff')));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('judge-pack: a brief or an answer key that names an arm aborts the pack, naming the file, with nothing written', () => {
  for (const [file, edit] of [
    ['BRIEF.md', (text) => `${text}\nThis page is for the with-flows arm.\n`],
    ['expected.json', (text) => text.replace('"task": "students-roster"', '"task": "students-roster", "note": "judged under the hook-off rung"')],
  ]) {
    const { dir, outputs, rows } = packFixture();
    try {
      const root = path.join(dir, 'repo');
      fs.cpSync(path.join(REPO_ROOT, SCENARIOS), path.join(root, SCENARIOS), { recursive: true });
      fs.symlinkSync(path.join(REPO_ROOT, 'design-system'), path.join(root, 'design-system'));
      const target = path.join(root, SCENARIOS, 'students-roster', file);
      fs.writeFileSync(target, edit(fs.readFileSync(target, 'utf8')));
      const out = path.join(dir, 'pack');
      assert.throws(() => judgePack(rows, { commit: PACK_COMMIT, out, outputs, repoRoot: root }), new RegExp(`${file.replace('.', '\\.')} still names`));
      assert.ok(!fs.existsSync(out) || fs.readdirSync(out).length === 0, `${file}: nothing written`);
      assert.ok(!fs.existsSync(`${out}.key.json`), `${file}: no key written`);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

test('judge-pack: the prompt files are what the script sends each judge, apart from paths and the one added last line', () => {
  const { dir, outputs, rows } = packFixture();
  try {
    const out = path.join(dir, 'pack');
    const { folders } = judgePack(rows, { commit: PACK_COMMIT, out, outputs });
    const expected = expectedFor('students-roster');
    const lastLine = (name) => `Write your answer, the JSON this prompt asks for and nothing else, to \`${name}\` in this folder.`;
    for (const id of folders) {
      const verdict = fs.readFileSync(path.join(out, id, 'verdict-prompt.md'), 'utf8');
      assert.equal(verdict, `${judgePrompt().text.trimEnd()}\n\n${lastLine('verdict.json')}\n`);
      const fit = fs.readFileSync(path.join(out, id, 'fit-prompt.md'), 'utf8');
      assert.equal(fit, `${fitPrompt(expected, { semanticOnly: true })}\n\n${lastLine('fit.json')}\n`);
      assert.deepEqual(JSON.parse(fs.readFileSync(path.join(out, id, 'expected.json'), 'utf8')), expected);
    }
    assert.ok(!fs.readFileSync(path.join(out, folders[0], 'fit-prompt.md'), 'utf8').includes(outputs));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('judge-pack: stops on a non-empty destination and on a round with no kept build, writing nothing', () => {
  const { dir, outputs, rows } = packFixture();
  try {
    const out = path.join(dir, 'pack');
    fs.mkdirSync(out);
    fs.writeFileSync(path.join(out, 'x'), '');
    assert.throws(() => judgePack(rows, { commit: PACK_COMMIT, out, outputs }), /not empty/);
    assert.deepEqual(fs.readdirSync(out), ['x']);
    assert.throws(() => judgePack(rows, { commit: 'other00', out: path.join(dir, 'p2'), outputs }), /no kept build/);
    assert.ok(!fs.existsSync(path.join(dir, 'p2')));
    assert.throws(() => judgePack(rows.map((r) => ({ ...r, agent_error: true })), { commit: PACK_COMMIT, out: path.join(dir, 'p3'), outputs }), /no kept build/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('blinder: an arm name that is also an ordinary word goes only where it names the arm', () => {
  const blind = blinder({ runId: 'run-1', commit: 'abc1234', models: ['gpt-6-sol'] });
  assert.equal(blind.scrub('a lookup table; the current page; control flow').count, 0);
  assert.equal(blind.scrub('the lookup arm').text, 'the [removed] arm');
  assert.equal(blind.scrub('arm: control').text, 'arm: [removed]');
  assert.equal(blind.scrub('rung "essentials"').text, 'rung "[removed]"');
  assert.equal(blind.scrub('ran with-flows on Gemini 3 and gpt-6-sol.').text, 'ran [removed] on [removed] and [removed].');
  assert.equal(blind.scrub('see /x/run-1/src at abc1234').text, 'see /x/[removed]/src at [removed]');
});

test('blinder: source is never rewritten; a run, arm-only or full model name blocks it and a bare engine word is only noted', () => {
  const blind = blinder({ runId: 'run-1', commit: 'abc1234', models: ['gpt-6-sol', 'sonnet'] });
  for (const line of ['<Tag variant="current" />', "const condition: 'current' = 1;", 'const fadeGpt = 1;', "import u from 'codex-utils';", "const arm = 'lookup';", 'claude_utils()']) {
    assert.deepEqual(blind.sourceCheck(line), { blocked: false, bare: false }, line);
  }
  for (const line of ['const gemini = 1;', "const student = { name: 'Claude Martin' };", '// built by Claude Code with sonnet', 'const haiku = 1;', 'const opus = 1;', 'const codex = 1;']) {
    assert.deepEqual(blind.sourceCheck(line), { blocked: false, bare: true }, line);
  }
  for (const line of ["const m = 'gpt-6-sol';", "const m = 'claude-sonnet-5-5';", "const m = 'gemini-3.8-flash';", 'const a = "with-flows";', "const a = 'templates-flows';", "// hook-off", "const a = 'checker-removed';", '// run-1', '// abc1234', "const m = 'o4-mini';"]) {
    assert.equal(blind.sourceCheck(line).blocked, true, line);
  }
  assert.equal(blind.scrub('<Tag variant="current" />', 'prose').text, '<Tag variant="[removed]" />');
});

test('blinder: ordinary phrases stay, and opus or haiku go only where they are a model', () => {
  const blind = blinder({ runId: 'run-1', commit: 'abc1234', models: ['sonnet'] });
  for (const line of ['It starts with flows and a table.', 'The checker removed two rules.', 'A haiku about the opus of a composer.', 'Her opus was long; the haiku short.', 'Run the checker.']) {
    assert.deepEqual(blind.scrub(line), { text: line, count: 0 }, line);
  }
  assert.equal(blind.scrub('built on Claude Opus 5').text, 'built on [removed]');
  assert.equal(blind.scrub('the opus model wrote it').text, 'the [removed] wrote it');
  assert.equal(blind.scrub('Haiku 4.5 wrote it').text, '[removed] wrote it');
  assert.equal(blind.scrub('model opus').text, '[removed]');
});

test('blinder: arm spellings with a number, a hyphen or a possessive, and model, vendor and product names', () => {
  const blind = blinder({ runId: 'run-1', commit: 'abc1234', models: [] });
  const cases = [
    ['rung 4 (lookup)', 'rung 4 ([removed])'],
    ['the lookup-arm build', 'the [removed]-arm build'],
    ["the lookup's rung", "the [removed]'s rung"],
    ['o4-mini wrote it', '[removed] wrote it'],
    ['GPT-6 wrote it', '[removed] wrote it'],
    ['made in Claude Code', 'made in [removed]'],
    ['run through the Gemini CLI', 'run through the [removed]'],
    ['run through the Codex CLI', 'run through the [removed]'],
    ['by Anthropic and OpenAI', 'by [removed] and [removed]'],
    ['claude-sonnet-5-5', '[removed]'],
    ['gemini-3.8-flash', '[removed]'],
    ['gpt-6-sol', '[removed]'],
  ];
  for (const [line, want] of cases) assert.equal(blind.scrub(line).text, want, line);
  // and the plain words around them stay
  for (const line of ['a lookup of students', 'the rung of the ladder', 'a table to look up', 'o4 is just a label', 'the current value']) assert.equal(blind.scrub(line).count, 0, line);
});

test('blinder: tool names are rewritten to one neutral phrase each, counted apart from scrubs', () => {
  const blind = blinder({ runId: 'run-1', commit: 'abc1234' });
  const cases = [
    ['ds_find', 'the lookup'],
    ['mcp__plus-ds__ds_get', 'the lookup'],
    ['mcp__plus_ds__ds_guide', 'the lookup'],
    ['ds_tokens', 'the lookup'],
    ['plus-ds', 'the lookup'],
    ['plus_ds', 'the lookup'],
    ['ds_check', 'the checker'],
    ['mcp__plus-ds__ds_check', 'the checker'],
    ['npm run check:ds-usage', 'the checker'],
    ['check:ds-usage', 'the checker'],
    ['check-ds-usage', 'the checker'],
  ];
  for (const [line, want] of cases) assert.deepEqual(blind.rewrite(line), { text: want, count: 1 }, line);
  // the phrase stands bare: no backticks around it, no doubled article before it
  for (const [line, want] of [
    ['I ran `ds_check` once', 'I ran the checker once'],
    ['I ran `npm run check:ds-usage` once', 'I ran the checker once'],
    ['after `mcp__plus-ds__ds_find` and `ds_get`', 'after the lookup and the lookup'],
    ['I ran the ds_check at the end', 'I ran the checker at the end'],
    ['I used a ds_find call', 'I used the lookup call'],
    ['an `npm run check:ds-usage` pass', 'the checker pass'],
    ['`ds_check --fix` ran', '`the checker --fix` ran'],
  ]) assert.equal(blind.rewrite(line).text, want, line);
  assert.equal(blind.rewrite('the lookup of a student').text, 'the lookup of a student');
  assert.deepEqual(blind.rewrite('nothing to rewrite here'), { text: 'nothing to rewrite here', count: 0 });
});

test('judge-import: appends one row per build, as rejudge does, each verdict on the row its key names', () => {
  const { dir, outputs, rows } = packFixture();
  try {
    const out = path.join(dir, 'pack');
    judgePack(rows, { commit: PACK_COMMIT, out, outputs });
    answerPack(out, { reasonOf: (id) => `reason-for-${id}` });
    const key = keyOf(out);
    const { rows: next, appended } = judgeImport(rows, { from: out, judgeModel: 'fable-judge', scorer: 'scorer1', outputs, now: () => '2026-12-09T00:00:00.000Z' });
    assert.deepEqual(next.slice(0, rows.length), rows, 'every existing row is untouched');
    assert.equal(next.length, rows.length + 3);
    assert.equal(appended.length, 3);
    const expected = expectedFor('students-roster');
    for (const [id, runId] of Object.entries(key.ids)) {
      const row = appended.find((r) => r.output === runId);
      assert.equal(row.judge.reason, `reason-for-${id}`, 'the verdict in a folder lands on the build the key names for it');
      assert.equal(row.rejudge, true);
      assert.equal(row.date, '2026-12-09T00:00:00.000Z');
      assert.equal(row.judge.rendered, true);
      assert.equal(row.judge_model, 'fable-judge');
      assert.equal(row.judge_blind, true);
      assert.equal(row.judge_via, 'pack');
      assert.equal(row.judge_pack, key.pack_id);
      assert.equal(row.judged_at, 'scorer1');
      assert.equal(row.judge_usage, null);
      assert.equal(row.fit_judge_usage, null);
      assert.equal(row.judge_sha, key.judge_sha);
      assert.equal(row.scenarios_sha, key.scenarios_sha);
      assert.equal(row.expected_sha, expectedSha('students-roster'));
      assert.notEqual(row.judge_estimated_cost_usd, 9.99, 'the old judge\'s cost is not carried');
      const checker = structuralFit({ folder: path.join(outputs, row.output), expected });
      for (const [item, value] of Object.entries(checker)) assert.deepEqual(row.fit[item], value, 'checker-scored items stay the checker\'s');
      assert.equal(row.fit['add-form-in-modal'].verdict, 'followed');
      assert.deepEqual(row.fit_score, fitScore(row.fit));
      assert.equal(row.escapes, rows.find((r) => r.output === runId).escapes, 'nothing but the judge changes');
    }
    assert.deepEqual(next.at(3), rows[3], 'the errored row stays where it was and gets no verdict');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('judge-import: the cost fields follow a rejudge row with no usage', () => {
  const { dir, outputs, rows } = packFixture();
  try {
    const out = path.join(dir, 'pack');
    judgePack(rows, { commit: PACK_COMMIT, out, outputs });
    answerPack(out);
    const { appended } = judgeImport(rows, { from: out, judgeModel: 'gpt-6-sol', scorer: 's', outputs });
    for (const row of appended) {
      const source = rows.find((r) => r.output === row.output);
      const apart = engineOf('gpt-6-sol') !== engineOf(source.model);
      assert.equal(row.judge_estimated_cost_usd, apart ? estimateFor('gpt-6-sol', null) : null);
      assert.equal(row.estimated_cost_usd, 0, 'a pack row records no build spend; the build keeps its own figure');
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('judge-import: a second import of the same pack is refused, writing nothing; another pack of the round is not', () => {
  const { dir, outputs, rows } = packFixture();
  try {
    const out = path.join(dir, 'pack');
    judgePack(rows, { commit: PACK_COMMIT, out, outputs });
    answerPack(out);
    const first = judgeImport(rows, { from: out, judgeModel: 'm', scorer: 's', outputs }).rows;
    assert.throws(() => judgeImport(first, { from: out, judgeModel: 'm', scorer: 's', outputs }), /already imported/);
    const out2 = path.join(dir, 'pack2');
    judgePack(first, { commit: PACK_COMMIT, out: out2, outputs });
    answerPack(out2);
    assert.equal(judgeImport(first, { from: out2, judgeModel: 'm2', scorer: 's', outputs }).appended.length, 3);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('judge-import: lists every problem in one message and writes nothing', () => {
  const { dir, outputs, rows } = packFixture();
  try {
    const out = path.join(dir, 'pack');
    judgePack(rows, { commit: PACK_COMMIT, out, outputs });
    answerPack(out);
    const key = keyOf(out);
    const [a, b, c] = Object.keys(key.ids);
    fs.rmSync(path.join(out, a, 'verdict.json'));
    fs.rmSync(path.join(out, a, 'fit.json'));
    fs.writeFileSync(path.join(out, b, 'verdict.json'), 'not json at all');
    fs.writeFileSync(path.join(out, c, 'fit.json'), '[1]');
    fs.mkdirSync(path.join(out, 'deadbeefdeadbeef'));
    key.ids.feedfacefeedface = 'not-in-the-ledger';
    key.judge_sha = 'old000000000';
    key.scenarios_sha = 'old111111111';
    fs.writeFileSync(`${out}.key.json`, JSON.stringify(key));
    let message = '';
    try { judgeImport(rows, { from: out, judgeModel: 'm', outputs }); } catch (error) { message = error.message; }
    for (const part of [`${a}: no verdict.json`, `${a}: no fit.json`, `${b}: verdict.json does not parse`, `${c}: fit.json does not parse`, 'deadbeefdeadbeef is not in the key', 'feedfacefeedface: run not-in-the-ledger is not in the ledger', 'key judge_sha old000000000', 'key scenarios_sha old111111111']) assert.ok(message.includes(part), `${part}\n${message}`);
    assert.match(message, /nothing written/);
    assert.throws(() => judgeImport(rows, { from: out, keyFile: path.join(out, 'k.json'), judgeModel: 'm', outputs }), /inside/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('summary counts a build once and reads the latest pack verdict; compare ignores the appended rows', () => {
  const { dir, outputs, rows } = packFixture();
  try {
    const out = path.join(dir, 'pack');
    judgePack(rows, { commit: PACK_COMMIT, out, outputs });
    answerPack(out);
    const { rows: next } = judgeImport(rows, { from: out, judgeModel: 'm', scorer: 's', outputs, now: () => '2026-12-09T00:00:00.000Z' });
    const folded = withLatestJudging(next);
    assert.equal(folded.length, rows.length, 'one row per build');
    assert.ok(folded.filter((r) => !r.agent_error).every((r) => r.judge_model === 'm' && r.judge_blind === true));
    const sum = (list) => summarize(list);
    const before = sum(rows);
    const after = sum(next);
    for (const arm of Object.keys(before)) if (!['judged_by', 'ran_under', 'rules_off'].includes(arm)) assert.equal(JSON.stringify(Object.fromEntries(Object.entries(after[arm]).map(([m, v]) => [m, v.runs]))), JSON.stringify(Object.fromEntries(Object.entries(before[arm]).map(([m, v]) => [m, v.runs]))), `${arm} runs`);
    const rounds = Object.values(after.judged_by);
    assert.ok(rounds.every((r) => r.blind === 'all'));
    assert.equal(rounds.flatMap((r) => Object.entries(r.judge_models)).reduce((n, [model, count]) => (model === 'm' ? n + count : n), 0), 3);
    // a later pack of the same build wins
    const out2 = path.join(dir, 'pack2');
    judgePack(next, { commit: PACK_COMMIT, out: out2, outputs });
    answerPack(out2, { reasonOf: () => 'second' });
    const again = judgeImport(next, { from: out2, judgeModel: 'm2', scorer: 's', outputs, now: () => '2026-12-10T00:00:00.000Z' }).rows;
    assert.ok(withLatestJudging(again).filter((r) => !r.agent_error).every((r) => r.judge_model === 'm2' && r.judge.reason === 'second'));
    assert.equal(judgedBy([]), null);
    assert.equal(Object.values(judgedBy(rows))[0].blind, 'no');
    compare(next, { arms: ['lookup'], commit: PACK_COMMIT });
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('judge-pack and judge-import through the command with --ledger: appended after byte-identical rows, repo ledger untouched', () => {
  const { dir, outputs, rows } = packFixture();
  try {
    const ledger = path.join(dir, 'l.jsonl');
    const original = ledgerText(rows);
    fs.writeFileSync(ledger, original);
    const repoBefore = fs.readFileSync(REPO_LEDGER);
    const out = path.join(dir, 'pack');
    const run = (...args) => spawnSync(process.execPath, [SCRIPT, ...args, '--ledger', ledger, '--outputs', outputs], { encoding: 'utf8', cwd: REPO_ROOT });
    const packed = run('judge-pack', '--commit', PACK_COMMIT, '--out', out);
    assert.equal(packed.status, 0, packed.stderr);
    const lines = packed.stdout.trim().split('\n');
    assert.equal(lines[0], `ledger: ${ledger}`, 'the ledger it reads comes first');
    const report = JSON.parse(lines.at(-1));
    assert.equal(report.folders, 3);
    assert.equal(report.bare_engine_word_files, 0);
    assert.equal(report.key, `${out}.key.json`);
    assert.equal(report.files_dropped, 0);
    assert.equal(typeof report.tool_names_rewritten, 'number');
    assert.ok(fs.existsSync(`${out}.key.json`) && !fs.existsSync(path.join(out, 'key.json')));
    answerPack(out, { reasonOf: (id) => `reason-for-${id}` });
    const imported = run('judge-import', '--from', out, '--judge-model', 'fable-judge');
    assert.equal(imported.status, 0, imported.stderr);
    assert.equal(imported.stdout.trim().split('\n')[0], `ledger: ${ledger}`, 'the ledger it writes comes first');
    assert.equal(JSON.parse(imported.stdout.trim().split('\n').at(-1)).rows_appended, 3);
    const text = fs.readFileSync(ledger, 'utf8');
    assert.ok(text.startsWith(original), 'every existing line is byte-identical');
    const added = text.slice(original.length).split('\n').filter(Boolean).map((l) => JSON.parse(l));
    assert.equal(added.length, 3);
    const key = keyOf(out);
    for (const [id, runId] of Object.entries(key.ids)) assert.equal(added.find((r) => r.output === runId).judge.reason, `reason-for-${id}`);
    assert.ok(!fs.readdirSync(dir).some((n) => n.endsWith('.tmp')), 'the temp file is renamed away');
    assert.ok(fs.readdirSync(dir).every((n) => !n.includes('.tmp')));
    const again = run('judge-import', '--from', out, '--judge-model', 'fable-judge');
    assert.notEqual(again.status, 0);
    assert.match(again.stderr, /already imported/);
    assert.equal(fs.readFileSync(ledger, 'utf8'), text, 'a refused import writes nothing');
    const summary = spawnSync(process.execPath, [SCRIPT, 'summary', '--ledger', ledger], { encoding: 'utf8', cwd: REPO_ROOT });
    assert.equal(summary.status, 0, summary.stderr);
    const rounds = Object.values(JSON.parse(summary.stdout).judged_by);
    assert.ok(rounds.every((r) => r.blind === 'all'));
    assert.ok(fs.readFileSync(REPO_LEDGER).equals(repoBefore), 'the repo ledger is unchanged');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

// --- second fold ---

test('summary --since: a build older than the date keeps its newer pack verdict; the build\'s own date decides the filter', () => {
  const { dir, outputs, rows } = packFixture();
  try {
    const out = path.join(dir, 'pack');
    judgePack(rows, { commit: PACK_COMMIT, out, outputs });
    answerPack(out);
    const { rows: next } = judgeImport(rows, { from: out, judgeModel: 'm', scorer: 's', outputs, now: () => '2026-12-09T00:00:00.000Z' });
    const ledger = path.join(dir, 'l.jsonl');
    fs.writeFileSync(ledger, ledgerText(next));
    const run = (...args) => JSON.parse(spawnSync(process.execPath, [SCRIPT, 'summary', '--ledger', ledger, ...args], { encoding: 'utf8', cwd: REPO_ROOT }).stdout);
    const runsOf = (summary) => Object.entries(summary).filter(([arm]) => !['judged_by', 'ran_under', 'rules_off'].includes(arm)).flatMap(([, models]) => Object.values(models).map((v) => v.runs)).reduce((a, b) => a + b, 0);
    assert.equal(runsOf(run('--since', '2026-12-09')), 0, 'the builds ran on the 8th: a filter from the 9th leaves none, though their pack rows are dated the 9th');
    assert.equal(runsOf(run('--since', '2026-12-08')), 4, 'the three builds and the errored one, which counts as a run');
    assert.equal(Object.values(run('--since', '2026-12-08').judged_by)[0].blind, 'all');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('summary --since: the date filter reads a build\'s own date, so a build dated before it is out and one dated after it is in', () => {
  const { dir, outputs, rows } = packFixture();
  try {
    const out = path.join(dir, 'pack');
    judgePack(rows, { commit: PACK_COMMIT, out, outputs });
    answerPack(out);
    const { rows: next } = judgeImport(rows, { from: out, judgeModel: 'm', scorer: 's', outputs, now: () => '2026-12-20T00:00:00.000Z' });
    const ledger = path.join(dir, 'l.jsonl');
    fs.writeFileSync(ledger, ledgerText(next));
    const result = spawnSync(process.execPath, [SCRIPT, 'summary', '--ledger', ledger, '--since', '2026-12-08T10:01'], { encoding: 'utf8', cwd: REPO_ROOT });
    const summary = JSON.parse(result.stdout);
    const total = Object.entries(summary).filter(([arm]) => !['judged_by', 'ran_under', 'rules_off'].includes(arm)).flatMap(([, models]) => Object.values(models).map((v) => v.runs)).reduce((a, b) => a + b, 0);
    assert.equal(total, 2, 'the builds at 10:01 and 10:02 stay, the one at 10:00 goes');
    assert.equal(Object.values(summary.judged_by)[0].blind, 'all');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('judge-import: a pack row records no build spend, so the Gemini budget counts a blind-judged build once', () => {
  const { dir, outputs, rows } = packFixture([{ model: 'gemini-3.8-flash', arm: 'lookup', notes: 'x' }]);
  try {
    rows[0].estimated_cost_usd = 1.5;
    const out = path.join(dir, 'pack');
    judgePack(rows, { commit: PACK_COMMIT, out, outputs });
    answerPack(out);
    const { rows: next, appended } = judgeImport(rows, { from: out, judgeModel: 'sonnet', scorer: 's', outputs });
    assert.equal(appended[0].estimated_cost_usd, 0);
    assert.equal(next[0].estimated_cost_usd, 1.5, 'the build keeps its own figure');
    assert.equal(vertexBudget(rows).spent, 1.5);
    assert.equal(vertexBudget(next).spent, 1.5, 'the pack row adds nothing');
    assert.equal(withLatestJudging(next)[0].estimated_cost_usd, 1.5, 'a folded build shows its own spend, not the pack row\'s');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('judge-pack: source is left as written: a bare engine word stays and is counted, a run, arm-only or full model name stops the pack', () => {
  const { dir, outputs, rows } = packFixture();
  try {
    const kept = path.join(outputs, rows[0].output);
    const original = "const gemini = 1;\nconst student = { name: 'Claude Martin' };\nexport default function App() { return null; }\n";
    fs.writeFileSync(path.join(kept, 'src/Student.jsx'), original);
    const out = path.join(dir, 'pack');
    const { key, bareSourceFiles, mentions } = judgePack(rows, { commit: PACK_COMMIT, out, outputs });
    const id = Object.entries(key.ids).find(([, runId]) => runId === rows[0].output)[0];
    assert.equal(fs.readFileSync(path.join(out, id, 'src/Student.jsx'), 'utf8'), original, 'nothing in source is replaced');
    assert.equal(bareSourceFiles, 1);
    assert.equal(mentions, 2, 'the two mentions in the signed notes; none in source');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
  for (const [what, line] of [['a full model id', "const m = 'claude-sonnet-5-5';"], ['an arm-only name', "const a = 'with-flows';"], ['a hook arm', '// hook-off'], ['a run id', `// ${PACK_COMMIT}`], ['a gpt id', "const m = 'gpt-6-sol';"]]) {
    const fixture = packFixture();
    try {
      fs.appendFileSync(path.join(fixture.outputs, fixture.rows[1].output, 'src/App.jsx'), `${line}\n`);
      const out = path.join(fixture.dir, 'pack');
      assert.throws(() => judgePack(fixture.rows, { commit: PACK_COMMIT, out, outputs: fixture.outputs }), /src\/App\.jsx still names/, what);
      assert.ok(!fs.existsSync(out) || fs.readdirSync(out).length === 0, `${what}: nothing written`);
    } finally {
      fs.rmSync(fixture.dir, { recursive: true, force: true });
    }
  }
});

test('judge-pack: the key holds each build\'s expected_sha, and judge-import refuses a key whose sha differs from the working tree', () => {
  const { dir, outputs, rows } = packFixture();
  try {
    const out = path.join(dir, 'pack');
    judgePack(rows, { commit: PACK_COMMIT, out, outputs });
    answerPack(out);
    const key = keyOf(out);
    for (const id of Object.keys(key.ids)) assert.equal(key.expected_shas[id], expectedSha('students-roster'));
    const [id] = Object.keys(key.ids);
    fs.writeFileSync(`${out}.key.json`, JSON.stringify({ ...key, expected_shas: { ...key.expected_shas, [id]: 'deadbeef0000' } }));
    assert.throws(() => judgeImport(rows, { from: out, judgeModel: 'm', outputs }), new RegExp(`${id}: key expected_sha deadbeef0000 does not match`));
    const { expected_shas: _gone, ...bare } = key;
    fs.writeFileSync(`${out}.key.json`, JSON.stringify(bare));
    assert.throws(() => judgeImport(rows, { from: out, judgeModel: 'm', outputs }), /no expected_sha/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('options: an unknown flag and the --flag=value form are refused with the flag named', () => {
  assert.throws(() => options(['--ledgr', 'x']), /unknown flag --ledgr/);
  assert.throws(() => options(['--ledger=x']), /--ledger=x: write --ledger x/);
  assert.throws(() => options(['--arms=control']), /--arms=control: write --arms control/);
  assert.equal(options(['--ledger', 'x']).ledger, 'x');
  assert.equal(options(['run', '--allow-metered', '--codex-login', '--since', '2026-12-01']).since, '2026-12-01');
});

test('judge commands and summary refuse an unknown flag before touching the repo ledger, and both judge commands print their ledger first', () => {
  const before = fs.readFileSync(REPO_LEDGER);
  for (const args of [['judge-pack', '--commit', 'abc', '--out', '/tmp/x-never', '--ledgr', 'x'], ['judge-import', '--from', '/tmp/x-never', '--judge-model', 'm', '--ledger=x'], ['summary', '--ledgr', 'x'], ['compare', '--ledger=x']]) {
    const r = spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8', cwd: REPO_ROOT });
    assert.notEqual(r.status, 0, args.join(' '));
    assert.match(r.stderr, /unknown flag --ledgr|--ledger=x: write --ledger x/, args.join(' '));
    assert.equal(r.stdout, '');
  }
  assert.ok(fs.readFileSync(REPO_LEDGER).equals(before));
  const { dir } = packFixture([{ model: 'sonnet', arm: 'lookup', notes: 'x' }]);
  try {
    const ledger = path.join(dir, 'l.jsonl');
    fs.writeFileSync(ledger, '');
    for (const args of [['judge-pack', '--commit', PACK_COMMIT, '--out', path.join(dir, 'p')], ['judge-import', '--from', path.join(dir, 'p'), '--judge-model', 'm']]) {
      const r = spawnSync(process.execPath, [SCRIPT, ...args, '--ledger', ledger], { encoding: 'utf8', cwd: REPO_ROOT });
      assert.equal(r.stdout.split('\n')[0], `ledger: ${ledger}`, `${args[0]} prints the ledger first, even when it then stops`);
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('writeAtomic: a failed write or rename leaves no temp file and the old target as it was', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-eval-atomic-'));
  try {
    const target = path.join(dir, 'target.jsonl');
    fs.writeFileSync(target, 'old\n');
    evalMod.writeAtomic(target, 'new\n');
    assert.equal(fs.readFileSync(target, 'utf8'), 'new\n');
    const blocked = path.join(dir, 'blocked');
    fs.mkdirSync(path.join(blocked, 'inner'), { recursive: true });
    assert.throws(() => evalMod.writeAtomic(blocked, 'x'));
    assert.deepEqual(fs.readdirSync(dir).filter((n) => n.endsWith('.tmp')), [], 'the temp file is removed when the rename fails');
    assert.ok(fs.existsSync(path.join(blocked, 'inner')));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

// ── Keyboard and focus: the checks themselves are tested in lib/eval-behavior.test.mjs; here, how the eval runs, records and reads them ──

const REORDER = 'lesson-reorder-implicit';
const CHAT = 'ai-chat-log-implicit';
/** A build folder holding `files`, removed after the test. */
const buildOf = (t, files) => {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-eval-built-'));
  t.after(() => fs.rmSync(folder, { recursive: true, force: true }));
  for (const [rel, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(folder, rel)), { recursive: true });
    fs.writeFileSync(path.join(folder, rel), text);
  }
  return folder;
};

test('the behavior briefs are the ones the pilot ran, byte for byte, so its results stay a fair baseline', () => {
  const sha = (task) => createHash('sha256').update(fs.readFileSync(path.join(REPO_ROOT, SCENARIOS, task, 'BRIEF.md'))).digest('hex').slice(0, 16);
  assert.deepEqual([sha(REORDER), sha(CHAT)], ['3728a7cc84612629', 'c80a2ad4996c6c34']);
});

test('built-on: a PLUS component or a ui-sdk part the import rule allows is followed, and the reason and the row say which', (t) => {
  const part = (files) => {
    const folder = buildOf(t, files);
    const { verdict, reason } = structuralFit({ folder, expected: expectedFor(REORDER) })['reorder-part'];
    return { verdict, reason, with: evalMod.builtWith({ folder }) };
  };
  const plus = part({ 'src/App.jsx': "import { SortableList as Lessons } from '@/components';\nexport default () => <Lessons items={[]} label=\"Lesson order\" />;\n" });
  assert.deepEqual([plus.verdict, plus.reason, plus.with], ['followed', 'checker: built on PLUS SortableList', { plus: ['SortableList'], ui_sdk: [] }]);
  // In a hook file, which holds no JSX.
  const sdk = part({ 'src/App.jsx': 'export default () => <ol />;\n', 'src/useOrder.js': "import { createReorder } from '@ui-sdk/core';\nexport const order = createReorder;\n" });
  assert.deepEqual([sdk.verdict, sdk.reason, sdk.with], ['followed', 'checker: built on ui-sdk createReorder', { plus: [], ui_sdk: ['createReorder'] }]);
  const own = part({ 'src/App.jsx': 'const SortableList = () => <ol />;\nexport default () => <SortableList />;\n' });
  assert.equal(own.verdict, 'ignored', 'a component of the build\'s own with the same name is not PLUS\'s');
  assert.deepEqual(own.with, { plus: [], ui_sdk: [] });
});

test('built-on: a ui-sdk component PLUS has its own version of is ignored, as ds/use-plus-twin fails it', (t) => {
  const folder = buildOf(t, { 'src/App.jsx': "import { Dialog } from '@ui-sdk/react/dialog';\nexport default () => <Dialog />;\n" });
  const expected = { ...expectedFor(REORDER), patterns: [{ id: 'x', page: 'p', section: 's', scoring: 'checker', check: { kind: 'built-on', components: ['Modal'], uiSdk: ['dialog'] } }] };
  const { x } = structuralFit({ folder, expected });
  assert.deepEqual([x.verdict, x.reason], ['ignored', 'checker: imports ui-sdk dialog where PLUS has its own']);
});

test('built-on: a key that names a component the design system no longer has does not load', (t) => {
  // The repo as it is, with one answer key changed.
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-eval-key-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const link = (from, to, but) => { fs.mkdirSync(to, { recursive: true }); for (const name of fs.readdirSync(from)) if (name !== but && name !== '.git') fs.symlinkSync(path.join(from, name), path.join(to, name)); };
  link(REPO_ROOT, root, 'docs');
  link(path.join(REPO_ROOT, 'docs'), path.join(root, 'docs'), 'evals');
  const key = expectedFor(REORDER);
  const write = (name) => {
    key.patterns[0].check.components = [name];
    fs.mkdirSync(path.join(root, SCENARIOS, REORDER), { recursive: true });
    fs.writeFileSync(path.join(root, SCENARIOS, REORDER, 'expected.json'), JSON.stringify(key));
  };
  write('SortableList');
  assert.equal(expectedFor(REORDER, root).task, REORDER);
  write('NoSuchList');
  assert.throws(() => expectedFor(REORDER, root), /reorder-part in patterns names NoSuchList/);
});

const uiSdk = await import('@ui-sdk/core').catch(() => null);
test('built-on: every ui-sdk behavior an answer key accepts is one the installed version ships', { skip: uiSdk ? false : 'needs @ui-sdk/core (npm ci)' }, () => {
  const named = TASKS.flatMap((task) => expectedItems(expectedFor(task)).flatMap((item) => (item.check?.kind === 'built-on' ? item.check.uiSdk : [])));
  assert.ok(named.length);
  assert.deepEqual(named.filter((name) => !(name in uiSdk)), []);
});

test('container: an AiChat page has its Frame, which AiChat renders', (t) => {
  const folder = buildOf(t, { 'src/App.jsx': "import { AiChat, Page } from '@/components';\nexport default () => <AiChat><Page title=\"Session\" /></AiChat>;\n" });
  assert.equal(structuralFit({ folder, expected: expectedFor(CHAT) })['session-page'].verdict, 'followed');
});

test('prepare: no copy holds the keyboard and focus checks or their sample builds', () => {
  const into = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-eval-keys-'));
  try {
    const { root } = prepare({ ref: 'HEAD', arm: 'with-flows', task: REORDER, into });
    assert.deepEqual(listCopy(root).filter((rel) => rel.includes('eval-behavior')), []);
  } finally {
    fs.rmSync(into, { recursive: true, force: true });
  }
});

test('behavior: a task with no checks records none, and a build that cannot be opened is an error on the row, never thrown', async (t) => {
  assert.deepEqual(await evalMod.behavior({ folder: '/none', task: 'page-from-prd', load: async () => assert.fail('nothing loads') }), { behavior: null, behavior_error: null });
  const out = await evalMod.behavior({ folder: inCopy(t), task: REORDER, load: async () => { throw new Error("Cannot find module '/Users/someone/x/y.js'"); } });
  assert.deepEqual(out, { behavior: null, behavior_error: "Cannot find module '<path>'" });
});

const behaviorRow = (over) => ({ arm: 'with-flows', model: 'm', task: REORDER, escapes: 0, by_rule: {}, judge: {}, harness_commit: 'c1', output: `b-${over.run}`, ...over });
test('summarize: keyboard and focus passes per task and check; not applicable leaves the count, and a step that did not run is counted apart', () => {
  const checks = (results) => ({ checks: Object.fromEntries(Object.entries(results).map(([id, result]) => [id, { result, saw: '' }])) });
  const { behavior } = summarize([
    behaviorRow({ run: 1, behavior: checks({ removed: 'pass', 'escape-cancels': 'n/a', 'pointer-drag': 'fail' }) }),
    behaviorRow({ run: 2, behavior: checks({ removed: 'pass', 'escape-cancels': 'pass', 'pointer-drag': 'error' }) }),
    behaviorRow({ run: 3, behavior: null, behavior_error: 'no browser; not checked' }),
    behaviorRow({ run: 4, task: 'page-from-prd' }),
  ])['with-flows'].m;
  assert.deepEqual(behavior, { [REORDER]: { builds: 2, not_run: 1, passed: '3/4', check_errors: 1, by_check: { removed: '2/2', 'escape-cancels': '1/1', 'pointer-drag': '0/1' } } });
  assert.equal(summarize([behaviorRow({ run: 1, task: 'page-from-prd' })])['with-flows'].m.behavior, null);
});

test('rerender: a kept build of a behavior task has its keys pressed again; another task\'s row gains no field', async (t) => {
  const outputs = buildOf(t, { 'b-1/src/App.jsx': '', 'b-2/src/App.jsx': '' });
  const { rows } = await rerender([behaviorRow({ run: 1 }), behaviorRow({ run: 2, task: 'page-from-prd' })], {
    commit: 'c1', renderer: 'r1', outputs, missingFn: async () => null, log: () => {},
    renderFn: async () => ({ screenshot: null, render_findings: [], render_error: null, page_errors: [], a11y_violations: null, a11y_error: null }),
    behaviorFn: async ({ task }) => ({ behavior: { task }, behavior_error: null }),
  });
  assert.deepEqual(rows[0].behavior, { task: REORDER });
  assert.equal('behavior' in rows[1], false);
});

const REAL_VITE = { skip: noBrowser ? `needs a browser: ${noBrowser}` : false };
/** A build in a repo copy, served by the real Vite as a run serves it: beside a link to this checkout's packages. `app` is its `App`. */
const servedBuild = (t, app) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-eval-copy-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const folder = path.join(root, 'prototypes', `eval-${REORDER}`);
  const files = {
    [path.join(root, 'package.json')]: '{ "type": "module" }',
    [path.join(root, 'design-system/src/index.js')]: '',
    [path.join(folder, 'index.html')]: '<!doctype html><html lang="en"><head><title>Build</title></head><body><div id="root"></div><script type="module" src="/src/main.jsx"></script></body></html>',
    [path.join(folder, 'src/main.jsx')]: "import React from 'react';\nimport { createRoot } from 'react-dom/client';\nimport App from './App.jsx';\ncreateRoot(document.getElementById('root')).render(<App />);\n",
    [path.join(folder, 'src/App.jsx')]: app,
    [path.join(folder, 'vite.config.js')]: fs.readFileSync(path.join(REPO_ROOT, SCENARIOS, '_template/vite.config.js'), 'utf8'),
  };
  for (const [file, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
  }
  fs.symlinkSync(fs.realpathSync(path.join(REPO_ROOT, 'node_modules')), path.join(root, 'node_modules'));
  return folder;
};
/** The checks' waits, cut short: these builds draw at once or never. */
const QUICK = { ...PACE, appear: 300, draws: 1500, act: 1000 };
/** The real tools, with each server's settings kept in `servers` and `breakIt` run on it once the page has been opened ahead of the checks. */
const watchedTools = (servers, breakIt) => async () => {
  const { chromium } = await import('playwright');
  const vite = await import('vite');
  let pages = 0;
  return {
    chromium: {
      launch: async () => {
        const browser = await chromium.launch();
        const open = browser.newPage.bind(browser);
        browser.newPage = async (...args) => {
          pages += 1;
          if (pages === 2) await breakIt?.(servers[0]);
          return open(...args);
        };
        return browser;
      },
    },
    vite: { ...vite, createServer: async (config) => { const server = await vite.createServer(config); servers.push(server); return server; } },
  };
};
const LESSONS = "export default () => <main><h1>Lessons</h1></main>;\n";
/** As when another server replaces the packages this one prepared: they answer 504, and so does what `also` matches. */
const losePackages = (also = /^$/) => (server) => server.middlewares.stack.splice(1, 0, { route: '', handle: (req, res, next) => {
  if (!/\/deps\/react/.test(req.url) && !also.test(req.url)) return next();
  res.statusCode = 504;
  return res.end();
} });
/** As when vite finds one more package while the page is in use. */
const reloads = (server) => { server.middlewares.stack.splice(1, 0, { route: '', handle: (req, res, next) => { if (/App\.jsx/.test(req.url)) server.environments.client.hot.send({ type: 'full-reload' }); next(); } }); };

test('serving: each page server prepares its packages in a folder of its own, outside every checkout, and takes it away after', REAL_VITE, async (t) => {
  const servers = [];
  const folder = servedBuild(t, LESSONS);
  const [a, b] = await Promise.all([1, 2].map(() => render({ folder, load: watchedTools(servers) })));
  assert.deepEqual([a.render_error, b.render_error, a.render_findings, b.render_findings], [null, null, [], []]);
  const caches = servers.map((server) => server.config.cacheDir);
  assert.equal(new Set(caches).size, 2, caches.join(', '));
  for (const cache of caches) {
    assert.doesNotMatch(cache, /node_modules/);
    assert.equal(fs.existsSync(cache), false, `${cache} is left behind`);
  }
});

for (const [what, breakIt] of [
  ['packages our own setup lost', losePackages()],
  ['a page our own server reloaded', reloads],
  ['packages and a stylesheet lost together', losePackages(/look\.css/)],
]) {
  test(`behavior and render: ${what} is a setup error, never failed checks, a failed render or a blank build, and keeps the photo from before`, REAL_VITE, async (t) => {
    const folder = servedBuild(t, LESSONS);
    fs.writeFileSync(path.join(folder, 'look.css'), 'h1 { color: black; }');
    fs.writeFileSync(path.join(folder, 'index.html'), fs.readFileSync(path.join(folder, 'index.html'), 'utf8').replace('</head>', '<link rel="stylesheet" href="/look.css"></head>'));
    const [good, none] = [path.join(folder, 'screenshot.png'), path.join(folder, 'behavior.png')];
    fs.writeFileSync(good, 'the photo from before');
    const [ran, drawn] = await Promise.all([
      evalMod.behavior({ folder, task: REORDER, shotPath: none, pace: QUICK, load: watchedTools([], breakIt) }),
      render({ folder, screenshotPath: good, load: watchedTools([], breakIt) }),
    ]);
    assert.equal(ran.behavior, null);
    assert.match(ran.behavior_error, /^setup: /);
    assert.deepEqual([drawn.screenshot, drawn.render_findings, drawn.page_errors, drawn.a11y_violations], [null, null, null, null]);
    assert.match(drawn.render_error, /^setup: /);
    assert.equal(fs.readFileSync(good, 'utf8'), 'the photo from before');
    assert.equal(fs.existsSync(none), false, 'no photo of the broken page');
  });
}

test('summarize: a build our own setup broke is counted apart from one that does not render, and named to measure again', () => {
  const row = (output, extra) => ({ arm: 'current', task: REORDER, model: 'm', escapes: 0, by_rule: {}, judge: {}, agent_error: false, output, ...extra });
  const setup = 'setup: the page broke while it was being checked';
  const s = summarize([
    row('a', { render_error: 'vite: build failed', a11y_error: 'vite: build failed', behavior: null, behavior_error: 'vite: build failed' }),
    row('b', { render_error: setup, a11y_error: setup, behavior: null, behavior_error: setup }),
    row('c', { render_findings: [], a11y_violations: { count: 0, by_rule: {} }, behavior: null, behavior_error: setup }),
  ]).current.m;
  assert.deepEqual([s.render.errors, s.render.measured, s.behavior[REORDER].not_run], [1, 1, 1]);
  assert.deepEqual(s.setup_errors, { builds: 2, rerender: ['b', 'c'] });
  assert.equal(summarize([row('a', {})]).current.m.setup_errors, null);
});

test('rerender: a build our own setup breaks keeps its row as recorded, and is counted', async (t) => {
  const outputs = buildOf(t, { 'kept/x.txt': '' });
  const row = { harness_commit: 'abc1234', task: REORDER, output: 'kept', render_findings: [], screenshot: 'kept/screenshot.png' };
  for (const [renderError, behaviorError] of [['setup: lost', null], [null, 'setup: lost']]) {
    const { rows, counts } = await rerender([row], {
      commit: 'abc1234', renderer: 'new', outputs, missingFn: async () => null, log: () => {},
      renderFn: async () => ({ screenshot: null, render_findings: null, render_error: renderError }),
      behaviorFn: async () => ({ behavior: null, behavior_error: behaviorError }),
    });
    assert.deepEqual([rows, counts.setup_errors, counts.rendered, counts.render_errors], [[row], 1, 0, 0]);
  }
});

test('behavior and render: a build that draws nothing by its own fault still counts against it', REAL_VITE, async (t) => {
  const folder = servedBuild(t, "export default () => { throw new Error('no lessons'); };\n");
  const ran = await evalMod.behavior({ folder, task: REORDER, pace: QUICK, load: watchedTools([]) });
  assert.equal(ran.behavior_error, null);
  assert.equal(ran.behavior.checks['renders-lessons'].result, 'fail');
  assert.match(ran.behavior.checks['renders-lessons'].saw, /shows nothing/);
  const drawn = await render({ folder, load: watchedTools([]) });
  assert.equal(drawn.render_error, null);
  assert.deepEqual(drawn.render_findings.map((f) => f.kind), ['blank-page']);
});

test('rehearse: refuses a folder in this checkout or among the kept builds, and a build that is not there, before anything runs', async () => {
  await assert.rejects(evalMod.rehearse({ task: REORDER }), /needs --outputs/);
  await assert.rejects(evalMod.rehearse({ task: REORDER, outputs: path.join(REPO_ROOT, 'docs/evals') }), /outside this checkout/);
  await assert.rejects(evalMod.rehearse({ task: REORDER, outputs: evalMod.OUTPUTS }), /kept builds/);
  await assert.rejects(evalMod.rehearse({ task: REORDER, outputs: '/tmp/x', from: '/none' }), /no build at/);
});

test('rehearse: PLUS\'s own parts pass every keyboard and focus check, through the copy, the scores, the render, the keys and the row, with no model called', { skip: noBrowser ? `needs a browser: ${noBrowser}` : noBundler ? `needs the bundler: ${noBundler}` : false }, async (t) => {
  const outputs = buildOf(t, {});
  const before = fs.readFileSync(path.join(REPO_ROOT, evalMod.LEDGER));
  const ran = await Promise.all([REORDER, CHAT].map((task) => evalMod.rehearse({ task, outputs })));
  for (const { row } of ran) {
    // A machine that cannot reach the font and icon hosts records that as its render error; the keys work without them.
    assert.ok(!row.render_error || /stylesheet failed to load/.test(row.render_error), row.render_error);
    assert.deepEqual([row.rehearsal, row.model, row.escapes, row.behavior_error], [true, 'none', 0, null]);
    assert.deepEqual(Object.entries(row.behavior.checks).filter(([, c]) => c.result !== 'pass'), [], row.task);
    assert.ok(row.built_with.plus.includes('Frame'));
    assert.ok(fs.existsSync(path.join(outputs, row.output, evalMod.BEHAVIOR_SHOT)));
  }
  assert.ok(fs.readFileSync(path.join(REPO_ROOT, evalMod.LEDGER)).equals(before), 'the repo\'s ledger is untouched');
});
