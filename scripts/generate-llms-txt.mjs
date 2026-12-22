#!/usr/bin/env node
/**
 * The llms.txt index and its markdown twins, generated into the build output from the same
 * facts the lookup reads (`scripts/lib/ds-facts.mjs`). It runs in `build:all`, so it ships
 * with a release; nothing it writes is committed.
 *
 *   node scripts/generate-llms-txt.mjs                 write dist/llms.txt and dist/storybook/{llms.txt,llms/}
 *   node scripts/generate-llms-txt.mjs --check         fail when a barrel name has no twin, a required file
 *                                                      is missing or a size ceiling is passed (check:llms-txt)
 *   node scripts/generate-llms-txt.mjs --check --dir D hold a written output folder to the same rules
 */
import fs from 'node:fs';
import path from 'node:path';

import { REPO_ROOT } from './lib/corpus.mjs';
import { loadFacts } from './lib/ds-facts.mjs';
import { isEntry, main } from './lib/findings.mjs';
import { buildSite, verifySite } from './lib/llms-txt.mjs';

const PATTERNS_DIR = 'design-system/agent-views/patterns';

function readPatterns(root) {
  const dir = path.join(root, PATTERNS_DIR);
  return new Map(fs.readdirSync(dir).filter((f) => f.endsWith('.md')).sort().map((f) => [f.slice(0, -3), fs.readFileSync(path.join(dir, f), 'utf8')]));
}

function readTree(dir) {
  const files = new Map();
  const walk = (d) => {
    for (const e of fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }) : []) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else files.set(path.relative(dir, p).split(path.sep).join('/'), fs.readFileSync(p, 'utf8'));
    }
  };
  walk(dir);
  return files;
}

/** check:llms-txt: one finding per reason the files cannot ship; `dir` reads a written folder instead of generating. */
export function run({ repoRoot = REPO_ROOT, dir, facts = loadFacts(repoRoot), patterns = readPatterns(repoRoot) } = {}) {
  const files = dir ? readTree(dir) : buildSite(facts, patterns);
  return verifySite(files, facts, patterns).map((message) => ({ message }));
}

/** Write the index at the site root and beside the Storybook, and the twins under the Storybook. */
export function write(root = REPO_ROOT, dist = path.join(root, 'dist'), { facts = loadFacts(root), patterns = readPatterns(root) } = {}) {
  const files = buildSite(facts, patterns);
  const problems = verifySite(files, facts, patterns);
  if (problems.length) throw new Error(`llms.txt cannot ship:\n${problems.map((p) => `  - ${p}`).join('\n')}`);
  for (const [rel, content] of files) {
    const target = path.join(dist, 'storybook', rel);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, content);
  }
  fs.writeFileSync(path.join(dist, 'llms.txt'), files.get('llms.txt'));
  return files.size;
}

const flag = (name) => {
  const i = process.argv.indexOf(name);
  return i === -1 ? undefined : process.argv[i + 1];
};

if (isEntry(import.meta.url) && !process.argv.includes('--check')) {
  console.log(`llms.txt: wrote ${write()} files to dist/storybook, and the index to dist/llms.txt`);
}

if (process.argv.includes('--check')) main(import.meta.url, 'check:llms-txt', {
  run: () => run({ dir: flag('--dir') }),
  summary: () => 'every barrel name, pattern and token role has a twin, the index and required files exist, and each stays under its size ceiling.',
  remedy: '-> Run `npm run build:all` to regenerate; a missing twin means the generator and the barrel disagree.',
});
