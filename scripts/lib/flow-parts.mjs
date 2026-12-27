/**
 * Flows Parts, read from source: what each flow-local Part is, what it is built
 * from, which screens of the flow use it, and the states its stories declare.
 *
 * The computed data is written to `design-system/src/flows/flow-parts.json` by
 * `node scripts/generate-flow-parts.mjs`, and guarded by `check:flow-parts` in
 * `check:harness`.
 */

import fs from 'node:fs';
import path from 'node:path';

import { documents, text } from './corpus.mjs';
import { blankComments, closeOf, importsOf, jsxElementsOf } from './jsx-scan.mjs';
import { entriesOf, matchBrace, parseDefaults, parsePropTypes } from './prop-types.mjs';
import {
  buildFlows,
  builtFrom,
  declared,
  FLOWS_ROOT,
  NOT_SCREEN_SOURCE,
  RETIRED_JOURNEYS,
  purposeOf,
  resolveLocal,
  STEP_PATTERNS,
  storyExportsOf,
  titleOf,
} from './flows.mjs';

const posix = path.posix;
const COMPONENTS = '@/components';
const CONTAINER_EXPORTS = new Set([
  'Frame', 'FrameToggle', 'Page', 'Section', 'Card', 'Modal',
  'Panel', 'PanelActionGroup', 'PanelBackAction', 'PanelBody', 'PanelCloseAction',
  'PanelContainer', 'PanelDetail', 'PanelDisclaimer', 'PanelDownAction', 'PanelFooter',
  'PanelHeader', 'PanelMoreAction', 'PanelNewTabAction', 'PanelOverlay', 'PanelProvider',
  'PanelSubheader', 'PanelUpAction', 'PanelViewSwitcher', 'Popup',
]);

/**
 * Computes components and containers drawn as JSX in `src` that are imported
 * from `@/components`.
 */
export function partBuiltFrom(src) {
  const clean = blankComments(src);
  const tags = jsxElementsOf(clean).map((el) => el.name.split('.'));
  const components = new Set();
  const containers = new Set();

  for (const imp of importsOf(clean)) {
    if (imp.source !== COMPONENTS) continue;
    for (const { imported, local } of imp.named) {
      if (tags.some(([head]) => head === local)) {
        (CONTAINER_EXPORTS.has(imported) ? containers : components).add(imported);
      }
    }
    if (imp.namespace) {
      for (const [head, member] of tags) {
        if (head === imp.namespace && member) {
          (CONTAINER_EXPORTS.has(member) ? containers : components).add(member);
        }
      }
    }
  }

  return {
    components: [...components].sort(),
    containers: [...containers].sort(),
  };
}

/**
 * Checks if a screen source file's import graph reaches the target component file or imports a component.
 */
export function screenReachesPart(root, screenSource, targetFile, flowDir, compName = null) {
  if (!screenSource || (!targetFile && !compName)) return false;
  const area = posix.dirname(flowDir);
  const inReach = (rel) =>
    rel.startsWith(`${flowDir}/`) ||
    posix.dirname(rel) === area ||
    rel.startsWith(`${FLOWS_ROOT}/shared/`);

  const seen = new Set();
  const visit = (rel) => {
    if (targetFile && rel === targetFile) return true;
    if (seen.has(rel) || NOT_SCREEN_SOURCE.test(rel) || !inReach(rel)) return false;
    seen.add(rel);
    const full = path.join(root, rel);
    if (!fs.existsSync(full)) return false;
    const src = blankComments(text(rel, { root }));
    for (const imp of importsOf(src)) {
      if (compName && imp.source === COMPONENTS && imp.named.some((n) => n.imported === compName || n.local === compName)) {
        return true;
      }
      const local = resolveLocal(root, rel, imp.source);
      if (local && visit(local)) return true;
    }
    const REEXPORT = /\bexport\s+(?:\*|\{[^}]*\})\s+from\s+(['"])([^'"\n]+)\1/g;
    for (const m of src.matchAll(REEXPORT)) {
      const local = resolveLocal(root, rel, m[2]);
      if (local && visit(local)) return true;
    }
    return false;
  };

  return visit(screenSource);
}

/**
 * Resolves a Core component declared in @/components barrel to its source file.
 */
export function resolveComponentFile(repoRoot, compName) {
  const barrelFile = 'design-system/src/components/index.js';
  const barrelSrc = text(barrelFile, { root: repoRoot });
  if (!barrelSrc) return null;
  const regex = new RegExp(`export\\s+\\{[^}]*\\bdefault\\s+as\\s+${compName}\\b[^}]*\\}\\s+from\\s+['"]([^'"]+)['"]`);
  const match = barrelSrc.match(regex);
  if (!match) return null;
  const spec = match[1];
  const subPath = spec.replace(/^@\//, 'design-system/src/');
  for (const candidate of [
    `${subPath}/${compName}.jsx`,
    `${subPath}/${compName}.js`,
    `${subPath}.jsx`,
    `${subPath}.js`,
    `${subPath}/index.jsx`,
    `${subPath}/index.js`,
  ]) {
    if (fs.existsSync(path.join(repoRoot, candidate))) {
      return candidate;
    }
  }
  return null;
}

/**
 * Checks if a screen source file imports a Core component from @/components.
 */
export function screenImportsComponent(root, screenSource, compName, flowDir) {
  return screenReachesPart(root, screenSource, null, flowDir, compName);
}

/**
 * Finds screens that use a Part by checking whose import graph reaches the Part's component file.
 */
export function partWhereUsed(root, flow, partComponentFile, allFlows = [], compName = null) {
  if (!partComponentFile) return [];
  const used = [];

  const isCoreComponent = partComponentFile.startsWith('design-system/src/components/');
  const reaches = (screenSrc, fSource) => {
    if (isCoreComponent && compName) {
      return screenImportsComponent(root, screenSrc, compName, fSource);
    }
    return screenReachesPart(root, screenSrc, partComponentFile, fSource);
  };

  // Check screens defined in the flow's own screens
  if (flow?.screens?.length) {
    for (const screen of flow.screens) {
      if (reaches(screen.source, flow.source)) {
        if (!used.includes(screen.name)) used.push(screen.name);
      }
    }
  }

  // Also check related single-screen flows sharing the same directory or area
  const dir = flow?.source;
  if (dir) {
    const siblingFlows = allFlows.filter((f) => f.source === dir);
    for (const sib of siblingFlows) {
      if (RETIRED_JOURNEYS.has(sib.name) || RETIRED_JOURNEYS.has(String(sib.title).split('/').at(-1))) continue;
      if (sib.screens.length === 0 && sib.frame?.file) {
        if (reaches(sib.frame.file, sib.source)) {
          if (!used.includes(sib.name)) used.push(sib.name);
        }
      }
    }
  }

  return used.filter((name) => !RETIRED_JOURNEYS.has(name));
}

/**
 * Extracts declared state stories for a Part in story order.
 */
export function partStates(root, storyFile, storySrc) {
  if (!storySrc) return [];
  const clean = blankComments(storySrc);
  const exports = storyExportsOf(storySrc);

  // Read excluded stories from meta if declared
  const excludedMatch = clean.match(/excludeStories:\s*\[([^\]]*)\]/);
  const excludedFromMeta = excludedMatch
    ? [...excludedMatch[1].matchAll(/['"`]([^'"`]+)['"`]/g)].map((m) => m[1])
    : [];

  return exports.filter((name) => {
    if (excludedFromMeta.includes(name)) return false;
    if (name === 'PartPageStory') return false;
    if (name.startsWith('Test')) return false;

    // Check if the export defines or renders PartPage
    const regex = new RegExp(`export\\s+const\\s+${name}\\s*=\\s*\\{[\\s\\S]*?render:\\s*(?:\\(\\)\\s*=>\\s*)?<PartPage\\b`);
    if (regex.test(clean)) return false;

    // Check if story object name starts with 'Test:'
    const exportPattern = new RegExp(`\\bexport\\s+const\\s+${name}\\s*=`);
    const exportMatch = exportPattern.exec(clean);
    if (exportMatch) {
      const openBrace = clean.indexOf('{', exportMatch.index);
      if (openBrace !== -1) {
        const closeBrace = closeOf(clean, openBrace);
        if (closeBrace !== -1) {
          const body = clean.slice(openBrace, closeBrace);
          const nameMatch = body.match(/\bname\s*:\s*['"`]([^'"`]+)['"`]/);
          if (nameMatch && nameMatch[1].startsWith('Test:')) return false;
        }
      }
    }

    return true;
  });
}

export const PART_PATTERNS = /\bpatterns:\s*\[([^\]]*)\]|\b(?:PART_PATTERNS|SCREEN_PATTERNS|FLOW_PATTERNS)\s*=\s*\[([^\]]*)\]/;

/**
 * The first paragraph of the JSDoc directly above the component declaration or export default.
 */
export function partPurpose(src, compName = null) {
  if (!src) return null;
  let match = null;
  if (compName) {
    const compRegex = new RegExp(
      `/\\*\\*((?:(?!\\*\\/)[\\s\\S])*)\\*\\/\\s*(?:export\\s+(?:default\\s+)?)?(?:const|function|class)\\s+${compName}\\b`
    );
    match = src.match(compRegex)?.[1];
    if (!match) {
      const exportRegex = new RegExp(
        `/\\*\\*((?:(?!\\*\\/)[\\s\\S])*)\\*\\/\\s*export\\s+default\\s+${compName}\\b`
      );
      match = src.match(exportRegex)?.[1];
    }
  }
  if (!match) {
    match = src.match(
      /\/\*\*((?:(?!\*\/)[\s\S])*)\*\/\s*(?:export\s+default(?:\s*\{|\s+function|\s+class|\s+[A-Za-z_$])|const\s+[A-Za-z_$][\w$]*\s*=|function\s+[A-Za-z_$][\w$]*)/
    )?.[1];
  }
  if (!match) return null;
  const body = match.split('\n').map((line) => line.replace(/^\s*\*\s?/, '')).join('\n').trim();
  const first = body.split(/\n\s*\n/).find((p) => p.trim() && !/^Run:/.test(p.trim()));
  return first ? first.replace(/\s*\n\s*/g, ' ').trim() : null;
}

export const SCREENS_ROOT = 'design-system/src/screens';
const COMPONENTS_MANIFEST = 'design-system/agent-views/components.json';

/**
 * The entries of `<symbol>.propTypes`, following what flows write: an object in place,
 * another component's `propTypes`, a named object, and a spread of either. Null when
 * one of them is not in this file.
 */
function propTypeEntries(source, expression, seen = new Set()) {
  if (seen.has(expression)) return [];
  seen.add(expression);
  const escaped = expression.replace(/[.$]/g, '\\$&');
  const at = source.match(new RegExp(`(?:^|\\n)[ \\t]*(?:(?:export\\s+)?const\\s+)?${escaped}\\s*=\\s*`));
  if (!at) return null;
  const start = at.index + at[0].length;
  if (source[start] !== '{') {
    const alias = source.slice(start).match(/^[A-Za-z_$][\w$]*(?:\.propTypes)?/)?.[0];
    return alias ? propTypeEntries(source, alias, seen) : null;
  }
  const close = matchBrace(source, start);
  if (close === -1) return null;
  const out = [];
  for (const entry of entriesOf(source.slice(start + 1, close))) {
    const spread = entry.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '').trim().match(/^\.\.\.([\w$.]+)$/)?.[1];
    if (!spread) out.push(entry);
    else {
      const spreadEntries = propTypeEntries(source, spread, seen);
      if (!spreadEntries) return null;
      out.push(...spreadEntries);
    }
  }
  return out;
}

/**
 * A written default a reader can use: a literal such as `'open'`, `3`, `false` or `[]`. A name
 * from the code, such as `SESSIONS_DEFAULT_NOW` or `SUPERVISOR.name`, tells a designer nothing.
 */
export function readableDefault(written) {
  if (written == null) return null;
  const isName = /^[A-Za-z_$][\w$]*(\??\.[\w$]+)*$/.test(written) && !['true', 'false', 'null', 'undefined'].includes(written);
  return isName ? null : written;
}

/**
 * A flow-local Part's props, read from its source as a component's are: the name, the
 * type, whether it is required, the written default and the JSDoc above the propTypes
 * entry. Null when the propTypes cannot be read.
 */
export function partProps(source, compName) {
  const symbol = source.includes(`${compName}.propTypes`)
    ? compName
    : (source.match(/export\s+default\s+([A-Za-z_$][\w$]*)\s*;/)?.[1] ?? compName);
  if (!source.includes(`${symbol}.propTypes`)) return [];
  const entries = propTypeEntries(source, `${symbol}.propTypes`);
  if (!entries) return null;
  const parsed = parsePropTypes(`${source}\n__Part__.propTypes = {${entries.join(',')}\n};`, '__Part__');
  if (!parsed) return null;
  // An alias (`A.propTypes = B.propTypes`) takes B's defaults too.
  const aliasOf = source.match(new RegExp(`${symbol}\\.propTypes\\s*=\\s*([A-Za-z_$][\\w$]*)\\.propTypes`))?.[1];
  const defaults = { ...(aliasOf ? parseDefaults(source, aliasOf) : {}), ...parseDefaults(source, symbol) };
  return parsed.map((p) => ({
    name: p.name,
    type: p.type.replace(/ \(required\)$/, ''),
    ...(p.enumValues?.length ? { values: p.enumValues } : {}),
    required: / \(required\)$/.test(p.type),
    default: readableDefault(defaults[p.name]),
    description: p.description,
  }));
}

/** Every prop of a flow-local Part with no description, as `<Area>/<componentName> <prop>`. */
export function undescribedPartProps(data) {
  const keys = [];
  for (const [area, parts] of Object.entries(data)) {
    for (const [name, part] of Object.entries(parts)) {
      if (part.isCore) continue; // held by check:component-docs
      for (const p of part.props) if (!p.description) keys.push(`${area}/${name} ${p.name}`);
    }
  }
  return keys.sort();
}

/**
 * Discovers and builds flow-local Parts data for all flows.
 */
export function buildFlowParts(repoRoot) {
  const allFlows = buildFlows(repoRoot);
  const storyFiles = [
    ...documents(FLOWS_ROOT, { root: repoRoot, ext: ['.stories.jsx'] }),
    ...(fs.existsSync(path.join(repoRoot, SCREENS_ROOT))
      ? documents(SCREENS_ROOT, { root: repoRoot, ext: ['.stories.jsx'] })
      : []),
  ];

  const manifest = path.join(repoRoot, COMPONENTS_MANIFEST);
  const coreProps = new Map(
    (fs.existsSync(manifest) ? JSON.parse(fs.readFileSync(manifest, 'utf8')).components : []).map((c) => [c.name, c.props]),
  );
  const data = {};
  const screenTitles = new Set();
  for (const storyFile of storyFiles) {
    if (!/Screen\.stories\.jsx$/.test(storyFile)) continue;
    const screenTitle = titleOf(text(storyFile, { root: repoRoot }));
    if (screenTitle) screenTitles.add(screenTitle);
  }

  for (const storyFile of storyFiles) {
    const src = text(storyFile, { root: repoRoot });
    const title = titleOf(src);
    if (!title) continue;

    // A Part is a story file whose title is Flows/<Area>/Parts/<Part>, or a Screens
    // title that is not a screen page. Flat areas put the Part beside the screen
    // (`Screens/Home/Today card`); a tab nests it under the tab.
    if (/Screen\.stories\.jsx$/.test(storyFile) || title === 'Screens/Overview' || title.endsWith('/States')) continue;
    let flowArea, partTitle, partScreen;
    const flowsMatch = title.match(/^Flows\/(.+)\/Parts\/(.+)$/);
    const screensDeep = title.match(/^Screens\/([^/]+)\/(.+)\/([^/]+)$/);
    const screensFlat = title.match(/^Screens\/([^/]+)\/([^/]+)$/);
    if (flowsMatch) {
      flowArea = flowsMatch[1];
      const rawPartTitle = flowsMatch[2];
      const partTitleSegments = rawPartTitle.split('/');
      partTitle = partTitleSegments[partTitleSegments.length - 1];
      partScreen = partTitleSegments.length > 1 ? partTitleSegments[0] : null;
    } else if (screensDeep && !screenTitles.has(title)) {
      flowArea = screensDeep[1];
      partScreen = screensDeep[2];
      partTitle = screensDeep[3];
      if (partTitle === 'States' || partScreen === 'States') continue;
    } else if (screensFlat && !screenTitles.has(title)) {
      flowArea = screensFlat[1];
      partTitle = screensFlat[2];
      partScreen = null;
    } else {
      continue;
    }

    // Meta component
    const clean = blankComments(src);
    const compName = clean.match(/export\s+default\s*\{[\s\S]*?\bcomponent:\s*([A-Za-z_$][\w$]*)/)?.[1];
    if (!compName) continue;

    const imp = importsOf(clean).find((i) => i.default === compName || i.named.some((n) => n.local === compName));
    let compFile = imp ? resolveLocal(repoRoot, storyFile, imp.source) : null;
    if (!compFile && imp?.source === COMPONENTS) {
      compFile = resolveComponentFile(repoRoot, compName);
    }
    if (!compFile) continue;

    // Find the matching flow
    const flow =
      allFlows.find((f) => storyFile.startsWith(`${f.source}/`)) ||
      allFlows.find((f) => f.title === `Flows/${flowArea}` || f.name === flowArea || f.area === flowArea) ||
      allFlows.find((f) => flowArea.endsWith(`/${f.name}`) || flowArea === f.name) ||
      (partScreen && allFlows.find((f) => f.name === partScreen));

    const flowKey = flowArea.includes('/') ? flowArea.split('/').pop() : flowArea;

    // Built from: reuse flows.mjs builtFrom for components & containers
    const isCore = compFile.startsWith('design-system/src/components/');
    const flowSourceDir =
      flow && compFile.startsWith(`${flow.source}/`) ? flow.source : posix.dirname(compFile);
    const coreName =
      (imp?.source === COMPONENTS && imp.named.find((n) => n.local === compName)?.imported) || compName;
    const { components, containers } = isCore
      ? { components: [coreName], containers: [] }
      : builtFrom(repoRoot, compFile, flowSourceDir);

    // Compute patterns from what the Part itself declares
    const compSrc = text(compFile, { root: repoRoot });
    const declaredPatterns = declared(compSrc, PART_PATTERNS) || [];

    // Description from JSDoc above component or in story
    const compPurpose = isCore
      ? (partPurpose(src) || partPurpose(compSrc, compName))
      : (partPurpose(compSrc, compName) || partPurpose(src));

    // Where used from screens whose import graph reaches the component file
    const whereUsed = partWhereUsed(repoRoot, flow, compFile, allFlows, compName);
    if (partScreen && partScreen !== 'Shared parts' && !whereUsed.includes(partScreen)) {
      whereUsed.push(partScreen);
    }

    // States from story exports
    const states = partStates(repoRoot, storyFile, src);

    // A core component's rows are the ones its own docs page shows.
    const props = isCore
      ? (coreProps.get(coreName) ?? [])
          .map(({ name, type, values, required, default: value, description }) => ({ name, type, ...(values?.length ? { values } : {}), required, default: readableDefault(value), description }))
      : partProps(compSrc, compName);
    if (!props) throw new Error(`${compFile}: cannot read ${compName}.propTypes`);

    if (!data[flowKey]) {
      data[flowKey] = {};
    }

    data[flowKey][compName] = {
      name: partTitle,
      componentName: compName,
      flow: flowKey,
      description: compPurpose,
      source: compFile,
      storyFile,
      ...(isCore ? { isCore: true } : {}),
      builtFrom: {
        components: [...components].sort(),
        containers: [...containers].sort(),
        patterns: [...declaredPatterns].sort(),
      },
      whereUsed,
      states,
      props,
    };
  }

  // Sort keys alphabetically
  const sorted = {};
  for (const flowKey of Object.keys(data).sort()) {
    sorted[flowKey] = {};
    for (const partKey of Object.keys(data[flowKey]).sort()) {
      sorted[flowKey][partKey] = data[flowKey][partKey];
    }
  }

  return sorted;
}
