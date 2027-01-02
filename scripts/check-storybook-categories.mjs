/**
 * `npm run check:storybook-categories` — component folders and Storybook titles
 * speak the DS category list.
 *
 * WHY IT EXISTS. Components are grouped by the category list in this file
 * (`COMPONENT_CATEGORIES`): the code folder under `design-system/src/components/` is the
 * category in kebab case, the Storybook group is the same category in sentence
 * case, and the groups sit in the list's order. Three places say it — the
 * folders, every story file's `title:`, and `storybook.taxonomy.json` — and a
 * story copied from an older file carries the old group with it
 * (`Components/Actions/…`, `Components/Status and loading/…`) into a sidebar
 * that no longer has one. Storybook renders such a title happily, as a group of
 * its own, so nothing else goes red.
 *
 * WHAT IT ASSERTS.
 *   1. The taxonomy's component groups are categories from that list, in its
 *      order, and the sidebar sort lists them in that same order.
 *   2. Every folder directly under `components/` is a category's kebab-case
 *      name, or `_internal`.
 *   3. Every story file under `components/` is titled `Components/<category>/…`,
 *      and a story in a category folder names THAT folder's category. Stories
 *      under `_internal/`, directly under `components/`, or under the shared
 *      `lib/field` and `lib/menu` modules, may name any
 *      category.
 *   4. Every segment after `Components/` is in sentence case: "Text field",
 *      not "Text Field". An all-caps acronym (AI, API) is allowed.
 *   5. No tracked file names a retired folder path.
 *   6. The sidebar's roots lead in this order: Get started, Foundations,
 *      Components, Patterns, AI UI, Data visualizations, Screens, Flows.
 *      Containers is the first Components category.
 *   7. Every docs page and story file under `design-system/src/` is titled
 *      under a root the sidebar sort lists, so a page left under a retired
 *      root (`Getting started/…`, `Foundations/Patterns/…`) cannot open a
 *      stray top-level entry of its own.
 *   8. A page lives under the root its source folder belongs to. The taxonomy's
 *      `rootSources` lists the source folders (or file prefixes) of each of
 *      Components/Containers, Patterns, Flows and Screens (a key is a title
 *      prefix): a page titled under one of those keys sits in one of that key's
 *      sources, and a page in one of a key's sources is titled under that key.
 *   9. Flows are titled under one of the six blueprint phases and one blueprint scenario
 *      (`Flows/<Phase>/<Scenario>/<Flow>`, plus `Flows/Overview`); a Flow page directly in
 *      a phase folder is red. Screens sit under one of the six app areas:
 *      Home and Login are `Screens/<Area>/<Page>`, Training, Toolkit, Admin
 *      and Research are `Screens/<Area>/<Tab>/<Page>`, and a shared Part is
 *      `Screens/<Area>/Shared parts/<Part>`; an area with no tab folders
 *      holds pages only, never a subfolder. One `Screens/Overview` lists the
 *      shelf. A folder does not repeat its parent's name, a tab opens on
 *      Overview, and Parts come after Screens. No title segment is Docs or States.
 *  10. Foundations › Expression › Motion is exactly the pages the sidebar sort lists under
 *      Foundations > Expression > Motion, Library among them: a page titled
 *      `Foundations/Expression/Motion/<name>` is listed, and a listed name has a page.
 *      This is where the first-pass "Durations and easings" page was caught.
 *      Foundations › Expression › Sound follows the same rule, with no required Library page.
 *  14. Every component is declared. A folder under a category's folder that holds a story is
 *      listed under that category in the taxonomy's `componentGroups`, and every listed name has
 *      a story (a page titled `Components/<category>/<name>`, or a story file or folder named
 *      for it under the category's folder).
 *  15. A component page's name is not the name of a chart (Data visualizations), a pattern or an
 *      AI UI component; "Waterfall" and "Waterfall chart" are two names. A name two pages share on
 *      purpose is listed under `sharedNames` in scripts/exceptions.json, with its reason.
 *  16. Every name in the sidebar sort is a page or folder a reader sees. A hidden test story
 *      (`!dev`) needs no entry, and an entry left behind by a moved page is red.
 *  17. No story is titled beneath the title of a docs page that stands alone (`<Meta title>`,
 *      attached to no stories): `Patterns/Forms/Examples` under `Patterns/Forms`. Storybook
 *      makes the page a folder holding one "Docs" entry, even when every story is tagged
 *      `!dev`. Title it beside the page (`Patterns/Forms examples`): the story ids stay the same.
 *  13. A Part is one sidebar entry: a Screens title that no Screen page shares has no visible child
 *      story. Each state is tagged `!dev` and renders on the Part page.
 *
 * An AI component (Icon, Prompt input) is listed in the taxonomy's
 * `aiComponents`, titled `AI UI/Components/<name>`, and lives under
 * `design-system/src/components/ai/`.
 *
 * The categories are the sidebar's, fixed on
 * 2026-10-24. Only the ones with members are used; adding a member to another
 * is adding its folder, its taxonomy group and its sort entry together.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { loadExceptions } from './lib/exceptions.mjs';
import { SHARED_UI_ROOTS } from './lib/ds-facts.mjs';
import { byRoot, main } from './lib/findings.mjs';
import { rowsOfRule } from './lib/retirement.mjs';
import { trackedFiles } from './lib/tracked-sources.mjs';

import { readStorybookPage } from './lib/storybook-pages.mjs';
export { storyMetaTitle as metaTitle, storybookTitle as docsTitle } from './lib/storybook-pages.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');

/**
 * The Components categories, in sidebar order, each named for its parts' main
 * job (ADR-056): Containers first, then Buttons, then the rest alphabetically,
 * Utilities last.
 */
export const COMPONENT_CATEGORIES = [
  'Containers',
  'Buttons',
  'Forms and inputs',
  'Images and icons',
  'Progress and loading',
  'Messaging',
  'Navigation',
  'Tags',
  'Text and data display',
  'Utilities',
];

/** Where an AI component is titled: `AI UI/Components/<name>`. */
export const AI_ROOT = 'AI UI';
export const AI_COMPONENTS = 'Components';

/**
 * The sidebar's roots, in order. Containers are a Components category, not a
 * root; AI UI and Data visualizations stay whole as their own roots; Screens
 * come before Flows because a Flow is made of Screens.
 */
export const SITE_SECTIONS = [
  'Get started',
  'Foundations',
  'Components',
  'Patterns',
  'AI UI',
  'Data visualizations',
  'Screens',
  'Flows',
];
/**
 * Folders that held components before the move, as the repo path or the `@/`
 * alias, with or without a path after them: the retirement list's
 * `path:components-folder` rows, each pattern assembled so the list does not name
 * what it searches for.
 */
export const retiredPaths = () =>
  rowsOfRule('path:components-folder').map((row) => ({ folder: row.not, re: new RegExp(row.pattern) }));

/**
 * The names in the sidebar sort that no visible page has, as title paths. An entry is a page's
 * title, or a folder with a page in it; `*` stands for the rest and is no name. The roots are
 * fixed by rule 6, so only the names under them are read.
 *
 * @param {unknown[]} order
 * @param {Set<string>} titles Titles a reader sees in the sidebar.
 * @returns {string[]}
 */
export function sortEntriesWithNoPage(order, titles, parent = '') {
  const missing = [];
  (order ?? []).forEach((entry, i) => {
    if (typeof entry !== 'string' || entry === '*') return;
    const at = parent ? `${parent}/${entry}` : entry;
    const hasPage = [...titles].some((title) => title === at || title.startsWith(`${at}/`));
    if (hasPage && Array.isArray(order[i + 1])) missing.push(...sortEntriesWithNoPage(order[i + 1], titles, at));
    else if (!hasPage && parent) missing.push(at);
  });
  return missing;
}

/** Where the component folders live, as a tracked path prefix. */
const COMPONENTS_DIR = 'design-system/src/components/';

/** Story files under `components/`, so a walk that stopped matching finds nothing. */
export const MIN_FILES = 90;

export const folderOf = (category) => category.toLowerCase().replace(/ /g, '-');

/**
 * Sentence case for one title segment: the first word may be capitalized, every
 * later word is lower case unless it is an all-caps acronym. A leading `_`
 * marks an internal story and is ignored.
 */
export function isSentenceCase(segment) {
  const words = segment.replace(/^_/, '').split(/\s+/).filter(Boolean);
  return words.slice(1).every((w) => !/^[A-Z][a-z]/.test(w));
}

/** The sidebar sort's roots, in order, without the `*` catch-all. */
const sortRoots = (taxonomy) =>
  (taxonomy.storySortOrder ?? []).filter((e) => typeof e === 'string' && e !== '*');

/** Where Foundations › Expression › Motion pages live, and the page the component docs link to. */
export const MOTION_ROOT = 'Foundations/Expression/Motion';
export const MOTION_LIBRARY = 'Library';

/** Where Foundations › Expression › Sound pages live. */
export const SOUND_ROOT = 'Foundations/Expression/Sound';

/** The Foundations > Expression > `name` entries of the sidebar sort, or null when it lists none. */
function sortFoundation(taxonomy, name) {
  const order = taxonomy.storySortOrder ?? [];
  const foundations = order[order.indexOf('Foundations') + 1];
  if (!Array.isArray(foundations)) return null;
  const expression = foundations[foundations.indexOf('Expression') + 1];
  if (!Array.isArray(expression)) return null;
  const nested = expression[expression.indexOf(name) + 1];
  return Array.isArray(nested) ? nested.filter((e) => typeof e === 'string') : null;
}

/** The Components entries of the sidebar sort, groups only. */
function sortGroups(taxonomy) {
  const order = taxonomy.storySortOrder ?? [];
  const nested = order[order.indexOf('Components') + 1];
  // The Components overview page leads the list; it is a page, not a group.
  return Array.isArray(nested) ? nested.filter((e) => typeof e === 'string' && e !== 'Overview') : [];
}

/**
 * The names the sidebar sort lists as groups under a root: the strings that
 * are followed by their own sub-list.
 */
function sortGroupsUnder(taxonomy, root) {
  const order = taxonomy.storySortOrder ?? [];
  const nested = order[order.indexOf(root) + 1];
  if (!Array.isArray(nested)) return [];
  return nested.filter((e, i) => typeof e === 'string' && Array.isArray(nested[i + 1]));
}

/**
 * The Screen areas and the Flow phases, read from the sidebar sort. A name
 * that is also a Screen area is not a Flow phase, so an area folder left
 * under Flows cannot pass as one.
 */
export function shelfNames(taxonomy) {
  const areas = sortGroupsUnder(taxonomy, 'Screens');
  const phases = sortGroupsUnder(taxonomy, 'Flows').filter((name) => !areas.includes(name));
  return { phases, areas };
}

function flowShelfMessage(rel, title, segs, { phases }) {
  if (title === 'Flows/Overview') return null;
  if (segs.length === 4 && phases.includes(segs[1]) && segs[2].trim()) return null;
  if (segs.length === 3 && phases.includes(segs[1])) {
    return (
      `${rel}  is titled "${title}", directly in the ${segs[1]} folder.\n` +
      `      -> Title Flow pages as Flows/<Phase>/<Scenario>/<Flow>: a Flow sits in its blueprint scenario's folder.`
    );
  }
  return (
    `${rel}  is titled "${title}", outside the Flow shelf phases.\n` +
    `      -> Title Flow pages as Flows/<Phase>/<Scenario>/<Flow>, with <Phase> in ${phases.join(' · ')}.`
  );
}

/**
 * The Screen areas with no tab folders, read from the sidebar sort: an area whose
 * list holds no folder. Such an area holds pages only.
 *
 * @param {{ storySortOrder?: unknown[] }} taxonomy
 * @returns {string[]}
 */
export function flatAreasOf(taxonomy) {
  const sort = screensSortOf(taxonomy);
  return sort.filter(
    (entry, i) => typeof entry === 'string' && Array.isArray(sort[i + 1]) && !sort[i + 1].some((child) => Array.isArray(child)),
  );
}

function screenShelfMessage(rel, title, segs, { areas, flatAreas }) {
  if (title === 'Screens/Overview') return null;
  if (segs.includes('Docs') || segs.includes('States')) {
    return (
      `${rel}  is titled "${title}", a Docs or States entry.\n` +
      `      -> One page per Screen. Its state stories share that page's title.`
    );
  }
  const area = segs[1];
  if (!areas.includes(area)) {
    return (
      `${rel}  is titled "${title}", outside the Screen shelf areas.\n` +
      `      -> Title Screen pages as Screens/<Area>/<Screen>, with <Area> in ${areas.join(' · ')}.`
    );
  }
  const flat = flatAreas.includes(area);
  if (flat && segs.length > 3) {
    return (
      `${rel}  is titled "${title}", a folder inside the ${area} area, which has no tab folders.\n` +
      `      -> ${area} holds pages only: title it Screens/${area}/${segs[segs.length - 1]}.`
    );
  }
  if (flat && segs.length === 3) return null;
  if (segs.length === 4 && segs[2] === 'Shared parts') return null;
  if (segs.length === 4) return null;
  if (title === `Screens/${area}/Overview`) {
    return (
      `${rel}  is titled "${title}", an area Overview.\n` +
      `      -> One Screens/Overview lists every area. A tab's first page is its Overview.`
    );
  }
  return (
    `${rel}  is titled "${title}", outside the Screen shelf path shapes.\n` +
    '      -> Use Screens/<Area>/<Page> for Home and Login, Screens/<Area>/<Tab>/<Page> for Training, Toolkit, Admin and Research, ' +
    'or Screens/<Area>/Shared parts/<Part>.'
  );
}

/**
 * The Screens sort node: the array that follows the Screens root.
 *
 * @param {{ storySortOrder?: unknown[] }} taxonomy
 * @returns {unknown[]}
 */
export function screensSortOf(taxonomy) {
  const order = taxonomy.storySortOrder ?? [];
  const index = order.indexOf('Screens');
  return Array.isArray(order[index + 1]) ? order[index + 1] : [];
}

/**
 * Page names in a tab folder, in sidebar order. A name followed by an array is a folder, not a page.
 *
 * @param {unknown[]} sort
 * @param {string} tabPath title path of the tab, such as `Screens/Toolkit/Sessions/Overview`
 * @returns {string[] | null}
 */
function orderedPages(sort, tabPath) {
  let node = sort;
  for (const seg of tabPath.split('/').slice(1)) {
    if (!Array.isArray(node)) return null;
    const index = node.indexOf(seg);
    if (index === -1 || !Array.isArray(node[index + 1])) return null;
    node = node[index + 1];
  }
  if (!Array.isArray(node)) return null;
  const names = [];
  for (let i = 0; i < node.length; i++) {
    if (typeof node[i] !== 'string' || node[i] === '*' || Array.isArray(node[i + 1])) continue;
    names.push(node[i]);
  }
  return names;
}

/**
 * Fails a Screen folder that repeats its parent, a tab whose first page is not Overview,
 * or a Part listed before a Screen.
 *
 * @param {{ rel: string, title?: string | null }[]} pages
 * @param {unknown[]} screensOrder
 * @returns {string[]}
 */
export function screenShelfOrderFindings(pages, screensOrder) {
  const findings = [];
  const titled = pages.filter((p) => p.title?.startsWith('Screens/'));
  for (const { rel, title } of titled) {
    const segs = title.split('/');
    for (let i = 1; i < segs.length; i++) {
      if (segs[i] !== segs[i - 1]) continue;
      findings.push(
        `${rel}  is titled "${title}", a Screen folder "${segs[i]}" that repeats its parent "${segs[i - 1]}".\n` +
          `      -> Name the page Overview, Detail, or its own name. A folder does not repeat its parent.`,
      );
      break;
    }
  }

  const screenFiles = titled.filter((p) => /Screen\.stories\.jsx$/.test(p.rel));
  const screenTitles = new Set(screenFiles.map((p) => p.title));
  /** @type {Map<string, { screens: Set<string>, parts: Set<string>, rel: string }>} */
  const tabs = new Map();
  for (const page of screenFiles) {
    const parent = page.title.split('/').slice(0, -1).join('/');
    if (!tabs.has(parent)) tabs.set(parent, { screens: new Set(), parts: new Set(), rel: page.rel });
    tabs.get(parent).screens.add(page.title.split('/').pop());
  }
  for (const page of titled) {
    if (screenTitles.has(page.title) || page.title.endsWith('/States') || page.title.includes('/Shared parts/')) continue;
    const parent = page.title.split('/').slice(0, -1).join('/');
    const tab = tabs.get(parent);
    if (!tab) continue;
    const name = page.title.split('/').pop();
    if (name === 'States' || name === 'Docs') continue;
    tab.parts.add(name);
  }

  for (const [tab, info] of tabs) {
    const ordered = orderedPages(screensOrder, tab);
    if (!ordered) {
      findings.push(
        `${info.rel}  tab "${tab}" is not in the sidebar sort.\n` +
          `      -> List it in storybook.taxonomy.json with Overview first.`,
      );
      continue;
    }
    const listed = ordered.filter((name) => info.screens.has(name) || info.parts.has(name));
    const first = listed[0];
    if (first !== 'Overview') {
      findings.push(
        `${info.rel}  tab "${tab}" opens on "${first ?? 'nothing'}", not Overview.\n` +
          `      -> The tab's first page is Overview, the tab's main screen.`,
      );
    }
    const indexOf = (name) => {
      const index = ordered.indexOf(name);
      return index === -1 ? ordered.length + 1 : index;
    };
    for (const part of info.parts) {
      for (const screen of info.screens) {
        if (indexOf(part) < indexOf(screen)) {
          findings.push(
            `${info.rel}  lists the Part "${part}" before the Screen "${screen}" in "${tab}".\n` +
              `      -> Screens come first. Parts come last.`,
          );
        }
      }
    }
  }
  return findings;
}

/** The names a stories file keeps out of Storybook (`excludeStories: [...]`). */
const excludedExports = (source) =>
  new Set([...(source.match(/\bexcludeStories:\s*\[([^\]]*)\]/)?.[1] ?? '').matchAll(/['"]([^'"]+)['"]/g)].map((m) => m[1]));

/** Top-level `const NAME = ...;` declarations of a stories file, by name. */
function topLevelConsts(source) {
  const decls = new Map();
  const starts = [...source.matchAll(/^(?:export\s+)?const\s+([A-Za-z_$][\w$]*)\s*=/gm)];
  starts.forEach((m, i) => decls.set(m[1], source.slice(m.index, starts[i + 1]?.index ?? source.length)));
  return decls;
}

/**
 * True when a story's own tags hide it from the sidebar. Storybook's indexer reads tags
 * statically, so `!dev` counts only as a string in the story's `tags` array, or in a
 * top-level const the story's `tags` names; a spread (`[...TEST]`) or a helper call is not read.
 */
function hidesFromSidebar(body, decls) {
  const tags = body.match(/\btags:\s*(\[[^\]]*\]|[A-Za-z_$][\w$]*)/)?.[1];
  if (!tags) return false;
  const literal = tags.startsWith('[') ? tags : (decls.get(tags)?.match(/=\s*(\[[^\]]*\])/)?.[1] ?? '');
  return /['"]!dev['"]/.test(literal);
}

/**
 * The named stories of a stories file that stay visible in the sidebar: an export that is not
 * excluded and does not carry a literal `!dev` tag.
 *
 * @param {string} source
 * @returns {string[]}
 */
export function visibleStoryExports(source) {
  const excluded = excludedExports(source);
  const decls = topLevelConsts(source);
  const names = [...source.matchAll(/^export\s+const\s+([A-Za-z_$][\w$]*)\s*=/gm)];
  // A `!dev` on the default export (the meta) hides every story of the file.
  const meta = source.slice(source.search(/export\s+default\b/), names[0]?.index ?? source.length);
  if (/\btags:\s*\[[^\]]*['"]!dev['"]/.test(meta)) return [];
  const visible = [];
  names.forEach((m, i) => {
    if (excluded.has(m[1])) return;
    // The story ends where the next top-level statement or comment begins, so a helper const between two stories is not read as part of the first.
    const rest = source.slice(m.index + m[0].length);
    const body = rest.slice(0, rest.search(/^(?:export|const|let|function|\/\*)/m) >>> 0 || rest.length);
    if (!hidesFromSidebar(body, decls)) visible.push(m[1]);
  });
  return visible;
}

/**
 * Fails a Screens page that shows child stories in the sidebar. A Part's page, and a Screen's, is
 * the one entry; the states render on that page. The Screen page files (`*Screen.stories.jsx`)
 * are the pages themselves and are not read.
 *
 * @param {{ rel: string, title?: string | null }[]} pages
 * @param {(rel: string) => string} read
 * @returns {string[]}
 */
export function partStateFindings(pages, read) {
  const titled = pages.filter((p) => p.title?.startsWith('Screens/') && p.rel.endsWith('.stories.jsx'));
  const screenTitles = new Set(titled.filter((p) => /Screen\.stories\.jsx$/.test(p.rel)).map((p) => p.title));
  const findings = [];
  for (const { rel, title } of titled) {
    if (/Screen\.stories\.jsx$/.test(rel) || title === 'Screens/Overview') continue;
    const visible = visibleStoryExports(read(rel));
    if (!visible.length) continue;
    findings.push(
      `${rel}  is the ${screenTitles.has(title) ? 'Screen' : 'Part'} "${title}" but shows ${visible.length} child ${visible.length === 1 ? 'story' : 'stories'} in the sidebar (${visible.join(', ')}).\n` +
        `      -> One page per Screen and per Part: tag those stories \`'!dev'\` (in the file's meta for a Screen's states); they render on the page.`,
    );
  }
  return findings;
}

/** `Radio group` -> `radiogroup`: the folder or file name a component's name is written as, compared without case. */
const unitKey = (name) => name.replace(/[^A-Za-z0-9]/g, '').toLowerCase();

/**
 * A component is declared when its folder (a directory under its category's folder that holds a
 * story) is listed in `componentGroups` under that category, and every listed name has a story:
 * a page titled `Components/<category>/<name>`, or a story file or folder named for it
 * under the category's folder (a part such as Sidebar tab sits in its parent's folder).
 * Containers' pages sit beside their components and in the Containers overview, so a title is enough there.
 *
 * @returns {string[]}
 */
export function componentDeclarationFindings({ taxonomy, tracked, pages }) {
  const found = [];
  const groups = taxonomy.componentGroups ?? {};
  for (const [category, names] of Object.entries(groups)) {
    const base = `${COMPONENTS_DIR}${folderOf(category)}/`;
    const units = new Set();
    const folders = new Set();
    for (const rel of tracked) {
      if (!rel.startsWith(base) || !/\.stories\.[jt]sx?$/.test(rel)) continue;
      const segs = rel.slice(base.length).split('/');
      segs.forEach((seg, i) => units.add(unitKey(i === segs.length - 1 ? seg.replace(/\..*$/, '') : seg)));
      if (segs.length > 1 && !segs[0].startsWith('_')) folders.add(segs[0]);
    }
    const titled = new Set(
      pages.filter(({ title }) => title?.startsWith(`Components/${category}/`)).map(({ title }) => title.split('/')[2]),
    );
    const listed = new Set(names.map(unitKey));
    for (const name of names) {
      if (!titled.has(name) && !units.has(unitKey(name))) {
        found.push(
          `storybook.taxonomy.json  ${category} lists "${name}", but it has no story.\n` +
            `      -> Add its story, titled Components/${category}/${name}, or drop the entry.`,
        );
      }
    }
    for (const folder of [...folders].sort()) {
      if (!listed.has(unitKey(folder))) {
        found.push(
          `${base}${folder}/  has a story but is not listed under "${category}" in storybook.taxonomy.json componentGroups.\n` +
            `      -> Declare it: list its name under ${category} (documentation-ia.md § Adding a component).`,
        );
      }
    }
  }
  return found;
}

/**
 * A component page's name (`Components/<category>/<name>`) is not the name of a chart page under
 * Data visualizations, a pattern page, or an AI UI component. "Waterfall" and "Waterfall chart"
 * are two names. A section's Overview page is no name. A name two pages share on purpose is
 * listed with its reason under `sharedNames` in scripts/exceptions.json.
 *
 * @returns {string[]}
 */
export function nameClashFindings({ pages }) {
  const found = [];
  const allowed = new Set(loadExceptions('check:storybook-categories', 'sharedNames').map((e) => e.at.toLowerCase()));
  const others = new Map();
  for (const { title } of pages) {
    if (!title) continue;
    const segs = title.split('/');
    let kind = null;
    if (segs[0] === 'AI UI' && segs[1] === AI_COMPONENTS) kind = 'an AI UI component';
    else if (segs[0] === 'Data visualizations') kind = 'a chart';
    else if (segs[0] === 'Patterns') kind = 'a pattern';
    if (!kind || segs.length < 2) continue;
    const key = segs[segs.length - 1].toLowerCase();
    if (!others.has(key)) others.set(key, { title, kind });
  }
  const reported = new Set();
  for (const { rel, title } of pages) {
    const segs = title?.split('/') ?? [];
    if (segs[0] !== 'Components' || segs.length < 3) continue;
    const key = segs[2].toLowerCase();
    if (key === 'overview' || allowed.has(key) || reported.has(`${key}:${segs[1]}`)) continue;
    const clash = others.get(key);
    if (clash) {
      reported.add(`${key}:${segs[1]}`);
      found.push(
        `${rel}  is titled "${title}", the name of ${clash.kind} ("${clash.title}").\n` +
          `      -> Pick a name no chart, pattern or AI part has (documentation-ia.md § Adding a component), or list it under sharedNames in scripts/exceptions.json with its reason.`,
      );
    }
  }
  return found;
}

/** The story files of the container pages and the Table page, whose page title is also the folder of their other stories. */
const DOCS_FIRST_PAGE_FILE = /^design-system\/src\/components\/(?:containers\/|text-and-data-display\/Table\/Table\.stories\.)/;

const inputs = byRoot((repoRoot) => {
  const taxonomy = JSON.parse(fs.readFileSync(path.join(repoRoot, 'storybook.taxonomy.json'), 'utf8'));
  const tracked = trackedFiles(repoRoot);
  // A component folder is a folder that holds a tracked file: git tracks no empty directory.
  const folders = [...new Set(tracked.filter((rel) => rel.startsWith(COMPONENTS_DIR)).map((rel) => rel.slice(COMPONENTS_DIR.length).split('/')).filter((parts) => parts.length > 1).map(([folder]) => folder))].sort();
  // The container pages and the Table page sit docs-first with their own stories in a folder below them, so rule 11 reads the other component pages.
  const stories = tracked
    .filter((rel) => [COMPONENTS_DIR, ...SHARED_UI_ROOTS.map((root) => `${root}/`)].some((root) => rel.startsWith(root)) && /\.stories\.[jt]sx?$/.test(rel) && !DOCS_FIRST_PAGE_FILE.test(rel))
    .map((rel) => ({ rel, title: readStorybookPage(repoRoot, rel).title }));
  const pages = tracked
    .filter((rel) => rel.startsWith('design-system/src/'))
    .filter((rel) => /(\.stories\.[jt]sx?|\.mdx)$/.test(rel))
    .map((rel) => ({ rel, ...readStorybookPage(repoRoot, rel) }));
  return { taxonomy, folders, tracked, stories, pages };
});

/** Story titles that turn a docs page into a folder in the sidebar (rule 17). */
export function wrappedPageFindings({ pages }) {
  const docs = new Set(pages.filter((p) => p.rel.endsWith('.mdx') && p.title && !p.storiesFile).map((p) => p.title));
  return pages.flatMap(({ rel, title }) => {
    if (rel.endsWith('.mdx') || !title) return [];
    const segments = title.split('/');
    const page = segments.map((_, i) => segments.slice(0, i).join('/')).find((prefix) => docs.has(prefix));
    if (!page) return [];
    const rest = segments.slice(page.split('/').length).map((s) => s.charAt(0).toLowerCase() + s.slice(1));
    return [`${rel}  is titled "${title}", which makes "${page}" a folder in Storybook.\n      -> Title it "${page} ${rest.join(' ')}"; the story ids stay the same.`];
  });
}

/** @returns {import('./lib/findings.mjs').Finding[]} */
export function run({ repoRoot = REPO_ROOT } = {}) {
  const { taxonomy, folders, tracked, stories, pages } = inputs(repoRoot);
  const found = [];

  if (stories.length < MIN_FILES) {
    return [
      {
        message:
          `found ${stories.length} story file(s) under design-system/src/components — expected at ` +
          `least ${MIN_FILES}.\n  -> The corpus moved or the walk broke.`,
      },
    ];
  }

  // (1) The taxonomy's groups: listed categories, listed order, sort agrees.
  const groups = Object.keys(taxonomy.componentGroups ?? {});
  const unknown = groups.filter((g) => !COMPONENT_CATEGORIES.includes(g));
  for (const g of unknown) {
    found.push(`storybook.taxonomy.json  component group "${g}" is not a listed category.`);
  }
  const known = groups.filter((g) => COMPONENT_CATEGORIES.includes(g));
  const ordered = [...known].sort((a, b) => COMPONENT_CATEGORIES.indexOf(a) - COMPONENT_CATEGORIES.indexOf(b));
  if (known.join('|') !== ordered.join('|')) {
    found.push(
      `storybook.taxonomy.json  componentGroups are out of the listed order.\n` +
        `      -> Expected ${ordered.join(' · ')}.`,
    );
  }
  if (sortGroups(taxonomy).join('|') !== groups.join('|')) {
    found.push(
      'storybook.taxonomy.json  storySortOrder lists different Components groups from componentGroups.\n' +
        '      -> Make them agree.',
    );
  }

  // (2) Folders.
  const byFolder = new Map(groups.map((g) => [folderOf(g), g]));
  const listedFolders = new Set(
    Object.entries(taxonomy.rootSources ?? {})
      .filter(([root]) => root.startsWith('Components/'))
      .flatMap(([, prefixes]) => prefixes.map((prefix) => prefix.match(/^design-system\/src\/components\/([^/]+)\//)?.[1]))
      .filter(Boolean),
  );
  for (const folder of folders) {
    // A folder that still holds a part folded into another category's page stays while a rootSources entry lists it.
    if (folder !== '_internal' && folder !== 'ai' && !byFolder.has(folder) && !listedFolders.has(folder)) {
      found.push(
        `design-system/src/components/${folder}/  is not a category folder.\n` +
          `      -> Folders are the taxonomy's component groups in kebab case: ${[...byFolder.keys()].join(', ')}.`,
      );
    }
  }

  // (3) and (4) Titles.
  for (const { rel, title } of stories) {
    if (title === null) {
      found.push(`${rel}  has no \`title:\` on its default export.`);
      continue;
    }
    const [root, category, ...rest] = title.split('/');
    const parts = rel.split('/');
    const folder = rel.startsWith(COMPONENTS_DIR) && parts.length > 4 ? parts[3] : '_internal';
    if (root === AI_ROOT && category === AI_COMPONENTS && (taxonomy.aiComponents ?? []).includes(rest[0])) {
      if (folder !== 'ai' && folder !== '_internal') {
        found.push(`${rel}  is titled "${title}", so its folder belongs under components/ai/.`);
      }
      continue;
    }
    if (root !== 'Components' || !groups.includes(category)) {
      found.push(
        `${rel}  is titled "${title}", outside every component category.\n` +
          `      -> Title it Components/<category>/…, with a category from storybook.taxonomy.json.`,
      );
      continue;
    }
    // A folder listed in rootSources for the story's own category is a home for it, whatever its category folder says: a part folded into a page keeps its stories where its code is.
    const listedHome = (taxonomy.rootSources?.[`Components/${category}`] ?? []).some((prefix) => rel.startsWith(prefix));
    if (folder !== '_internal' && byFolder.get(folder) !== category && !listedHome) {
      found.push(
        `${rel}  lives in ${folder}/ but is titled under "${category}".\n` +
          `      -> A story's group is its folder's category: Components/${byFolder.get(folder)}/….`,
      );
    }
    for (const segment of rest) {
      if (!isSentenceCase(segment)) {
        found.push(`${rel}  title segment "${segment}" is not sentence case.`);
      }
    }
  }

  // (14) Every component is declared: its folder is listed in `componentGroups`, and every listed
  // name has a story. The page-title side of the same rule is (3): a story titled outside a category is red.
  for (const message of componentDeclarationFindings({ taxonomy, tracked, pages })) found.push(message);

  // (15) A component page does not share its title with a chart, a pattern or an AI part.
  for (const message of nameClashFindings({ pages })) found.push(message);

  // (17) No docs page is wrapped in a folder by its own stories.
  for (const message of wrappedPageFindings({ pages })) found.push(message);

  // (6) Site sections lead the sidebar.
  const roots = sortRoots(taxonomy);
  if (roots.slice(0, SITE_SECTIONS.length).join('|') !== SITE_SECTIONS.join('|')) {
    found.push(
      `storybook.taxonomy.json  storySortOrder roots must lead with ${SITE_SECTIONS.join(' · ')}.\n` +
        `      -> Found ${roots.join(' · ')}.`,
    );
  }

  // (7) Every docs title sits under a listed root.
  for (const { rel, title } of pages) {
    if (title === null) continue;
    const root = title.split('/')[0];
    if (!roots.includes(root)) {
      found.push(
        `${rel}  is titled "${title}", under "${root}", which the sidebar sort does not list.\n` +
          `      -> Retitle it under one of ${roots.join(' · ')}.`,
      );
    }
  }

  // (8) Components/Containers, Patterns, Flows and Screens pages live in their own root's sources.
  const sources = taxonomy.rootSources ?? {};
  const rootOf = (rel) =>
    Object.keys(sources).find((r) => (sources[r] ?? []).some((prefix) => rel.startsWith(prefix)));
  const keyOf = (title) =>
    Object.keys(sources)
      .filter((k) => title === k || title.startsWith(`${k}/`))
      .sort((a, b) => b.length - a.length)[0];
  for (const { rel, title } of pages) {
    if (title === null) continue;
    const root = keyOf(title);
    const home = rootOf(rel);
    if (home && root !== home) {
      found.push(
        `${rel}  is titled "${title}" but sits in the ${home} sources.\n` +
          `      -> It belongs under "${home}": retitle it ${home}/…, or move the file out of ${home}'s source folder.`,
      );
    } else if (!home && root) {
      found.push(
        `${rel}  is titled "${title}" but is not under a source folder listed for "${root}".\n` +
          `      -> Move it into one of ${(sources[root] ?? []).join(', ')}, or list its folder in rootSources.`,
      );
    }
  }

  // (9) Shelf title shapes for Flows and Screens.
  const names = { ...shelfNames(taxonomy), flatAreas: flatAreasOf(taxonomy) };
  for (const { rel, title } of pages) {
    if (!title) continue;
    const segs = title.split('/');
    if (segs[0] === 'Flows') {
      const message = flowShelfMessage(rel, title, segs, names);
      if (message) found.push(message);
    } else if (segs[0] === 'Screens') {
      const message = screenShelfMessage(rel, title, segs, names);
      if (message) found.push(message);
    }
  }
  for (const message of screenShelfOrderFindings(pages, screensSortOf(taxonomy))) found.push(message);

  // (13) A Part is one sidebar entry: its state stories are hidden.
  for (const message of partStateFindings(pages, (rel) => fs.readFileSync(path.join(repoRoot, rel), 'utf8'))) found.push(message);

  // A hidden story (`!dev`) is a test: it has no place in the sidebar, so the sort does not list it.
  const visibleTitles = new Set(
    pages
      .filter(({ rel, title, tags }) => title && (rel.endsWith('.mdx') || !tags.includes('!dev') || !tags.includes('!autodocs')))
      .map(({ title }) => title),
  );

  // (16) Every name the sort lists has a page a reader can open.
  for (const entry of sortEntriesWithNoPage(taxonomy.storySortOrder, visibleTitles)) {
    found.push(
      `storybook.taxonomy.json  storySortOrder lists "${entry}", but the sidebar has no such page or folder.\n` +
        '      -> Drop the entry, or title its page to match.',
    );
  }

  // (10) Foundations › Expression › Motion and Foundations › Expression › Sound: the listed pages, and no others.
  const listed = (name, rootPath) => {
    const entries = sortFoundation(taxonomy, name);
    if (!entries) return;
    const titled = new Set(
      pages.filter(({ title }) => title?.startsWith(`${rootPath}/`)).map(({ title }) => title.split('/')[3]),
    );
    for (const { rel, title } of pages) {
      if (!title?.startsWith(`${rootPath}/`) || !visibleTitles.has(title)) continue;
      if (!entries.includes(title.split('/')[3])) {
        found.push(
          `${rel}  is titled "${title}", a Foundations › Expression › ${name} page the sidebar sort does not list.\n` +
            `      -> List it under Foundations > Expression > ${name} in storybook.taxonomy.json, or delete the page.`,
        );
      }
    }
    for (const entry of entries) {
      if (!titled.has(entry)) {
        found.push(`storybook.taxonomy.json  Foundations > Expression > ${name} lists "${entry}", but no page is titled ${rootPath}/${entry}.`);
      }
    }
    return entries;
  };
  const motion = listed('Motion', MOTION_ROOT);
  if (motion && !motion.includes(MOTION_LIBRARY)) {
    found.push(`storybook.taxonomy.json  Foundations > Expression > Motion does not list ${MOTION_LIBRARY}.`);
  }
  listed('Sound', SOUND_ROOT);

  // (11) No component page is titled a path-prefix of another: a page that is also a folder
  // shows up in the sidebar as a "Docs" child. The parent's own page is titled Name/Name.
  const titles = new Set(stories.map(({ title }) => title).filter(Boolean));
  for (const { rel, title } of stories) {
    if (!title) continue;
    const child = [...titles].find((other) => other.startsWith(`${title}/`));
    if (child) {
      found.push(
        `${rel}  is titled "${title}", which is also the folder of "${child}", so the sidebar lists it as a "Docs" entry.\n` +
          `      -> Title the page ${title}/${title.split("/").pop()}.`,
      );
    }
  }

  // (12) No same-name single-child wrapper folder in the visible sidebar.
  const reportedWrappers = new Set();
  for (const { rel, title, storiesFile } of pages) {
    if (!title || !visibleTitles.has(title)) continue;
    if (storiesFile && rel !== storiesFile) continue;
    const segs = title.split('/');
    for (let i = 1; i < segs.length; i++) {
      if (segs[i] !== segs[i - 1]) continue;
      const parent = segs.slice(0, i).join('/');
      const children = new Set(
        [...visibleTitles]
          .filter((other) => other.startsWith(`${parent}/`))
          .map((other) => other.slice(parent.length + 1).split('/')[0]),
      );
      if (children.size === 1 && !reportedWrappers.has(`${rel}:${parent}`)) {
        reportedWrappers.add(`${rel}:${parent}`);
        const tail = segs.slice(i + 1).join('/');
        found.push(
          `${rel}  is titled "${title}", inside a same-name single-child wrapper folder "${parent}".\n` +
            `      -> Flatten it to "${tail ? `${parent}/${tail}` : parent}".`,
        );
      }
    }
  }

  // (5) Retired paths.
  const paths = retiredPaths();
  // What the scan skips lives in scripts/exceptions.json: history kept as written,
  // and the files that name the retired folders on purpose.
  const history = loadExceptions('check:storybook-categories', 'history').map((e) => e.at);
  const self = new Set(loadExceptions('check:storybook-categories', 'self').map((e) => e.at));
  for (const rel of tracked) {
    if (self.has(rel) || history.some((root) => rel.startsWith(root))) continue;
    const abs = path.join(repoRoot, rel);
    // A link is skipped: what it leads to is tracked under its own path, or belongs to a package.
    const stat = fs.lstatSync(abs, { throwIfNoEntry: false });
    if (!stat?.isFile() || stat.size > 2_000_000) continue;
    const src = fs.readFileSync(abs, 'utf8');
    if (src.includes('\u0000')) continue;
    for (const { folder, re } of paths) {
      if (re.test(src)) {
        found.push(`${rel}  names the retired folder components/${folder}/.`);
        break;
      }
    }
  }

  return found.map((message) => ({ message }));
}

export function summary({ repoRoot = REPO_ROOT } = {}) {
  const { taxonomy, stories } = inputs(repoRoot);
  const groups = Object.keys(taxonomy.componentGroups ?? {});
  return `${stories.length} component story file(s) across ${groups.length} categories, folders and titles agree.`;
}

main(import.meta.url, 'check:storybook-categories', { run, summary });
