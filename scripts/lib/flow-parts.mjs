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
import { prettyType } from './component-render.mjs';
import { resolveNamedOneOf } from '../doc-identifiers.mjs';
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

/** Defaults from signature or defaultProps. */
function parsePartDefaults(source, name) {
  const sig = source.match(new RegExp(`(?:export\\s+)?(?:const|function)\\s+${name}\\s*(?:=\\s*)?(?:\\(|\\(\\s*\\{)([\\s\\S]*?)(?:\\}|\\))\\s*(?:=>|\\{)`, 'm'));
  const out = {};
  if (sig) {
    for (const m of sig[1].matchAll(/([A-Za-z_$][\w$]*)\s*=\s*([^,\n]+)/g)) {
      out[m[1]] = m[2].replace(/\/\/.*$/, '').trim();
    }
  }
  const defMatch = source.match(new RegExp(`${name}\\.defaultProps\\s*=\\s*\\{([\\s\\S]*?)\\};?`, 'm'));
  if (defMatch) {
    for (const m of defMatch[1].matchAll(/([A-Za-z_$][\w$]*)\s*:\s*([^,\n]+)/g)) {
      if (!out[m[1]]) out[m[1]] = m[2].replace(/\/\/.*$/, '').trim();
    }
  }
  return out;
}

/** Parses propTypes block of a flow-local part. */
function parsePartProps(source, compName) {
  const at = source.indexOf(`${compName}.propTypes`);
  if (at === -1) return [];
  const open = source.indexOf('{', at);
  if (open === -1) return [];
  let depth = 0;
  let close = -1;
  for (let i = open; i < source.length; i += 1) {
    if (source[i] === '{') depth += 1;
    else if (source[i] === '}') {
      depth -= 1;
      if (depth === 0) {
        close = i;
        break;
      }
    }
  }
  if (close === -1) return [];
  const body = source.slice(open + 1, close);

  const entries = [];
  let d = 0;
  let buf = '';
  let inBlockComment = false;
  for (let i = 0; i < body.length; i += 1) {
    const ch = body[i];
    if (inBlockComment) {
      buf += ch;
      if (ch === '*' && body[i + 1] === '/') {
        buf += '/';
        i += 1;
        inBlockComment = false;
      }
      continue;
    }
    if (ch === '/' && body[i + 1] === '*') {
      inBlockComment = true;
      buf += ch;
      continue;
    }
    if ('([{'.includes(ch)) d += 1;
    else if (')]}'.includes(ch)) d -= 1;
    if (ch === ',' && d === 0) {
      entries.push(buf);
      buf = '';
      continue;
    }
    buf += ch;
  }
  if (buf.trim()) entries.push(buf);

  const defaults = parsePartDefaults(source, compName);
  const props = [];

  for (const raw of entries) {
    const jsdoc = raw.match(/\/\*\*([\s\S]*?)\*\//);
    const description = jsdoc
      ? jsdoc[1].replace(/\n[ \t]*\* @[^\n]*/g, '').replace(/\s*\*\s?/g, ' ').replace(/\s+/g, ' ').trim()
      : '';
    const cleaned = raw.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '').trim();
    if (!cleaned) continue;
    const m = cleaned.match(/^(?:([A-Za-z_$][\w$]*)|'([^']+)'|"([^"]+)")\s*:\s*([\s\S]+)$/);
    if (!m) continue;
    const propName = m[1] ?? m[2] ?? m[3];
    const rawType = resolveNamedOneOf(m[4].replace(/\s+/g, ' ').trim(), source);
    const type = prettyType(rawType);
    const required = /\.isRequired\s*$/.test(rawType);
    const def = defaults[propName] ?? null;
    const oneOf = rawType.match(/^PropTypes\.oneOf\(\[([\s\S]*?)\]\)/);
    const values = oneOf
      ? [...oneOf[1].matchAll(/'([^']+)'|(?<![\w.'])(-?\d+(?:\.\d+)?)(?![\w.'])/g)].map((v) => v[1] ?? v[2])
      : null;

    props.push({
      name: propName,
      type,
      required,
      default: def,
      values,
      description,
    });
  }

  return props;
}

/**
 * Discovers and builds flow-local Parts data for all flows.
 */
export function buildFlowParts(repoRoot) {
  const allFlows = buildFlows(repoRoot);
  const componentsJsonPath = path.join(repoRoot, 'design-system/agent-views/components.json');
  const coreComponents = fs.existsSync(componentsJsonPath)
    ? JSON.parse(fs.readFileSync(componentsJsonPath, 'utf8')).components
    : [];
  const storyFiles = [
    ...documents(FLOWS_ROOT, { root: repoRoot, ext: ['.stories.jsx'] }),
    ...(fs.existsSync(path.join(repoRoot, SCREENS_ROOT))
      ? documents(SCREENS_ROOT, { root: repoRoot, ext: ['.stories.jsx'] })
      : []),
  ];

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

    // Compute props for the part
    let props = [];
    if (isCore) {
      const core = coreComponents.find((c) => c.name === coreName);
      props = core?.props ?? [];
    } else {
      props = parsePartProps(compSrc, compName);
    }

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
