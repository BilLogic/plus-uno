#!/usr/bin/env node
/**
 * `npm run check:token-generation` — `npm run generate:tokens` cannot silently
 * delete tokens, and the SCSS it writes is what its source says now.
 *
 * See `scripts/token-generation.mjs` for what it did before this existed: it
 * printed "Token generation is DISABLED to protect existing tokens" and then
 * wrote all four files anyway, taking `_colors.scss` from 195 tokens to 5 and
 * reporting `✅ All token files generated successfully!`.
 *
 * WHAT THIS ASSERTS, AND WHY IT IS PHRASED THIS WAY. Not "the generator
 * refuses" — that would go red on the day someone fixes the Figma exports, and
 * a gate that fails when the problem is FIXED is a gate that gets deleted. The
 * invariant is the conditional:
 *
 *   the generator exits non-zero if and only if it says a file would shrink,
 *   and a --dry-run leaves every token file byte-for-byte unchanged.
 *
 * That holds in both worlds — today's, where the sources are incomplete, and
 * the one where they are whole — and it is exactly the property that was
 * missing.
 *
 * Run: `npm run check:token-generation`.
 */
import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { tokenSources } from '../design-system/src/lib/tokens-node.mjs';
import { text } from './lib/corpus.mjs';
import { byRoot, main } from './lib/findings.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');

export const REMEDY =
  '  -> `npm run generate:tokens` is documented in skills/uno-maintain as the way\n' +
  '     to regenerate SCSS from source. It has to be safe to run.';

/**
 * The one refusal this check accepts: the generator declining to shrink a token
 * file, which is the export being incomplete rather than the generator being
 * wrong. Every other non-zero exit (a stale exception, a thrown error, a second
 * mode) is a finding, so it cannot pass CI by printing a refusal.
 */
export const SHRINK_REFUSAL = 'A generator may not shrink the thing it generates';

/**
 * The token files by name, each with the hash of what it says right now.
 *
 * WHERE THEY ARE is `tokens-node`'s (#620/#621) rather than a path spelled
 * here, and so is the read: `tokenSources` hands back the text, so this check
 * no longer pairs a listing with a `readFileSync` of its own and cannot end up
 * hashing a different tree from the one it listed.
 */
const digest = (repoRoot) =>
  Object.fromEntries(
    tokenSources({ root: repoRoot }).map((source) => [
      source.file,
      crypto.createHash('sha256').update(source.text).digest('hex'),
    ]),
  );

/**
 * The measurement: hash the token files, run the generator dry, hash them
 * again. It is a spawn because that is what is under test — not because the
 * check cannot be a function — so it happens inside `run`, once per root, and
 * `summary` reads the same result rather than running the generator twice.
 */
const measure = byRoot((repoRoot) => {
  const before = digest(repoRoot);

  /*
   * spawnSync, not execFileSync. The refusal is written with `console.error`, and
   * execFileSync returns only stdout when the child exits 0 — so a mutation that
   * printed the refusal and forgot to exit read as a clean pass. That is the exact
   * defect this check exists to catch, and it slipped through the first draft
   * until the mutation test went looking for it.
   */
  const generator = spawnSync('node', ['scripts/generate-all-tokens.js', '--dry-run'], {
    cwd: repoRoot,
    encoding: 'utf8',
  });
  const output = `${generator.stdout ?? ''}${generator.stderr ?? ''}`;
  const status = generator.status ?? 1;

  const after = digest(repoRoot);
  const compared = spawnSync('node', ['scripts/generate-all-tokens.js', '--check'], { cwd: repoRoot, encoding: 'utf8' });
  const stale = [...(compared.stderr ?? '').matchAll(/^✗ (.+)$/gm)].map((m) => m[1]);
  return { before, stale, after, output, status, refusedShrink: output.includes(SHRINK_REFUSAL) };
});

/** The `❌` lines the generator printed and the lines under them, for quoting. */
const quoted = (output) => {
  const at = output.indexOf('❌');
  return (at < 0 ? output : output.slice(at)).trim().split('\n').map((l) => `    ${l.trim()}`).filter((l) => l.trim()).join('\n');
};

/**
 * The verdict on one generator run, from its exit status and output alone.
 * @returns {string[]}
 */
export function verdict({ status, output }) {
  const refusedShrink = output.includes(SHRINK_REFUSAL);
  if (refusedShrink && status === 0) {
    return ['the generator said a file would shrink and still exited 0 — the refusal is cosmetic.'];
  }
  if (!refusedShrink && status !== 0) {
    return [`the generator exited ${status}, and not because a file would shrink:\n${quoted(output) || '    (no output)'}`];
  }
  return [];
}

/** @returns {import('./lib/findings.mjs').Finding[]} */
export function run({ repoRoot = REPO_ROOT } = {}) {
  const { before, after, output, status, stale } = measure(repoRoot);
  const found = [...verdict({ status, output }), ...stale];

  for (const [file, hash] of Object.entries(before)) {
    if (after[file] !== hash) found.push(`${file} CHANGED during --dry-run. Nothing may be written on that path.`);
  }
  for (const file of Object.keys(after)) {
    if (!(file in before)) found.push(`${file} was created during --dry-run.`);
  }

  /*
   * The claim that used to be printed unconditionally beside a validation that had
   * been commented out. Read from the SOURCE rather than from the run: on the
   * refusal path the generator exits long before reaching that line, so watching
   * the output would be watching a branch that is not taken.
   */
  const source = text('scripts/generate-all-tokens.js', { root: repoRoot });
  if (/console\.log\([`'"]✅[^`'"]*Validation passed/.test(source)) {
    found.push(
      'the generator still prints "✅ Validation passed" — validateSemanticTokens is ' +
        'commented out, so that is a claim and not a result.',
    );
  }

  return found.map((message) => ({ message }));
}

/** The green line, which carries the exit code and which branch earned it. */
export function summary({ repoRoot = REPO_ROOT } = {}) {
  const { status, refusedShrink } = measure(repoRoot);
  return (
    `--dry-run wrote nothing, exit ${status} ` +
    `${refusedShrink ? 'with a named refusal' : 'and no file would shrink'}`
  );
}

main(import.meta.url, 'check:token-generation', { run, summary, remedy: REMEDY });
