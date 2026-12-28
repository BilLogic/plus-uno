/**
 * The runner behind `npm run check:harness` — the part that can be tested.
 *
 * `scripts/check-harness.mjs` is the CLI: it argues the composition, prints and
 * exits. Everything it decides lives here, as functions over the registry in
 * `scripts/checks.registry.mjs`, because the single `pull_request` gate was the
 * last untested script in the harness and a gate nobody has watched fail is a
 * gate nobody knows works (#191, applied to itself).
 *
 * TWO KINDS OF CHECK, ONE REPORT. A row with a `module` exports
 * `run(ctx) => Finding[]`: call it in-process, render one banner with
 * `scripts/lib/findings.mjs`, and take the exit code from the findings rather
 * than from a process. A row with `kind: 'spawn'` cannot answer that interface
 * — it drives a browser, a type-checker or a test runner, and its result is an
 * exit code by nature — so it is spawned as `npm run <name>` and whatever it
 * printed is kept. Both shapes come back as the same result object, so the
 * composite's summary does not know the difference.
 *
 * THERE IS NO THIRD KIND. Until #509 a row with neither was "legacy" and was
 * spawned by default, which made the registry's silence mean something — and a
 * default that means something is a default nobody states. Every row now
 * declares one of the two, `kind: 'spawn'` carries the reason in
 * `spawnReason`, and a row declaring neither is reported as the registry bug it
 * is rather than quietly spawned.
 */

import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

import { ALL, CHECKS, QUICK_LEAVES_OUT, declaredNames } from './checks.registry.mjs';
import { exitCodeFor, isError, renderFindings } from './lib/findings.mjs';
import { failuresOnly } from './lib/tap.mjs';

/** The two manifests the completeness assertion scans. */
export const MANIFESTS = [
  { dir: '.', label: 'package.json' },
  { dir: 'agents/uno-bot', label: 'agents/uno-bot/package.json' },
];

export const npmScripts = (dir) =>
  Object.keys(JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8')).scripts ?? {});

/**
 * The completeness assertion, as a function of the names rather than of the
 * disk — which is what lets a test hand it an unregistered `check:*` and watch
 * it fail without writing a package.json.
 *
 * It matches on the `check:` prefix, so a guard that does not carry the prefix
 * is invisible to it; `agents/uno-bot`'s `typecheck`, `test` and `test:workerd`
 * are therefore registered BY NAME — the first two composed, the third
 * EXCLUDED with its reason (#587). The prefix stays as it is, because that
 * package's `dev`, `tail` and `deploy` are commands rather than guards and a
 * rule that demanded a decision on each would be noise.
 *
 * @param {{label: string, scripts: string[]}[]} manifests
 * @param {Set<string>} [declared]
 * @returns {string[]} one line per orphan; empty when complete.
 */
export function orphans(manifests, declared = declaredNames()) {
  const found = [];
  for (const { label, scripts } of manifests) {
    for (const name of scripts) {
      if (name.startsWith('check:') && !declared.has(name)) found.push(`${name}  (${label})`);
    }
  }
  return found;
}

/**
 * The second orphan, which the first could not see (#612).
 *
 * `orphans` above scans NAMES: an npm script called `check:*` that no row
 * declares. So a check that never earned a name is invisible to it — a
 * `check-*.mjs` on disk, bound to no row, no script and no workflow, which
 * reads as part of the harness to anyone who opens `scripts/` and runs
 * nowhere. `scripts/check-figma-links.mjs` was one from the day it landed,
 * 2026-05-11: a reporter that printed a summary and exited zero whatever it
 * found, deleted by the ticket that added this pass. The two halves answer the
 * same question from the two ends the drift happens at — a name with no
 * implementation, and an implementation with no name.
 */

/** Where a check's implementation lives. Both packages, so both are covered. */
const SCRIPT_DIRS = ['scripts', 'agents/uno-bot/scripts'];

/** `check-*.mjs` / `check-*.js`, and not the test beside it. */
const CHECK_FILE = /^check-[\w.-]+\.(?:mjs|js)$/;
const TEST_FILE = /\.test\.(?:mjs|js)$/;

/**
 * Every check implementation on disk, repo-root-relative and sorted.
 *
 * @param {string} repoRoot
 * @returns {string[]}
 */
export function checkFiles(repoRoot) {
  const found = [];
  for (const dir of SCRIPT_DIRS) {
    let entries;
    try {
      entries = fs.readdirSync(path.join(repoRoot, dir));
    } catch {
      continue; // a tree that does not have this package is not a finding.
    }
    for (const entry of entries) {
      if (CHECK_FILE.test(entry) && !TEST_FILE.test(entry)) found.push(`${dir}/${entry}`);
    }
  }
  return found.sort();
}

/** `scripts/…` in a row's `script` is relative to the package that owns it. */
const PKG_DIR = { root: '.', bot: 'agents/uno-bot' };
const SCRIPT_PATH = /(?:^|[\s=])((?:[\w.-]+\/)*[\w.-]+\.(?:mjs|js))/g;

/**
 * Every implementation path the registry names, repo-root-relative.
 *
 * Both columns count. `module` is already a repo path; the paths inside
 * `script` are a command line, read against the manifest that holds it — the
 * Worker's rows say `node scripts/check-secrets.mjs` and mean
 * `agents/uno-bot/scripts/check-secrets.mjs`.
 *
 * @param {object[]} [rows]
 * @returns {Set<string>}
 */
export function namedFiles(rows = ALL) {
  const named = new Set();
  for (const row of rows) {
    if (row.module) named.add(row.module);
    const dir = PKG_DIR[row.pkg] ?? '.';
    for (const [, token] of (row.script ?? '').matchAll(SCRIPT_PATH)) {
      named.add(dir === '.' ? token : `${dir}/${token}`);
    }
  }
  return named;
}

/**
 * The files half of the assertion, as a function of the two lists — so a test
 * can watch it fail without planting a file in the repo.
 *
 * @param {string[]} files
 * @param {Set<string>} [named]
 * @returns {string[]} one line per unbound file; empty when complete.
 */
export function unboundCheckFiles(files, named = namedFiles()) {
  return files
    .filter((file) => !named.has(file))
    .map((file) => `${file}  (no registry row names it)`);
}

/** Read both manifests and both script trees off disk, and ask about each. */
export const orphansInRepo = (repoRoot) => [
  ...orphans(
    MANIFESTS.map(({ dir, label }) => ({ label, scripts: npmScripts(path.join(repoRoot, dir)) })),
  ),
  ...unboundCheckFiles(checkFiles(repoRoot)),
];

export const ORPHAN_REMEDY =
  '  -> Every check:* script is either composed into this gate or excluded with a' +
  '\n     reason. Add it to CHECKS or to EXCLUDED in scripts/checks.registry.mjs.' +
  '\n     A check that runs nowhere protects nothing.' +
  '\n     A check-*.mjs no row names is the same orphan from the other end: give it' +
  '\n     a row, or delete it — nothing runs it as it stands.';

/**
 * What one run of the composite covers: everything, or, in the harness job, the
 * rows no other pull-request workflow runs.
 *
 * @param {{ci?: boolean, checks?: object[]}} [options]
 * @returns {{rows: object[], elsewhere: object[]}}
 */
export function compositionFor({ ci = false, quick = false, checks = CHECKS } = {}) {
  const elsewhere = ci ? checks.filter((row) => row.workflow) : [];
  const leftOut = quick ? checks.filter((row) => QUICK_LEAVES_OUT.includes(row.name)) : [];
  return { rows: checks.filter((row) => !elsewhere.includes(row) && !leftOut.includes(row)), elsewhere, leftOut };
}

/** The npm arguments a `kind: 'spawn'` row is spawned with. */
export const npmArgs = (row) =>
  row.pkg === 'bot'
    ? ['--prefix', 'agents/uno-bot', 'run', '--silent', row.name]
    : ['run', '--silent', row.name];

/** Node's default `maxBuffer` is 1 MiB, and a child that writes past it is
 *  killed mid-run: the Worker's suite passed that mark in TAP output, and was
 *  read as a failure with every test green. */
const SPAWN_MAX_BUFFER = 64 * 1024 * 1024;

const defaultSpawn = (args, repoRoot) =>
  spawnSync('npm', args, { cwd: repoRoot, encoding: 'utf8', env: process.env, maxBuffer: SPAWN_MAX_BUFFER });

/**
 * Start a row beside the rest. Its output goes to files and not pipes: the
 * other rows block this process (`spawnSync`, synchronous checks), and a child
 * whose pipe nobody drains stops until somebody does.
 */
const defaultStart = (args, repoRoot) => {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'harness-'));
  const files = ['stdout', 'stderr'].map((name) => path.join(folder, name));
  const [out, err] = files.map((file) => fs.openSync(file, 'w'));
  const child = spawn('npm', args, { cwd: repoRoot, env: process.env, stdio: ['ignore', out, err] });
  return new Promise((done) => {
    const finish = (status, error) => {
      fs.closeSync(out);
      fs.closeSync(err);
      const [stdout, stderr] = files.map((file) => fs.readFileSync(file, 'utf8'));
      fs.rmSync(folder, { recursive: true, force: true });
      done({ status, error, stdout, stderr });
    };
    child.once('error', (error) => finish(null, error));
    child.once('close', (status) => finish(status));
  });
};

const defaultLoad = (modulePath, repoRoot) =>
  import(pathToFileURL(path.join(repoRoot, modulePath)).href);

/**
 * Run one row.
 *
 * @param {object} row  a registry row.
 * @param {object} deps
 * @param {string} deps.repoRoot
 * @param {Function} [deps.spawn]  (args, repoRoot) => {status, stdout, stderr}
 * @param {Function} [deps.load]   (modulePath, repoRoot) => Promise<module>
 * @returns {Promise<{ok: boolean, seconds: number, output: string, invocation: string}>}
 */
export async function runCheck(row, { repoRoot, spawn = defaultSpawn, load = defaultLoad }) {
  const started = Date.now();
  const since = () => (Date.now() - started) / 1000;

  if (row.module) {
    const invocation = `node ${row.module}`;
    let mod;
    try {
      mod = await load(row.module, repoRoot);
    } catch (error) {
      return {
        ok: false,
        seconds: since(),
        output: `${row.module} could not be imported: ${error.message}`,
        invocation,
      };
    }
    // The registry says this row returns findings. If the module does not, the
    // registry is wrong about it — fall back to the spawn rather than crash, and
    // say so, because a gate that dies on its own metadata protects nothing.
    if (typeof mod.run !== 'function') {
      const spawned = await runSpawn(row, { repoRoot, spawn, since });
      return {
        ...spawned,
        output:
          `[registry] ${row.name} declares module ${row.module}, which exports no run().` +
          `\n           Ran \`npm run ${row.name}\` instead.\n${spawned.output}`,
      };
    }
    try {
      const findings = (await mod.run({ repoRoot })) ?? [];
      return {
        ok: exitCodeFor(findings) === 0,
        // Carried so the composite can print a passing check's warnings, which
        // it would otherwise swallow with the rest of a green check's output.
        warned: findings.some((f) => !isError(f)),
        seconds: since(),
        output: renderFindings(row.name, findings, { remedy: mod.REMEDY }),
        invocation,
      };
    } catch (error) {
      return {
        ok: false,
        seconds: since(),
        output: `${row.name} threw: ${error.stack ?? error.message}`,
        invocation,
      };
    }
  }

  if (row.kind === 'spawn') return runSpawn(row, { repoRoot, spawn, since });

  // Neither kind. Before #509 this was the majority case and meant "spawn it";
  // now it means the row is incomplete, and saying so is worth more than a run
  // that happens to work — the next reader of the registry would learn the
  // wrong rule from a green line.
  return {
    ok: false,
    seconds: since(),
    output:
      `[registry] ${row.name} declares neither a \`module\` nor \`kind: 'spawn'\`.\n` +
      "           Give it a module on the findings interface, or kind: 'spawn' with the\n" +
      '           reason it cannot answer one (scripts/checks.registry.mjs).',
    invocation: `(nothing — ${row.name} is an incomplete registry row)`,
  };
}

/** `npm run <name>`, read by its exit code. The shape a spawn row comes back as. */
async function runSpawn(row, { repoRoot, spawn, since }) {
  const args = npmArgs(row);
  const result = await spawn(args, repoRoot);
  const ok = result.status === 0;
  const stdout = result.stdout ?? '';
  return {
    ok,
    seconds: since(),
    // A red suite prints every green test too: keep the failing ones.
    output: `${ok ? stdout : failuresOnly(stdout)}${result.stderr ?? ''}`.trimEnd(),
    invocation: `npm ${args.join(' ')}`,
  };
}

/**
 * Exit once everything written has left the process. A piped stream drains
 * after `process.exit` would have ended it, which cut long red reports short.
 *
 * @param {number} code
 */
export async function exitDrained(code) {
  await Promise.all([process.stdout, process.stderr].map((stream) => new Promise((done) => { stream.write('', done); })));
  process.exit(code);
}

/**
 * Run the whole composition in registry order, reporting a line per check as
 * it finishes. It does NOT stop at the first failure: one CI run should report
 * everything that is wrong, not the first thing.
 *
 * @param {object} deps
 * @param {string} deps.repoRoot
 * @param {object[]} [deps.rows]
 * @param {Function} [deps.onResult] (row, result) => void
 * @param {Function} [deps.spawn]
 * @param {Function} [deps.load]
 * @returns {Promise<{failures: object[], seconds: number, total: number}>}
 */
export async function runAll({ repoRoot, rows = CHECKS, onResult = () => {}, spawn, load, start = defaultStart }) {
  const started = Date.now();
  const failures = [];
  const warned = [];
  const take = (row, result) => {
    onResult(row, result);
    if (!result.ok) failures.push({ ...row, ...result });
    else if (result.warned) warned.push({ ...row, ...result });
  };
  // The long suites start first and run beside everything else; each is
  // reported when the others are done. An injected `spawn` keeps them in line.
  const beside = spawn ? [] : rows.filter((row) => row.background);
  const running = beside.map((row) => {
    const since = Date.now();
    return runCheck(row, { repoRoot, spawn: start, load }).then((result) => [row, { ...result, seconds: (Date.now() - since) / 1000 }]);
  });
  for (const row of rows) {
    if (!beside.includes(row)) take(row, await runCheck(row, { repoRoot, spawn, load }));
  }
  for (const [row, result] of await Promise.all(running)) take(row, result);
  return { failures, warned, seconds: (Date.now() - started) / 1000, total: rows.length };
}
