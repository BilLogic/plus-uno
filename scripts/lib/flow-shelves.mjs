/**
 * Reader for the Flows, Screens, and Parts shelves:
 * - Screens under `design-system/src/screens/<area>/<screen>/`
 * - Parts under `design-system/src/screens/<area>/<screen>/<part>.stories.jsx`
 * - Flows under `design-system/src/flows/<phase>/`
 *
 * Provides `readShelves` and helpers for flow views generation and drift checking.
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

import { REPO_ROOT, documents, text } from './corpus.mjs';
import { blankComments, closeOf } from './jsx-scan.mjs';
import { storybookId } from './storybook-id.mjs';

const posix = path.posix;

export const titleOf = (src) =>
  // A title may hold the other quote (a double-quoted title with an apostrophe). The default export's own title
  // comes first: a `title:` in an args object or a fixture above it is a prop, not the story's.
  src.match(/export\s+default\s*\{[\s\S]*?\btitle:\s*(['"])((?:(?!\1)[^\n])+)\1/)?.[2] ??
  src.match(/\btitle:\s*(['"])((?:(?!\1)[^\n])+)\1/)?.[2] ??
  src.match(/<Meta\b[^>]*?\btitle=(['"])((?:(?!\1)[^\n])+)\1/)?.[2] ??
  null;

export const storyExportsOf = (src) =>
  [...src.matchAll(/^\s*export\s+const\s+([A-Za-z0-9_]+)/gm)].map((m) => m[1]);

/**
 * Checks whether a story export is a test-only / hidden story.
 * Mirrors ScreenPage.jsx:
 * - default export or starts with '__'
 * - export name starts with 'Test'
 * - story object name property starts with 'Test:'
 * - tags contain '!dev' or 'test' (reads tag values including shared constants
 *   such as `const TEST = ['!dev']`, wrapper calls such as `calendarStory({... tags: TEST})`,
 *   or spread tags like `tags: [...TEST, 'measures-layout']`).
 */
export function isTestStoryExport(exportName, src) {
  if (exportName === 'default' || exportName.startsWith('__')) return true;
  if (exportName.startsWith('Test')) return true;

  const clean = blankComments(src);

  // Read constants that might hold tag arrays, e.g. const TEST = ['!dev'];
  const tagConstants = new Map();
  for (const m of clean.matchAll(/(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*\[([^\]]*)\]/g)) {
    const constName = m[1];
    const rawItems = m[2];
    const tags = [...rawItems.matchAll(/['"`]([^'"`]+)['"`]/g)].map((x) => x[1]);
    tagConstants.set(constName, tags);
  }

  // Find the export declaration: export const <exportName> =
  const exportPattern = new RegExp(`\\bexport\\s+const\\s+${exportName}\\s*=`, 'g');
  const exportMatch = exportPattern.exec(clean);
  if (!exportMatch) return false;

  const afterEqualIndex = exportMatch.index + exportMatch[0].length;
  // Find the first opening brace after '='
  const openBrace = clean.indexOf('{', afterEqualIndex);
  if (openBrace === -1) return false;

  // Use closeOf from jsx-scan to get the full story object bounds
  const closeBrace = closeOf(clean, openBrace);
  if (closeBrace === -1) return false;

  const storyBody = clean.slice(openBrace, closeBrace);

  // Check story name property: name: 'Test: ...'
  const nameMatch = storyBody.match(/\bname\s*:\s*['"`]([^'"`]+)['"`]/);
  if (nameMatch && nameMatch[1].startsWith('Test:')) {
    return true;
  }

  // Check tags in the story object
  const tagsRegex = /\btags\s*:\s*(\[[^\]]*\]|[A-Za-z_$][\w$]*)/g;
  for (const tm of storyBody.matchAll(tagsRegex)) {
    const val = tm[1].trim();
    if (val.startsWith('[')) {
      const directTags = [...val.matchAll(/['"`]([^'"`]+)['"`]/g)].map((x) => x[1]);
      if (directTags.includes('!dev') || directTags.includes('test')) {
        return true;
      }
      for (const sm of val.matchAll(/\.\.\.([A-Za-z_$][\w$]*)/g)) {
        const spreadConst = sm[1];
        const tags = tagConstants.get(spreadConst) || [];
        if (tags.includes('!dev') || tags.includes('test')) {
          return true;
        }
      }
    } else {
      const tags = tagConstants.get(val) || [];
      if (tags.includes('!dev') || tags.includes('test')) {
        return true;
      }
    }
  }

  return false;
}

/**
 * Safely extracts flow records from a JS file using vm.runInNewContext.
 * Throws with file context if parsing fails when file is provided.
 */
export function flowRecordsOf(src, file = null) {
  const cjs = src.replace(/export\s+const\s+([A-Za-z_$][\w$]*)\s*=/g, 'exports.$1 =');
  const ctx = { exports: {} };
  try {
    vm.runInNewContext(cjs, ctx);
  } catch (err) {
    if (file) {
      throw new Error(`Failed to load flow records from ${file}: ${err.message}`);
    }
    return [];
  }
  const records = [];
  for (const val of Object.values(ctx.exports)) {
    if (val && typeof val === 'object' && Array.isArray(val.steps) && val.name) {
      records.push(val);
    }
  }
  return records;
}

/**
 * Reads the three shelves from repoRoot:
 * - screens: map of `${area}/${name}` -> screen details
 * - parts: list of { name, area, screenName, file, shared, title }
 * - flows: list of { name, phase, phaseFolder, file, title, sourceFile, steps: [...], walk }
 * - loadFailures: list of { file, message } for files that could not be parsed
 */
export function readShelves(repoRoot = REPO_ROOT) {
  const screensDir = 'design-system/src/screens';
  const flowsDir = 'design-system/src/flows';

  const screens = new Map();
  const parts = [];
  const flows = [];
  const loadFailures = [];

  // Check JSON files needed by the check
  const partsJsonRel = 'design-system/src/flows/flow-parts.json';
  const partsJsonPath = path.join(repoRoot, partsJsonRel);
  let flowPartsData = null;
  if (fs.existsSync(partsJsonPath)) {
    try {
      flowPartsData = JSON.parse(fs.readFileSync(partsJsonPath, 'utf8'));
    } catch (err) {
      loadFailures.push({ file: partsJsonRel, message: `Failed to parse ${partsJsonRel}: ${err.message}` });
    }
  }

  // 1. Screens shelf. A screen is a *Screen.stories.jsx. Its id is the title
  // without the Screens/ prefix (Home/Overview, Toolkit/Sessions/Detail). A states
  // file shares that title, or still uses the older `<title>/States` form.
  if (fs.existsSync(path.join(repoRoot, screensDir))) {
    const storyFiles = documents(screensDir, { root: repoRoot, ext: ['.stories.jsx'] });
    const titled = [];
    for (const file of storyFiles) {
      const src = text(file, { root: repoRoot });
      const title = titleOf(src);
      if (!title?.startsWith('Screens/')) continue;
      titled.push({ file, src, title });
    }

    /**
     * Reads the states prefix and the part names a screen file declares.
     *
     * @param {string} file
     * @param {string} src
     * @param {string} area
     * @param {string} name
     * @returns {{ statesPrefix: string, explicitStateKeys: string[] | null, ownedPartNames: Set<string>, dir: string }}
     */
    const screenMeta = (file, src, area, name) => {
      const dir = posix.dirname(file);
      let statesPrefix = null;
      const prefixLiteral = src.match(/statesStoryPrefix=['"]([^'"]+)['"]/);
      if (prefixLiteral) {
        statesPrefix = prefixLiteral[1];
      } else {
        const prefixVar = src.match(/statesStoryPrefix=\{([A-Za-z_$][\w$]*)\}/);
        if (prefixVar) {
          const varName = prefixVar[1];
          const siblingFiles = fs.readdirSync(path.join(repoRoot, dir)).filter((f) => f.endsWith('.js') || f.endsWith('.jsx'));
          for (const sib of siblingFiles) {
            const sibSrc = text(posix.join(dir, sib), { root: repoRoot });
            const m = sibSrc.match(new RegExp(`export\\s+const\\s+${varName}\\s*=\\s*['"]([^'"]+)['"]`));
            if (m) {
              statesPrefix = m[1];
              break;
            }
          }
        }
      }
      if (!statesPrefix) statesPrefix = storybookId(`Screens/${area}/${name}/States`);

      let explicitStateKeys = null;
      const keysMatch = src.match(/stateKeys=\{?\[([^\]]*)\]\}?/);
      if (keysMatch) {
        explicitStateKeys = keysMatch[1].split(',').map((s) => s.trim().replace(/^['"]|['"]$/g, '')).filter(Boolean);
      }

      const ownedPartNames = new Set();
      const camelName = name.replace(/[-_\s/]+(.)?/g, (_, c) => (c ? c.toUpperCase() : ''));
      const descFileName = `${camelName.charAt(0).toLowerCase() + camelName.slice(1)}Screen.js`;
      const descFile = posix.join(dir, descFileName);
      const legacyDescFile = posix.join(dir, `${name.charAt(0).toLowerCase() + name.slice(1)}Screen.js`);
      let foundDesc = fs.existsSync(path.join(repoRoot, descFile))
        ? descFile
        : (fs.existsSync(path.join(repoRoot, legacyDescFile)) ? legacyDescFile : null);
      if (!foundDesc) {
        const hit = fs.readdirSync(path.join(repoRoot, dir)).find((f) => /Screen\.js$/.test(f));
        if (hit) foundDesc = posix.join(dir, hit);
      }
      if (foundDesc) {
        const descSrc = text(foundDesc, { root: repoRoot });
        for (const m of descSrc.matchAll(/name:\s*['"]([^'"]+)['"]/g)) ownedPartNames.add(m[1]);
        for (const m of descSrc.matchAll(/name:\s*FLOW_PARTS_DATA\.([A-Za-z0-9_]+)\.([A-Za-z0-9_]+)\.name/g)) {
          const partName = flowPartsData?.[m[1]]?.[m[2]]?.name;
          if (partName) ownedPartNames.add(partName);
        }
      }
      return { statesPrefix, explicitStateKeys, ownedPartNames, dir };
    };

    for (const { file, src, title } of titled) {
      if (!/Screen\.stories\.jsx$/.test(file)) continue;
      const rest = title.slice('Screens/'.length);
      const slash = rest.indexOf('/');
      const area = slash === -1 ? rest : rest.slice(0, slash);
      const name = slash === -1 ? rest : rest.slice(slash + 1);
      const screenKey = `${area}/${name}`;
      const meta = screenMeta(file, src, area, name);
      screens.set(screenKey, {
        name,
        area,
        key: screenKey,
        dir: meta.dir,
        file,
        title,
        statesPrefix: meta.statesPrefix,
        explicitStateKeys: meta.explicitStateKeys,
        ownedPartNames: meta.ownedPartNames,
        statesFile: null,
        statesTitle: null,
        allExports: [],
        activeStates: [],
        offeredStates: [],
      });
    }

    const attachStates = (screen, file, src, title) => {
      screen.statesFile = file;
      screen.statesTitle = title;
      const exportsList = storyExportsOf(src);
      screen.allExports = exportsList;
      screen.activeStates = exportsList.filter((exp) => !isTestStoryExport(exp, src));
      screen.offeredStates = screen.explicitStateKeys && screen.explicitStateKeys.length > 0
        ? screen.explicitStateKeys
        : screen.activeStates;
    };

    for (const { file, src, title } of titled) {
      if (/Screen\.stories\.jsx$/.test(file)) continue;
      const owner = [...screens.values()].find((s) => title === s.title || title === `${s.title}/States`);
      if (owner) attachStates(owner, file, src, title);
    }

    for (const { file, src, title } of titled) {
      if (/Screen\.stories\.jsx$/.test(file) || title === 'Screens/Overview' || title.endsWith('/States')) continue;
      if ([...screens.values()].some((s) => title === s.title || title === `${s.title}/States`)) continue;
      const segs = title.split('/');
      if (segs.length < 3) continue;
      const area = segs[1];
      const name = segs[segs.length - 1];
      // A Part is shared by its folder, or by the `shared` flag its page declares (Home and Login keep pages only, no folder).
      const shared = segs.includes('Shared parts') || /<PartPage\b[^>]*\bshared\b/s.test(src);
      const parent = segs.slice(0, -1).join('/');
      const candidates = [...screens.values()].filter((s) => {
        const screenParent = s.title.split('/').slice(0, -1).join('/');
        return s.area === area && (s.title === parent || screenParent === parent);
      });
      const owner = shared
        ? null
        : (candidates.length === 1 ? candidates[0] : candidates.find((s) => s.ownedPartNames.has(name)) ?? null);
      const screenName = shared ? 'Shared parts' : (owner ? owner.name : (segs.length >= 4 ? segs[2] : name));
      parts.push({ name, area, screenName, shared, file, title });
    }

    for (const part of parts) {
      const screen = screens.get(`${part.area}/${part.screenName}`);
      if (screen) screen.ownedPartNames.add(part.name);
    }
  }

  // 2. Flows shelf (phase shelves)
  // Distinguish phases from areas by story title prefix (`Flows/<Phase>/` vs `Screens/<Area>/`),
  // and absence of legacy area structures.
  const screenAreas = new Set([...screens.values()].map((s) => s.area.toLowerCase()));
  const phaseFolders = [];

  if (fs.existsSync(path.join(repoRoot, flowsDir))) {
    const entries = fs.readdirSync(path.join(repoRoot, flowsDir), { withFileTypes: true });

    for (const entry of entries) {
      if (!entry.isDirectory() || entry.name === 'shared') continue;
      if (screenAreas.has(entry.name.toLowerCase())) continue;

      const subDir = posix.join(flowsDir, entry.name);
      const subDirAbs = path.join(repoRoot, subDir);

      const dirFiles = fs.readdirSync(subDirAbs);
      const flowRecordFiles = dirFiles.filter((f) => /(?:^|[a-z])flows?\.js$/i.test(f));
      const storyCandidates = dirFiles.filter((f) => f.endsWith('.stories.jsx'));

      let isPhase = false;
      let phaseName = entry.name.charAt(0).toUpperCase() + entry.name.slice(1);

      for (const sc of storyCandidates) {
        const candSrc = text(posix.join(subDir, sc), { root: repoRoot });
        const t = titleOf(candSrc);
        const m = t ? t.match(/^Flows\/([^/]+)\/([^/]+)$/) : null;
        if (m && !screenAreas.has(m[1].toLowerCase())) {
          if (candSrc.includes('FlowPage')) {
            isPhase = true;
            phaseName = m[1];
            break;
          }
        }
      }

      if (!isPhase && flowRecordFiles.length > 0) {
        isPhase = true;
      }

      if (!isPhase && /^(?:pre-session|in-session|post-session|onboarding|application|program-administration)$/i.test(entry.name)) {
        isPhase = true;
      }

      if (!isPhase) continue;
      phaseFolders.push(entry.name);

      const jsFilesToRead = flowRecordFiles.length > 0
        ? flowRecordFiles
        : dirFiles.filter((f) => f.endsWith('.js') && !f.endsWith('.test.js') && !f.endsWith('.play.js'));

      for (const jsFile of jsFilesToRead) {
        const rel = posix.join(subDir, jsFile);
        let records = [];
        try {
          const src = text(rel, { root: repoRoot });
          records = flowRecordsOf(src, rel);
        } catch (err) {
          loadFailures.push({ file: rel, message: err.message });
        }

        for (const rec of records) {
          const flowName = rec.name;
          const scenario = typeof rec.scenario === 'string' && rec.scenario.trim() ? rec.scenario.trim() : null;
          // The title the record asks for: phase, then blueprint scenario, then the Flow. A record with no scenario has none to name.
          const expectedTitle = scenario ? `Flows/${phaseName}/${scenario}/${flowName}` : `Flows/${phaseName}/${flowName}`;

          // Match a Flow to its story file by exact title; failing that, by the phase and the Flow's name, so a page
          // titled in the wrong place is read and named rather than missed.
          let storyFile = null;
          let actualTitle = null;
          for (const cand of storyCandidates) {
            const candPath = posix.join(subDir, cand);
            const candSrc = text(candPath, { root: repoRoot });
            const candTitle = titleOf(candSrc);
            if (candTitle === expectedTitle) {
              storyFile = candPath;
              actualTitle = candTitle;
              break;
            }
            if (!actualTitle && candTitle?.startsWith(`Flows/${phaseName}/`) && candTitle.endsWith(`/${flowName}`) && candSrc.includes('FlowPage')) {
              storyFile = candPath;
              actualTitle = candTitle;
            }
          }

          flows.push({
            name: flowName,
            phase: phaseName,
            phaseFolder: entry.name,
            file: storyFile || rel,
            title: expectedTitle,
            actualTitle,
            scenario,
            path: rec.path ?? null,
            recordFile: rel,
            sourceFile: storyFile || rel,
            story: rec.story || '',
            role: rec.role || '',
            kind: rec.kind || 'Happy path',
            steps: rec.steps || [],
            figmaNode: typeof rec.figmaNode === 'string' ? rec.figmaNode : null,
            doneWhen: rec.doneWhen || '',
            walk: rec.walk ?? null,
          });
        }
      }
    }
  }

  // If phase folders exist but zero phase Flows were found, report finding
  if (phaseFolders.length > 0 && flows.length === 0) {
    loadFailures.push({
      file: flowsDir,
      message: `Zero phase Flows found while phase folder${phaseFolders.length === 1 ? '' : 's'} exist under ${flowsDir} (${phaseFolders.join(', ')}).`,
    });
  }

  return { screens, parts, flows, loadFailures };
}
