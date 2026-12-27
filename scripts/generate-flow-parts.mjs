#!/usr/bin/env node
/**
 * Generate computed flow-local Parts data: `design-system/src/flows/flow-parts.json`.
 *
 * Computes Built from, Where used, states, and props for every flow-local Part
 * from the code so Storybook Part pages and agents cannot drift.
 *
 * Usage:
 *   node scripts/generate-flow-parts.mjs
 *   node scripts/generate-flow-parts.mjs --check   (CI: fail if stale, write nothing)
 */
import fs from 'node:fs';
import path from 'node:path';

import { REPO_ROOT } from './lib/corpus.mjs';
import { isEntry, main } from './lib/findings.mjs';
import { buildFlowParts, undescribedPartProps } from './lib/flow-parts.mjs';

export const FLOW_PARTS_FILE = 'design-system/src/flows/flow-parts.json';
const DRIFT = 'Run `npm run regenerate`.';

/** Renders the flow-parts JSON representation. */
export function renderPartsJson(data) {
  return JSON.stringify(data, null, 2) + '\n';
}

/** The drift check. Reports and never writes. */
export function run({ repoRoot = REPO_ROOT } = {}) {
  const abs = path.join(repoRoot, FLOW_PARTS_FILE);
  const data = buildFlowParts(repoRoot);
  const expected = renderPartsJson(data);
  // A Part page's props table is read from the source, so a prop with no JSDoc is an empty cell.
  const undescribed = undescribedPartProps(data).map((key) => {
    const [part, prop] = key.split(' ');
    const [area, name] = part.split('/');
    return { file: data[area][name].source, message: `${name} prop \`${prop}\` has no description. Add a JSDoc comment above its propTypes entry.` };
  });

  if (!fs.existsSync(abs)) {
    return [...undescribed, { file: FLOW_PARTS_FILE, message: `Missing generated flow-parts file. ${DRIFT}` }];
  }

  const current = fs.readFileSync(abs, 'utf8');
  if (current !== expected) {
    return [...undescribed, { file: FLOW_PARTS_FILE, message: `Stale generated flow-parts file. ${DRIFT}` }];
  }

  return undescribed;
}

/** The green line for checks. */
export function summary({ repoRoot = REPO_ROOT } = {}) {
  const data = buildFlowParts(repoRoot);
  const areas = Object.keys(data);
  const partsCount = areas.reduce((sum, area) => sum + Object.keys(data[area]).length, 0);
  const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
  return `${FLOW_PARTS_FILE} up to date (${plural(partsCount, 'part')} across ${plural(areas.length, 'area')}).`;
}

/** Writes the flow-parts JSON file. */
export function write(repoRoot = REPO_ROOT) {
  const abs = path.join(repoRoot, FLOW_PARTS_FILE);
  const data = buildFlowParts(repoRoot);
  const content = renderPartsJson(data);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content, 'utf8');
  return { file: FLOW_PARTS_FILE, data };
}

if (isEntry(import.meta.url)) {
  if (process.argv.includes('--check')) {
    main(import.meta.url, 'check:flow-parts', { run, summary });
  } else {
    const { file, data } = write();
    const areas = Object.keys(data);
    const partsCount = areas.reduce((sum, area) => sum + Object.keys(data[area]).length, 0);
    console.log(`✓ wrote ${file} (${partsCount} parts across ${areas.length} areas)`);
  }
}
