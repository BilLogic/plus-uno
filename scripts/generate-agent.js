/**
 * Single entry: refresh all agent-facing artifacts from design-system SSOT.
 *
 * After editing component MDX (figmaMeta, usage), token-mapping.md, or tokens SCSS:
 *   npm run generate:agent
 *
 * Usage:
 *   node scripts/generate-agent.js
 *   node scripts/generate-agent.js --check   (CI: fail if any generated output is stale)
 */

import { execSync } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

import { GENERATED } from './checks.registry.mjs';
import { recordsBehind } from './lib/generated-files.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');
const check = process.argv.includes('--check');
const flag = check ? ' --check' : '';

// The records `check:agent` covers, in their run order. A refresh also writes the
// lookup index, which is built from them and has a check row of its own.
const covered = recordsBehind('check:agent');
const steps = [...covered, ...(check ? [] : GENERATED.filter((r) => r.check === 'check:ds-index'))].map((record) => [
  record.name,
  `node ${record.generator}${flag}`,
]);

console.log(
  check
    ? 'check:agent — verifying committed agent artifacts against design-system SSOT (read-only)\n'
    : 'generate:agent — refreshing agent artifacts from design-system SSOT\n',
);

for (const [label, cmd] of steps) {
  console.log(`▸ ${label}`);
  try {
    execSync(cmd, { stdio: 'inherit', cwd: REPO_ROOT });
  } catch (err) {
    // execSync throws an Error carrying the child's status, and letting it
    // escape buries the step's own diagnostic under a Node stack trace. The
    // step already said what is wrong on stderr; all this layer owes the
    // reader is which step failed and the same exit code.
    console.error(`\n✗ ${check ? 'check' : 'generate'}:agent failed at: ${label}`);
    console.error(`  ${cmd}`);
    process.exit(typeof err.status === 'number' ? err.status : 1);
  }
}

if (check) {
  console.log('\n✓ check:agent complete — every generated artifact matches its source. Nothing was written.');
} else {
  console.log('\n✓ generate:agent complete');
  console.log('  Entry: design-system/guidelines/overview.md');
  console.log('  Views: design-system/agent-views/');
}
