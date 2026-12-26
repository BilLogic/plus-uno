// Narrows the reference Storybook's index.json to component stories that a docs page shows, so test
// stories, contract stories, Screens, Flows and docs pages never reach the sync. The full index is
// kept beside it as index.full.json. Run from the repo root after the Storybook build.
import { copyFileSync, existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

const sb = '.design-sync/sb-reference';
const full = `${sb}/index.full.json`;
// A fresh Storybook build rewrites index.json, so it is newer than the kept copy.
if (!existsSync(full) || statSync(`${sb}/index.json`).mtimeMs > statSync(full).mtimeMs + 1000) {
  copyFileSync(`${sb}/index.json`, full);
}
const index = JSON.parse(readFileSync(full, 'utf8'));

const shown = new Set(); // `<story file>#<export>`
const walk = (dir) => {
  for (const d of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, d.name);
    if (d.isDirectory()) walk(p);
    else if (p.endsWith('.mdx')) {
      const text = readFileSync(p, 'utf8');
      for (const [, alias, from] of text.matchAll(/import \* as (\w+) from ['"](\.[^'"]*\.stories)(?:\.[jt]sx?)?['"]/g)) {
        const base = resolve(dirname(p), from);
        const file = ['.jsx', '.js', '.tsx', '.ts'].map((e) => base + e).find(existsSync);
        if (!file) continue;
        for (const [, name] of text.matchAll(new RegExp(`\\b${alias}\\.(\\w+)`, 'g'))) shown.add(`${file}#${name}`);
      }
    }
  }
};
walk('design-system/src');

const COMPONENT_TITLES = /^(Components\/|AI UI\/Components\/|AI UI\/AI suggests, you decide\/Suggestion card|Data visualizations\/)/;
const candidates = Object.values(index.entries).filter(
  (e) => e.type === 'story' && e.subtype !== 'test' && COMPONENT_TITLES.test(e.title)
    && !e.tags.includes('test-only') && !/^test\b/i.test(e.name),
);
const isShown = (e) => shown.has(`${resolve(e.importPath)}#${e.exportName}`);
const titlesWithShown = new Set(candidates.filter(isShown).map((e) => e.title));
// A title no docs page quotes keeps only its plain stories, never its interaction tests.
// Stories whose name promises a state that only a click script reaches: previews run no scripts.
const misleading = JSON.parse(readFileSync('.design-sync/skip-stories.json', 'utf8'));
const misleads = (e) => (misleading[e.title.split('/').pop()] || []).includes(e.name);
const keep = candidates.filter((e) => !misleads(e) && (isShown(e) || (!titlesWithShown.has(e.title) && !e.tags.includes('play-fn'))));

writeFileSync(`${sb}/index.json`, JSON.stringify({ ...index, entries: Object.fromEntries(keep.map((e) => [e.id, e])) }));
console.log(`stories ${Object.values(index.entries).filter((e) => e.type === 'story').length} -> ${keep.length}, titles ${new Set(keep.map((e) => e.title)).size}`);
