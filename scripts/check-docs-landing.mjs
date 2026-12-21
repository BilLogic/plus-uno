#!/usr/bin/env node
/**
 * `npm run check:docs-landing` — every covered Foundations, Containers or
 * Patterns docs page opens with the DocsLanding block, and its page id has a
 * hero in the hero registry, carries no body Contents block, and any overview
 * card's `hero="..."` names a registry hero.
 *
 * WHY IT EXISTS. The pages used to open three different ways (a Foundation
 * header, Storybook's title and a lead, or nothing), so a reader could not tell
 * they were in one system. DocsLanding is the one opener; without a gate a new
 * page could ship with the old header or with a landing whose hero was never
 * drawn, and nothing downstream would notice. The hero is picked by page id
 * from `design-system/src/storybook-docs/docs-landing/hero-registry.jsx`, so a
 * page and its drawing are two edits that this holds together.
 *
 * WHAT IT READS. Text only: the page's MDX and the registry source. It does not
 * render anything, so it cannot see whether the hero draws well; the block's
 * own tests and the page's screenshots do that.
 *
 * COVERAGE. The shared Storybook page index and taxonomy select every MDX
 * page under Foundations, Containers and Patterns. A registry hero with no
 * covered page fails, so the pages and their heroes cannot drift apart.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { scanStorybookPages } from './lib/storybook-pages.mjs';
import { byRoot, main } from './lib/findings.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');

/** Repo-relative path of the hero registry. */
export const REGISTRY = 'design-system/src/storybook-docs/docs-landing/hero-registry.jsx';

/** The roots whose docs pages open with a landing. Flows and Screens open with the foundation hero. */
export const COVERED_ROOTS = ['Foundations', 'Containers', 'Patterns'];
/** Covered pages outside those roots: Table left Containers for Text and data display (ADR-056) and keeps its landing. */
export const COVERED_TITLES = ['Components/Text and data display/Table'];

/** The covered pages, resolved through the shared Storybook page index. */
export function coveredPages(repoRoot) {
  return scanStorybookPages(repoRoot)
    .filter((p) => p.file.endsWith('.mdx') && (COVERED_ROOTS.includes(p.categoryRoot) || COVERED_TITLES.includes(p.title)))
    .map((p) => ({ file: p.file, id: p.docsId.split('--')[0] }));
}

// Kept as a public read-only view for callers of this check.
export const PAGES = coveredPages(REPO_ROOT);

const OLD_OPENER = /<FoundationHero\b|<Title\b/;
const LANDING = /<DocsLanding\b/;
/** A body Contents block: the right rail lists each page's contents, so the page does not list them twice. */
const BODY_CONTENTS = /<FoundationContents\b|<Contents\b|aria-label="Contents"|^#{1,4}\s+Contents\s*$/m;
/** An overview card's or thumbnail's hero: `<TypeCard hero="page-id" ...>`, `<ThumbTile hero="page-id" ...>`. */
const CARD_HERO = /<(?:TypeCard|ThumbTile)\b[^>]*?\bhero="([a-z0-9-]+)"/g;
const LANDING_PAGE = /<DocsLanding\b[^>]*?\bpage="([^"]+)"/s;

/**
 * The page ids a registry source declares: the quoted keys that open an entry
 * (`'foundations-visual-color': {`), in order.
 *
 * @param {string} source
 * @returns {string[]}
 */
export function heroIds(source) {
  return [...source.matchAll(/^\s{2}'([a-z0-9-]+)':\s*\{/gm)].map((m) => m[1]);
}

/**
 * One page's findings, as sentences.
 *
 * @param {{file: string, source: string, id: string, heroes: string[]}} page
 * @returns {string[]}
 */
export function checkPage({ file, source, id, heroes }) {
  const found = [];
  if (!LANDING.test(source)) {
    found.push(`${file}: has no <DocsLanding>. Open the page with it, in place of the old header.`);
  } else {
    const named = LANDING_PAGE.exec(source)?.[1];
    if (named !== id) {
      found.push(`${file}: <DocsLanding> has page="${named ?? ''}" but this page's id is ${id}.`);
    }
    if (OLD_OPENER.test(source)) {
      found.push(`${file}: still renders <FoundationHero> or <Title> beside the landing; the landing replaces it.`);
    }
    if (BODY_CONTENTS.test(source)) {
      found.push(`${file}: renders a body Contents block beside the landing; drop it, the right rail lists the page's contents.`);
    }
    for (const [, card] of source.matchAll(CARD_HERO)) {
      if (!heroes.includes(card)) {
        found.push(`${file}: a card shows hero="${card}", which has no hero in the registry (${REGISTRY}).`);
      }
    }
  }
  if (!heroes.includes(id)) {
    found.push(`${file}: page id ${id} has no hero in the registry (${REGISTRY}).`);
  }
  return found;
}

/**
 * The registry's own findings: an entry for a page the check does not cover,
 * and an entry with no description (the hero's accessible name).
 *
 * @param {{heroes: string[], pages: {id: string}[], source?: string}} input
 * @returns {string[]}
 */
export function checkRegistry({ heroes, pages, source }) {
  const found = [];
  const covered = new Set(pages.map((p) => p.id));
  for (const id of heroes) {
    if (!covered.has(id)) {
      found.push(`${REGISTRY}: names ${id}, a page check:docs-landing does not cover. Add it to PAGES in scripts/check-docs-landing.mjs, or remove the entry.`);
    }
  }
  if (source !== undefined) {
    for (const id of heroes) {
      const entry = new RegExp(`^\\s{2}'${id}':\\s*\\{[\\s\\S]*?^\\s{2}\\},?$`, 'm').exec(source)?.[0] ?? '';
      if (!/\bdescription:\s*['"`]/.test(entry)) {
        found.push(`${REGISTRY}: ${id} has no description; it is the hero's accessible name.`);
      }
    }
  }
  return found;
}

const inputs = byRoot((repoRoot) => {
  const source = fs.readFileSync(path.join(repoRoot, REGISTRY), 'utf8');
  return { source, heroes: heroIds(source), pages: coveredPages(repoRoot) };
});

/** @returns {import('./lib/findings.mjs').Finding[]} */
export function run({ repoRoot = REPO_ROOT } = {}) {
  const { source, heroes, pages } = inputs(repoRoot);
  const sentences = [...checkRegistry({ heroes, pages, source })];
  for (const { file, id } of pages) {
    const abs = path.join(repoRoot, file);
    if (!fs.existsSync(abs)) {
      sentences.push(`${file}: the page does not exist, but PAGES lists it.`);
      continue;
    }
    sentences.push(...checkPage({ file, source: fs.readFileSync(abs, 'utf8'), id, heroes }));
  }
  return sentences.map((sentence) => {
    const located = /^([\w./-]+\.(?:mdx|jsx)): ([\s\S]*)$/.exec(sentence);
    return located ? { file: located[1], message: located[2] } : { message: sentence };
  });
}

export const REMEDY =
  '  -> Open the page with <DocsLanding page="<id>" eyebrow title purpose links />\n'
  + '     (or section="<id>" for a section tab strip), and add the\n'
  + `     page's hero to ${REGISTRY} with its one-sentence description.\n`
  + '     Coverage follows the Storybook page title and taxonomy automatically.';

export function summary({ repoRoot = REPO_ROOT } = {}) {
  const { heroes, pages } = inputs(repoRoot);
  return `${pages.length} page(s) open with DocsLanding; ${heroes.length} hero(s) in the registry.`;
}

main(import.meta.url, 'check:docs-landing', { run, summary, remedy: REMEDY });
