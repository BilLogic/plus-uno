/**
 * The "Containers" section of `design-system/agent-views/components/index.md`,
 * from `design-system/agent-views/_containers.json` and the DS facts.
 *
 * Agents read the component index as the existence list, so a container missing
 * from it reads as missing from the system: the ds-usage eval's agents wrote
 * "no design-system Card exists" while the `Card` container shipped, and hand-made
 * their page shells. The list keeps only what source cannot say: the group a
 * container is filed under and when to reach for it. Its import line and its
 * Storybook page come from the facts (`scripts/lib/ds-facts.mjs`), which read
 * them from the barrels and the source. `checkContainers` holds each name to the
 * facts, each page to a file, and each row to its group and place (`FILED`).
 * `check:container-roster` runs it over the committed list.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { loadFacts } from './ds-facts.mjs';

export const CONTAINERS_FILE = 'design-system/agent-views/_containers.json';

/** Groups for a part the `@/components` barrel files with the containers that is not a container (Table, whose home is Text and data display). */
export const NOT_CONTAINERS = new Set(['Data display']);

/** Every row the list holds, by group, in the order the index prints them. */
export const FILED = {
  Shell: ['Frame', 'Page'],
  Blocks: ['Section', 'Card'],
  'Data display': ['Table'],
  Overlays: ['Modal', 'Panel', 'Popup'],
};

/** The fields a row may carry: everything else comes from source. */
const ROW_FIELDS = new Set(['group', 'name', 'use']);

/** A container with no page of its own: the section of its parent's page that documents it. */
const FOLDED_INTO = {};

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

/** The folders a container's own page can sit in: the containers, and Text and data display for Table. */
const PAGE_FOLDERS = ['containers', 'text-and-data-display'];

/** A container's own page, where there is one: the MDX in its folder. */
export const containerPage = (name) => {
  const doc = PAGE_FOLDERS.map((folder) => `design-system/src/components/${folder}/${name}/${name}.mdx`).find((candidate) => fs.existsSync(path.join(REPO, candidate)));
  return doc ?? null;
};

/** A container's Storybook page: its own page, the MDX beside its source, or the page it is folded into. */
const docOf = (answer, name, pageOf = containerPage) => FOLDED_INTO[name] ?? pageOf(name) ?? answer.source?.replace(/\.jsx$/, '.mdx') ?? null;

/**
 * Every row that names nothing real, keeps a field source owns, points at a page
 * that is not there, or is out of its group or place, and every required name with no row.
 * @param {{group: string, name: string, use: string}[]} rows
 * @param {{lookup: (name: string) => {status: string, kind: string|null, source: string|null},
 *   exists: (doc: string) => boolean, required: string[]}} env
 */
export function checkContainers(rows, { lookup, exists, required, pageOf }) {
  const problems = [];
  for (const r of rows) {
    const extra = Object.keys(r).filter((k) => !ROW_FIELDS.has(k));
    if (extra.length) problems.push(`${r.name}: ${extra.map((k) => `\`${k}\``).join(', ')} come from source; a row keeps only group, name and use`);
    const answer = lookup(r.name);
    if (answer.status !== 'exists' || !['container', 'component'].includes(answer.kind)) {
      problems.push(`${r.name} is not a container or component the design system exports`);
      continue;
    }
    const doc = docOf(answer, r.name, pageOf);
    if (!doc || !exists(doc)) problems.push(`${r.name}: ${doc ?? 'its source'} is not a file`);
  }
  const listed = new Set(rows.map((r) => r.name));
  for (const name of required) if (!listed.has(name)) problems.push(`${name} is missing from the list`);
  return [...problems, ...filingProblems(rows.filter((r) => lookup(r.name).status === 'exists'))];
}

/** Every row in the wrong group, listed twice or out of order, held to `FILED`. */
function filingProblems(rows) {
  const problems = [];
  const names = rows.map((r) => r.name);
  const order = Object.values(FILED).flat();
  for (const { name, group } of rows) {
    const home = Object.keys(FILED).find((g) => FILED[g].includes(name));
    if (!home) problems.push(`${name} has no group: file it in FILED (scripts/lib/containers-index.mjs), or remove its row`);
    else if (group !== home) problems.push(`${name} is filed under ${group}; move it to ${home}`);
  }
  for (const name of new Set(names.filter((n, i) => names.indexOf(n) !== i))) problems.push(`${name} is listed twice; keep one row`);
  const want = order.filter((n) => names.includes(n));
  const have = [...new Set(names)].filter((n) => order.includes(n));
  if (have.join() !== want.join()) problems.push(`the rows are out of order; write them ${want.join(', ')}`);
  return problems;
}

/** The section, with doc links relative to the folder the index is written in. */
export function renderContainers(rows, { from, lookup, pageOf }) {
  const link = (doc) => path.relative(from, doc).split(path.sep).join('/');
  let out = `## Containers: start a page, section, card or overlay here\n\n`;
  out += `A container holds and arranges other components: it owns the frame and leaves you slots to fill. `;
  out += `Build a page or a container from these before writing a \`div\` with its own flex or grid.\n\n`;
  out += `| Group | Name | Import | Reach for it when |\n|---|---|---|---|\n`;
  let group = null;
  for (const r of rows.filter((row) => !NOT_CONTAINERS.has(row.group))) {
    const answer = lookup(r.name);
    out += `| ${r.group === group ? ' ' : r.group} | [\`${r.name}\`](${link(docOf(answer, r.name, pageOf))}) | \`${answer.import}\` | ${r.use} |\n`;
    group = r.group;
  }
  for (const r of rows.filter((row) => NOT_CONTAINERS.has(row.group))) {
    const answer = lookup(r.name);
    out += `\n[\`${r.name}\`](${link(docOf(answer, r.name, pageOf))}) (\`${answer.import}\`) is a ${r.group} component, not a container. ${r.use}\n`;
  }
  return `${out}\n`;
}

/** The committed list's rows. */
export function readContainers(repoRoot) {
  const data = JSON.parse(fs.readFileSync(path.join(repoRoot, CONTAINERS_FILE), 'utf8'));
  return data.containers;
}

/** The component index that renders the Containers table. */
export const OVERVIEW_FILE = 'design-system/agent-views/components/index.md';

/**
 * The committed list, read against the real facts and the rendered index. A
 * container with no row is the roster's to report (`container-roster.mjs`);
 * the roster leaves out the parts that are not containers, so those are required here.
 */
export function checkCommitted(repoRoot) {
  const rows = readContainers(repoRoot);
  const facts = loadFacts(repoRoot);
  const overview = fs.readFileSync(path.join(repoRoot, OVERVIEW_FILE), 'utf8');
  const unrouted = rows.filter((r) => !overview.includes(`\`${r.name}\``)).map((r) => `${r.name} is missing from ${OVERVIEW_FILE}`);
  const env = { lookup: (name) => facts.lookup(name), exists: (doc) => fs.existsSync(path.join(repoRoot, doc)), required: [...NOT_CONTAINERS].flatMap((group) => FILED[group]) };
  return [...checkContainers(rows, env), ...unrouted];
}
