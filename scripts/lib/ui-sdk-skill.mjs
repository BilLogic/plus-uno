/**
 * The skill `@ui-sdk/core` ships for agents, and PLUS's rules for it, read
 * together. Everything that hands an agent the skill reads it here, so no tool
 * gets ui-sdk's text without PLUS's:
 *
 *   plusRules(root)            both PLUS pages as one text, without `ON_REQUEST`, for the Claude Code and Cursor skill
 *   guideUiSdk(root, name?)    `ds_guide("ui-sdk")`: PLUS's rules, then ui-sdk's skill, then its files by name
 *   skillFindings(root)        what a ui-sdk update moved or renamed, by name
 *
 * The skill is read from the installed package and never copied into the repo.
 * The packaged `ds` carries it in `BAKED`, because npm leaves every
 * `node_modules` folder out of a tarball.
 */
import fs from 'node:fs';
import path from 'node:path';

import { frontmatter } from './corpus.mjs';

export const SDK_CORE = 'node_modules/@ui-sdk/core';
/** Where the packaged `ds` keeps what it carries of `@ui-sdk/core`. */
export const BAKED = 'ui-sdk-core';
export const SDK_SKILL = 'skills/ui-sdk';
const SDK_SKILL_NAME = 'ui-sdk';
/** PLUS's rules: how to build on ui-sdk, then the PLUS component for each need. */
export const PLUS_PAGES = ['docs/engineering/ui-sdk.md', 'docs/engineering/ui-sdk-parts.md'];
const UPDATING = 'Updating ui-sdk';
/** Sections few readers need, asked for by name: taking a new version, and why a piece of a PLUS component isn't on ui-sdk. */
const ON_REQUEST = {
  updating: { page: PLUS_PAGES[0], heading: UPDATING },
  kept: { page: PLUS_PAGES[1], heading: 'What PLUS keeps, and why' },
};

const readIf = (file) => (fs.existsSync(file) ? fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n') : null);
const bodyOf = (text) => frontmatter(text).body.trim();
const markdownIn = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.md')).sort() : []);

/** The folder holding `@ui-sdk/core`, repo-relative: installed, or carried by the packaged `ds`; null when it is neither. */
function coreIn(root) {
  return [SDK_CORE, BAKED].find((dir) => fs.existsSync(path.join(root, dir, 'package.json'))) ?? null;
}

/**
 * The installed skill, or null when the package is missing or keeps no skill where we read it.
 * @returns {{version: string, path: string, text: string, references: Record<string, string>} | null}
 */
export function readSkill(root) {
  const core = coreIn(root);
  const text = core && readIf(path.join(root, core, SDK_SKILL, 'SKILL.md'));
  if (!text) return null;
  const folder = `${core}/${SDK_SKILL}/references`;
  return {
    version: JSON.parse(readIf(path.join(root, core, 'package.json'))).version,
    path: `${core}/${SDK_SKILL}/SKILL.md`,
    text: bodyOf(text),
    references: Object.fromEntries(markdownIn(path.join(root, folder)).map((f) => [f.replace(/\.md$/, ''), `${folder}/${f}`])),
  };
}

const sectionsOf = (text) => text.split(/^(?=## )/m);
const isHeaded = (section, heading) => section.startsWith(`## ${heading}\n`);
/** The generators' markers, a line each. */
const withoutMarkers = (text) => text.replace(/^<!--.*-->(?:\n|$)/gm, '').trim();

/** The `ON_REQUEST` sections this tree has, by name. */
function onRequest(root) {
  const found = Object.entries(ON_REQUEST).map(([name, { page, heading }]) => {
    const text = sectionsOf(readIf(path.join(root, page)) ?? '').find((s) => isHeaded(s, heading));
    return [name, text && { page, text: withoutMarkers(text) }];
  });
  return Object.fromEntries(found.filter(([, section]) => section));
}

/** The first page without its section for maintainers or the pointer to it, frontmatter kept: what the package carries. */
export const withoutUpdating = (text) => `${sectionsOf(text).filter((s) => !isHeaded(s, UPDATING)).join('').replace(` (§ ${UPDATING})`, '').trimEnd()}\n`;

/** PLUS's rules for ui-sdk as one text, without the sections in `ON_REQUEST` or the generators' markers; null in a tree that has no such page. */
export function plusRules(root) {
  const pages = PLUS_PAGES.map((page) => readIf(path.join(root, page)));
  if (!pages[0]) return null;
  const isHeldBack = (section) => Object.values(ON_REQUEST).some(({ heading }) => isHeaded(section, heading));
  return withoutMarkers(pages.filter(Boolean).map((text) => sectionsOf(bodyOf(text)).filter((s) => !isHeldBack(s)).join('').trim()).join('\n\n'));
}

/**
 * `ds_guide("ui-sdk")`, or `ds_guide("ui-sdk <name>")` for one of the skill's own files.
 * PLUS's rules come first, so a client that cuts a long answer cuts ui-sdk's text and not ours.
 */
export function guideUiSdk(root, name = '') {
  const rules = plusRules(root);
  if (!rules) return null;
  const skill = readSkill(root);
  const extra = onRequest(root);
  const names = [...Object.keys(skill?.references ?? {}), ...Object.keys(extra)];
  const calls = names.map((n) => `ds_guide("ui-sdk ${n}")`).join(', ');
  const asked = name.trim().toLowerCase().replace(/^references\//, '').replace(/\.md$/, '');
  const found = { brief: false, names };

  if (Object.hasOwn(extra, asked)) {
    return { ...found, topic: `ui-sdk ${asked}`, path: extra[asked].page, text: extra[asked].text, next: 'Next: ds_guide("ui-sdk") for the rules this page holds.' };
  }
  if (asked && skill && Object.hasOwn(skill.references, asked)) {
    const rel = skill.references[asked];
    return {
      ...found,
      topic: `ui-sdk ${asked}`,
      path: rel,
      text: `ui-sdk ${skill.version}, its own words. Where they differ from ds_guide("ui-sdk") § What PLUS does differently, PLUS wins.\n\n${bodyOf(readIf(path.join(root, rel)))}`,
      next: 'Next: ds_guide("ui-sdk") if you have not read PLUS\'s rules.',
    };
  }
  if (asked) {
    return { ...found, topic: `ui-sdk ${asked}`, path: null, text: null, status: 'unknown', next: `ui-sdk's skill has no file "${name.trim()}". Its files: ${calls}. For a PLUS component, ds_find("${name.trim()}").` };
  }

  const files = names.length ? `\n\nMore by name: ${calls}.` : '';
  const head = skill
    ? `Building new behavior with ui-sdk ${skill.version}, the installed version. PLUS's rules come first and win wherever the two differ.${files}`
    : "Building new behavior with ui-sdk. These are PLUS's rules; ui-sdk's own skill is missing here. In the repo, run: npm ci" + files;
  const own = skill && `# ui-sdk's own skill\n\nFrom \`${skill.path}\`. Read its \`references/\` files by the calls at the top; with no \`node_modules\` to open, its docs are at https://ui-sdk.dev/docs.\n\n${skill.text}`;
  return {
    ...found,
    topic: 'ui-sdk',
    path: PLUS_PAGES[0],
    version: skill?.version ?? null,
    text: [head, rules, own].filter(Boolean).join('\n\n'),
    next: 'Next: ds_find for the PLUS components around it.',
  };
}

/** A path into the packages, or one of the skill's own files, as the PLUS pages write it. */
const CITED = /node_modules\/@ui-sdk\/[\w./-]+\.(?:md|txt)|(?<![\w/])(?:\.claude\/skills\/ui-sdk\/package\/)?references\/[\w-]+\.md/g;

/**
 * What an installed `@ui-sdk/core` no longer has where we read it. Says nothing when the package is not installed.
 * @returns {{file: string, message: string}[]}
 */
export function skillFindings(root) {
  const core = coreIn(root);
  if (!core) return [];
  const at = (rel) => path.join(root, core, rel);
  const { version } = JSON.parse(readIf(at('package.json')));
  const file = `${core}/${SDK_SKILL}/SKILL.md`;
  const fix = 'Point SDK_SKILL in scripts/lib/ui-sdk-skill.mjs at the new place, then run: npm run regenerate';
  const text = readIf(at(`${SDK_SKILL}/SKILL.md`));
  if (!text) {
    const shipped = fs.existsSync(at('skills')) ? fs.readdirSync(at('skills')).filter((d) => fs.existsSync(at(`skills/${d}/SKILL.md`))) : [];
    return [{ file, message: `@ui-sdk/core ${version} has no skill at ${SDK_SKILL}. ${shipped.length ? `It ships ${shipped.map((d) => `skills/${d}`).join(', ')}. ${fix}` : 'It ships no skill under skills/. Find where its text for agents went, in its README or release notes, before taking this version'}` }];
  }
  const found = [];
  const { name } = frontmatter(text).meta;
  if (name !== SDK_SKILL_NAME) {
    found.push({ file, message: `@ui-sdk/core ${version} renamed its skill from "${SDK_SKILL_NAME}" to "${name}". Rename it in scripts/lib/ui-sdk-skill.mjs and in the pages that name it` });
  }
  for (const page of PLUS_PAGES) {
    for (const cited of new Set(readIf(path.join(root, page))?.match(CITED) ?? [])) {
      const target = cited.startsWith('node_modules/') ? path.join(root, cited) : at(`${SDK_SKILL}/${cited.slice(cited.indexOf('references/'))}`);
      if (!fs.existsSync(target)) found.push({ file: page, message: `names ${cited}, which ui-sdk ${version} does not ship. Name the file that replaced it` });
    }
  }
  return found;
}
