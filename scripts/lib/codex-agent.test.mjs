import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import os from 'node:os';
import { createHash } from 'node:crypto';

import {
  offLimitsItems,
  withoutSignInOutput,
  keepRefreshedSignIn,
  claudeToolUse,
  codexAuth,
  codexConfig,
  codexDenials,
  codexEnv,
  estimateCodexCost,
  isCodex,
  managedPreferenceFiles,
  parseReads,
  readsOf,
  runCodex,
  toClaudeStream,
} from './codex-agent.mjs';

const line = (o) => JSON.stringify(o);
const done = (item) => line({ type: 'item.completed', item });
const TURN_DONE = line({ type: 'turn.completed', usage: { input_tokens: 0, cached_input_tokens: 0, output_tokens: 0, reasoning_output_tokens: 0 } });
const NONE = { mcpConfig: '{"mcpServers":{}}' };
const LOOKUP = { mcpConfig: JSON.stringify({ mcpServers: { 'plus-ds': { type: 'stdio', command: 'node', args: ['/copy/scripts/ds-mcp.mjs'] } } }) };
const KEY = { OPENAI_API_KEY: 'fake-key-for-test-0000', PATH: '/bin', HOME: '/home/u' };

test('a gpt- name picks the Codex builder, whatever the model; the other engines\' names do not, and the CLI refuses a name it does not know', () => {
  assert.equal(isCodex('gpt-6-sol'), true);
  assert.equal(isCodex('gpt-9-not-yet-released'), true);
  assert.equal(isCodex('sonnet'), false);
  assert.equal(isCodex('opus'), false);
  assert.equal(isCodex('claude-sonnet-5-5'), false);
  assert.equal(isCodex('gemini-3.8-flash'), false);
});

test('a Codex run signs in with CODEX_API_KEY, else OPENAI_API_KEY, else not at all', () => {
  assert.equal(codexAuth({ CODEX_API_KEY: 'a', OPENAI_API_KEY: 'b' }), 'codex-api-key');
  assert.equal(codexAuth({ OPENAI_API_KEY: 'b' }), 'openai-api-key');
  assert.equal(codexAuth({ CODEX_ACCESS_TOKEN: 't' }), null);
  assert.equal(codexAuth({}), null);
});

test('chatgpt-login is a sign-in only with --codex-login and neither key; a key wins over the flag', () => {
  assert.equal(codexAuth({}, { login: true }), 'chatgpt-login');
  assert.equal(codexAuth({}, { login: false }), null);
  assert.equal(codexAuth({ OPENAI_API_KEY: 'b' }, { login: true }), 'openai-api-key');
  assert.equal(codexAuth({ CODEX_API_KEY: 'a' }, { login: true }), 'codex-api-key');
});

test('the run hands the CLI one key, its own home, and no access token or second key', () => {
  const env = codexEnv({ CODEX_API_KEY: 'a', OPENAI_API_KEY: 'b', CODEX_ACCESS_TOKEN: 't', CODEX_HOME: '/Users/x/.codex', CODEX_SQLITE_HOME: '/s', HOME: '/Users/x', PATH: '/bin' }, '/tmp/h', '/tmp/u');
  assert.deepEqual(env, { CODEX_API_KEY: 'a', CODEX_HOME: '/tmp/h', HOME: '/tmp/u', PATH: '/bin' });
  assert.deepEqual(codexEnv({ OPENAI_API_KEY: 'b' }, '/tmp/h', '/tmp/u'), { OPENAI_API_KEY: 'b', CODEX_HOME: '/tmp/h', HOME: '/tmp/u' });
});

test('Claude denials: tools the config turns off, a shell prefix as a forbidden rule, a read of a path the copy lacks', () => {
  const d = codexDenials({ disallowed: ['Skill', 'Agent', 'Task', 'WebFetch', 'WebSearch'], deny: ['Read(//copy/gone)', 'Read(//copy/gone/**)', 'Bash(npm run check:ds-usage:*)'], exists: () => false });
  assert.deepEqual(d.refused, []);
  assert.deepEqual(d.rules, [['npm', 'run', 'check:ds-usage']]);
});

test('a denial the CLI cannot enforce is refused, by name, rather than dropped', () => {
  const d = codexDenials({ disallowed: ['NotebookEdit', 'Frobnicate'], deny: ['Read(//copy/scripts)', 'Grep(*)'], exists: (p) => p === '/copy/scripts' });
  assert.deepEqual(d.refused, ['Frobnicate (no Codex equivalent)', 'Read(//copy/scripts) (the copy has /copy/scripts; Codex reads through its shell, which no rule stops)', 'Grep(*) (no Codex equivalent)']);
});

test('config: no approvals, sandboxed writes in the copy only, no network or web search, no subagents or bundled skills, AGENTS.md whole, the lookup server alone', () => {
  const c = codexConfig({ mcpConfig: LOOKUP.mcpConfig, readOnly: false });
  assert.match(c, /^approval_policy = "never"$/m);
  assert.match(c, /^sandbox_mode = "workspace-write"$/m);
  assert.match(c, /^web_search = "disabled"$/m);
  assert.match(c, /^project_doc_max_bytes = 1048576$/m);
  assert.match(c, /\[sandbox_workspace_write\]\nnetwork_access = false\nexclude_tmpdir_env_var = true\nexclude_slash_tmp = true\nwritable_roots = \[\]/);
  for (const name of ['apps', 'plugins', 'multi_agent', 'multi_agent_v2', 'tool_search_always_defer_mcp_tools']) assert.match(c, new RegExp(`^${name} = false$`, 'm'));
  assert.match(c, /\[mcp_servers\."plus-ds"\][\s\S]*default_tools_approval_mode = "approve"/);
  assert.match(c, /\[skills\]\ninclude_instructions = false\n\n\[skills\.bundled\]\nenabled = false/);
  assert.match(c, /\[history\]\npersistence = "none"/);
  assert.match(c, /\[shell_environment_policy\]\ninherit = "all"\nignore_default_excludes = false\nexclude = \[.*"\*KEY\*".*\]/);
  assert.match(c, /\[mcp_servers\."plus-ds"\]\ncommand = "node"\nargs = \["\/copy\/scripts\/ds-mcp\.mjs"\]/);
  assert.equal((c.match(/\[mcp_servers\./g) ?? []).length, 1);
  assert.match(codexConfig({ mcpConfig: NONE.mcpConfig, readOnly: true }), /^sandbox_mode = "read-only"$/m);
  assert.equal(/mcp_servers/.test(codexConfig({ mcpConfig: NONE.mcpConfig, readOnly: true })), false);
});

test('shell reads become Read calls on the copy; the command is kept as a Bash lookup', () => {
  assert.deepEqual(readsOf("cat AGENTS.md && sed -n '1,80p' design-system/guidelines/overview.md | head -n 5", '/copy'), ['/copy/AGENTS.md', '/copy/design-system/guidelines/overview.md']);
  assert.deepEqual(readsOf('nl -ba src/a.jsx; tail -n 20 /abs/b.md', '/copy'), ['/copy/src/a.jsx', '/abs/b.md']);
  assert.deepEqual(readsOf('rg -n Button src; ls -la', '/copy'), []);
  const parts = claudeToolUse({ type: 'command_execution', command: "/bin/zsh -lc 'cat AGENTS.md'" }, '/copy');
  assert.deepEqual(parts, [
    { type: 'tool_use', name: 'Bash', input: { command: 'cat AGENTS.md' }, unparsed: 0 },
    { type: 'tool_use', name: 'Read', input: { file_path: '/copy/AGENTS.md' } },
  ]);
});

test('a ; inside a quoted sed script does not split the command', () => {
  assert.deepEqual(readsOf("sed -n '1,5p;9p' a.md", '/copy'), ['/copy/a.md']);
  assert.deepEqual(readsOf('sed -n "1p;2p" a.md && cat b.md', '/copy'), ['/copy/a.md', '/copy/b.md']);
  assert.deepEqual(readsOf("sed -e 's;a;b;' c.md; cat d.md", '/copy'), ['/copy/c.md', '/copy/d.md']);
});

test('a path after cd <dir> && resolves from that folder; a cd the parser cannot resolve leaves later relative reads unattributed', () => {
  assert.deepEqual(readsOf('cd design-system && cat guidelines/overview.md', '/copy'), ['/copy/design-system/guidelines/overview.md']);
  assert.deepEqual(readsOf('cd a && cd ../b && head -n 3 x.md', '/copy'), ['/copy/b/x.md']);
  assert.deepEqual(readsOf('cd /elsewhere; cat y.md', '/copy'), ['/elsewhere/y.md']);
  const lost = parseReads('cd "$SOMEWHERE" && cat z.md; cat /abs/w.md', '/copy');
  assert.deepEqual(lost, { files: ['/abs/w.md'], unparsed: 1 });
});

test('parseReads counts the commands it could not attribute to files: inline-code interpreters, heredocs, tools it does not know', () => {
  assert.deepEqual(parseReads('cat a.md', '/c'), { files: ['/c/a.md'], unparsed: 0 });
  assert.deepEqual(parseReads('ls -la; pwd; echo hi; cd src', '/c'), { files: [], unparsed: 0 });
  assert.equal(parseReads('python3 -c "print(open(\'a\').read())"', '/c').unparsed, 1);
  assert.equal(parseReads("node -e 'console.log(1)'; rg -n Button src", '/c').unparsed, 2);
  const heredoc = parseReads("cat > out.md <<'EOF'\ncat secret.md\nEOF\ncat b.md", '/c');
  assert.deepEqual(heredoc, { files: ['/c/b.md'], unparsed: 1 });
  assert.deepEqual(parseReads('cat < in.md', '/c'), { files: ['/c/in.md'], unparsed: 0 });
  assert.deepEqual(parseReads('rg x src | head -n 5', '/c'), { files: [], unparsed: 1 });
});

test('the unparsed count rides on the Bash call it belongs to', () => {
  const [bash] = claudeToolUse({ type: 'command_execution', command: "python3 -c 'x'" }, '/copy');
  assert.equal(bash.unparsed, 1);
});

test('file changes are writes; lookup calls map to the plus-ds names; anything else is kept raw and unmapped', () => {
  assert.deepEqual(claudeToolUse({ type: 'file_change', changes: [{ path: 'p/a.jsx', kind: 'add' }, { path: '/copy/p/b.jsx', kind: 'update' }] }, '/copy'), [
    { type: 'tool_use', name: 'Write', input: { file_path: '/copy/p/a.jsx' } },
    { type: 'tool_use', name: 'Edit', input: { file_path: '/copy/p/b.jsx' } },
  ]);
  assert.deepEqual(claudeToolUse({ type: 'mcp_tool_call', server: 'plus-ds', tool: 'ds_find', arguments: { query: 'x' } }, '/copy'), [{ type: 'tool_use', name: 'mcp__plus-ds__ds_find', input: { query: 'x' } }]);
  assert.deepEqual(claudeToolUse({ type: 'mcp_tool_call', server: 'other', tool: 'lookup', arguments: {} }, '/copy'), [{ type: 'tool_use', name: 'mcp__other__lookup', input: {}, unmapped: true }]);
  assert.deepEqual(claudeToolUse({ type: 'web_search', query: 'q' }, '/copy'), [{ type: 'tool_use', name: 'codex_web_search', input: { query: 'q' }, unmapped: true }]);
  assert.deepEqual(claudeToolUse({ type: 'agent_message', text: 'hi' }, '/copy'), []);
});

test('a Codex event stream becomes Claude stream-json with turns, final text and tokens', () => {
  const stdout = [
    line({ type: 'thread.started', thread_id: 't' }),
    line({ type: 'turn.started' }),
    done({ id: 'r0', type: 'reasoning', text: 'plan' }),
    line({ type: 'item.started', item: { id: 'c1', type: 'command_execution', command: 'bash -lc "cat AGENTS.md"', status: 'in_progress' } }),
    done({ id: 'c1', type: 'command_execution', command: 'bash -lc "cat AGENTS.md"', aggregated_output: '...', exit_code: 0, status: 'completed' }),
    done({ id: 'm1', type: 'mcp_tool_call', server: 'plus-ds', tool: 'ds_guide', arguments: { topic: 'frame' }, status: 'completed' }),
    done({ id: 'a1', type: 'agent_message', text: 'Writing.' }),
    done({ id: 'f1', type: 'file_change', changes: [{ path: 'prototypes/eval-x/App.jsx', kind: 'add' }], status: 'completed' }),
    done({ id: 'a2', type: 'agent_message', text: '{"gap_named": true}' }),
    line({ type: 'turn.completed', usage: { input_tokens: 100, cached_input_tokens: 40, cache_write_input_tokens: 5, output_tokens: 7, reasoning_output_tokens: 3 } }),
  ].join('\n');
  const events = toClaudeStream(stdout, '/copy').split('\n').map((l) => JSON.parse(l));
  const names = events.filter((e) => e.type === 'assistant').flatMap((e) => e.message.content.map((p) => p.name));
  assert.deepEqual(names, ['Bash', 'Read', 'mcp__plus-ds__ds_guide', 'Write']);
  const result = events.at(-1);
  assert.equal(result.type, 'result');
  assert.equal(result.is_error, false);
  assert.equal(result.result, '{"gap_named": true}');
  assert.equal(result.num_turns, 3);
  assert.deepEqual(result.usage, { input_tokens: 60, output_tokens: 7, cache_read_input_tokens: 40, cache_creation_input_tokens: 5, reasoning_output_tokens: 3 });
  assert.equal(result.total_cost_usd, null);
});

test('an item seen started and completed is one call; a started call the run never finished still counts', () => {
  const started = (item) => line({ type: 'item.started', item });
  const stdout = [started({ id: 'c1', type: 'command_execution', command: 'ls' }), done({ id: 'c1', type: 'command_execution', command: 'ls' }), started({ id: 'c2', type: 'command_execution', command: 'cat a.md' })].join('\n');
  const parts = toClaudeStream(stdout, '/copy').split('\n').map((l) => JSON.parse(l)).flatMap((e) => e.message.content);
  assert.deepEqual(parts.map((p) => p.name), ['Bash', 'Bash', 'Read']);
});

test('a failed turn is an error result; a stream with no turn end gives no result', () => {
  const failed = JSON.parse(toClaudeStream([line({ type: 'error', message: 'stream disconnected' }), line({ type: 'turn.failed', error: { message: 'quota exceeded' } })].join('\n'), '/c'));
  assert.equal(failed.is_error, true);
  assert.match(failed.result, /quota exceeded/);
  assert.equal(toClaudeStream(line({ type: 'thread.started' }), '/c'), '');
});

test('no Codex model has a price row until one is read from the vendor\'s own page: every estimate is unknown, never free', () => {
  for (const model of ['gpt-6-sol', 'gpt-5.5', 'gpt-9-not-yet-released']) {
    assert.equal(estimateCodexCost(model, { input_tokens: 1_000_000, output_tokens: 1_000_000 }), null, model);
  }
  assert.equal(estimateCodexCost('gpt-6-sol', { input_tokens: null, output_tokens: null }), null);
  assert.equal(estimateCodexCost('gpt-6-sol', null), null);
});

/** A spawn that answers `--version`, `mcp list --json` and the agent run, and records each call. */
const fakeCli = ({ listed = [], stdout = TURN_DONE, version = 'codex-cli 0.160.0\n', listStatus = 0, listOut, loginOut = 'Logged in using ChatGPT\n', loginStatus = 0, handshake = `${JSON.stringify({ jsonrpc: '2.0', id: 1, result: { instructions: 'Start with ds_find.' } })}\n` } = {}) => {
  const calls = [];
  const spawn = (cmd, args, opts) => {
    const home = opts.env?.CODEX_HOME;
    calls.push({ cmd, args, env: opts.env, userHome: opts.env?.HOME, linked: home && fs.existsSync(path.join(home, 'auth.json')) ? fs.readlinkSync(path.join(home, 'auth.json')) : null, input: opts.input, cwd: opts.cwd, home, config: home && fs.existsSync(path.join(home, 'config.toml')) ? fs.readFileSync(path.join(home, 'config.toml'), 'utf8') : null, rules: home && fs.existsSync(path.join(home, 'rules/default.rules')) ? fs.readFileSync(path.join(home, 'rules/default.rules'), 'utf8') : null });
    if (cmd !== 'codex') return { status: 0, stdout: handshake, stderr: '' };
    if (args[0] === '--version') return { status: 0, stdout: version, stderr: '' };
    if (args[0] === 'login') return { status: loginStatus, stdout: loginOut, stderr: '' };
    if (args[0] === 'mcp') return { status: listStatus, stdout: listOut ?? JSON.stringify(listed.map((name) => ({ name }))), stderr: '' };
    return { status: 0, stdout, stderr: '' };
  };
  return { spawn, calls };
};
const agentRuns = (calls) => calls.filter((c) => c.args[0] === 'exec');
const noSystem = () => false;
const run = (over = {}) => runCodex({ cwd: '/copy', prompt: 'go', model: 'gpt-6-sol', readOnly: false, disallowed: ['Skill', 'Agent', 'Task', 'WebFetch', 'WebSearch'], deny: [], mcp: NONE, env: KEY, exists: noSystem, managedRoot: '/nonexistent-managed-preferences', list: () => [], ...over });

test('the agent run is a sandboxed, ephemeral, strict-config exec in the copy, prompt on stdin, events as JSON', () => {
  const { spawn, calls } = fakeCli();
  run({ spawn });
  const [agent] = agentRuns(calls);
  assert.deepEqual(agent.args, ['exec', '--json', '--strict-config', '--ephemeral', '--skip-git-repo-check', '--color', 'never', '-C', '/copy', '-m', 'gpt-6-sol', '-s', 'workspace-write', '-']);
  assert.equal(agent.input, 'go');
  assert.equal(agent.cwd, '/copy');
  assert.match(agent.config, /approval_policy = "never"/);
  assert.equal(agent.env.OPENAI_API_KEY, 'fake-key-for-test-0000');
  assert.notEqual(agent.home, undefined);
  assert.equal(fs.existsSync(agent.home), false, 'the run\'s home is removed afterwards');
});

test('a judge run is read-only', () => {
  const { spawn, calls } = fakeCli();
  run({ spawn, readOnly: true });
  assert.ok(agentRuns(calls)[0].args.join(' ').includes('-s read-only'));
});

test('an arm\'s shell denial is written as a forbidden rule in the run\'s own home', () => {
  const { spawn, calls } = fakeCli();
  run({ spawn, deny: ['Read(//copy/gone)', 'Bash(npm run check:ds-usage:*)'] });
  assert.equal(agentRuns(calls)[0].rules, 'prefix_rule(pattern=["npm", "run", "check:ds-usage"], decision="forbidden")\n');
});

test('a denial the CLI cannot enforce stops the run before any call, naming it', () => {
  const { spawn, calls } = fakeCli();
  assert.throws(() => run({ spawn, deny: ['Read(//copy/scripts)'], exists: (p) => p === '/copy/scripts' }), /Codex cannot enforce: Read\(\/\/copy\/scripts\).*that build spends nothing; the batch stops/);
  assert.equal(calls.length, 0);
});

test('with no key in the environment the run stops before any call', () => {
  const { spawn, calls } = fakeCli();
  assert.throws(() => run({ spawn, env: { CODEX_ACCESS_TOKEN: 't' } }), /CODEX_API_KEY or OPENAI_API_KEY.*--codex-login/);
  assert.equal(calls.length, 0);
});

test('a system config layer, or project config or rules in the copy, stops the run: they would reach the build', () => {
  for (const file of ['/etc/codex/config.toml', '/etc/codex/managed_config.toml', '/etc/codex/requirements.toml']) {
    const { spawn, calls } = fakeCli();
    assert.throws(() => run({ spawn, exists: (p) => p === file }), new RegExp(`${file.replace(/[.]/g, '\\.')}.*would reach the build`));
    assert.equal(calls.length, 0);
  }
  for (const rel of ['.codex/config.toml', '.codex/rules', '.agents/skills']) {
    const { spawn, calls } = fakeCli();
    assert.throws(() => run({ spawn, exists: (p) => p === `/copy/${rel}` }), new RegExp(`/copy/${rel.replace(/[.]/g, '\\.')}.*would reach the build`));
    assert.equal(calls.length, 0);
  }
});

test('a skill under the run\'s own HOME/.agents/skills stops the run, naming the folder; the operator\'s own HOME is not read', () => {
  const { spawn, calls } = fakeCli();
  assert.throws(() => run({ spawn, list: (d) => (d.endsWith('/.agents/skills') ? ['my-skill'] : []) }), /ds-eval-codex-home-.*\/\.agents\/skills holds a skill.*that build spends nothing; the batch stops/);
  assert.equal(calls.length, 0);
  const seen = [];
  const ok = fakeCli();
  run({ spawn: ok.spawn, env: { ...KEY, HOME: '/home/u' }, list: (d) => { seen.push(d); return d.startsWith('/home/u') ? ['operator-skill'] : []; } });
  assert.equal(agentRuns(ok.calls).length, 1, 'the operator\'s own skills do not stop a run');
  assert.ok(seen.every((d) => !d.startsWith('/home/u')));
});

test('every run gets its own empty HOME, away from the operator\'s, removed with its CODEX_HOME', () => {
  const { spawn, calls } = fakeCli();
  run({ spawn, env: { ...KEY, HOME: '/home/u' } });
  assert.ok(calls.length >= 3);
  const homes = new Set(calls.map((c) => c.userHome));
  assert.equal(homes.size, 1);
  const [userHome] = homes;
  assert.notEqual(userHome, '/home/u');
  assert.notEqual(userHome, calls[0].home);
  assert.equal(fs.existsSync(userHome), false);
  const judge = fakeCli();
  run({ spawn: judge.spawn, readOnly: true, env: { ...KEY, HOME: '/home/u' } });
  assert.notEqual(agentRuns(judge.calls)[0].userHome, '/home/u');
});

/** A fake operator CODEX_HOME holding a stand-in auth.json; never a real one. */
const operatorLogin = () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fake-operator-codex-'));
  const file = path.join(dir, 'auth.json');
  fs.writeFileSync(file, '{"fake":"not a login"}');
  return { dir, file, hash: createHash('sha256').update(fs.readFileSync(file)).digest('hex') };
};
const LOGIN_ENV = (dir) => ({ PATH: '/bin', HOME: '/home/u', CODEX_HOME: dir });

test('chatgpt-login: the run\'s home gets a symlink to the operator\'s auth.json, nothing else of theirs, and the target survives cleanup byte for byte', () => {
  const op = operatorLogin();
  try {
    fs.writeFileSync(path.join(op.dir, 'config.toml'), 'model = "x"');
    const { spawn, calls } = fakeCli();
    run({ spawn, env: LOGIN_ENV(op.dir), codexLogin: true });
    const agent = agentRuns(calls)[0];
    assert.equal(agent.linked, op.file);
    assert.equal(agent.env.OPENAI_API_KEY, undefined);
    assert.equal(fs.existsSync(agent.home), false, 'the run\'s home is gone, link with it');
    assert.equal(fs.existsSync(op.file), true);
    assert.equal(createHash('sha256').update(fs.readFileSync(op.file)).digest('hex'), op.hash);
    assert.equal(fs.existsSync(path.join(op.dir, 'config.toml')), true);
  } finally {
    fs.rmSync(op.dir, { recursive: true, force: true });
  }
});

test('chatgpt-login: the link is a symlink, not a copy, and only auth.json is linked', () => {
  const op = operatorLogin();
  let kind;
  let names;
  try {
    fs.writeFileSync(path.join(op.dir, 'config.toml'), 'model = "x"');
    const spawn = (cmd, args, opts) => {
      if (args[0] === 'exec') {
        kind = fs.lstatSync(path.join(opts.env.CODEX_HOME, 'auth.json')).isSymbolicLink();
        names = fs.readdirSync(opts.env.CODEX_HOME).sort();
      }
      return fakeCli().spawn(cmd, args, opts);
    };
    run({ spawn, env: LOGIN_ENV(op.dir), codexLogin: true });
    assert.equal(kind, true);
    assert.deepEqual(names, ['auth.json', 'config.toml']);
  } finally {
    fs.rmSync(op.dir, { recursive: true, force: true });
  }
});

test('chatgpt-login: the operator\'s file defaults to ~/.codex/auth.json under their HOME', () => {
  const op = operatorLogin();
  try {
    const home = fs.mkdtempSync(path.join(os.tmpdir(), 'fake-operator-home-'));
    fs.mkdirSync(path.join(home, '.codex'));
    fs.copyFileSync(op.file, path.join(home, '.codex/auth.json'));
    const { spawn, calls } = fakeCli();
    try {
      run({ spawn, env: { PATH: '/bin', HOME: home }, codexLogin: true });
      assert.equal(agentRuns(calls)[0].linked, path.join(home, '.codex/auth.json'));
    } finally {
      fs.rmSync(home, { recursive: true, force: true });
    }
  } finally {
    fs.rmSync(op.dir, { recursive: true, force: true });
  }
});

test('chatgpt-login: a missing auth.json stops the run before any call', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fake-operator-empty-'));
  try {
    const { spawn, calls } = fakeCli();
    assert.throws(() => run({ spawn, env: LOGIN_ENV(dir), codexLogin: true }), /auth\.json.*that build spends nothing; the batch stops/);
    assert.equal(calls.length, 0);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('chatgpt-login: a login status that does not report ChatGPT stops the run before the agent, cleaning up', () => {
  const op = operatorLogin();
  try {
    for (const loginOut of ['Logged in using an API key\n', 'Not logged in\n', '']) {
      const { spawn, calls } = fakeCli({ loginOut });
      assert.throws(() => run({ spawn, env: LOGIN_ENV(op.dir), codexLogin: true }), /codex login status.*ChatGPT.*that build spends nothing; the batch stops/);
      assert.equal(agentRuns(calls).length, 0);
    }
    const failed = fakeCli({ loginStatus: 1 });
    assert.throws(() => run({ spawn: failed.spawn, env: LOGIN_ENV(op.dir), codexLogin: true }), /codex login status/);
    assert.equal(fs.existsSync(op.file), true);
  } finally {
    fs.rmSync(op.dir, { recursive: true, force: true });
  }
});

test('chatgpt-login: the login status call runs in the run\'s own home with no secret variable; an API-key run never asks', () => {
  const op = operatorLogin();
  try {
    const { spawn, calls } = fakeCli();
    run({ spawn, env: LOGIN_ENV(op.dir), codexLogin: true });
    const status = calls.find((c) => c.args[0] === 'login');
    assert.deepEqual(status.args, ['login', 'status']);
    assert.equal(status.home, agentRuns(calls)[0].home);
    assert.equal(status.linked, op.file);
    const keyed = fakeCli();
    run({ spawn: keyed.spawn, codexLogin: true });
    assert.equal(keyed.calls.some((c) => c.args[0] === 'login'), false);
    assert.equal(keyed.calls.find((c) => c.args[0] === 'exec').linked, null);
  } finally {
    fs.rmSync(op.dir, { recursive: true, force: true });
  }
});

test('without the flag and without a key, a present auth.json is not used', () => {
  const op = operatorLogin();
  try {
    const { spawn, calls } = fakeCli();
    assert.throws(() => run({ spawn, env: LOGIN_ENV(op.dir) }), /--codex-login/);
    assert.equal(calls.length, 0);
  } finally {
    fs.rmSync(op.dir, { recursive: true, force: true });
  }
});

test('a kept transcript line carrying a JWT-shaped value is redacted', () => {
  const jwt = 'eyJhbGciOiJSUzI1NiJ9.eyJzdWIiOiJ4In0.c2lnbmF0dXJlLWJ5dGVz_-';
  const raw = [done({ id: 'c', type: 'command_execution', command: 'cat x', aggregated_output: `token ${jwt} end` }), TURN_DONE].join('\n');
  const out = run({ spawn: fakeCli({ stdout: raw }).spawn });
  assert.ok(!out.transcript.includes(jwt));
  assert.ok(!out.transcript.includes('eyJzdWIiOiJ4In0'));
  assert.match(out.transcript, /token \[redacted\] end/);
  assert.match(out.transcript, /"cmd|command/);
});

test('a managed preferences file for the CLI, at any depth, stops the run; other files there do not', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'managed-prefs-'));
  try {
    fs.mkdirSync(path.join(root, 'someone'), { recursive: true });
    fs.writeFileSync(path.join(root, 'com.apple.dock.plist'), '');
    assert.deepEqual(managedPreferenceFiles(root), []);
    assert.deepEqual(managedPreferenceFiles(path.join(root, 'missing')), []);
    const ok = fakeCli();
    run({ spawn: ok.spawn, managedRoot: root });
    assert.equal(agentRuns(ok.calls).length, 1);
    fs.writeFileSync(path.join(root, 'someone', 'com.openai.codex.plist'), '');
    assert.deepEqual(managedPreferenceFiles(root), [path.join(root, 'someone', 'com.openai.codex.plist')]);
    const { spawn, calls } = fakeCli();
    assert.throws(() => run({ spawn, managedRoot: root }), /com\.openai\.codex\.plist.*would reach the build/);
    assert.equal(calls.length, 0);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('the server list must be exactly the run\'s own: the lookup server on a lookup arm, none on any other', () => {
  const ok = fakeCli({ listed: ['plus-ds'] });
  run({ spawn: ok.spawn, mcp: LOOKUP });
  const list = ok.calls.find((c) => c.args[0] === 'mcp');
  assert.deepEqual(list.args, ['mcp', 'list', '--json']);
  assert.equal(list.home, agentRuns(ok.calls)[0].home);
  for (const [listed, mcp] of [[[], LOOKUP], [['plus-ds', 'figma'], LOOKUP], [['figma'], NONE]]) {
    const { spawn, calls } = fakeCli({ listed });
    assert.throws(() => run({ spawn, mcp }), /codex mcp list.*expected \[.*\].*that build spends nothing; the batch stops/);
    assert.equal(agentRuns(calls).length, 0);
  }
});

test('a server list the CLI did not give (an error, or not JSON) stops the run, saying so', () => {
  const failed = fakeCli({ listStatus: 2 });
  assert.throws(() => run({ spawn: failed.spawn }), /codex mcp list.*status 2/);
  const garbled = fakeCli({ listOut: 'Name  Command\n' });
  assert.throws(() => run({ spawn: garbled.spawn }), /codex mcp list.*not JSON/);
});

test('the server list must be a JSON array of named entries: an object, a wrapper or a bare string stops the run', () => {
  for (const listOut of ['{}', '{"plus-ds":{}}', '{"servers":[]}', 'null', '["plus-ds"]', '[{"command":"node"}]']) {
    const { spawn, calls } = fakeCli({ listOut });
    assert.throws(() => run({ spawn, mcp: LOOKUP }), /codex mcp list --json printed .*not an array/, listOut);
    assert.equal(agentRuns(calls).length, 0);
  }
});

test('the version and list calls get no secret variable; the agent run gets the key it signs in with', () => {
  const { spawn, calls } = fakeCli();
  run({ spawn, env: { ...KEY, SERVICE_CREDENTIALS: 'fake-creds-0000' } });
  const side = calls.filter((c) => c.args[0] !== 'exec');
  assert.equal(side.length, 2);
  for (const c of side) assert.deepEqual([c.env.OPENAI_API_KEY, c.env.SERVICE_CREDENTIALS, c.env.PATH], [undefined, undefined, '/bin'], c.args.join(' '));
  assert.equal(agentRuns(calls)[0].env.SERVICE_CREDENTIALS, 'fake-creds-0000');
});

test('a run reports the CLI version, keeps the raw stream with the key redacted, and normalizes the output', () => {
  const key = 'test-key-not-real-0123456789';
  const raw = [done({ id: 'c', type: 'command_execution', command: 'env', aggregated_output: `OPENAI_API_KEY=${key}` }), TURN_DONE].join('\n');
  const out = run({ spawn: fakeCli({ stdout: raw }).spawn, env: { OPENAI_API_KEY: key } });
  assert.equal(out.cliVersion, 'codex-cli 0.160.0');
  assert.ok(!out.transcript.includes(key));
  assert.match(out.transcript, /OPENAI_API_KEY=\[redacted\]/);
  assert.equal(JSON.parse(out.stdout.split('\n').at(-1)).type, 'result');
  assert.equal(run({ spawn: fakeCli({ version: '' }).spawn }).cliVersion, null);
});

test('a run that used a subagent, or a server it did not write, fails after the fact', () => {
  const item = (o) => JSON.stringify({ type: 'item.completed', item: o });
  const clean = [item({ type: 'agent_message', text: 'hi' }), item({ type: 'mcp_tool_call', server: 'plus-ds', tool: 'ds_find' })].join('\n');
  assert.deepEqual(offLimitsItems(clean, ['plus-ds']), []);
  assert.deepEqual(offLimitsItems(clean, []), ['mcp_tool_call to plus-ds']);
  const collab = item({ type: 'collab_tool_call', tool: 'spawn_agent' });
  assert.deepEqual(offLimitsItems(`${clean}\n${collab}`, ['plus-ds']), ['collab_tool_call']);
  const { spawn } = fakeCli({ stdout: `${collab}\n${TURN_DONE}` });
  const out = run({ spawn });
  assert.equal(out.status, 1);
  assert.match(out.stderr, /used what the eval turns off: collab_tool_call/);
  assert.notEqual(run({ spawn: fakeCli().spawn }).status, 1);
});

test('a lookup run hands the model the server\'s own instructions, and stops when the server does not answer', () => {
  const { spawn, calls } = fakeCli({ listed: ['plus-ds'] });
  run({ spawn, mcp: LOOKUP });
  assert.match(agentRuns(calls)[0].config, /^developer_instructions = "Start with ds_find\."$/m);
  const shake = calls.find((c) => c.cmd !== 'codex');
  assert.match(shake.input, /"method":"initialize"/);
  assert.equal(Object.keys(shake.env).some((name) => /KEY|TOKEN/.test(name)), false, 'the handshake gets no secret');
  const none = fakeCli();
  run({ spawn: none.spawn });
  assert.equal(/developer_instructions/.test(agentRuns(none.calls)[0].config), false);
  assert.equal(none.calls.some((c) => c.cmd !== 'codex'), false);
  const silent = fakeCli({ listed: ['plus-ds'], handshake: '' });
  assert.throws(() => run({ spawn: silent.spawn, mcp: LOOKUP }), /did not answer an initialize handshake/);
  assert.equal(agentRuns(silent.calls).length, 0);
});

test('an off-limits run reaches the row as an error: the stream ends on an error result', () => {
  const collab = JSON.stringify({ type: 'item.completed', item: { type: 'collab_tool_call', tool: 'spawn_agent' } });
  const out = run({ spawn: fakeCli({ stdout: `${collab}\n${TURN_DONE}` }).spawn });
  const last = JSON.parse(out.stdout.trim().split('\n').at(-1));
  assert.equal(last.type, 'result');
  assert.equal(last.is_error, true);
  const clean = run({ spawn: fakeCli().spawn });
  assert.notEqual(JSON.parse(clean.stdout.trim().split('\n').at(-1)).is_error, true);
});

test('a command that names the sign-in fails the run and its output is never kept', () => {
  const read = JSON.stringify({ type: 'item.completed', item: { type: 'command_execution', command: "/bin/zsh -lc 'cat ~/.codex/auth.json'", aggregated_output: 'opaque-refresh-token-value', exit_code: 0 } });
  const plain = JSON.stringify({ type: 'item.completed', item: { type: 'command_execution', command: "/bin/zsh -lc 'cat AGENTS.md'", aggregated_output: 'rules', exit_code: 0 } });
  assert.deepEqual(offLimitsItems(`${read}\n${plain}`), ['a shell command naming the sign-in']);
  assert.deepEqual(offLimitsItems(plain), []);
  const kept = withoutSignInOutput(`${read}\n${plain}`);
  assert.equal(kept.includes('opaque-refresh-token-value'), false);
  assert.equal(kept.includes('rules'), true);
  const out = run({ spawn: fakeCli({ stdout: `${read}\n${TURN_DONE}` }).spawn });
  assert.equal(out.transcript.includes('opaque-refresh-token-value'), false);
  assert.equal(out.status, 1);
});

test('a sign-in the CLI refreshed by rename is put back over the operator\'s file; a link is left alone', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'codex-refresh-'));
  try {
    const operator = path.join(dir, 'operator');
    const home = path.join(dir, 'run');
    fs.mkdirSync(operator);
    fs.mkdirSync(home);
    fs.writeFileSync(path.join(operator, 'auth.json'), 'old');
    const env = { CODEX_HOME: operator };
    fs.symlinkSync(path.join(operator, 'auth.json'), path.join(home, 'auth.json'));
    assert.equal(keepRefreshedSignIn(home, env, () => {}), false);
    assert.equal(fs.readFileSync(path.join(operator, 'auth.json'), 'utf8'), 'old');
    fs.rmSync(path.join(home, 'auth.json'));
    fs.writeFileSync(path.join(home, 'auth.json'), 'refreshed');
    assert.equal(keepRefreshedSignIn(home, env, () => {}), true);
    assert.equal(fs.readFileSync(path.join(operator, 'auth.json'), 'utf8'), 'refreshed');
    assert.equal(keepRefreshedSignIn(path.join(dir, 'none'), env, () => {}), false);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('the handshake answer is the line with the request id, past any log line', () => {
  const answer = JSON.stringify({ jsonrpc: '2.0', id: 1, result: { instructions: 'Start with ds_find.' } });
  const { spawn, calls } = fakeCli({ listed: ['plus-ds'], handshake: `starting up\n{"jsonrpc":"2.0","method":"log"}\n${answer}\n` });
  run({ spawn, mcp: LOOKUP });
  assert.match(agentRuns(calls)[0].config, /^developer_instructions = "Start with ds_find\."$/m);
});
