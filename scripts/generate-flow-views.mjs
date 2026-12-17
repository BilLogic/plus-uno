#!/usr/bin/env node
/**
 * Generate the agent view of every Flow, `design-system/agent-views/flows/`:
 * one `<Area>/<Flow>.md` per flow listing its Screens and what each is built
 * from, and an `index.md` that is the existence list of flows. Both are
 * rendered from the flow's source (`scripts/lib/flows.mjs`); nothing in the
 * folder is authored. The flows also join `ds-index.json`
 * (`scripts/lib/ds-lookup.mjs`, written by `generate-ds-index.mjs`), so the
 * lookup index knows them too.
 *
 * A flow whose source cannot be read as the shape `flows.mjs` describes (a
 * Screen story with no single source file, an unknown declared pattern) is a
 * finding: `--check` fails on it, and a plain run writes the views and then
 * exits non-zero naming it.
 *
 * Usage:
 *   node scripts/generate-flow-views.mjs
 *   node scripts/generate-flow-views.mjs --check   (CI: fail if stale, write nothing)
 */
import fs from 'node:fs';
import path from 'node:path';

import { componentContext } from './lib/component-context.mjs';
import { REPO_ROOT, documents, text } from './lib/corpus.mjs';
import { loadFacts } from './lib/ds-facts.mjs';
import { FLOW_VIEWS, FLOW_VIEWS_HEADER, buildFlows, buildShelfData, flowArtifactsOf, flowProblems } from './lib/flows.mjs';
import { isEntry, main } from './lib/findings.mjs';

/** The real pattern names a declaration is held to: the Patterns pages, as the component docs know them. */
export function patternNamesFrom(root) {
  const facts = loadFacts(root);
  const { pages } = componentContext(root, facts.manifests.components.components, { source: true });
  return pages.filter((p) => p.kind === 'pattern' && p.name !== 'Overview').map((p) => p.name);
}

const DRIFT = 'Run `node scripts/generate-flow-views.mjs` (or `npm run regenerate`).';

/** The flows, their files and their problems, read once. */
function read(repoRoot, patternNames) {
  const flows = buildFlows(repoRoot, { patternNames: patternNames ?? patternNamesFrom(repoRoot) });
  return { flows, artifacts: flowArtifactsOf(flows, { repoRoot }), problems: flowProblems(flows) };
}

/** Generated views no flow produces any more: files carrying this generator's header that are not expected. */
function orphans(repoRoot, expected) {
  return documents(FLOW_VIEWS, { root: repoRoot, ext: ['.md'] }).filter(
    (file) => !expected.has(file) && text(file, { root: repoRoot }).startsWith(FLOW_VIEWS_HEADER),
  );
}

/** The drift check. Reports and never writes. */
export function run({ repoRoot = REPO_ROOT, patternNames } = {}) {
  const { artifacts, problems } = read(repoRoot, patternNames);
  const found = problems.map(({ file, message }) => ({ file, message }));
  for (const { file, content } of artifacts) {
    const abs = path.join(repoRoot, file);
    const current = fs.existsSync(abs) ? text(file, { root: repoRoot }) : null;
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
export function summary({ repoRoot = REPO_ROOT, patternNames } = {}) {
  const { flows } = read(repoRoot, patternNames);
  const { shelfScreens, phaseFlows } = buildShelfData(repoRoot);
  const shelfScreenNames = new Set(shelfScreens.map((s) => `${s.area}/${s.name}`));
  const legacyFlows = flows.filter((f) => !f.title.startsWith('Screens/') && !shelfScreenNames.has(`${f.area}/${f.name}`));
  const flowCount = phaseFlows.length + legacyFlows.length;
  // Prefer shelf Screens; fixtures with only legacy nested Screens fall back to those.
  const screenCount = shelfScreens.length || flows.reduce((n, f) => n + f.screens.length, 0);
  const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
  return `${FLOW_VIEWS}/ up to date (${plural(flowCount, 'flow')}, ${plural(screenCount, 'Screen')}).`;
}

/** Write every view, and take away the generated ones whose flow is gone. Returns the files and the problems found. */
export function write({ repoRoot = REPO_ROOT, patternNames } = {}) {
  const { artifacts, problems } = read(repoRoot, patternNames);
  for (const file of orphans(repoRoot, new Set(artifacts.map((a) => a.file)))) fs.rmSync(path.join(repoRoot, file));
  for (const { file, content } of artifacts) {
    const abs = path.join(repoRoot, file);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, content, 'utf8');
  }
  return { files: artifacts.map((a) => a.file), problems };
}

if (isEntry(import.meta.url)) {
  if (process.argv.includes('--check')) {
    main(import.meta.url, 'check:flow-views', { run, summary });
  } else {
    const { files, problems } = write();
    console.log(`✓ ${files.length} files in ${FLOW_VIEWS}/`);
    for (const { file, message } of problems) console.error(`✗ ${file}  ${message}`);
    if (problems.length) process.exitCode = 1;
  }
}
