/**
 * Whether to run the eval's browser rehearsals: the slowest tests in
 * `test:scripts`, over five of its six minutes. They test the eval harness, so
 * locally they run only when the change touches it. The storybook gate runs
 * them all on every batch (`REHEARSALS=always`), which is where a change
 * elsewhere that breaks one is found.
 */
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

/** The eval's own code, its data, and the lockfile that pins its browser. */
export const EVAL_FILES = /^(scripts\/(eval-|lib\/(eval-|rehearsals|gemini-agent|codex-agent|__fixtures__\/eval))|docs\/evals\/|package-lock\.json$)/;

const git = (args, cwd) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).split('\n').filter(Boolean);

/** Files that differ from where the branch left main, committed or not. */
export function changedFiles(cwd = root) {
  const [base] = git(['merge-base', 'origin/main', 'HEAD'], cwd);
  return [...git(['diff', '--name-only', '--no-renames', base], cwd), ...git(['ls-files', '--others', '--exclude-standard'], cwd)];
}

/** `false` to run them, else the reason to print beside each skip. */
export function skipRehearsals({ env = process.env, changed = changedFiles } = {}) {
  if (env.SKIP_BROWSER_TESTS) return 'SKIP_BROWSER_TESTS is set (test:scripts:quick)';
  if (env.REHEARSALS === 'always') return false;
  let files;
  try {
    files = changed();
  } catch {
    return false; // No main to compare with: run them.
  }
  return files.some((file) => EVAL_FILES.test(file)) ? false : 'the eval is unchanged (REHEARSALS=always runs them; the batch gate does)';
}
