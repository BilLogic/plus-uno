/**
 * Container stylesheet classes carry the `plus-container-` prefix.
 *
 * WHY THIS EXISTS. The code-bearing layout kit was called Patterns, then
 * Templates, and is now Containers. A leftover `plus-pattern-` or
 * `plus-template-` class in a stylesheet, a className string, a selector in a
 * test or a script that greps for one silently stops matching the markup. This
 * guard fails on any such class in live source.
 *
 * ALLOWED. Archived history: ADR bodies, the eval ledger, knowledge archive.
 *
 * Run: npm run test:scripts
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SELF = 'scripts/check-container-class-names.test.mjs';
const ALLOWED = [/^docs\/adr\//, /^docs\/evals\//, /^docs\/knowledge\/archive\//, /^node_modules\//, /^package-lock\.json$/];

/** The tracked lines that match `needle`, less the allowed history and this file. */
function liveHits(needle) {
  let out = '';
  try {
    out = execFileSync('git', ['grep', '-I', '-n', needle, '--', '.'], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 });
  } catch (err) {
    if (err.status !== 1) throw err;
  }
  return out
    .split('\n')
    .filter(Boolean)
    .filter((line) => {
      const file = line.split(':')[0];
      return file !== SELF && !ALLOWED.some((re) => re.test(file));
    })
    .map((line) => line.slice(0, 160));
}

test('no plus-pattern- class remains in live source', () => {
  const hits = liveHits('plus-pattern');
  assert.deepEqual(hits, [], `plus-pattern- classes left:\n${hits.slice(0, 20).join('\n')}`);
});

test('no plus-template class remains in live source', () => {
  const hits = [...liveHits('plus-template'), ...liveHits('plus-table-template')];
  assert.deepEqual(hits, [], `plus-template classes left:\n${hits.slice(0, 20).join('\n')}`);
});
