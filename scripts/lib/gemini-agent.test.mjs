import { test } from 'node:test';
import assert from 'node:assert/strict';

import { claudeToolUse, keylessEnv, redactSecrets, SECRET_NAME, SECRET_SHELL_EXCLUDES, estimateGeminiCost, excludesOf, geminiAuth, geminiSettings, isGemini, MAX_TURNS, runGemini, toClaudeStream, vertexBudget, vertexMissing } from './gemini-agent.mjs';

const line = (o) => JSON.stringify(o);

test('a gemini model name picks the Gemini builder', () => {
  assert.equal(isGemini('gemini-3.8-flash'), true);
  assert.equal(isGemini('sonnet'), false);
});

test('a Gemini run needs the Vertex variables', () => {
  assert.deepEqual(vertexMissing({ GOOGLE_GENAI_USE_VERTEXAI: 'true' }), ['GOOGLE_CLOUD_PROJECT', 'GOOGLE_APPLICATION_CREDENTIALS']);
});

test('a Gemini run signs in on Vertex when its variables are all set, else with an API key, else not at all', () => {
  const vertex = { GOOGLE_GENAI_USE_VERTEXAI: 'true', GOOGLE_CLOUD_PROJECT: 'p', GOOGLE_APPLICATION_CREDENTIALS: '/k.json' };
  assert.equal(geminiAuth({ ...vertex, GEMINI_API_KEY: 'k' }), 'vertex-ai');
  assert.equal(geminiAuth({ GOOGLE_GENAI_USE_VERTEXAI: 'true', GEMINI_API_KEY: 'k' }), 'gemini-api-key');
  assert.equal(geminiAuth({}), null);
  assert.equal(geminiSettings({ auth: 'gemini-api-key' }).security.auth.selectedType, 'gemini-api-key');
});

test('Claude denials become Gemini excludes; read denials drop out', () => {
  assert.deepEqual(excludesOf(['Skill', 'Agent', 'WebFetch', 'WebSearch', 'Write', 'Bash'], ['Read(/x/**)', 'Bash(npm run check:ds-usage:*)']), [
    'activate_skill',
    'web_fetch',
    'google_web_search',
    'write_file',
    'run_shell_command',
    'run_shell_command(npm run check:ds-usage)',
  ]);
});

test('settings load AGENTS.md, skip folder trust, pin the 120-turn hard-task cap, and carry the lookup server', () => {
  const s = geminiSettings({ mcpConfig: JSON.stringify({ mcpServers: { 'plus-ds': { type: 'stdio', command: 'node', args: ['/c/scripts/ds-mcp.mjs'] } } }), exclude: ['web_fetch'] });
  assert.deepEqual(s.context.fileName, ['AGENTS.md']);
  assert.equal(s.security.auth.selectedType, 'vertex-ai');
  assert.equal(s.security.folderTrust.enabled, false);
  assert.equal(MAX_TURNS, 120);
  assert.equal(s.model.maxSessionTurns, 120);
  assert.deepEqual(s.mcpServers, { 'plus-ds': { command: 'node', args: ['/c/scripts/ds-mcp.mjs'] } });
  assert.deepEqual(s.tools.exclude, ['web_fetch']);
});

test('settings turn on the CLI\'s own redaction of secret variables from tool shells', () => {
  assert.deepEqual(geminiSettings().security.environmentVariableRedaction, { enabled: true });
});

test('Gemini tools map to the Claude tools the read set and reach checks know', () => {
  assert.deepEqual(claudeToolUse('read_file', { file_path: 'a/b.md' }, '/copy'), [{ type: 'tool_use', name: 'Read', input: { file_path: '/copy/a/b.md' } }]);
  assert.equal(claudeToolUse('run_shell_command', { command: 'ls' }, '/copy')[0].name, 'Bash');
  assert.equal(claudeToolUse('ds_find', { query: 'x' }, '/copy')[0].name, 'mcp__plus-ds__ds_find');
  assert.equal(claudeToolUse('plus-ds__ds_get', {}, '/copy')[0].name, 'mcp__plus-ds__ds_get');
});

test('the lookup tools map under every name shape the CLI has used; another MCP tool keeps its raw name', () => {
  // 0.72.0 names an MCP tool `mcp_<server>_<tool>` (generateValidName in the CLI's mcp-tool module).
  for (const name of ['ds_find', 'mcp__plus-ds__ds_find', 'plus-ds__ds_find', 'mcp_plus-ds_ds_find']) {
    assert.deepEqual(claudeToolUse(name, { query: 'x' }, '/copy'), [{ type: 'tool_use', name: 'mcp__plus-ds__ds_find', input: { query: 'x' } }], name);
  }
  assert.equal(claudeToolUse('mcp_plus-ds_ds_check', {}, '/copy')[0].name, 'mcp__plus-ds__ds_check');
  assert.equal(claudeToolUse('mcp_other_lookup', {}, '/copy')[0].name, 'mcp_other_lookup');
});

test('a tool name no case recognizes is kept raw and marked unmapped, whatever its spelling', () => {
  for (const name of ['plus_ds_ds_find', 'other__x', 'mcp_other_lookup', 'web_fetch']) {
    assert.deepEqual(claudeToolUse(name, { q: 1 }, '/copy'), [{ type: 'tool_use', name, input: { q: 1 }, unmapped: true }], name);
  }
  assert.equal(claudeToolUse('mcp_plus-ds_ds_find', {}, '/copy')[0].unmapped, undefined);
  assert.equal(claudeToolUse('read_file', { file_path: 'a' }, '/copy')[0].unmapped, undefined);
});

const LISTED = '✓ plus-ds: node /copy/scripts/ds-mcp.mjs (stdio) - Connected\n';
const LOOKUP = { mcpConfig: JSON.stringify({ mcpServers: { 'plus-ds': { type: 'stdio', command: 'node', args: ['/copy/scripts/ds-mcp.mjs'] } } }) };
/** A spawn that answers `--version`, `mcp list` and the agent run, and records each call. */
const fakeCli = ({ list = LISTED, stdout = line({ type: 'result', status: 'success', stats: {} }), version = '0.72.0\n' } = {}) => {
  const calls = [];
  const spawn = (cmd, args, opts) => {
    calls.push({ cmd, args, env: opts.env, home: opts.env?.GEMINI_CLI_HOME });
    if (args[0] === '--version') return { status: 0, stdout: version, stderr: '' };
    if (args[0] === 'mcp') return { status: 0, stdout: '', stderr: `Configured MCP servers:\n\n${list}` };
    return { status: 0, stdout, stderr: '' };
  };
  return { spawn, calls };
};
const agentRuns = (calls) => calls.filter((c) => c.args.includes('-p'));

test('a lookup run asks the CLI to list the server first, in the run\'s own settings, and runs when it is connected', () => {
  const { spawn, calls } = fakeCli();
  runGemini({ cwd: '/copy', prompt: 'go', model: 'gemini-3.8-flash', readOnly: false, disallowed: [], deny: [], mcp: LOOKUP, spawn, env: {} });
  const list = calls.find((c) => c.args[0] === 'mcp');
  assert.deepEqual(list.args, ['mcp', 'list']);
  assert.equal(list.home, agentRuns(calls)[0].home);
  assert.equal(agentRuns(calls).length, 1);
});

test('a lookup run fails before the agent starts when the CLI does not list the server as connected', () => {
  for (const list of ['✗ plus-ds: node /copy/scripts/ds-mcp.mjs (stdio) - Disconnected\n', '']) {
    const { spawn, calls } = fakeCli({ list });
    assert.throws(() => runGemini({ cwd: '/copy', prompt: 'go', model: 'gemini-3.8-flash', readOnly: false, disallowed: [], deny: [], mcp: LOOKUP, spawn, env: {} }), /does not report plus-ds connected.*that build spends nothing; the batch stops/);
    assert.equal(agentRuns(calls).length, 0);
  }
});

test('a list call that never ran (no CLI, a timeout) says so, rather than reading as a server not connected', () => {
  const spawn = (cmd, args) => (args[0] === 'mcp' ? { status: null, stdout: '', stderr: '', error: new Error('spawnSync gemini ETIMEDOUT') } : { status: 0, stdout: '0.72.0', stderr: '' });
  assert.throws(() => runGemini({ cwd: '/copy', prompt: 'go', model: 'gemini-3.8-flash', readOnly: false, disallowed: [], deny: [], mcp: LOOKUP, spawn, env: {} }), /ETIMEDOUT.*status null|status null.*ETIMEDOUT/s);
});

test('the version and list calls get no secret variable; the agent run gets the key it signs in with', () => {
  const { spawn, calls } = fakeCli();
  runGemini({ cwd: '/copy', prompt: 'go', model: 'gemini-3.8-flash', readOnly: false, disallowed: [], deny: [], mcp: LOOKUP, spawn, env: { GEMINI_API_KEY: 'fake-key-for-test-0000', SERVICE_CREDENTIALS: 'fake-creds-0000', PATH: '/bin' } });
  for (const c of calls.filter((c) => c.args[0] === '--version' || c.args[0] === 'mcp')) {
    assert.deepEqual([c.env.GEMINI_API_KEY, c.env.SERVICE_CREDENTIALS, c.env.PATH], [undefined, undefined, '/bin'], c.args.join(' '));
  }
  assert.equal(calls.filter((c) => c.args[0] === '--version' || c.args[0] === 'mcp').length, 2);
  assert.equal(agentRuns(calls)[0].env.GEMINI_API_KEY, 'fake-key-for-test-0000');
});

test('a run without the lookup does not ask for the server list', () => {
  const { spawn, calls } = fakeCli({ list: '' });
  runGemini({ cwd: '/copy', prompt: 'go', model: 'gemini-3.8-flash', readOnly: true, disallowed: [], deny: [], mcp: { mcpConfig: '{"mcpServers":{}}' }, spawn, env: {} });
  assert.equal(calls.filter((c) => c.args[0] === 'mcp').length, 0);
});

test('a run reports the CLI version it ran on, and null when the CLI gives none', () => {
  assert.equal(runGemini({ cwd: '/copy', prompt: 'go', model: 'gemini-3.8-flash', readOnly: true, disallowed: [], deny: [], mcp: { mcpConfig: '{"mcpServers":{}}' }, spawn: fakeCli().spawn, env: {} }).cliVersion, '0.72.0');
  assert.equal(runGemini({ cwd: '/copy', prompt: 'go', model: 'gemini-3.8-flash', readOnly: true, disallowed: [], deny: [], mcp: { mcpConfig: '{"mcpServers":{}}' }, spawn: fakeCli({ version: '' }).spawn, env: {} }).cliVersion, null);
});

test('a run keeps the raw event stream as its transcript, with the API key never in it', () => {
  const key = 'test-key-not-real-0123456789';
  const raw = [line({ type: 'tool_use', tool_name: 'run_shell_command', parameters: { command: 'env' } }), line({ type: 'tool_result', status: 'success', output: `GEMINI_API_KEY=${key}` }), line({ type: 'result', status: 'success', stats: {} })].join('\n');
  const out = runGemini({ cwd: '/copy', prompt: 'go', model: 'gemini-3.8-flash', readOnly: false, disallowed: [], deny: [], mcp: { mcpConfig: '{"mcpServers":{}}' }, spawn: fakeCli({ stdout: raw }).spawn, env: { GEMINI_API_KEY: key } });
  assert.ok(!out.transcript.includes(key));
  assert.match(out.transcript, /run_shell_command/);
  assert.match(out.transcript, /GEMINI_API_KEY=\[redacted\]/);
  // Nothing to hide: the stream is kept as it came.
  assert.equal(runGemini({ cwd: '/copy', prompt: 'go', model: 'gemini-3.8-flash', readOnly: false, disallowed: [], deny: [], mcp: { mcpConfig: '{"mcpServers":{}}' }, spawn: fakeCli({ stdout: raw }).spawn, env: {} }).transcript, raw);
});

test('redaction catches secrets under other names, JSON-escaped values, URL passwords and private-key blocks', () => {
  const pem = '-----BEGIN PRIVATE KEY-----\nMIIEfakefakefake\nabc123\n-----END PRIVATE KEY-----';
  const raw = [
    line({ type: 'tool_result', output: 'DATABASE_URL=postgres://app:hunter2pw@db.local:5432/x' }),
    line({ type: 'tool_result', output: 'odd=say"q\\back"end' }),
    line({ type: 'tool_result', output: `{"private_key": ${JSON.stringify(pem)}}` }),
    line({ type: 'tool_result', output: pem }),
    line({ type: 'tool_result', output: 'SERVICE_CREDENTIALS=creds-value-0000' }),
  ].join('\n');
  const env = { ODD_SECRET: 'say"q\\back"end', SERVICE_CREDENTIALS: 'creds-value-0000' };
  const out = redactSecrets(raw, env);
  for (const leak of ['hunter2pw', 'q\\\\back', 'MIIEfakefakefake', 'abc123', 'creds-value-0000']) assert.ok(!out.includes(leak), leak);
  assert.match(out, /postgres:\/\/app:\[redacted\]@db\.local/);
  assert.equal(redactSecrets('nothing here', env), 'nothing here');
});

test('a Gemini transcript becomes Claude stream-json with turns, final text and tokens', () => {
  const stdout = [
    line({ type: 'init', model: 'gemini-3.8-flash' }),
    line({ type: 'message', role: 'assistant', content: 'Looking.', delta: true }),
    line({ type: 'tool_use', tool_name: 'read_file', parameters: { file_path: 'a.txt' } }),
    line({ type: 'tool_use', tool_name: 'glob', parameters: { pattern: '*.jsx' } }),
    line({ type: 'tool_result', status: 'success' }),
    line({ type: 'tool_use', tool_name: 'write_file', parameters: { file_path: 'b.txt', content: 'x' } }),
    line({ type: 'message', role: 'assistant', content: '{"gap_named":', delta: true }),
    line({ type: 'message', role: 'assistant', content: ' true}', delta: true }),
    line({ type: 'result', status: 'success', stats: { input_tokens: 100, input: 60, cached: 40, output_tokens: 7 } }),
  ].join('\n');
  const events = toClaudeStream(stdout, '/copy').split('\n').map((l) => JSON.parse(l));
  assert.equal(events.filter((e) => e.type === 'assistant').length, 3);
  const result = events.at(-1);
  assert.equal(result.type, 'result');
  assert.equal(result.is_error, false);
  assert.equal(result.result, '{"gap_named": true}');
  assert.equal(result.num_turns, 3);
  assert.deepEqual(result.usage, { input_tokens: 60, output_tokens: 7, cache_read_input_tokens: 40, cache_creation_input_tokens: 0 });
  assert.equal(result.total_cost_usd, null);
});

test('a failed Gemini run is an error result', () => {
  const events = toClaudeStream(line({ type: 'result', status: 'error', error: { message: 'quota' } }), '/c').split('\n').map((l) => JSON.parse(l));
  assert.equal(events[0].is_error, true);
  assert.match(events[0].result, /quota/);
});

test('runGemini isolates settings in GEMINI_CLI_HOME and normalizes the output', () => {
  let seen;
  const spawn = (cmd, args, opts) => {
    seen = { cmd, args, home: opts.env.GEMINI_CLI_HOME };
    return { status: 0, stdout: line({ type: 'result', status: 'success', stats: {} }), stderr: '' };
  };
  const out = runGemini({ cwd: '/copy', prompt: 'go', model: 'gemini-3.8-flash', readOnly: true, disallowed: ['WebFetch'], deny: [], mcp: { mcpConfig: '{"mcpServers":{}}' }, spawn, env: {} });
  assert.equal(seen.cmd, 'gemini');
  assert.ok(seen.args.includes('--sandbox'));
  assert.notEqual(seen.home, undefined);
  assert.equal(JSON.parse(out.stdout).type, 'result');
});

test('an API-key run reaches the CLI with the key and no Vertex variable', () => {
  let seen;
  const spawn = (cmd, args, opts) => {
    seen = opts.env;
    return { status: 0, stdout: line({ type: 'result', status: 'success', stats: {} }), stderr: '' };
  };
  runGemini({ cwd: '/copy', prompt: 'go', model: 'gemini-3.8-flash', readOnly: true, disallowed: [], deny: [], mcp: { mcpConfig: '{"mcpServers":{}}' }, spawn, env: { GEMINI_API_KEY: 'k', GOOGLE_GENAI_USE_VERTEXAI: 'true', GOOGLE_CLOUD_LOCATION: 'global', PATH: '/bin' } });
  assert.deepEqual([seen.GEMINI_API_KEY, seen.GOOGLE_GENAI_USE_VERTEXAI, seen.GOOGLE_CLOUD_LOCATION, seen.PATH], ['k', undefined, undefined, '/bin']);
});

test('Vertex output includes reasoning tokens omitted by the CLI candidate count', () => {
  const result = JSON.parse(toClaudeStream(line({ type: 'result', status: 'success', stats: { input_tokens: 100, input: 60, cached: 40, output_tokens: 7, total_tokens: 132 } }), '/c'));
  assert.equal(result.usage.output_tokens, 32);
});

test('Vertex estimates use separate uncached, cached and billable output counts', () => {
  assert.equal(estimateGeminiCost({ input_tokens: 1_000_000, cache_read_tokens: 2_000_000, output_tokens: 100_000 }), 1.275);
  assert.equal(estimateGeminiCost({ input_tokens: 0, cache_read_tokens: 0, output_tokens: 0 }), 0);
  assert.equal(estimateGeminiCost({ input_tokens: null, output_tokens: null }), null);
});

test('Vertex budget reserves the next run and stops on missing usage', () => {
  const rows = [{ model: 'sonnet', cost_usd: 100 }, { model: 'gemini-3.8-flash', estimated_cost_usd: 34.5 }];
  assert.equal(vertexBudget(rows).can_start, true);
  assert.equal(vertexBudget([...rows, { model: 'gemini-3.8-flash', estimated_cost_usd: 1 }]).can_start, false);
  assert.equal(vertexBudget([{ model: 'gemini-3.8-flash', input_tokens: null, output_tokens: null }]).can_start, false);
  assert.equal(vertexBudget(rows).spent, 34.5);
  // A round counts its own rows: an earlier round's spend does not hold it.
  const rounds = [{ model: 'gemini-3.8-flash', date: '2026-11-13T00:00:00.000Z', estimated_cost_usd: 59 }, { model: 'gemini-3.8-flash', date: '2026-12-05T00:00:00.000Z', estimated_cost_usd: 2 }];
  assert.equal(vertexBudget(rounds).can_start, false);
  assert.deepEqual(vertexBudget(rounds, 45, 10, '2026-12-04'), { spent: 2, remaining: 43, unknown: 0, can_start: true });
  assert.equal(vertexBudget([...rounds, { model: 'gemini-3.8-flash', estimated_cost_usd: 5 }], 45, 10, '2026-12-04').spent, 7);
});

test('redactSecrets knows an OpenAI key by its shape, whatever variable held it', () => {
  const plain = `sk-${'a1B2'.repeat(6)}`;
  const project = `sk-proj-${'x_Y-9'.repeat(8)}`;
  const out = redactSecrets(`one ${plain} two ${project} three`, {});
  assert.equal(out, 'one [redacted] two [redacted] three');
  // Ordinary text that merely contains `sk-` or a short run is left alone.
  assert.equal(redactSecrets('task-force sk-short and risk-assessment-notes-are-long-words', {}), 'task-force sk-short and risk-assessment-notes-are-long-words');
});

test('the secret-name pattern and the shell excludes are built from one list; the keyless environment drops every secret-named variable', () => {
  for (const name of ['MY_KEY', 'A_TOKEN', 'SECRET_X', 'DB_PASSWORD', 'PASSWD', 'AUTH_URL', 'GH_CREDENTIAL', 'CREDS', 'PRIVATE_X', 'CERT_PATH', 'GH_PAT']) {
    assert.ok(SECRET_NAME.test(name), name);
    assert.ok(SECRET_SHELL_EXCLUDES.some((glob) => (glob.startsWith('*') && glob.endsWith('*') ? name.toUpperCase().includes(glob.slice(1, -1)) : name.toUpperCase().endsWith(glob.slice(1)))), `${name} has a shell exclude`);
  }
  assert.deepEqual(keylessEnv({ PATH: '/bin', OPENAI_API_KEY: 'k', SERVICE_CREDENTIALS: 'c', HOME: '/h' }), { PATH: '/bin', HOME: '/h' });
});
