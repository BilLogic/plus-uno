/**
 * Generate component-registry.json from per-component MDX `figmaMeta` exports (read
 * through the page model, `lib/docs-page.mjs`), plus the hand-authored pattern layer.
 *
 * Source of truth (components): each component's MDX file declares
 *   export const figmaMeta = { fileKey, props?, sets: [...] };
 *
 * A page that took in the docs of components folded into it also declares
 *   export const foldedFigmaMeta = { <Component>: { source, figma: { fileKey, sets } } };
 * and each key is an entry of its own (see `foldedEntriesOf`).
 *
 * Source of truth (patterns): design-system/figma/patterns.json. Containers are
 * the layout/composition layer — Figma component sets bound to a `size /
 * semantics` token family. Each is exported from `@/components`
 * (`design-system/src/components/index.js`); they live in their own registry
 * section because their MDX files do not carry `figmaMeta`.
 *
 * This script scans both and emits a single generated artifact:
 *   design-system/figma/component-registry.json   (DO NOT EDIT BY HAND)
 *
 * Every set and container carries its published Core `key` and `keyType`
 * (COMPONENT_SET or COMPONENT), read from Figma, so an agent imports straight
 * from the registry; `--check` fails when one is missing.
 *
 * Usage:
 *   node scripts/generate-component-registry-from-storybook.js          (write)
 *   node scripts/generate-component-registry-from-storybook.js --check  (CI: fail if stale)
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

import { readStorybookPage } from './lib/storybook-pages.mjs';

import { documents } from './lib/corpus.mjs';
import { readDocsPage } from './lib/docs-page.mjs';
import { isEntry } from './lib/findings.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');
const DS_ROOT = path.join(REPO_ROOT, 'design-system', 'src');
const OUT_REGISTRY = path.join(REPO_ROOT, 'design-system', 'figma', 'component-registry.json');
const PATTERNS_SOURCE = path.join(REPO_ROOT, 'design-system', 'figma', 'patterns.json');

const CANONICAL_FILE = {
  fileKey: 'PHmUnivNcuL93FFbW41iQO',
  name: 'PLUS Design System - Core',
  url: 'https://www.figma.com/design/PHmUnivNcuL93FFbW41iQO/PLUS-Design-System---Core',
};

const GITHUB_URL_RE = /githubLink\s*=\s*["']([^"']+)["']/;
const FIGMA_LINK_RE = /figmaLink\s*=\s*["']([^"']+)["']/;

function deriveImportPath(mdxAbsPath) {
  const rel = path.relative(DS_ROOT, mdxAbsPath).replace(/\\/g, '/');
  const withoutMdx = rel.replace(/\.mdx$/, '');
  const parts = withoutMdx.split('/');

  // Every component, whatever its group folder, imports from the one barrel;
  // a group folder is a source-layout detail, not an import surface.
  if (parts[0] === 'components' && parts.length >= 2) return '@/components';
  if (parts[0] === 'DataViz' && parts.length >= 3) {
    return `@/DataViz/${parts.slice(1, -1).join('/')}/${parts[parts.length - 1]}`;
  }
  if (parts[0] === 'assets') return `@/assets/${parts[1]}`;
  return `@/${withoutMdx}`;
}

function componentNameFromMdx(mdxAbsPath) {
  const rel = path.relative(DS_ROOT, mdxAbsPath).replace(/\\/g, '/');
  const parts = rel.replace(/\.mdx$/, '').split('/');
  return parts[parts.length - 1];
}

/**
 * Every authored `.mdx` under `dir`, absolute. The walk is the corpus's (#503);
 * what stays local is the one judgment — a ` 2.mdx` name is a Finder copy, not
 * a page.
 */
function walkMdxFiles(dir) {
  return documents('.', { root: dir, ext: ['.mdx'] })
    .filter((rel) => !/ \d+\.mdx$/.test(rel))
    .map((rel) => path.join(dir, rel));
}

/**
 * Where a developer opens the component: its live Storybook docs page's id, as
 * Storybook derives it from the stories file's `title` and the docs entry's
 * name, and its source file, repo-relative — the component's own file, or the
 * stories file for a page with no component file of its own. Dev Mode's Code
 * and Storybook links are built from these (agents/uno-bot/src/figma-links/).
 */
function developerLinks(mdxPath, name) {
  const page = readStorybookPage(REPO_ROOT, mdxPath);
  const dir = path.dirname(mdxPath);
  const own = ['.jsx', '.js', '.tsx'].map((ext) => path.join(dir, `${name}${ext}`)).find((f) => fs.existsSync(f));
  const source = own ?? (page.storiesFile && path.join(REPO_ROOT, page.storiesFile));
  return {
    ...(source ? { source: path.relative(REPO_ROOT, source).replace(/\\/g, '/') } : {}),
    ...(page.storiesFile && page.docsId ? { storybookId: page.docsId } : {}),
  };
}

/**
 * `figmaMeta.deliberate`, checked: an object of code prop → a non-empty
 * one-line reason, each prop one the component's `props` declares when it
 * declares any. A malformed record fails the generator rather than silently
 * muting the check.
 */
export function deliberateOf(deliberate, name, props) {
  if (!deliberate || typeof deliberate !== 'object' || Array.isArray(deliberate)) {
    throw new Error(`${name}: figmaMeta.deliberate must be an object of code prop → reason`);
  }
  for (const [prop, reason] of Object.entries(deliberate)) {
    if (typeof reason !== 'string' || !reason.trim() || reason.includes('\n')) {
      throw new Error(`${name}: figmaMeta.deliberate.${prop} needs a one-line reason`);
    }
    if (props && !Object.hasOwn(props, prop)) {
      throw new Error(`${name}: figmaMeta.deliberate.${prop} names no prop in figmaMeta.props`);
    }
  }
  return deliberate;
}

function extractFromMdx(mdxPath) {
  const content = fs.readFileSync(mdxPath, 'utf8');
  const { figmaMeta } = readDocsPage(content);
  if (!figmaMeta) return null;

  const githubMatch = content.match(GITHUB_URL_RE);
  const figmaLinkMatch = content.match(FIGMA_LINK_RE);
  const name = componentNameFromMdx(mdxPath);

  const code = {
    import: deriveImportPath(mdxPath),
    export: 'default',
    mdxPath: path.relative(REPO_ROOT, mdxPath).replace(/\\/g, '/'),
    githubLink: githubMatch ? githubMatch[1] : null,
    ...developerLinks(mdxPath, name),
  };
  if (figmaMeta.props) code.props = figmaMeta.props;

  const figma = {
    fileKey: figmaMeta.fileKey || CANONICAL_FILE.fileKey,
    sets: figmaMeta.sets || [],
  };
  // The Figma link shown in each docs page's Resources card (ResourcesBlock figmaLink prop).
  if (figmaLinkMatch) figma.docsPageUrl = figmaLinkMatch[1];
  // Differences from the library a person settled as intended: code prop →
  // one-line reason. The weekly DS precedence check skips them.
  if (figmaMeta.deliberate !== undefined) figma.deliberate = deliberateOf(figmaMeta.deliberate, name, figmaMeta.props);

  return {
    name,
    entry: {
      code,
      figma,
    },
  };
}

/**
 * The components whose docs page folded into a page that is not theirs (Page
 * header into Page, Dialog into Modal, ...) keep their registry entry: the page
 * carries `export const foldedFigmaMeta = { <Component>: { source, githubLink?,
 * props?, figma: { fileKey, sets, docsPageUrl? } } }`. Each key becomes an entry
 * of its own: the component's Figma nodes, its source and its Storybook link (the
 * page's) stay in the registry. It names no `mdxPath`: the page is a container's, and
 * nothing outside the container layer may point at it. The page's `view` for the
 * component (`foldedViewOf`) is what the component's doc and its ranking read.
 */
export function foldedEntriesOf(mdxPath, content = fs.readFileSync(mdxPath, 'utf8')) {
  const { foldedFigmaMeta } = readDocsPage(content);
  if (!foldedFigmaMeta) return [];
  const page = readStorybookPage(REPO_ROOT, mdxPath);
  return Object.entries(foldedFigmaMeta).map(([name, meta]) => {
    if (!meta.source || !meta.figma?.sets) throw new Error(`${name}: foldedFigmaMeta needs a source and figma.sets`);
    const code = {
      import: '@/components',
      export: 'default',
      githubLink: meta.githubLink ?? null,
      source: meta.source,
      ...(page.storiesFile && page.docsId ? { storybookId: page.docsId } : {}),
    };
    if (meta.props) code.props = meta.props;
    return { name, entry: { code, figma: { fileKey: meta.figma.fileKey || CANONICAL_FILE.fileKey, sets: meta.figma.sets, ...(meta.figma.docsPageUrl ? { docsPageUrl: meta.figma.docsPageUrl } : {}) } } };
  });
}

/** Hand-authored pattern layer, or an empty section when the source is absent. */
function loadPatterns() {
  if (!fs.existsSync(PATTERNS_SOURCE)) return {};
  const parsed = JSON.parse(fs.readFileSync(PATTERNS_SOURCE, 'utf8'));
  return parsed.patterns || {};
}

function buildRegistry(entries, patterns) {
  const components = {};
  for (const { name, entry } of entries) components[name] = entry;
  return {
    version: '1.2.0',
    generated: true,
    generatedBy: 'scripts/generate-component-registry-from-storybook.js',
    note: 'DO NOT EDIT BY HAND. Components come from each component MDX `export const figmaMeta`; containers and compositions come from design-system/figma/patterns.json. Run `npm run generate:component-registry` to regenerate.',
    figmaFile: CANONICAL_FILE,
    components,
    // Layout/composition layer: the containers exported from `@/components`, kept
    // separate from `components` because their MDX files do not carry `figmaMeta`.
    patterns,
  };
}

const KEY_RE = /^[0-9a-f]{40}$/;
const KEY_TYPES = ['COMPONENT_SET', 'COMPONENT'];

/**
 * Every set and container whose published key is missing or malformed, one
 * line each. The key is what `importComponentSetByKeyAsync` /
 * `importComponentByKeyAsync` take; `keyType` says which of the two to call.
 */
export function keyProblems(registry) {
  const problems = [];
  const audit = (label, set) => {
    const where = `${label} (${set.componentSetNodeId})`;
    if (!set.key) problems.push(`${where}: no published key`);
    else if (!KEY_RE.test(set.key)) problems.push(`${where}: key is not a 40-character hex string`);
    else if (!KEY_TYPES.includes(set.keyType)) problems.push(`${where}: keyType must be one of ${KEY_TYPES.join(', ')}`);
  };
  for (const [name, c] of Object.entries(registry.components)) {
    for (const set of c.figma.sets) audit(`${name} / ${set.name}`, set);
  }
  for (const [name, p] of Object.entries(registry.patterns)) audit(name, p);
  return problems;
}

function main() {
  const check = process.argv.includes('--check');
  const mdxFiles = walkMdxFiles(DS_ROOT);
  const entries = mdxFiles
    .flatMap((file) => [extractFromMdx(file), ...foldedEntriesOf(file)])
    .filter(Boolean)
    .sort((a, b) => a.name.localeCompare(b.name));

  const patterns = loadPatterns();
  const registry = buildRegistry(entries, patterns);
  const serialized = `${JSON.stringify(registry, null, 2)}\n`;
  const patternCount = Object.keys(patterns).length;
  const blocked = Object.entries(patterns).filter(([, p]) => p.status === 'blocked-slots-unconverted');

  if (check) {
    const missing = keyProblems(registry);
    if (missing.length) {
      console.error(`✗ component-registry.json has ${missing.length} set(s) without a usable published key:`);
      for (const line of missing) console.error(`  - ${line}`);
      console.error('Add `key` and `keyType` to the set in its MDX figmaMeta (or patterns.json), then regenerate.');
      process.exit(1);
    }
    const current = fs.existsSync(OUT_REGISTRY) ? fs.readFileSync(OUT_REGISTRY, 'utf8') : '';
    if (current !== serialized) {
      console.error('✗ component-registry.json is stale. Run `npm run regenerate`.');
      process.exit(1);
    }
    console.log(`✓ component-registry.json up to date (${entries.length} components, ${patternCount} patterns).`);
    return;
  }

  fs.mkdirSync(path.dirname(OUT_REGISTRY), { recursive: true });
  fs.writeFileSync(OUT_REGISTRY, serialized);
  console.log(`Wrote ${entries.length} components + ${patternCount} patterns → ${path.relative(REPO_ROOT, OUT_REGISTRY)}`);
  for (const [name, p] of blocked) {
    console.warn(`⚠ ${name}: ${p.blockedReason}`);
  }
}

if (isEntry(import.meta.url)) main();
