/**
 * The ds-usage eval's Gemini builder: a `gemini -p` run on Vertex, reported in
 * the shape `claude -p --output-format stream-json` prints, so the eval scores,
 * reads and flags a Gemini run with the same code as a Claude one.
 *
 * A model whose name starts `gemini` runs here. Auth comes from the caller's
 * environment: Vertex (`GOOGLE_GENAI_USE_VERTEXAI`, `GOOGLE_CLOUD_PROJECT`,
 * `GOOGLE_CLOUD_LOCATION`, `GOOGLE_APPLICATION_CREDENTIALS`) when its
 * variables are set, else an API key (`GEMINI_API_KEY`); each run gets
 * its own settings folder through `GEMINI_CLI_HOME`, so the operator's own
 * Gemini login and settings never reach it.
 *
 * Parity with the Claude builder: AGENTS.md is the context file; writes and
 * shell run in the macOS sandbox, which writes only inside the copy; Gemini's
 * file tools stay inside the workspace on their own, and a shell read past the
 * copy is caught afterwards by `reachedCheckout`, as on Claude. Claude's
 * project hooks and skills have no Gemini equivalent, so `hook-off` measures
 * the same harness as `current` here.
 *
 * The settings folder is deleted after the run, so the run hands back what
 * explains it instead: the CLI version and the raw event stream, secrets
 * redacted. The CLI's own redaction keeps secret variables out of the agent's
 * shells. A run wired to an MCP server first checks that `gemini mcp list`
 * reports the server connected; that proves the server starts and connects
 * outside the sandbox, not that the sandboxed agent gets its tools, which the
 * eval checks afterwards from the calls the run recorded.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const isGemini = (model) => /^gemini/i.test(String(model ?? ''));
export const MAX_TURNS = 120;

/** Global Vertex introductory rates, verified 2026-11-13; estimates, not invoices.
 * https://cloud.google.com/model-garden/pricing (through 2026-12-31).
 */
export const GEMINI_PRICE = { input: 0.75, cached: 0.075, output: 3.75, per: 1_000_000 };

/** One normalized usage receipt. Missing usage remains unknown, never free. */
export function estimateGeminiCost(usage) {
  if (usage?.input_tokens == null || usage?.output_tokens == null) return null;
  return Number(((usage.input_tokens * GEMINI_PRICE.input +
    (usage.cache_read_tokens ?? 0) * GEMINI_PRICE.cached +
    usage.output_tokens * GEMINI_PRICE.output) / GEMINI_PRICE.per).toFixed(8));
}

/** Ledger-based stop before another metered run; unknown usage holds the batch.
 * A $45 operating ceiling leaves $5 outside it for pre-study/incomplete receipts.
 * Each new run reserves $10 inside that ceiling, covering two in-flight runs.
 * `since` (an ISO date) counts one round's rows, so an earlier round's spend
 * does not hold a later one; a row with no date always counts.
 */
export function vertexBudget(rows, limit = 45, reserve = 10, since = '') {
  let spent = 0;
  let unknown = 0;
  for (const row of rows.filter((r) => r.model === 'gemini-3.8-flash' && (!since || !r.date || r.date >= since))) {
    const build = estimateGeminiCost(row);
    const judge = row.judge_usage ? estimateGeminiCost(row.judge_usage) : 0;
    const amount = row.estimated_cost_usd ?? (build == null || judge == null ? null : build + judge);
    if (amount == null) unknown += 1;
    else spent += amount;
  }
  spent = Number(spent.toFixed(8));
  return { spent, remaining: Number((limit - spent).toFixed(8)), unknown, can_start: unknown === 0 && spent + reserve <= limit };
}

/** The Vertex variables a Gemini run needs; the names of the ones unset. */
export const VERTEX_ENV = ['GOOGLE_GENAI_USE_VERTEXAI', 'GOOGLE_CLOUD_PROJECT', 'GOOGLE_APPLICATION_CREDENTIALS'];
export const vertexMissing = (env) => VERTEX_ENV.filter((name) => !env[name]);

/** How a Gemini run signs in, read from the environment: Vertex when its variables are all set, else an API key, else null. */
export const geminiAuth = (env) => (vertexMissing(env).length === 0 ? 'vertex-ai' : env.GEMINI_API_KEY ? 'gemini-api-key' : null);

/** Claude tool names to the Gemini tools they stand for. */
const GEMINI_TOOL = {
  WebFetch: ['web_fetch'],
  WebSearch: ['google_web_search'],
  Write: ['write_file'],
  Edit: ['replace'],
  NotebookEdit: [],
  Bash: ['run_shell_command'],
  Skill: ['activate_skill'],
  Agent: [],
  Task: [],
};

/**
 * Claude permission strings as Gemini `tools.exclude` entries: a bare tool
 * name, or `Bash(cmd:*)` as `run_shell_command(cmd)`. Read denials drop out:
 * Gemini's file tools never leave the workspace.
 */
export function excludesOf(disallowed = [], deny = []) {
  const out = disallowed.flatMap((name) => GEMINI_TOOL[name] ?? []);
  for (const rule of deny) {
    const shell = /^Bash\((.*?)(?::\*)?\)$/.exec(rule);
    if (shell) out.push(`run_shell_command(${shell[1]})`);
  }
  return [...new Set(out)];
}

/** The settings a run's `GEMINI_CLI_HOME` holds. */
export function geminiSettings({ mcpConfig = '{"mcpServers":{}}', exclude = [], auth = 'vertex-ai' } = {}) {
  const { mcpServers = {} } = JSON.parse(mcpConfig);
  const servers = Object.fromEntries(Object.entries(mcpServers).map(([name, s]) => [name, { command: s.command, args: s.args ?? [] }]));
  return {
    // environmentVariableRedaction strips secret-named variables from the agent's tool shells only; the CLI keeps its own sign-in.
    security: { auth: { selectedType: auth }, folderTrust: { enabled: false }, environmentVariableRedaction: { enabled: true } },
    context: { fileName: ['AGENTS.md'] },
    model: { maxSessionTurns: MAX_TURNS },
    mcpServers: servers,
    tools: { exclude },
    telemetry: { enabled: false },
    privacy: { usageStatisticsEnabled: false },
  };
}

const abs = (p, cwd) => (p == null ? p : path.isAbsolute(p) ? p : path.join(cwd, p));

/** One Gemini tool call as the Claude `tool_use` part it corresponds to. */
export function claudeToolUse(name, input = {}, cwd) {
  switch (name) {
    case 'read_file':
      return [{ type: 'tool_use', name: 'Read', input: { file_path: abs(input.file_path ?? input.absolute_path, cwd) } }];
    case 'read_many_files':
      return (input.paths ?? input.include ?? []).map((p) => ({ type: 'tool_use', name: 'Read', input: { file_path: abs(p, cwd) } }));
    case 'search_file_content':
    case 'grep_search':
      return [{ type: 'tool_use', name: 'Grep', input: { pattern: input.pattern, ...(input.dir_path ?? input.path ? { path: abs(input.dir_path ?? input.path, cwd) } : {}) } }];
    case 'glob':
      return [{ type: 'tool_use', name: 'Glob', input: { pattern: input.pattern, ...(input.dir_path ?? input.path ? { path: abs(input.dir_path ?? input.path, cwd) } : {}) } }];
    case 'list_directory':
      return [{ type: 'tool_use', name: 'Glob', input: { pattern: '*', path: abs(input.dir_path ?? input.path ?? '.', cwd) } }];
    case 'run_shell_command':
      return [{ type: 'tool_use', name: 'Bash', input: { command: input.command } }];
    case 'write_file':
      return [{ type: 'tool_use', name: 'Write', input: { ...input, file_path: abs(input.file_path, cwd) } }];
    case 'replace':
      return [{ type: 'tool_use', name: 'Edit', input: { ...input, file_path: abs(input.file_path, cwd) } }];
    default: {
      // A lookup tool, under every name the CLI has given it: bare (`ds_find`), server-prefixed
      // (`plus-ds__ds_find`, `mcp__plus-ds__ds_find`), or `mcp_<server>_<tool>` as 0.72.0 names it.
      // Any other name is kept raw and marked unmapped, so the read set records it whatever its spelling.
      const ds = /^(?:mcp_{1,2})?(?:plus-ds_{1,2})?(ds_[a-z]+)$/.exec(name);
      return [ds ? { type: 'tool_use', name: `mcp__plus-ds__${ds[1]}`, input } : { type: 'tool_use', name, input, unmapped: true }];
    }
  }
}

/** The installed CLI's version (`gemini --version`), or null when it gives none. */
export function geminiVersion(spawn, env) {
  const out = spawn('gemini', ['--version'], { encoding: 'utf8', input: '', timeout: 60 * 1000, env });
  return String(out?.stdout ?? '').trim() || null;
}

/**
 * The servers in the run's settings that `gemini mcp list` does not report
 * connected, with the list call's own `status` and `error`. The CLI lists
 * servers, not their tools, and checks them outside the sandbox. Runs in the
 * run's own settings folder and copy.
 */
export function unlistedServers({ servers, spawn, cwd, env }) {
  const out = spawn('gemini', ['mcp', 'list'], { cwd, encoding: 'utf8', input: '', timeout: 2 * 60 * 1000, env });
  const text = `${out?.stdout ?? ''}\n${out?.stderr ?? ''}`;
  const missing = servers.filter((name) => !text.split('\n').some((l) => l.includes(`${name}:`) && /- Connected\s*$/.test(l)));
  return { missing, status: out?.status ?? null, error: out?.error?.message ?? null };
}

/** Variable names whose values never leave the run: the CLI's own secret-name list, plus a `_PAT` suffix. */
const SECRET_WORDS = ['KEY', 'TOKEN', 'SECRET', 'PASSWORD', 'PASSWD', 'AUTH', 'CREDENTIAL', 'CREDS', 'PRIVATE', 'CERT'];
export const SECRET_NAME = new RegExp(`${SECRET_WORDS.join('|')}|_PAT$`, 'i');
/** The same list as name globs, for an engine's own shell-environment excludes. */
export const SECRET_SHELL_EXCLUDES = [...SECRET_WORDS.map((word) => `*${word}*`), '*_PAT'];

/** `env` without a secret-named variable: what a call that reaches no model (a version, a server list) gets. */
export const keylessEnv = (env) => Object.fromEntries(Object.entries(env).filter(([name]) => !SECRET_NAME.test(name)));
/** Shorter values are left alone: they would match ordinary words in the stream. */
const SECRET_MIN = 6;
/** Secrets found by shape, whatever variable (if any) held them. */
const SECRET_VALUES = [
  // A private-key block, raw or JSON-escaped; a block cut off before its END line is redacted to the end of its line.
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g, '[redacted private key]'],
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----[^\n]*/g, '[redacted private key]'],
  // The password in a URL with credentials (`scheme://user:password@host`).
  [/([a-z][a-z0-9+.-]*:\/\/[^\s:/@"']+:)[^\s@/"']+@/gi, '$1[redacted]@'],
  // An OpenAI key (`sk-` or `sk-proj-`, then 20 or more key characters), wherever it appears.
  [/(?<![A-Za-z0-9])sk-(?:proj-)?[A-Za-z0-9_-]{20,}/g, '[redacted]'],
  // A JWT (an access or ID token): three base64url parts joined by dots, the first starting `eyJ` (`{"`).
  [/(?<![A-Za-z0-9_-])eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g, '[redacted]'],
];

/**
 * `text` with every secret removed: the value of each secret-named variable in
 * `env` (as written and as escaped inside JSON), private-key blocks, and URL
 * passwords, OpenAI-shaped keys and JWT-shaped tokens, each replaced by a
 * `[redacted]` marker. An opaque token under no secret-named variable is not
 * caught.
 */
export function redactSecrets(text, env = {}) {
  const values = Object.entries(env)
    .filter(([name, value]) => SECRET_NAME.test(name) && typeof value === 'string' && value.length >= SECRET_MIN)
    .flatMap(([, value]) => [value, JSON.stringify(value).slice(1, -1)])
    .sort((a, b) => b.length - a.length);
  const named = values.reduce((out, value) => out.split(value).join('[redacted]'), String(text ?? ''));
  return SECRET_VALUES.reduce((out, [pattern, to]) => out.replace(pattern, to), named);
}

/**
 * A `gemini --output-format stream-json` transcript as `claude` stream-json
 * lines: each tool call an assistant `tool_use`, and one `result` event with
 * the final text, the turns (model steps that ended in tool calls, plus the
 * last) and the token counts. Gemini reports no cost, so `total_cost_usd` is null.
 */
export function toClaudeStream(stdout, cwd) {
  const lines = [];
  let text = '';
  let turns = 0;
  let inTools = false; // the current model step has called a tool
  let afterTools = false; // a tool ran since the last assistant text
  let result = null;
  for (const raw of String(stdout ?? '').split('\n')) {
    let e;
    try {
      e = JSON.parse(raw);
    } catch {
      continue;
    }
    if (!e || typeof e !== 'object') continue;
    if (e.type === 'tool_use') {
      if (!inTools) turns += 1;
      inTools = true;
      afterTools = true;
      lines.push({ type: 'assistant', message: { content: claudeToolUse(e.tool_name, e.parameters, cwd) } });
    } else if (e.type === 'tool_result') {
      inTools = false;
    } else if (e.type === 'message' && e.role === 'assistant') {
      if (afterTools) text = '';
      afterTools = false;
      inTools = false;
      text += e.content ?? '';
    } else if (e.type === 'result') result = e;
  }
  if (result) {
    const s = result.stats ?? {};
    lines.push({
      type: 'result',
      is_error: result.status !== 'success',
      result: result.status === 'success' ? text : `gemini ${result.status}: ${JSON.stringify(result.error ?? s).slice(0, 2000)}`,
      num_turns: turns + 1,
      usage: {
        input_tokens: s.input ?? (s.input_tokens != null ? s.input_tokens - (s.cached ?? 0) : null),
        output_tokens: s.total_tokens != null && s.input_tokens != null ? Math.max(s.output_tokens ?? 0, s.total_tokens - s.input_tokens) : s.output_tokens ?? null,
        cache_read_input_tokens: s.cached ?? null,
        cache_creation_input_tokens: 0,
      },
      total_cost_usd: null,
    });
  }
  return lines.map((l) => JSON.stringify(l)).join('\n');
}

/**
 * Spawn one Gemini run in `cwd`. `spawn` is `spawnSync`'s shape. Returns the
 * spawn result with `stdout` already in Claude's stream-json shape, the CLI's
 * version (`cliVersion`), and the raw event stream with every secret value in
 * `env` redacted (`transcript`). A run whose settings carry an MCP server the
 * CLI does not report connected throws before the agent starts.
 */
export function runGemini({ cwd, prompt, model, readOnly, disallowed, deny, mcp, spawn, env = process.env }) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-eval-gemini-'));
  const auth = geminiAuth(env) ?? 'vertex-ai';
  try {
    fs.mkdirSync(path.join(home, '.gemini'));
    const exclude = excludesOf(readOnly ? [...disallowed, 'Write', 'Edit', 'Bash'] : disallowed, deny);
    const settings = geminiSettings({ mcpConfig: mcp.mcpConfig, exclude, auth });
    fs.writeFileSync(path.join(home, '.gemini/settings.json'), JSON.stringify(settings, null, 2));
    // An API-key run carries no Vertex variable, so a half-set Vertex environment cannot pull the CLI the other way.
    const childEnv = auth === 'gemini-api-key' ? Object.fromEntries(Object.entries(env).filter(([name]) => ![...VERTEX_ENV, 'GOOGLE_CLOUD_LOCATION'].includes(name))) : env;
    const runEnv = { ...childEnv, GEMINI_CLI_HOME: home, NO_BROWSER: 'true' };
    // Listing servers and reading the version call no model, so they get no key.
    const keyless = keylessEnv(runEnv);
    const cliVersion = geminiVersion(spawn, keyless);
    const servers = Object.keys(settings.mcpServers);
    if (servers.length) {
      const listed = unlistedServers({ servers, spawn, cwd, env: keyless });
      if (listed.missing.length) {
        const call = `status ${listed.status}${listed.error ? `, ${listed.error}` : ''}`;
        throw new Error(`gemini mcp list (${call}) does not report ${listed.missing.join(', ')} connected in this run's settings; that build spends nothing; the batch stops`);
      }
    }
    const args = ['-m', model, '--yolo', '--sandbox', '--output-format', 'stream-json', '-p', prompt];
    const out = spawn('gemini', args, {
      cwd,
      encoding: 'utf8',
      maxBuffer: 1 << 28,
      timeout: 45 * 60 * 1000,
      input: '',
      env: runEnv,
    });
    return { ...out, stdout: toClaudeStream(out.stdout, cwd), cliVersion, transcript: redactSecrets(out.stdout, env) };
  } finally {
    fs.rmSync(home, { recursive: true, force: true });
  }
}
