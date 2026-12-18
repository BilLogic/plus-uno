/**
 * Figma node check for the Flows, Screens and Parts shelves: every Flow, Screen and Part names the node of its
 * frame or section in the Flows and screens file, or sits in `design-system/src/flows/figma-exempt.json` with the
 * reason it is not drawn yet. The node is `figmaNode` on a Flow record and a `figmaNode` prop on a Screen or Part page.
 */
import fs from 'node:fs';
import path from 'node:path';

import { REPO_ROOT, text } from './corpus.mjs';
import { readShelves } from './flow-shelves.mjs';

export const EXEMPT_FILE = 'design-system/src/flows/figma-exempt.json';
const NODE_ID = /^\d+:\d+$/;

export const REMEDY =
  '  -> Give each Flow, Screen and Part its Figma node: `figmaNode: \'<id>\'` on a Flow record, `figmaNode="<id>"` on a\n' +
  '     ScreenPage or PartPage. A record not drawn in Figma yet goes in ' + EXEMPT_FILE + ' as { kind, title, reason }.';

/** The node a Screen or Part page names, or null. */
const pageNode = (file, repoRoot) => {
  const m = text(file, { root: repoRoot }).match(/\bfigmaNode=(?:"([^"]*)"|\{'([^']*)'\})/);
  return m ? (m[1] ?? m[2]) : null;
};

/** Every record with its kind, title and node. */
export function recordsOf(repoRoot = REPO_ROOT) {
  const { screens, parts, flows } = readShelves(repoRoot);
  return [
    ...flows.map((f) => ({ kind: 'Flow', title: `${f.phase}/${f.name}`, file: f.recordFile, node: f.figmaNode })),
    ...[...screens.values()].map((s) => ({ kind: 'Screen', title: s.title, file: s.file, node: pageNode(s.file, repoRoot) })),
    ...parts.map((p) => ({ kind: 'Part', title: p.title, file: p.file, node: pageNode(p.file, repoRoot) })),
  ];
}

export function run({ repoRoot = REPO_ROOT } = {}) {
  const findings = [];
  const records = recordsOf(repoRoot);
  const exemptAbs = path.join(repoRoot, EXEMPT_FILE);
  let exempt = [];
  if (fs.existsSync(exemptAbs)) {
    try {
      exempt = JSON.parse(fs.readFileSync(exemptAbs, 'utf8'));
    } catch (err) {
      return [{ file: EXEMPT_FILE, message: `Cannot parse ${EXEMPT_FILE}: ${err.message}` }];
    }
  }
  const key = (kind, title) => `${kind}\n${title}`;
  const byKey = new Map(records.map((r) => [key(r.kind, r.title), r]));
  const exempted = new Set();
  for (const e of exempt) {
    const rec = byKey.get(key(e.kind, e.title));
    if (!e.reason || !String(e.reason).trim()) findings.push({ file: EXEMPT_FILE, message: `Exempt ${e.kind} "${e.title}" gives no reason.` });
    if (!rec) findings.push({ file: EXEMPT_FILE, message: `Exempt ${e.kind} "${e.title}" names no record.` });
    else if (rec.node) findings.push({ file: rec.file, message: `${e.kind} "${e.title}" has a Figma node and is also exempt. Drop it from ${EXEMPT_FILE}.` });
    exempted.add(key(e.kind, e.title));
  }
  for (const r of records) {
    if (exempted.has(key(r.kind, r.title))) continue;
    if (!r.node) findings.push({ file: r.file, message: `${r.kind} "${r.title}" has no Figma node. Add \`figmaNode\`, or list it in ${EXEMPT_FILE} with a reason.` });
    else if (!NODE_ID.test(r.node)) findings.push({ file: r.file, message: `${r.kind} "${r.title}" has a Figma node "${r.node}" that is not an id like "16400:8835".` });
  }
  return findings;
}

export function summary({ repoRoot = REPO_ROOT } = {}) {
  const records = recordsOf(repoRoot);
  const exempt = records.filter((r) => !r.node).length;
  return `${records.length - exempt} linked, ${exempt} exempt (${records.length} Flows, Screens and Parts).`;
}
