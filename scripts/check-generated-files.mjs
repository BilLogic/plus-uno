#!/usr/bin/env node
/**
 * `npm run check:generated-files` — every generated file has one record.
 *
 * The records are `GENERATED` in `scripts/checks.registry.mjs`: a file's
 * inputs, its generator and the check that says it is stale. A generated file
 * without one is a file `npm run regenerate` never refreshes and no red check
 * explains, so it fails here by name. So does a record that has stopped being
 * true: a glob that matches nothing, a check that is not in the registry, two
 * records writing one file, or a record listed before one it reads from.
 *
 * Run: npm run check:generated-files
 */
import { GENERATED, byName } from './checks.registry.mjs';
import { REPO_ROOT } from './lib/corpus.mjs';
import { main } from './lib/findings.mjs';
import { faults, repoFiles, unrecorded } from './lib/generated-files.mjs';

export const REMEDY =
  '  -> Give the file or generator a record in GENERATED (scripts/checks.registry.mjs): its inputs,\n' +
  '     its outputs, its generator and its check. A record goes after the ones it reads from.';

export function run({ repoRoot = REPO_ROOT, records = GENERATED } = {}) {
  const files = repoFiles(repoRoot);
  return [
    ...unrecorded(files, records, repoRoot).map((file) => ({ file, message: 'is generated and has no record.' })),
    ...faults(files, records, byName).map((message) => ({ message })),
  ];
}

export const summary = () => `${GENERATED.length} records cover every generated file.`;

main(import.meta.url, 'check:generated-files', { run, summary, remedy: REMEDY });
