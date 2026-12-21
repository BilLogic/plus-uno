/**
 * What a test of a stripped eval copy needs to read it: its files, and every
 * pointer it still holds at a page that is not there. Test support for
 * `scripts/eval-ds-usage.test.mjs`; nothing in the eval itself reads it.
 */
import fs from 'node:fs';
import path from 'node:path';

import { parseDsIndex } from './ds-lookup.mjs';

/** Every regular file under a copy, relative, `node_modules` and symlinks skipped. */
export function listCopy(root) {
  const out = [];
  const walk = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (e.name === 'node_modules' || e.isSymbolicLink()) continue;
      const abs = path.join(d, e.name);
      if (e.isDirectory()) walk(abs);
      else if (e.isFile()) out.push(path.relative(root, abs).split(path.sep).join('/'));
    }
  };
  walk(root);
  return out.sort();
}

export const FLOW_FILES = /^design-system\/(?:src\/flows|agent-views\/flows)\//;

export const readIndex = (root) => parseDsIndex(fs.readFileSync(path.join(root, 'design-system/agent-views/ds-index.json'), 'utf8'));

/** The guide topics a copy's index has; none for a copy with no index (the code-only and control copies have no harness). */
const topicsOf = (root) => (fs.existsSync(path.join(root, 'design-system/agent-views/ds-index.json')) ? readIndex(root).topics : {});

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The Storybook doc id a docs page has: its `<Meta title>` lowercased, every run of other characters one dash. */
const docId = (title) => title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/**
 * The pointers a copy holds at what its stripped layers took out, against the
 * copy that still has them:
 *  - the path of a removed file, written out;
 *  - a guide topic the copy's index no longer has (`ds guide x`, `ds_guide("x")`);
 *  - the Storybook doc id of a removed page (`?path=/docs/<id>--docs`, `<DocsLink id="<id>">`);
 *  - a markdown link whose target, resolved from the file that holds it, is a removed file.
 * Every `.md`, `.mdx` and `.json` file of the copy is read, in every folder: that
 * is what an agent in it can open. Code (`.js`, `.jsx`, `.mjs`, `.ts`) is not
 * read: source stays in every arm, with its own comments. The deploy config
 * (`netlify.toml`) is not read either: it holds redirects for the published
 * site, not text an agent builds from. Nor are the ratchet records under
 * `scripts/baselines/`: they are keyed by story path, not read as text.
 *
 * A copy with no index (code-only) is read against a full copy with none
 * either (control): the topics are none, and the removed files are the layers.
 *
 * `counted` limits the removed files read to the ones it accepts: a copy that
 * also lost source, whose pointers this check does not cover, is read for its
 * pages alone.
 *
 * Returns `{ left, goneTopics, removed, ids, pointersIn }`: `left` is what the copy
 * holds, and `pointersIn(text, rel)` is the same check on any text, for what a
 * copy's lookup sends (the orientation, a tool description).
 */
export function danglingPointers(root, fullRoot, { counted = () => true } = {}) {
  const have = new Set(listCopy(root));
  const removed = listCopy(fullRoot).filter((f) => !have.has(f) && !FLOW_FILES.test(f) && counted(f));
  const removedSet = new Set(removed);
  const fullTopics = Object.keys(topicsOf(fullRoot));
  const ownTopics = topicsOf(root);
  const goneTopics = fullTopics.filter((t) => !(t in ownTopics)).sort((a, b) => b.length - a.length);
  const topic = goneTopics.length ? new RegExp(`ds[ _]guide\\(?["\`\\\\ ]*(?:${goneTopics.map(escapeRe).join('|')})\\b`) : null;
  // The ids of the removed Storybook pages, read from the full copy.
  const ids = new Set();
  for (const rel of removed.filter((f) => f.endsWith('.mdx'))) {
    const title = fs.readFileSync(path.join(fullRoot, rel), 'utf8').match(/<Meta\s+title="([^"]+)"/)?.[1];
    if (title) ids.add(docId(title));
    // A container's page names its story file (`<Meta of>`); the story's title is `Components/Containers/<Name>`.
    const container = rel.match(/^design-system\/src\/components\/containers\/([^/]+)\/\1\.mdx$/)?.[1];
    if (container) ids.add(docId(`Components/Containers/${container}`));
    // Table's page is filed with the table components: its story title is `Components/Text and data display/Table`.
    if (rel === 'design-system/src/components/text-and-data-display/Table/Table.mdx') ids.add(docId('Components/Text and data display/Table'));
  }
  const idRe = ids.size ? new RegExp(`(?:docs/|id=["'])(?:${[...ids].sort((a, b) => b.length - a.length).map(escapeRe).join('|')})(?![a-z0-9]|-[a-z0-9])`) : null;
  /** What `text`, in the file `rel` (or none), points at that is gone. */
  const pointersIn = (text, rel = '') => {
    const found = [];
    for (const gone of removed) if (text.includes(gone)) found.push(`names ${gone}`);
    if (topic?.test(text)) found.push(`points at a guide topic that is gone: ${text.match(topic)[0]}`);
    if (idRe?.test(text)) found.push(`links a Storybook page that is gone: ${text.match(idRe)[0]}`);
    if (!rel || /\.mdx?$/.test(rel)) {
      for (const m of text.matchAll(/\]\(([^)\s]+)\)/g)) {
        const target = m[1].split('#')[0];
        if (!target || /^(?:[a-z]+:|\?|\/)/i.test(target)) continue;
        const resolved = path.posix.normalize(path.posix.join(path.posix.dirname(rel || 'x'), target));
        if (removedSet.has(resolved) || removed.some((f) => f.startsWith(`${resolved.replace(/\/$/, '')}/`))) found.push(`links ${m[1]}, which is gone`);
      }
    }
    return found;
  };
  const left = [];
  for (const rel of have) {
    if (!/\.(?:md|mdx|json)$/.test(rel)) continue;
    // A baseline is a ratchet record keyed by story path, not text an agent builds from.
    if (rel.startsWith('scripts/baselines/')) continue;
    for (const found of pointersIn(fs.readFileSync(path.join(root, rel), 'utf8'), rel)) left.push(`${rel} ${found}`);
  }
  return { left, goneTopics, removed, ids: [...ids], pointersIn };
}
