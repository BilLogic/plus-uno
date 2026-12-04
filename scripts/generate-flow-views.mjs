#!/usr/bin/env node
/**
 * Generate the agent view of every Flow, `design-system/agent-views/flows/`:
 * one `<Area>/<Flow>.md` per flow listing its screens and what each is built
 * from, and an `index.md` that is the existence list of flows. Both are
 * rendered from the flow's source (`scripts/lib/flows.mjs`); nothing in the
 * folder is authored. The flows also join `ds-index.json`
 * (`scripts/generate-ds-index.mjs`), so the lookup index knows them too.
 *
 * Usage:
 *   node scripts/generate-flow-views.mjs
 *   node scripts/generate-flow-views.mjs --check   (CI: fail if stale, write nothing)
 */
import fs from 'node:fs';
import path from 'node:path';

import { componentContext } from './lib/component-context.mjs';
import { governedNamesOf } from './lib/component-render.mjs';
import { REPO_ROOT, documents } from './lib/corpus.mjs';
import { loadFacts } from './lib/ds-facts.mjs';
import { FLOW_VIEWS, FLOW_VIEWS_HEADER, buildFlows, flowArtifacts } from './lib/flows.mjs';
import { isEntry, main } from './lib/findings.mjs';

/** The patterns that govern a component, from the same edges the component docs print as "Governed by". */
export function governedByFrom(root) {
  const facts = loadFacts(root);
  const { edges } = componentContext(root, facts.manifests.components.components, { source: true });
  return (name) => governedNamesOf(name, edges[name]);
}

const DRIFT = 'Run `node scripts/generate-flow-views.mjs` (or `npm run regenerate`).';

const artifactsOf = (repoRoot, governedBy) => flowArtifacts(repoRoot, { governedBy: governedBy ?? governedByFrom(repoRoot) });

/** Generated views no flow produces any more: files carrying this generator's header that are not expected. */
function orphans(repoRoot, expected) {
  return documents(FLOW_VIEWS, { root: repoRoot, ext: ['.md'] }).filter(
    (file) => !expected.has(file) && fs.readFileSync(path.join(repoRoot, file), 'utf8').startsWith(FLOW_VIEWS_HEADER),
  );
}

/** The drift check. Reports and never writes. */
export function run({ repoRoot = REPO_ROOT, governedBy } = {}) {
  const artifacts = artifactsOf(repoRoot, governedBy);
  const found = [];
  for (const { file, content } of artifacts) {
    const abs = path.join(repoRoot, file);
    const current = fs.existsSync(abs) ? fs.readFileSync(abs, 'utf8') : null;
    if (current !== content) {
      found.push({ file, message: `${current === null ? 'Missing' : 'Stale'} generated view. ${DRIFT}` });
    }
  }
  for (const file of orphans(repoRoot, new Set(artifacts.map((a) => a.file)))) {
    found.push({ file, message: `Generated view of a flow that is gone. ${DRIFT}` });
  }
  return found;
}

/** The green line, which carries what the views were measured to hold. */
export function summary({ repoRoot = REPO_ROOT, governedBy } = {}) {
  const flows = buildFlows(repoRoot, { governedBy: governedBy ?? governedByFrom(repoRoot) });
  const screens = flows.reduce((n, f) => n + f.screens.length, 0);
  const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
  return `${FLOW_VIEWS}/ up to date (${plural(flows.length, 'flow')}, ${plural(screens, 'screen')}).`;
}

/** Write every view, and take away the generated ones whose flow is gone. */
export function write({ repoRoot = REPO_ROOT, governedBy } = {}) {
  const artifacts = artifactsOf(repoRoot, governedBy);
  for (const file of orphans(repoRoot, new Set(artifacts.map((a) => a.file)))) fs.rmSync(path.join(repoRoot, file));
  for (const { file, content } of artifacts) {
    const abs = path.join(repoRoot, file);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, content, 'utf8');
  }
  return artifacts.map((a) => a.file);
}

if (isEntry(import.meta.url)) {
  if (process.argv.includes('--check')) {
    main(import.meta.url, 'check:flow-views', { run, summary });
  } else {
    const files = write();
    console.log(`✓ ${files.length} files in ${FLOW_VIEWS}/`);
  }
}
