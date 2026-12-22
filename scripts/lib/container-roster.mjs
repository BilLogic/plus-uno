/**
 * The container roster, held by every layer that names it.
 *
 * The containers are the names the `@/components` barrel exports that have a
 * folder under `design-system/src/components/containers/` (Table's is its own). Everything else that lists them
 * is a copy: the glossary's Container entry, the Containers overview, the
 * hand-kept agent-view list, the Containers table of the components index and
 * the `Components/Containers/*` Storybook titles. A copy that adds, drops or renames one
 * reads as a container that exists or does not, so each is held to the barrel.
 * `ListPage` has a folder and no export: a CLI registry starter, not a container.
 *
 * Each row of the agent-view list, and any hand-typed overview tile, reads as
 * its page's `purpose` (Table's included), and a page states one.
 *
 * A container has exactly one generated agent file, `src/components/containers/<T>/index.md`,
 * with its props and its docs page; a second copy under `agent-views/containers/`
 * is a page the generator did not attach to its stories.
 *
 * A container is one page in the Storybook sidebar. A visible story titled
 * beneath it (`Components/Containers/Page/Reference screens`) turns it into a folder, so a
 * visible nested title fails too; hidden stories carry `!dev`.
 */

import fs from 'node:fs';
import path from 'node:path';

import { containerPage } from './containers-index.mjs';

const CONTAINERS_DIR = 'design-system/src/components/containers';
const AGENT_VIEWS = 'design-system/agent-views';
const BARREL = 'design-system/src/components/index.js';
const GLOSSARY = 'docs/conventions/design-system-glossary.md';
const OVERVIEW = 'design-system/src/storybook-docs/containers/ContainersOverview.mdx';
const AGENT_LIST = 'design-system/agent-views/_containers.json';
const INDEX = 'design-system/agent-views/components/index.md';

const GUIDELINES = 'design-system/guidelines/overview.md';

const sorted = (names) => [...new Set(names)].sort();

/** The names the barrel exports that are folders of the containers directory, in export order. */
export function barrelContainers(source, folders) {
  const code = source.replace(/\/\/.*$/gm, '');
  const exported = [...code.matchAll(/export\s*\{([^}]*)\}/g)].flatMap((m) => m[1].split(',').map((part) => part.trim().split(/\s+as\s+/).pop()));
  return [...new Set(exported.filter((name) => folders.includes(name)))];
}

/** The containers the glossary's Container entry names, between its colon and its first full stop. */
export function glossaryContainers(text) {
  const lines = text.split('\n');
  const entry = lines[lines.findIndex((l) => l.startsWith('**Container**:')) + 1] ?? '';
  const list = entry.slice(entry.indexOf(':') + 1).split('.')[0];
  return list.replace(/\*\*/g, '').split(/,\s*|\s+and\s+/).map((n) => n.trim()).filter(Boolean);
}

/** The containers the guidelines' first two stages name, up to what each stage goes on to settle. */
export function stageContainers(text) {
  return text
    .split('\n')
    .filter((l) => /^\| \*\*[12]\. /.test(l))
    .flatMap((l) => [...l.split('|')[2].split(/ and (?:what|which)\b/)[0].matchAll(/`([A-Z]\w+)`/g)].map((m) => m[1]).filter((n) => n !== 'Sidebar'));
}

/** Hand-typed overview tiles: name to text. */
export function tileTexts(mdx) {
  return Object.fromEntries([...mdx.matchAll(/<ThumbTile\s+hero="[^"]*"\s+title="([^"]+)"[^>]*>([^<]*)<\/ThumbTile>/g)].map((m) => [m[1], m[2].trim()]));
}

/** `[{ file, text }]` -> every `Components/Containers/...` title, as `{ title, file, hidden }`. */
function titlesOf(files) {
  const found = [];
  for (const { file, text } of files) {
    const stories = file.endsWith('.jsx') || file.endsWith('.js');
    const title = (stories ? text.match(/^\s*title:\s*'([^']+)'/m) : text.match(/<Meta\s+title="([^"]+)"/))?.[1];
    if (!title?.startsWith('Components/Containers/')) continue;
    const block = stories ? text.slice(text.indexOf('export default {')).split('\n};')[0] : '';
    found.push({ title, file, hidden: block.includes("'!dev'") });
  }
  return found;
}

/** The container each title belongs to: its third segment (`Components/Containers/<Name>`). */
export const titleNames = (files) => sorted(titlesOf(files).map((t) => t.title.split('/')[2]));

/** Visible titles nested under a container's page. */
export const visibleChildren = (files) =>
  titlesOf(files)
    .filter((t) => t.title.split('/').length > 3 && !t.hidden)
    .map(({ title, file }) => ({ title, file }));

/**
 * Every layer held to the roster.
 * @param {{agentFiles?: Record<string, string[]>, roster: string[], layers: Record<string, string[]>, children: {title: string, file: string}[], purposes?: Record<string, string>, uses?: Record<string, string>, tiles?: Record<string, string>}} model
 */
export function checkRoster({ roster, layers, children, purposes = {}, uses = {}, tiles = {}, agentFiles = {} }) {
  const problems = [];
  for (const [name, files] of Object.entries(agentFiles)) {
    if (files.length !== 1) problems.push(`${name} has ${files.length} generated agent files (${files.join(', ') || 'none'}); a container has exactly one`);
    else if (files[0] !== `${CONTAINERS_DIR}/${name}/index.md`) problems.push(`${name}'s agent file is ${files[0]}; it belongs at ${CONTAINERS_DIR}/${name}/index.md`);
  }
  for (const [layer, names] of Object.entries(layers)) {
    for (const name of roster) if (!names.includes(name)) problems.push(`${layer} is missing the ${name} container`);
    for (const name of sorted(names)) if (!roster.includes(name)) problems.push(`${layer} names ${name}, which the @/components barrel does not export`);
  }
  for (const [name, text] of Object.entries(purposes)) if (text === undefined) problems.push(`${name}'s page states no purpose="…" for its row to repeat`);
  for (const [name, use] of Object.entries(uses)) if (purposes[name] !== undefined && use !== purposes[name]) problems.push(`the agent-view list row for ${name} differs from its page purpose`);
  for (const [name, text] of Object.entries(tiles)) if (purposes[name] !== undefined && text !== purposes[name]) problems.push(`the overview tile for ${name} differs from its page purpose`);
  for (const { title, file } of children) problems.push(`${title} (${file}) shows ${title.split('/')[2]} as a folder in Storybook; tag the stories !dev`);
  return problems;
}

const walk = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));

/** The roster and every layer, read from the repo. */
export function readRoster(root) {
  const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
  const folders = fs.readdirSync(path.join(root, CONTAINERS_DIR), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name);
  const roster = barrelContainers(read(BARREL), folders);
  const files = folders
    .flatMap((f) => walk(path.join(root, CONTAINERS_DIR, f)))
    .filter((f) => /\.(stories\.jsx|mdx)$/.test(f))
    .map((f) => ({ file: path.relative(root, f), text: fs.readFileSync(f, 'utf8') }));
  const index = read(INDEX);
  const overview = read(OVERVIEW);
  const data = JSON.parse(read(AGENT_LIST));
  const rows = data.containers;
  const byLower = Object.fromEntries(roster.map((n) => [n.toLowerCase(), n]));
  const purpose = (n) => read(containerPage(n) ?? `${CONTAINERS_DIR}/${n}/${n}.mdx`).match(/purpose="([^"]+)"/)?.[1];
  const section = index.slice(index.indexOf('## Containers'), index.indexOf('## UI components'));
  return {
    roster,
    layers: {
      glossary: glossaryContainers(read(GLOSSARY)),
      overview: [...overview.matchAll(/components-containers-(\w+)--docs/g)].map((m) => byLower[m[1]] ?? m[1]),
      'agent-view list': rows.filter((r) => r.group !== 'Data display').map((r) => r.name),
      'components index': [...section.matchAll(/^\|[^|]*\| \[`(\w+)`\]/gm)].map((m) => m[1]),
      'Storybook titles': titleNames(files),
      'guidelines stages': stageContainers(read(GUIDELINES)).filter((n) => n !== 'Table'),
    },
    purposes: Object.fromEntries([...new Set([...roster, ...rows.map((r) => r.name).filter(containerPage)])].map((n) => [n, purpose(n)])),
    uses: Object.fromEntries(rows.map((r) => [r.name, r.use])),
    tiles: tileTexts(overview),
    children: visibleChildren(files),
    agentFiles: Object.fromEntries(
      roster.map((n) => [n, [`${CONTAINERS_DIR}/${n}/index.md`, `${AGENT_VIEWS}/containers/${n}.md`].filter((f) => fs.existsSync(path.join(root, f)))]),
    ),
  };
}
