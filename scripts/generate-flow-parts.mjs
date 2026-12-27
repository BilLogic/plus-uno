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
// The props rows have their own file: only a Part page reads them, so the CLI package leaves it out.
export const FLOW_PART_PROPS_FILE = 'design-system/src/flows/flow-part-props.json';
const DRIFT = 'Run `npm run regenerate`.';

/** The two files, as `[file, content]`: each part without its props, and the props alone. */
export function renderPartsFiles(data) {
  const pick = (fn) => Object.fromEntries(Object.entries(data).map(([area, parts]) => [
    area,
    Object.fromEntries(Object.entries(parts).map(([name, part]) => [name, fn(part)])),
  ]));
  return [
    [FLOW_PARTS_FILE, pick(({ props, ...part }) => part)],
    [FLOW_PART_PROPS_FILE, pick((part) => part.props)],
  ].map(([file, value]) => [file, JSON.stringify(value, null, 2) + '\n']);
}

/** The drift check. Reports and never writes. */
export function run({ repoRoot = REPO_ROOT } = {}) {
  const data = buildFlowParts(repoRoot);
  // A Part page's props table is read from the source, so a prop with no JSDoc is an empty cell.
  const undescribed = undescribedPartProps(data).map((key) => {
    const [part, prop] = key.split(' ');
    const [area, name] = part.split('/');
    return { file: data[area][name].source, message: `${name} prop \`${prop}\` has no description. Add a JSDoc comment above its propTypes entry.` };
  });

  const stale = renderPartsFiles(data).flatMap(([file, expected]) => {
    const abs = path.join(repoRoot, file);
    if (!fs.existsSync(abs)) return [{ file, message: `Missing generated flow-parts file. ${DRIFT}` }];
    return fs.readFileSync(abs, 'utf8') === expected ? [] : [{ file, message: `Stale generated flow-parts file. ${DRIFT}` }];
  });

  return [...undescribed, ...stale];
}

/** The green line for checks. */
export function summary({ repoRoot = REPO_ROOT } = {}) {
  const data = buildFlowParts(repoRoot);
  const areas = Object.keys(data);
  const partsCount = areas.reduce((sum, area) => sum + Object.keys(data[area]).length, 0);
  const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
  return `${FLOW_PARTS_FILE} up to date (${plural(partsCount, 'part')} across ${plural(areas.length, 'area')}).`;
}

/** Writes the flow-parts JSON files. */
export function write(repoRoot = REPO_ROOT) {
  const data = buildFlowParts(repoRoot);
  for (const [file, content] of renderPartsFiles(data)) {
    const abs = path.join(repoRoot, file);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, content, 'utf8');
  }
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
