/**
 * Flows Parts, read from source: what each flow-local Part is, what it is built
 * from, which screens of the flow use it, the states its stories declare, and
 * its propTypes.
 *
 * The computed data is written to `design-system/src/flows/flow-parts.json` by
 * `node scripts/generate-flow-parts.mjs`, and guarded by `check:flow-parts` in
 * `check:harness`.
 */

import fs from 'node:fs';
import path from 'node:path';

import { documents, text } from './corpus.mjs';
import { blankComments, importsOf, jsxElementsOf } from './jsx-scan.mjs';

const TEMPLATES = '@/templates';
const COMPONENTS = '@/components';
const posix = path.posix;

/**
 * Computes components and templates drawn as JSX in `src` that are imported
 * from `@/components` or `@/templates`.
 */
export function partBuiltFrom(src) {
  const clean = blankComments(src);
  const tags = jsxElementsOf(clean).map((el) => el.name.split('.'));
  const components = new Set();
  const templates = new Set();

  for (const imp of importsOf(clean)) {
    const into = imp.source === TEMPLATES ? templates : imp.source === COMPONENTS ? components : null;
    if (into) {
      for (const { imported, local } of imp.named) {
        if (tags.some(([head]) => head === local)) {
          into.add(imported);
        }
      }
      if (imp.namespace) {
        for (const [head, member] of tags) {
          if (head === imp.namespace && member) {
            into.add(member);
          }
        }
      }
    }
  }

  return {
    components: [...components].sort(),
    templates: [...templates].sort(),
  };
}

/**
 * Parses propTypes from component source text, extracting name, type, required flag,
 * and JSDoc description.
 */
export function parsePropTypes(src) {
  const match = src.match(/([A-Za-z0-9_]+)\.propTypes\s*=\s*\{([\s\S]*?)\n\s*\};/);
  if (!match) return [];
  const body = match[2];

  const props = [];
  // Match JSDoc comment followed by prop definition
  const propRegex = /(?:\/\*\*([\s\S]*?)\*\/\s*)?([A-Za-z0-9_]+)\s*:\s*PropTypes\.([A-Za-z0-9_]+(?:\([^)]*\))?)(\.isRequired)?/g;
  let m;
  // Extract the function signature parameter block
  const sigMatch = src.match(/(?:const|function)\s+[A-Za-z0-9_]+\s*=?\s*(?:\(\s*\{|\(\{)([\s\S]*?)\}\s*\)/);
  const paramBlock = sigMatch ? sigMatch[1] : '';

  while ((m = propRegex.exec(body)) !== null) {
    const rawComment = m[1] ?? '';
    const name = m[2];
    const type = m[3].trim();
    const required = Boolean(m[4]);

    const description = rawComment
      .split('\n')
      .map((line) => line.replace(/^\s*\*\s?/, '').trim())
      .filter(Boolean)
      .join(' ')
      .trim();

    // Look for default parameter in function signature: scalar literal defaults
    const defaultRegex = new RegExp(`\\b${name}\\s*=\\s*(['"][^'"]*['"]|true|false|\\d+|null)`);
    const defaultMatch = paramBlock.match(defaultRegex);
    const defaultValue = defaultMatch ? defaultMatch[1].replace(/^['"]|['"]$/g, '') : null;

    props.push({
      name,
      type,
      required,
      defaultValue: defaultValue && defaultValue !== 'undefined' ? defaultValue.replace(/^['"]|['"]$/g, '') : null,
      description,
    });
  }

  return props;
}

/**
 * Discovers which screens in `flowDir` render the given part component.
 */
export function partWhereUsed(root, flowDir, partComponentName, screenStories = []) {
  const screens = [];
  // Screen definitions in this flow (exclude tests, stories, parts, flow frames, fixtures)
  const files = fs.readdirSync(path.join(root, flowDir))
    .filter((f) => f.endsWith('.jsx')
      && !f.includes('.stories.')
      && !f.includes('.test.')
      && !f.includes('Shell')
      && !f.includes('Card')
      && !f.includes('Overview')
      && !f.endsWith('Flow.jsx')
    );

  for (const file of files) {
    const rel = posix.join(flowDir, file);
    const src = fs.readFileSync(path.join(root, rel), 'utf8');
    const clean = blankComments(src);
    const tags = jsxElementsOf(clean).map((el) => el.name);
    const imports = importsOf(clean);

    const importsPart = imports.some((imp) =>
      imp.default === partComponentName || imp.named.some((n) => n.local === partComponentName)
    );

    if (importsPart && tags.includes(partComponentName)) {
      // Map file to screen title
      let screenName = file.replace(/(?:Page|Step)\.jsx$/, '');
      if (screenName === 'Login') screenName = 'Log in';
      else if (screenName === 'BeforeYouStart') screenName = 'Before you start';
      else if (screenName === 'Demo') screenName = 'Try a demo';
      else {
        // Sentence case
        screenName = screenName.replace(/([A-Z])/g, ' $1').trim().toLowerCase();
        screenName = screenName.charAt(0).toUpperCase() + screenName.slice(1);
      }
      screens.push(screenName);
    }
  }

  return [...new Set(screens)].sort();
}

/**
 * Extracts states declared in a Part's story file.
 */
export function partStates(root, storyFile) {
  if (!storyFile || !fs.existsSync(path.join(root, storyFile))) return [];
  const src = fs.readFileSync(path.join(root, storyFile), 'utf8');
  // Match exported const stories
  const exports = [...src.matchAll(/^export\s+const\s+([A-Za-z0-9_]+)/gm)].map((m) => m[1]);
  // Exclude non-state exports like ANATOMY, RULES, PartPageStory, etc.
  return exports.filter((name) =>
    !['ANATOMY', 'RULES', 'PartPageStory', 'LoginShellPart', 'ThePart', 'Docs'].includes(name)
  );
}

/**
 * Discovers all flow-local Parts and computes their Built from, Where used, states, and props.
 */
export function buildFlowParts(repoRoot) {
  const result = {};

  // For Login flow:
  const loginDir = 'design-system/src/flows/login';
  const loginAbs = path.join(repoRoot, loginDir);

  if (fs.existsSync(loginAbs)) {
    // Flow patterns from LoginFlow.jsx and screen files
    const flowPatterns = new Set();
    const loginFlowFile = path.join(loginAbs, 'LoginFlow.jsx');
    if (fs.existsSync(loginFlowFile)) {
      const match = fs.readFileSync(loginFlowFile, 'utf8').match(/FLOW_PATTERNS\s*=\s*\[([^\]]*)\]/);
      if (match) {
        for (const p of match[1].matchAll(/['"]([^'"]+)['"]/g)) flowPatterns.add(p[1]);
      }
    }
    const loginPageFile = path.join(loginAbs, 'LoginPage.jsx');
    if (fs.existsSync(loginPageFile)) {
      const match = fs.readFileSync(loginPageFile, 'utf8').match(/FLOW_PATTERNS\s*=\s*\[([^\]]*)\]/);
      if (match) {
        for (const p of match[1].matchAll(/['"]([^'"]+)['"]/g)) flowPatterns.add(p[1]);
      }
    }

    const patterns = [...flowPatterns].sort();

    const parts = {};

    // 1. LoginCard
    const cardFile = path.join(loginAbs, 'LoginCard.jsx');
    if (fs.existsSync(cardFile)) {
      const cardSrc = fs.readFileSync(cardFile, 'utf8');
      const built = partBuiltFrom(cardSrc);
      const storyRel = posix.join(loginDir, 'LoginCard.stories.jsx');
      parts.LoginCard = {
        name: 'Log in card',
        componentName: 'LoginCard',
        flow: 'Login',
        source: posix.join(loginDir, 'LoginCard.jsx'),
        storyFile: storyRel,
        builtFrom: {
          components: built.components,
          templates: built.templates,
          patterns,
        },
        whereUsed: partWhereUsed(repoRoot, loginDir, 'LoginCard'),
        states: partStates(repoRoot, storyRel),
        props: parsePropTypes(cardSrc),
      };
    }

    // 2. LoginShell
    const shellFile = path.join(loginAbs, 'LoginShell.jsx');
    if (fs.existsSync(shellFile)) {
      const shellSrc = fs.readFileSync(shellFile, 'utf8');
      const built = partBuiltFrom(shellSrc);
      const storyRel = posix.join(loginDir, 'LoginShell.stories.jsx');
      parts.LoginShell = {
        name: 'Login shell',
        componentName: 'LoginShell',
        flow: 'Login',
        source: posix.join(loginDir, 'LoginShell.jsx'),
        storyFile: storyRel,
        builtFrom: {
          components: built.components,
          templates: built.templates,
          patterns,
        },
        whereUsed: partWhereUsed(repoRoot, loginDir, 'LoginShell'),
        states: partStates(repoRoot, storyRel),
        props: parsePropTypes(shellSrc),
      };
    }

    result.Login = parts;
  }

  return result;
}
