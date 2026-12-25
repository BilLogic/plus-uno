#!/usr/bin/env node
/**
 * `npm run regenerate` — the one command for a stale generated file.
 *
 * It asks each record in `GENERATED` (`scripts/checks.registry.mjs`) whether
 * its files are stale and rewrites only those, in the records' order, so a file
 * built from a refreshed file is refreshed in turn. Then it re-records each
 * ratchet baseline the gate finds out of date, when the new record only
 * tightens. One that would let more through is put back and named: fix the
 * cause, or run that check's own `--update` and say why in the pull request.
 *
 * Run it again with nothing changed and it writes nothing.
 *
 * `npm run regenerate:browser` re-records the baselines measured in a real
 * browser. That takes minutes, so it is its own command.
 *
 * Usage:
 *   npm run regenerate
 *   npm run regenerate:browser
 */
import { execSync } from 'node:child_process';

import { ALL, GENERATED, byName, triggersOf } from './checks.registry.mjs';
import { runCheck } from './harness-runner.mjs';
import { REPO_ROOT } from './lib/corpus.mjs';
import { refresh } from './lib/generated-files.mjs';

const typed = process.argv.slice(2);
const inBrowser = (row) => ['storybook-gate', 'nightly'].some((trigger) => triggersOf(row).includes(trigger));
const recorded = ALL.filter((row) => row.update);

if (typed[0] === '--verdict') {
  // The gate's own verdict on one row, in a fresh process so nothing it read earlier is remembered.
  const { ok, output } = await runCheck(byName(typed[1]), { repoRoot: REPO_ROOT });
  console.log(output);
  process.exit(ok ? 0 : 1);
}

if (typed.includes('--browser')) {
  for (const row of recorded.filter(inBrowser)) execSync(row.update, { cwd: REPO_ROOT, stdio: 'inherit' });
  process.exit(0);
}

const { refreshed, failed } = refresh({
  repoRoot: REPO_ROOT,
  records: GENERATED,
  baselines: recorded
    .filter((row) => !inBrowser(row))
    .map((row) => ({
      name: row.name,
      file: row.baseline,
      check: `node scripts/regenerate.mjs --verdict ${row.name}`,
      update: row.update,
    })),
});

for (const { name, output } of failed) {
  console.error(`\n${'─'.repeat(72)}\n✗ ${name} needs a fix, and a refresh cannot make it:\n\n${output}`);
}
if (failed.length) {
  console.error(`\n✗ regenerate: ${refreshed.length} file(s) refreshed, ${failed.length} left to fix: ${failed.map((f) => f.name).join(', ')}`);
  process.exit(1);
}
console.log(refreshed.length ? `\n✓ regenerate: ${refreshed.length} file(s) refreshed.` : '✓ regenerate: nothing is stale.');
