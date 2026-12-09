/**
 * The ds-usage eval's OpenAI CLI builder: a `codex exec --json` run, reported
 * in the shape `claude -p --output-format stream-json` prints, so the eval
 * scores, reads and flags a Codex run with the same code as a Claude one.
 *
 * A model from the CLI's bundled catalog (`CODEX_MODELS`, read from
 * codex-cli 0.160.0) runs here. The run signs in with an API key from the
 * caller's environment (`CODEX_API_KEY`, else `OPENAI_API_KEY`) and nothing
 * else, so every Codex run bills per token.
 *
 * Isolation, each property with what enforces it:
 *
 * - No user-level config, rules, memory, skills, hooks, MCP servers or
 *   sign-in reach the build. `CODEX_HOME` points at a fresh folder per run,
 *   deleted afterwards; the CLI reads `config.toml`, `AGENTS.md`, `rules/`,
 *   skills, hooks, memories and its stored sign-in from there. The run writes
 *   that folder's `config.toml` itself. `--ephemeral` keeps session files
 *   off disk, and `history.persistence = "none"`.
 * - No system or managed layer adds to it. The run stops when
 *   `/etc/codex/config.toml`, `managed_config.toml` or `requirements.toml`
 *   exists (`SYSTEM_CONFIG`). A macOS managed profile is not checked.
 * - No project layer beyond AGENTS.md. A copy's `.codex/config.toml` or
 *   `.codex/rules` stops the run. Its `.codex/hooks.json` stays: the CLI runs
 *   a hook only once trusted, the fresh home trusts none, and the run passes
 *   no `--dangerously-bypass-hook-trust`.
 * - Every key the run sets is one the CLI knows: `--strict-config` fails the
 *   run, before any model call, on a field this CLI version does not
 *   recognize.
 * - The build writes only inside its copy: `-s workspace-write`, with
 *   `sandbox_workspace_write` allowing no network, no `$TMPDIR`, no `/tmp`
 *   and no extra root; `-C` sets the copy as the working root. A judge runs
 *   `-s read-only`. No one is asked to approve anything:
 *   `approval_policy = "never"`.
 * - The denied reads: Codex has no file-read tool, so every read goes
 *   through its shell, which the sandbox lets read anywhere. A shell read
 *   past the copy is caught afterwards by `reachedCheckout`, as a Bash read
 *   is on Claude and Gemini; nothing denies it up front.
 * - An arm's own denials (`codexDenials`): a shell prefix
 *   (`Bash(npm run check:ds-usage:*)`) becomes a `forbidden` prefix rule in
 *   the run's `rules/default.rules`; a read denial holds only when the copy
 *   lacks the path. Any other denial stops the run, naming it.
 * - The eval's disallowed tools: web search off (`web_search = "disabled"`,
 *   and no network in the sandbox); subagents off (`features.multi_agent`);
 *   skills off (`skills.include_instructions`, `skills.bundled.enabled`).
 * - A lookup arm gets the copy's own `plus-ds` server and no other:
 *   `[mcp_servers]` holds that one entry, and before the agent starts
 *   `codex mcp list --json`, in the run's own home, must list exactly the
 *   servers the run wrote (none on any other arm).
 * - Secrets stay out of the agent's shells and the kept stream:
 *   `shell_environment_policy` keeps the CLI's default excludes and adds the
 *   secret-name list; the version and list calls get no secret variable;
 *   the raw stream is kept with every secret redacted.
 *
 * Proven only against a fake spawn: the config keys and values (beyond
 * `--strict-config` accepting their names), the rule syntax, the event
 * shapes, the token fields and the `mcp list --json` shape were read from the
 * installed CLI's help and binary, not from a run. `docs/evals/ds-usage.md`
 * § Run it on the OpenAI CLI lists what the first live run must confirm.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { redactSecrets, SECRET_NAME } from './gemini-agent.mjs';

/** The slugs in codex-cli 0.160.0's bundled model catalog that the eval accepts. */
export const CODEX_MODELS = ['gpt-6.1-sol', 'gpt-6-sol', 'gpt-6-astra', 'gpt-6-luna', 'gpt-5.6-sol', 'gpt-5.6-terra', 'gpt-5.6-luna', 'gpt-5.5'];
export const isCodex = (model) => /^gpt-/i.test(String(model ?? ''));

/**
 * USD per million tokens, OpenAI API standard tier, as third-party price
 * trackers reported it on 2026-12-09 (not read from OpenAI's own page);
 * estimates, not invoices. A model with no row has an unknown cost.
 */
export const CODEX_PRICE = { 'gpt-6-sol': { input: 2, cached: 0.2, cache_write: 2.5, output: 10, per: 1_000_000 } };

/** One normalized usage receipt (`usageOf`'s shape) at the model's price; null when either is missing, never free. */
export function estimateCodexCost(model, usage) {
  const price = CODEX_PRICE[model];
  if (!price || usage?.input_tokens == null || usage?.output_tokens == null) return null;
  return Number(((usage.input_tokens * price.input +
    (usage.cache_read_tokens ?? 0) * price.cached +
    (usage.cache_creation_tokens ?? 0) * price.cache_write +
    usage.output_tokens * price.output) / price.per).toFixed(8));
}

/** How a Codex run signs in, read from the environment, or null when it cannot. */
export const codexAuth = (env) => (env.CODEX_API_KEY ? 'codex-api-key' : env.OPENAI_API_KEY ? 'openai-api-key' : null);

/** The agent's environment: one key (the CLI refuses several), the run's own home, no access token. */
export function codexEnv(env, home) {
  const drop = ['CODEX_ACCESS_TOKEN', 'CODEX_HOME', 'CODEX_SQLITE_HOME', ...(env.CODEX_API_KEY ? ['OPENAI_API_KEY'] : [])];
  return { ...Object.fromEntries(Object.entries(env).filter(([name]) => !drop.includes(name))), CODEX_HOME: home };
}

/** Config layers outside the run's home that the CLI would merge into it. */
export const SYSTEM_CONFIG = ['/etc/codex/config.toml', '/etc/codex/managed_config.toml', '/etc/codex/requirements.toml'];
/** Project layers in a copy that would reach the build. */
const PROJECT_CONFIG = ['.codex/config.toml', '.codex/rules'];

/** Claude tools the run's config turns off, and the ones only a read-only sandbox does. */
const OFF_BY_CONFIG = ['Skill', 'Agent', 'Task', 'WebFetch', 'WebSearch', 'NotebookEdit'];
const OFF_READ_ONLY = ['Write', 'Edit', 'Bash'];

/**
 * Claude denials as Codex enforcement: `rules` (prefix rules to forbid) and
 * `refused` (what the CLI cannot enforce, each with why).
 */
export function codexDenials({ disallowed = [], deny = [], readOnly = false, exists = fs.existsSync }) {
  const rules = [];
  const refused = [];
  for (const name of disallowed) {
    if (!OFF_BY_CONFIG.includes(name) && !(readOnly && OFF_READ_ONLY.includes(name))) refused.push(`${name} (no Codex equivalent)`);
  }
  for (const rule of deny) {
    const shell = /^Bash\((.*?)(?::\*)?\)$/.exec(rule);
    const read = /^Read\(\/(\/.*?)(?:\/\*\*)?\)$/.exec(rule);
    if (shell) rules.push(shell[1].split(/\s+/).filter(Boolean));
    else if (read) {
      if (exists(read[1])) refused.push(`${rule} (the copy has ${read[1]}; Codex reads through its shell, which no rule stops)`);
    } else refused.push(`${rule} (no Codex equivalent)`);
  }
  return { rules, refused };
}

/** Variable-name globs the agent's shells never inherit, beside the CLI's own KEY/SECRET/TOKEN excludes. */
const SHELL_EXCLUDES = ['*KEY*', '*TOKEN*', '*SECRET*', '*PASSWORD*', '*PASSWD*', '*AUTH*', '*CREDENTIAL*', '*CREDS*', '*PRIVATE*', '*CERT*', '*_PAT'];

const toml = (v) => (Array.isArray(v) ? `[${v.map(toml).join(', ')}]` : JSON.stringify(v));

/** The `config.toml` a run's `CODEX_HOME` holds. */
export function codexConfig({ mcpConfig = '{"mcpServers":{}}', readOnly = false } = {}) {
  const { mcpServers = {} } = JSON.parse(mcpConfig);
  const servers = Object.entries(mcpServers).flatMap(([name, s]) => ['', `[mcp_servers.${toml(name)}]`, `command = ${toml(s.command)}`, `args = ${toml(s.args ?? [])}`]);
  return [
    'approval_policy = "never"',
    `sandbox_mode = "${readOnly ? 'read-only' : 'workspace-write'}"`,
    'web_search = "disabled"',
    'project_doc_max_bytes = 1048576',
    'project_doc_fallback_filenames = []',
    'check_for_update_on_startup = false',
    '',
    '[sandbox_workspace_write]',
    'network_access = false',
    'exclude_tmpdir_env_var = true',
    'exclude_slash_tmp = true',
    'writable_roots = []',
    '',
    '[features]',
    'multi_agent = false',
    '',
    '[skills]',
    'include_instructions = false',
    '',
    '[skills.bundled]',
    'enabled = false',
    '',
    '[history]',
    'persistence = "none"',
    '',
    '[shell_environment_policy]',
    'inherit = "all"',
    'ignore_default_excludes = false',
    `exclude = ${toml(SHELL_EXCLUDES)}`,
    ...servers,
    '',
  ].join('\n');
}

const abs = (p, cwd) => (p == null ? p : path.isAbsolute(p) ? p : path.join(cwd, p));

/** The script inside a `bash -lc '…'` (or zsh, sh) wrapper; any other command as given. */
const unwrap = (command) => {
  const text = Array.isArray(command) ? command.join(' ') : String(command ?? '');
  const m = /^(?:\S*\/)?(?:bash|zsh|sh)\s+-l?c\s+(['"])([\s\S]*)\1\s*$/.exec(text.trim());
  return m ? m[2] : text;
};

const READERS = ['cat', 'head', 'tail', 'nl', 'sed', 'less', 'more', 'bat'];

/** The files a shell script reads with a plain reader (`cat`, `sed -n`, `head`, `nl`…), as paths on the copy. */
export function readsOf(script, cwd) {
  const files = [];
  for (const segment of String(script ?? '').split(/&&|\|\||[;|\n]/)) {
    const tokens = [...segment.matchAll(/'([^']*)'|"((?:\\.|[^"\\])*)"|(\S+)/g)].map((m) => m[1] ?? m[2] ?? m[3]);
    const [cmd, ...rest] = tokens;
    if (!READERS.includes(cmd)) continue;
    const args = [];
    let hasScript = false;
    for (let i = 0; i < rest.length; i += 1) {
      const t = rest[i];
      if (/^\d*[<>]/.test(t)) break;
      if ((cmd === 'head' || cmd === 'tail') && (t === '-n' || t === '-c')) i += 1;
      else if (cmd === 'sed' && t === '-e') {
        hasScript = true;
        i += 1;
      } else if (!t.startsWith('-')) args.push(t);
    }
    files.push(...(cmd === 'sed' && !hasScript ? args.slice(1) : args).map((p) => abs(p, cwd)));
  }
  return files;
}

/** One Codex item as the Claude `tool_use` parts it corresponds to; none for a message or reasoning. */
export function claudeToolUse(item, cwd) {
  switch (item?.type) {
    case 'agent_message':
    case 'reasoning':
    case 'todo_list':
    case 'error':
      return [];
    case 'command_execution': {
      const command = unwrap(item.command);
      return [{ type: 'tool_use', name: 'Bash', input: { command } }, ...readsOf(command, cwd).map((file_path) => ({ type: 'tool_use', name: 'Read', input: { file_path } }))];
    }
    case 'file_change':
      return (item.changes ?? []).map((c) => ({ type: 'tool_use', name: c.kind === 'add' ? 'Write' : 'Edit', input: { file_path: abs(c.path, cwd) } }));
    case 'mcp_tool_call': {
      const ds = item.server === 'plus-ds' && /^ds_[a-z]+$/.test(item.tool ?? '');
      return [{ type: 'tool_use', name: `mcp__${item.server}__${item.tool}`, input: item.arguments ?? {}, ...(ds ? {} : { unmapped: true }) }];
    }
    default: {
      // A tool the mapping does not know (web search, a collaboration call) is kept raw, so the read set records it.
      const { id: _id, type, status: _status, ...input } = item ?? {};
      return [{ type: 'tool_use', name: `codex_${type}`, input, unmapped: true }];
    }
  }
}

/**
 * A `codex exec --json` event stream as `claude` stream-json lines: each tool
 * call an assistant `tool_use` (an item seen started and completed counted
 * once), and one `result` event with the final message, the turns (model
 * steps that ended in tool calls, plus the last) and the token counts. The
 * CLI reports no cost, so `total_cost_usd` is null.
 */
export function toClaudeStream(stdout, cwd) {
  const lines = [];
  const seen = new Set();
  let text = '';
  let turns = 0;
  let inTools = false;
  let afterTools = false;
  let usage = null;
  let failure = null;
  const errors = [];
  for (const raw of String(stdout ?? '').split('\n')) {
    let e;
    try {
      e = JSON.parse(raw);
    } catch {
      continue;
    }
    if (!e || typeof e !== 'object') continue;
    if ((e.type === 'item.started' || e.type === 'item.completed') && e.item) {
      const { item } = e;
      if (item.type === 'agent_message') {
        if (e.type !== 'item.completed') continue;
        if (afterTools) text = '';
        afterTools = false;
        inTools = false;
        text += item.text ?? '';
        continue;
      }
      if (item.type === 'reasoning') {
        inTools = false;
        continue;
      }
      if (item.id != null) {
        if (seen.has(item.id)) continue;
        seen.add(item.id);
      }
      const parts = claudeToolUse(item, cwd);
      if (!parts.length) continue;
      if (!inTools) turns += 1;
      inTools = true;
      afterTools = true;
      lines.push({ type: 'assistant', message: { content: parts } });
    } else if (e.type === 'turn.completed') {
      const u = e.usage ?? {};
      const add = (a, b) => (b == null ? a : (a ?? 0) + b);
      usage = {
        input: add(usage?.input, u.input_tokens),
        cached: add(usage?.cached, u.cached_input_tokens),
        written: add(usage?.written, u.cache_write_input_tokens),
        output: add(usage?.output, u.output_tokens),
        reasoning: add(usage?.reasoning, u.reasoning_output_tokens),
      };
    } else if (e.type === 'turn.failed') failure = e.error?.message ?? JSON.stringify(e.error ?? e);
    else if (e.type === 'error') errors.push(e.message);
  }
  if (failure || usage) {
    lines.push({
      type: 'result',
      is_error: Boolean(failure),
      result: failure ? `codex turn failed: ${[failure, ...errors].join('; ').slice(0, 2000)}` : text,
      num_turns: turns + 1,
      usage: {
        input_tokens: usage?.input == null ? null : usage.input - (usage.cached ?? 0),
        output_tokens: usage?.output ?? null,
        cache_read_input_tokens: usage?.cached ?? null,
        cache_creation_input_tokens: usage?.written ?? 0,
        reasoning_output_tokens: usage?.reasoning ?? null,
      },
      total_cost_usd: null,
    });
  }
  return lines.map((l) => JSON.stringify(l)).join('\n');
}

const stop = (why) => new Error(`${why}; that build spends nothing; the batch stops`);

/** The server names `codex mcp list --json` reports in the run's home; throws when the call gave no list. */
function listedServers({ spawn, cwd, env }) {
  const out = spawn('codex', ['mcp', 'list', '--json'], { cwd, encoding: 'utf8', input: '', timeout: 2 * 60 * 1000, env });
  if (out?.error || out?.status !== 0) throw stop(`codex mcp list (status ${out?.status ?? null}${out?.error ? `, ${out.error.message}` : ''}) gave no server list`);
  let parsed;
  try {
    parsed = JSON.parse(out.stdout);
  } catch {
    throw stop('codex mcp list --json printed something that is not JSON');
  }
  const list = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.servers) ? parsed.servers : Object.keys(parsed ?? {}).map((name) => ({ name }));
  return list.map((s) => (typeof s === 'string' ? s : s?.name)).sort();
}

/**
 * Spawn one Codex run in `cwd`. `spawn` is `spawnSync`'s shape; `exists`
 * checks a path (the system and project layers, an arm's read denials).
 * Returns the spawn result with `stdout` in Claude's stream-json shape, the
 * CLI's version (`cliVersion`), and the raw event stream with every secret
 * value in `env` redacted (`transcript`). Anything the run cannot hold
 * throws before the agent starts.
 */
export function runCodex({ cwd, prompt, model, readOnly, disallowed, deny, mcp, spawn, env = process.env, exists = fs.existsSync }) {
  if (!codexAuth(env)) throw new Error('A Codex run signs in with CODEX_API_KEY or OPENAI_API_KEY; a stored ChatGPT sign-in lives in the operator\'s own CODEX_HOME, which a run never reads (docs/evals/ds-usage.md § Run it on the OpenAI CLI).');
  const layers = [...SYSTEM_CONFIG, ...PROJECT_CONFIG.map((rel) => path.join(cwd, rel))].filter((p) => exists(p));
  if (layers.length) throw stop(`${layers.join(', ')} would reach the build`);
  const { rules, refused } = codexDenials({ disallowed, deny, readOnly, exists });
  if (refused.length) throw stop(`Codex cannot enforce: ${refused.join('; ')}`);
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-eval-codex-'));
  try {
    const config = codexConfig({ mcpConfig: mcp.mcpConfig, readOnly });
    fs.writeFileSync(path.join(home, 'config.toml'), config);
    if (rules.length) {
      fs.mkdirSync(path.join(home, 'rules'));
      fs.writeFileSync(path.join(home, 'rules/default.rules'), rules.map((r) => `prefix_rule(pattern=[${r.map((t) => JSON.stringify(t)).join(', ')}], decision="forbidden")\n`).join(''));
    }
    const runEnv = codexEnv(env, home);
    // Reading the version and listing servers call no model, so they get no key.
    const keyless = Object.fromEntries(Object.entries(runEnv).filter(([name]) => !SECRET_NAME.test(name)));
    const version = spawn('codex', ['--version'], { encoding: 'utf8', input: '', timeout: 60 * 1000, env: keyless });
    const cliVersion = String(version?.stdout ?? '').trim() || null;
    const expected = Object.keys(JSON.parse(mcp.mcpConfig).mcpServers ?? {}).sort();
    const listed = listedServers({ spawn, cwd, env: keyless });
    if (JSON.stringify(listed) !== JSON.stringify(expected)) throw stop(`codex mcp list reports [${listed.join(', ')}] in this run's home, expected [${expected.join(', ')}]`);
    const args = ['exec', '--json', '--strict-config', '--ephemeral', '--skip-git-repo-check', '--color', 'never', '-C', cwd, '-m', model, '-s', readOnly ? 'read-only' : 'workspace-write', '-'];
    const out = spawn('codex', args, { cwd, encoding: 'utf8', maxBuffer: 1 << 28, timeout: 45 * 60 * 1000, input: prompt, env: runEnv });
    return { ...out, stdout: toClaudeStream(out.stdout, cwd), cliVersion, transcript: redactSecrets(out.stdout, env) };
  } finally {
    fs.rmSync(home, { recursive: true, force: true });
  }
}
