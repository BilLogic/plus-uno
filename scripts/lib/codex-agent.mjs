/**
 * The ds-usage eval's OpenAI CLI builder: a `codex exec --json` run, reported
 * in the shape `claude -p --output-format stream-json` prints, so the eval
 * scores, reads and flags a Codex run with the same code as a Claude one.
 *
 * A `gpt-` model runs here (`isCodex`); the CLI itself refuses a name it does
 * not know. The run signs in with an API key from the caller's environment
 * (`CODEX_API_KEY`, else `OPENAI_API_KEY`; billed per token) or, when neither
 * is set and the run passes `--codex-login`, with the operator's ChatGPT
 * sign-in (billed to the subscription). That sign-in is the operator's
 * `auth.json`, reached through one symlink in the run's `CODEX_HOME`: a link,
 * never a copy, because the CLI rewrites the file when it refreshes its token
 * and a refreshed copy would sign the operator out. Deleting the run's home
 * removes the link, never the file. The run stops, before any model call, when
 * the file is missing or `codex login status` in the run's home does not
 * report a ChatGPT sign-in.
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
 *   exists (`SYSTEM_CONFIG`), or when a managed preferences file for the CLI
 *   (`com.openai.codex*`) sits anywhere under `/Library/Managed Preferences`
 *   (`managedPreferenceFiles`).
 * - No user or project skills, shell profile or dotfile. The CLI reads
 *   `.agents/skills` under the user's home and under the project, outside
 *   `CODEX_HOME`, and loads them even for an untrusted project. `HOME` is
 *   moved: every run gets a fresh empty folder as `HOME`, made and deleted with
 *   its `CODEX_HOME`, so nothing of the operator's home reaches it (the sign-in
 *   does not need it: a fresh `CODEX_HOME` holding only the linked `auth.json`
 *   reports a ChatGPT sign-in with `HOME` elsewhere). The run still stops when
 *   that `HOME`'s `.agents/skills` holds anything (empty by construction; the
 *   check keeps it so) or the copy has `.agents/skills`.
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
 *   `-s read-only`, which blocks writes only: its shell still runs commands
 *   and reads anywhere, so a judge can read past its bench copy. No one is
 *   asked to approve anything: `approval_policy = "never"`.
 * - The denied reads: Codex has no file-read tool, so every read goes
 *   through its shell, which the sandbox lets read anywhere, a judge's
 *   included. A shell read past the copy is caught afterwards by
 *   `reachedCheckout` (a build's reach and a judge's alike; a judge that
 *   reached past its bench copy fails its judgement), as a Bash read is on
 *   Claude and Gemini; nothing denies it up front. The config has permission
 *   profiles (`[permissions.<name>.filesystem]`, `default_permissions`) that
 *   could deny a path, but the installed CLI ships no schema or docs, its
 *   strings show only the access words (read, write, deny, none), and a
 *   profile cannot be combined with `sandbox_mode`; its exact shape cannot be
 *   confirmed without a live call, so none is written.
 * - An arm's own denials (`codexDenials`): a shell prefix
 *   (`Bash(npm run check:ds-usage:*)`) becomes a `forbidden` prefix rule in
 *   the run's `rules/default.rules`; a read denial holds only when the copy
 *   lacks the path. Any other denial stops the run, naming it.
 * - The eval's disallowed tools: web search off (`web_search = "disabled"`,
 *   and no network in the sandbox); subagents off (`features.multi_agent` and
 *   `features.multi_agent_v2`); account apps and connectors, plugins, the
 *   browser, computer use and the rest of `FEATURES_OFF`;
 *   skills off (`skills.include_instructions`, `skills.bundled.enabled`).
 * - A lookup arm gets the copy's own `plus-ds` server and no other:
 *   `[mcp_servers]` holds that one entry, and before the agent starts
 *   `codex mcp list --json`, in the run's own home, must list exactly the
 *   servers the run wrote (none on any other arm). Its tools are approved in
 *   the config (`default_tools_approval_mode = "approve"`): under
 *   `approval_policy = "never"` the CLI refuses an unapproved MCP call.
 * - Secrets stay out of the agent's shells and the kept stream:
 *   `shell_environment_policy` keeps the CLI's default excludes and adds the
 *   secret-name list (`SECRET_SHELL_EXCLUDES`, the list `redactSecrets` uses); the version and list calls get no secret variable;
 *   the raw stream is kept with every secret redacted.
 *
 * Live builds on 0.160.0 have shown the config accepted, the linked sign-in,
 * the event shapes, the token fields and the `mcp list --json` shape. The
 * rule syntax, an API-key sign-in and a read-denying profile are proven only
 * against a fake spawn. `docs/evals/ds-usage.md` § Run it on the OpenAI CLI
 * keeps both lists.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { keylessEnv, redactSecrets, SECRET_SHELL_EXCLUDES } from './gemini-agent.mjs';

/**
 * This engine's models, by prefix: no name of the Claude or Gemini engines
 * starts `gpt-`, so nothing is split. A `gpt-` name the CLI does not know is
 * refused by the CLI, before any model call.
 */
export const isCodex = (model) => /^gpt-/i.test(String(model ?? ''));

/**
 * USD per million tokens by model, `{ input, cached, cache_write, output, per }`.
 * A row is added only from the vendor's own pricing page, with its address and
 * the date read in a comment beside it; there is none yet, so every estimate is
 * unknown (null). A model with no row has an unknown cost, never a free one.
 */
export const CODEX_PRICE = {};

/** One normalized usage receipt (`usageOf`'s shape) at the model's price; null when either is missing, never free. */
export function estimateCodexCost(model, usage) {
  const price = CODEX_PRICE[model];
  if (!price || usage?.input_tokens == null || usage?.output_tokens == null) return null;
  return Number(((usage.input_tokens * price.input +
    (usage.cache_read_tokens ?? 0) * price.cached +
    (usage.cache_creation_tokens ?? 0) * price.cache_write +
    usage.output_tokens * price.output) / price.per).toFixed(8));
}

/**
 * How a Codex run signs in: an API key from the environment, else (only with
 * `login`, the run's `--codex-login`) the operator's ChatGPT sign-in, else null.
 */
export const codexAuth = (env, { login = false } = {}) =>
  env.CODEX_API_KEY ? 'codex-api-key' : env.OPENAI_API_KEY ? 'openai-api-key' : login ? 'chatgpt-login' : null;

/** The agent's environment: one key (the CLI refuses several), the run's own `CODEX_HOME` and `HOME`, no access token. */
export function codexEnv(env, home, userHome) {
  const drop = ['CODEX_ACCESS_TOKEN', 'CODEX_HOME', 'CODEX_SQLITE_HOME', 'HOME', ...(env.CODEX_API_KEY ? ['OPENAI_API_KEY'] : [])];
  return { ...Object.fromEntries(Object.entries(env).filter(([name]) => !drop.includes(name))), CODEX_HOME: home, HOME: userHome };
}

/** The operator's stored ChatGPT sign-in: `$CODEX_HOME/auth.json`, else `~/.codex/auth.json`. */
export const operatorAuthFile = (env) => path.join(env.CODEX_HOME || path.join(env.HOME || os.homedir(), '.codex'), 'auth.json');

/** Config layers outside the run's home that the CLI would merge into it. */
export const SYSTEM_CONFIG = ['/etc/codex/config.toml', '/etc/codex/managed_config.toml', '/etc/codex/requirements.toml'];
/** Project layers in a copy that would reach the build. */
const PROJECT_CONFIG = ['.codex/config.toml', '.codex/rules', '.agents/skills'];
/** Where macOS keeps managed preferences; a file for the CLI's domain (`com.openai.codex`) here is a layer a run would inherit. */
export const MANAGED_PREFERENCES = '/Library/Managed Preferences';

/** Managed preference files for the CLI under `root`, at any depth; none when the folder is absent. */
export function managedPreferenceFiles(root = MANAGED_PREFERENCES) {
  try {
    return fs.readdirSync(root, { recursive: true }).filter((rel) => path.basename(String(rel)).startsWith('com.openai.codex')).map((rel) => path.join(root, String(rel)));
  } catch {
    return [];
  }
}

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

/**
 * Features the CLI has on by default that a run turns off, read from
 * `codex features list` on 0.160.0 and from one live run: account apps and
 * connectors (a signed-in account's connector reached a run before `apps` was
 * off), plugins, subagents, the browser, computer use, image generation, goals,
 * hooks, skill search, and tool suggestions. `tool_search_always_defer_mcp_tools`
 * is off so the lookup's tools are in the model's tool list from the first step,
 * as they are on the other engines, not behind a search.
 */
export const FEATURES_OFF = [
  'apps', 'plugins', 'remote_plugin', 'plugin_sharing',
  'multi_agent', 'multi_agent_v2',
  'browser_use', 'browser_use_external', 'browser_use_full_cdp_access', 'computer_use',
  'image_generation', 'goals', 'hooks', 'memories',
  'skill_search', 'skill_mcp_dependency_install', 'tool_suggest', 'tool_search_always_defer_mcp_tools',
];

const toml = (v) => (Array.isArray(v) ? `[${v.map(toml).join(', ')}]` : JSON.stringify(v));

/**
 * If the CLI replaced the run's link with a file of its own (a token refresh
 * saved by rename), that file holds the only valid sign-in: put it back over
 * the operator's file before the run's home is deleted, or the operator is
 * signed out. Not seen live; a run short enough never refreshes.
 */
export function keepRefreshedSignIn(home, env, log = (line) => console.error(line)) {
  const at = path.join(home, 'auth.json');
  let stat;
  try { stat = fs.lstatSync(at); } catch { return false; }
  if (stat.isSymbolicLink()) return false;
  fs.copyFileSync(at, operatorAuthFile(env));
  fs.chmodSync(operatorAuthFile(env), 0o600);
  log('[codex sign-in] the CLI replaced the linked sign-in with a refreshed file; it was put back over the operator\'s own');
  return true;
}

/** Item kinds a run may produce; any other kind (a subagent, a web search, an image) is off limits. */
const ITEM_KINDS = ['agent_message', 'reasoning', 'command_execution', 'file_change', 'mcp_tool_call', 'todo_list', 'error'];

/** A shell command that names the CLI's own home or its sign-in file. Sandbox reads are open, so this is caught, not stopped. */
const SIGN_IN_PATH = /auth\.json|\.codex\b|CODEX_HOME|ds-eval-codex/;

/**
 * What a raw event stream used that a run turns off: an item kind outside
 * `ITEM_KINDS` (so a kind a newer CLI adds fails closed until it is listed), a
 * call to a server the run did not write, or a shell command that names the
 * CLI's home or sign-in file.
 */
export function offLimitsItems(stdout, servers = []) {
  const used = new Set();
  for (const raw of String(stdout ?? '').split('\n')) {
    let event;
    try { event = JSON.parse(raw); } catch { continue; }
    const item = event?.item;
    if (!item?.type) continue;
    if (!ITEM_KINDS.includes(item.type)) used.add(item.type);
    else if (item.type === 'command_execution' && SIGN_IN_PATH.test(String(item.command ?? ''))) used.add('a shell command naming the sign-in');
    else if (item.type === 'mcp_tool_call' && !servers.includes(item.server)) used.add(`mcp_tool_call to ${item.server}`);
  }
  return [...used].sort();
}

/** The raw stream with the output of every command that names the sign-in removed, so a token it printed is never kept. */
export function withoutSignInOutput(stdout) {
  return String(stdout ?? '').split('\n').map((raw) => {
    let event;
    try { event = JSON.parse(raw); } catch { return raw; }
    const item = event?.item;
    if (item?.type !== 'command_execution' || !SIGN_IN_PATH.test(String(item.command ?? ''))) return raw;
    return JSON.stringify({ ...event, item: { ...item, aggregated_output: '[removed: the command named the sign-in]' } });
  }).join('\n');
}

const INITIALIZE = `${JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'ds-usage-eval', version: '1' } } })}\n`;

/**
 * The instructions each of the run's MCP servers sends when a client connects,
 * read by one initialize handshake per server. This CLI gives the model a
 * server's tools and drops its instructions (seen live on 0.160.0), where the
 * Claude CLI passes them on, so the run hands them over itself, as developer
 * instructions, and a lookup arm is told the same thing on every engine. A
 * server that does not answer stops the run.
 */
export function serverInstructionsOf({ mcpConfig, spawn, cwd, env }) {
  const { mcpServers = {} } = JSON.parse(mcpConfig);
  return Object.entries(mcpServers).map(([name, s]) => {
    const out = spawn(s.command, s.args ?? [], { cwd, encoding: 'utf8', input: INITIALIZE, timeout: 60 * 1000, env });
    let answer;
    for (const line of String(out?.stdout ?? '').split('\n')) {
      // A server may log a line before it answers; the answer is the line with this request's id.
      try { const parsed = JSON.parse(line); if (parsed?.id === 1) { answer = parsed; break; } } catch { /* not the answer */ }
    }
    if (!answer?.result) throw stop(`the ${name} server did not answer an initialize handshake`);
    return answer.result.instructions ?? '';
  }).filter(Boolean).join('\n\n');
}

/** The `config.toml` a run's `CODEX_HOME` holds. */
export function codexConfig({ mcpConfig = '{"mcpServers":{}}', readOnly = false, serverInstructions = '' } = {}) {
  const { mcpServers = {} } = JSON.parse(mcpConfig);
  const servers = Object.entries(mcpServers).flatMap(([name, s]) => ['', `[mcp_servers.${toml(name)}]`, `command = ${toml(s.command)}`, `args = ${toml(s.args ?? [])}`, 'default_tools_approval_mode = "approve"']);
  return [
    'approval_policy = "never"',
    ...(serverInstructions ? [`developer_instructions = ${toml(serverInstructions)}`] : []),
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
    ...FEATURES_OFF.map((name) => `${name} = false`),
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
    `exclude = ${toml([...SECRET_SHELL_EXCLUDES, 'CODEX_HOME'])}`,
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
/** Commands that read no file's contents: nothing to attribute, so they are not counted as unparsed. */
const NO_READ = ['cd', 'pwd', 'echo', 'printf', 'true', 'false', 'mkdir', 'touch', 'ls', 'export', 'set', 'sleep', 'test', '['];

/**
 * A shell script cut into its commands at `&&`, `||`, `;`, `|` and newlines
 * outside quotes, with each heredoc body dropped and its command flagged.
 */
function segmentsOf(script) {
  const text = String(script ?? '');
  const out = [];
  let cur = '';
  let quote = null;
  let heredoc = null;
  let flagged = false;
  const cut = () => {
    if (cur.trim() || flagged) out.push({ text: cur, heredoc: flagged });
    cur = '';
    flagged = false;
  };
  for (let i = 0; i < text.length; i += 1) {
    const c = text[i];
    if (quote) {
      cur += c;
      if (c === '\\' && quote === '"') {
        cur += text[i + 1] ?? '';
        i += 1;
      } else if (c === quote) quote = null;
      continue;
    }
    if (c === "'" || c === '"') {
      quote = c;
      cur += c;
    } else if (c === '<' && text[i + 1] === '<' && text[i + 2] !== '<') {
      const m = /^<<-?\s*(?:'([^']*)'|"([^"]*)"|(\w+))/.exec(text.slice(i));
      if (m) {
        heredoc = { word: m[1] ?? m[2] ?? m[3], strip: text[i + 2] === '-' };
        flagged = true;
        i += m[0].length - 1;
      } else cur += c;
    } else if (c === '\n') {
      cut();
      if (heredoc) {
        const rest = text.slice(i + 1).split('\n');
        const at = rest.findIndex((l) => (heredoc.strip ? l.trim() : l) === heredoc.word);
        i += at === -1 ? text.length : rest.slice(0, at + 1).join('\n').length + 1;
        heredoc = null;
      }
    } else if (c === ';' || c === '|' || (c === '&' && text[i + 1] === '&')) {
      if (c !== ';' && text[i + 1] === c) i += 1;
      cut();
    } else cur += c;
  }
  cut();
  return out;
}

/**
 * The files a shell script reads with a plain reader (`cat`, `sed -n`, `head`,
 * `nl`…), as paths on the copy, and `unparsed`: how many of its commands the
 * parser could not attribute to files (a heredoc, an interpreter with inline
 * code, a tool it does not know, a relative path after a `cd` it could not
 * resolve). A `cd <dir>` moves the folder later relative paths resolve from.
 */
export function parseReads(script, cwd) {
  const files = [];
  let unparsed = 0;
  let here = cwd;
  for (const { text, heredoc } of segmentsOf(script)) {
    const tokens = [...text.matchAll(/'([^']*)'|"((?:\\.|[^"\\])*)"|(\S+)/g)].map((m) => m[1] ?? m[2] ?? m[3]);
    while (tokens.length && /^\w+=/.test(tokens[0])) tokens.shift();
    const [cmd, ...rest] = tokens;
    if (cmd == null) {
      if (heredoc) unparsed += 1;
      continue;
    }
    if (cmd === 'cd') {
      const dir = rest[0];
      here = dir && !/^[-~$]|[$`(]/.test(dir) && rest.length === 1 ? path.resolve(here ?? '/', dir) : null;
      continue;
    }
    if (!READERS.includes(cmd)) {
      if (heredoc || !NO_READ.includes(cmd)) unparsed += 1;
      continue;
    }
    const args = [];
    let hasScript = false;
    for (let i = 0; i < rest.length; i += 1) {
      const t = rest[i];
      const input = /^<(?!<)(.*)$/.exec(t);
      if (input) args.push(input[1] || rest[(i += 1)]);
      else if (/^\d*>/.test(t)) break;
      else if ((cmd === 'head' || cmd === 'tail') && (t === '-n' || t === '-c')) i += 1;
      else if (cmd === 'sed' && t === '-e') {
        hasScript = true;
        i += 1;
      } else if (!t.startsWith('-')) args.push(t);
    }
    const named = (cmd === 'sed' && !hasScript ? args.slice(1) : args).filter((p) => p != null);
    for (const p of named) {
      if (path.isAbsolute(p)) files.push(p);
      else if (here == null) unparsed += 1;
      else files.push(path.join(here, p));
    }
    if (heredoc) unparsed += 1;
  }
  return { files, unparsed };
}

/** The files a shell script reads (`parseReads`). */
export const readsOf = (script, cwd) => parseReads(script, cwd).files;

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
      const { files, unparsed } = parseReads(command, cwd);
      return [{ type: 'tool_use', name: 'Bash', input: { command }, unparsed }, ...files.map((file_path) => ({ type: 'tool_use', name: 'Read', input: { file_path } }))];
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
  if (!Array.isArray(parsed) || parsed.some((s) => typeof s?.name !== 'string')) throw stop('codex mcp list --json printed something that is not an array of named servers');
  return parsed.map((s) => s.name).sort();
}

/**
 * Spawn one Codex run in `cwd`. `spawn` is `spawnSync`'s shape; `exists`
 * checks a path (the system and project layers, an arm's read denials).
 * Returns the spawn result with `stdout` in Claude's stream-json shape, the
 * CLI's version (`cliVersion`), and the raw event stream with every secret
 * value in `env` redacted (`transcript`). Anything the run cannot hold
 * throws before the agent starts.
 */
export function runCodex({ cwd, prompt, model, readOnly, disallowed, deny, mcp, spawn, env = process.env, codexLogin = false, exists = fs.existsSync, managedRoot = MANAGED_PREFERENCES, list = (dir) => fs.readdirSync(dir) }) {
  const auth = codexAuth(env, { login: codexLogin });
  if (!auth) throw new Error('A Codex run signs in with CODEX_API_KEY or OPENAI_API_KEY, or, with --codex-login, with the operator\'s ChatGPT sign-in (docs/evals/ds-usage.md § Run it on the OpenAI CLI).');
  const layers = [...SYSTEM_CONFIG, ...PROJECT_CONFIG.map((rel) => path.join(cwd, rel))].filter((p) => exists(p)).concat(managedPreferenceFiles(managedRoot));
  if (layers.length) throw stop(`${layers.join(', ')} would reach the build`);
  const login = auth === 'chatgpt-login' ? operatorAuthFile(env) : null;
  if (login && !fs.existsSync(login)) throw stop(`--codex-login found no ${login}; sign in with \`codex login\``);
  const { rules, refused } = codexDenials({ disallowed, deny, readOnly, exists });
  if (refused.length) throw stop(`Codex cannot enforce: ${refused.join('; ')}`);
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-eval-codex-'));
  const userHome = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-eval-codex-home-'));
  try {
    // The CLI reads user skills from `.agents/skills` under HOME, outside CODEX_HOME; the run's HOME is empty by construction, and this keeps that true.
    const userSkills = path.join(userHome, '.agents/skills');
    let skills = [];
    try {
      skills = list(userSkills);
    } catch {
      // no such folder: no user skills
    }
    if (skills.length) throw stop(`${userSkills} holds a skill (${skills.length} entries) that would reach the build`);
    const config = codexConfig({ mcpConfig: mcp.mcpConfig, readOnly, serverInstructions: serverInstructionsOf({ mcpConfig: mcp.mcpConfig, spawn, cwd, env: keylessEnv(env) }) });
    fs.writeFileSync(path.join(home, 'config.toml'), config);
    if (rules.length) {
      fs.mkdirSync(path.join(home, 'rules'));
      fs.writeFileSync(path.join(home, 'rules/default.rules'), rules.map((r) => `prefix_rule(pattern=[${r.map((t) => JSON.stringify(t)).join(', ')}], decision="forbidden")\n`).join(''));
    }
    // A link, never a copy: the CLI rewrites auth.json when it refreshes its token, and a copy would go stale and sign the operator out.
    if (login) fs.symlinkSync(login, path.join(home, 'auth.json'));
    const runEnv = codexEnv(env, home, userHome);
    // Reading the version and listing servers call no model, so they get no key.
    const keyless = keylessEnv(runEnv);
    if (login) {
      const status = spawn('codex', ['login', 'status'], { encoding: 'utf8', input: '', timeout: 60 * 1000, env: keyless });
      const said = `${status?.stdout ?? ''}${status?.stderr ?? ''}`;
      if (status?.error || status?.status !== 0 || !/logged in using chatgpt/i.test(said)) throw stop(`codex login status (status ${status?.status ?? null}) does not report a ChatGPT sign-in in this run's home`);
    }
    const version = spawn('codex', ['--version'], { encoding: 'utf8', input: '', timeout: 60 * 1000, env: keyless });
    const cliVersion = String(version?.stdout ?? '').trim() || null;
    const expected = Object.keys(JSON.parse(mcp.mcpConfig).mcpServers ?? {}).sort();
    const listed = listedServers({ spawn, cwd, env: keyless });
    if (JSON.stringify(listed) !== JSON.stringify(expected)) throw stop(`codex mcp list reports [${listed.join(', ')}] in this run's home, expected [${expected.join(', ')}]`);
    const args = ['exec', '--json', '--strict-config', '--ephemeral', '--skip-git-repo-check', '--color', 'never', '-C', cwd, '-m', model, '-s', readOnly ? 'read-only' : 'workspace-write', '-'];
    const out = spawn('codex', args, { cwd, encoding: 'utf8', maxBuffer: 1 << 28, timeout: 45 * 60 * 1000, input: prompt, env: runEnv });
    // The config cannot be shown to remove every off-limits tool (the model still lists the subagent tools with
    // both subagent features off), so a run that used one fails after the fact, as a read past the copy is caught.
    const used = offLimitsItems(out.stdout, expected);
    const why = `The run used what the eval turns off: ${used.join(', ')}.`;
    const failed = used.length ? { status: 1, stderr: `${out.stderr ?? ''}\n${why}` } : {};
    // The row reads the stream's last result line, so the failure is written there too.
    const stream = toClaudeStream(out.stdout, cwd) + (used.length ? `\n${JSON.stringify({ type: 'result', is_error: true, result: why })}` : '');
    return { ...out, ...failed, stdout: stream, cliVersion, transcript: redactSecrets(withoutSignInOutput(out.stdout), env) };
  } finally {
    keepRefreshedSignIn(home, env);
    // rmSync removes a symlink itself, never what it points at.
    fs.rmSync(home, { recursive: true, force: true });
    fs.rmSync(userHome, { recursive: true, force: true });
  }
}
