#!/usr/bin/env node
/**
 * `npm run check:no-templates-import` — no live code, docs, or script imports
 * or cites the retired `@/templates` barrel.
 *
 * Containers live under `design-system/src/components/containers/` (and Table
 * under `design-system/src/components/text-and-data-display/Table/`), and all
 * of them export from `@/components`. Historical records (the eval ledger, old
 * ADR text, and changelogs) are skipped by exact path with each reason listed.
 *
 * Run: npm run check:no-templates-import
 */

import fs from 'node:fs';
import path from 'node:path';

import { REPO_ROOT } from './lib/corpus.mjs';
import { byRoot, main } from './lib/findings.mjs';
import { trackedSources } from './lib/tracked-sources.mjs';

export { REPO_ROOT };

/**
 * Exact repo-relative paths skipped because they are historical records rather
 * than live imports. Never use a directory prefix or glob here.
 */
export const HISTORICAL_EXEMPTIONS = Object.freeze({
  'docs/evals/ds-usage-ledger.jsonl': 'historical eval ledger recording pre-move runs verbatim',
  'docs/knowledge/changelog.md': 'historical changelog recording past harness entries',
  'scripts/check-no-templates-import.mjs': 'this check names the retired alias and folder it forbids',
  'scripts/check-no-templates-import.test.mjs': 'the test plants the retired alias to see the check fail',
});

const SEARCHED = /\.(?:jsx?|tsx?|mjs|cjs|mdx?|scss|css|sh|json|jsonl|ts|yml|yaml|html)$/;
const RETIRED_SPEC = `@/${'templates'}`;
const RETIRED_DIR = `src/${'templates'}`;
// The alias (as an import or in prose) and the old folder path. `storybook-docs/templates` and `agent-views/templates` are other folders and do not match.
const TEMPLATES_REF = new RegExp(`(?<![\\w/.-])${RETIRED_SPEC}(?![\\w-])|(?<![\\w-])${RETIRED_DIR}(?![\\w-])`, 'g');
const NL = String.fromCharCode(10);

const lineOf = (text, index) => text.slice(0, index).split(NL).length;

const REMEDY = '  -> import containers and Table from `@/components`; remove any `@/templates` specifier or `src/templates/` path.';

const scan = byRoot((repoRoot) => {
  const files = trackedSources(repoRoot, [], SEARCHED);
  const findings = [];
  for (const { path: rel, text } of files) {
    if (Object.hasOwn(HISTORICAL_EXEMPTIONS, rel)) continue;
    for (const m of text.matchAll(TEMPLATES_REF)) {
      findings.push({
        file: rel,
        line: lineOf(text, m.index),
        message: `references retired ${m[0]} — import from '@/components'; containers live in design-system/src/components/containers/`,
      });
    }
  }
  return { files: files.length, findings };
});

/** @returns {import('./lib/findings.mjs').Finding[]} */
export function run({ repoRoot = REPO_ROOT } = {}) {
  return scan(repoRoot).findings;
}

export function summary({ repoRoot = REPO_ROOT } = {}) {
  const { files } = scan(repoRoot);
  return `${files} files swept, no @/templates imports (${Object.keys(HISTORICAL_EXEMPTIONS).length} historical records exempted)`;
}

main(import.meta.url, 'check:no-templates-import', { run, summary, remedy: REMEDY });
