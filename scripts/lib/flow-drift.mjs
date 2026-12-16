import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

import { REPO_ROOT, documents, text } from './corpus.mjs';
import { storyExportsOf, titleOf } from './flows.mjs';
import { storybookId } from './storybook-id.mjs';

const posix = path.posix;

export const REMEDY =
  '  -> Fix the drift between Flows, Screens, and Parts:\n' +
  '     - Flow steps must name Screen states exported by the Screen\'s state stories.\n' +
  '     - Screen state stories must be under the screen\'s states prefix and offered in the state picker.\n' +
  '     - Every Part on the new shelves must belong to an owning Screen.\n' +
  '     - Flow steps must only name Parts owned by the Screen.';

/**
 * Checks whether a story export is a test-only story.
 * Mirrors ScreenPage.jsx: marked with '!dev', 'test', or named 'Test: ...'.
 */
export function isTestStoryExport(name, storyText) {
  if (name.startsWith('Test')) return true;
  // Look for the export declaration block
  const regex = new RegExp(`export\\s+const\\s+${name}\\s*=\\s*(\\{[\\s\\S]*?\\n\\s*\\};)`, 'm');
  const match = storyText.match(regex);
  if (match) {
    const block = match[1];
    if (/\btags:\s*\[?[^\]]*\b(!dev|test)\b/.test(block) || /\btags:\s*TEST\b/.test(block)) {
      return true;
    }
    if (/\bname:\s*['"]Test:/.test(block)) {
      return true;
    }
  }
  return false;
}

/**
 * Safely extracts flow records from a JS file using vm.runInNewContext.
 */
export function flowRecordsOf(src) {
  const cjs = src.replace(/export\s+const\s+([A-Za-z_$][\w$]*)\s*=/g, 'exports.$1 =');
  const ctx = { exports: {} };
  try {
    vm.runInNewContext(cjs, ctx);
  } catch {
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
 * - screens: map of screen name -> { name, area, screenFile, statesFile, statesPrefix, activeStates, allExports, parts }
 * - parts: list of { name, area, screenName, file }
 * - flows: list of { name, phase, file, steps: [{ number, screen, state, parts }] }
 */
export function readShelves(repoRoot = REPO_ROOT) {
  const screensDir = 'design-system/src/screens';
  const flowsDir = 'design-system/src/flows';

  const screens = new Map();
  const parts = [];
  const flows = [];

  // 1. Screens shelf
  if (fs.existsSync(path.join(repoRoot, screensDir))) {
    const storyFiles = documents(screensDir, { root: repoRoot, ext: ['.stories.jsx'] });
    for (const file of storyFiles) {
      const src = text(file, { root: repoRoot });
      const title = titleOf(src);
      if (!title) continue;

      const screenMatch = title.match(/^Screens\/([^/]+)\/([^/]+)$/);
      const partMatch = title.match(/^Screens\/([^/]+)\/([^/]+)\/([^/]+)$/);

      if (screenMatch) {
        const area = screenMatch[1];
        const name = screenMatch[2];
        const dir = posix.dirname(file);

        // Find states prefix in the screen story or imported file
        let statesPrefix = null;
        const prefixLiteral = src.match(/statesStoryPrefix=['"]([^'"]+)['"]/);
        if (prefixLiteral) {
          statesPrefix = prefixLiteral[1];
        } else {
          const prefixVar = src.match(/statesStoryPrefix=\{([A-Za-z_$][\w$]*)\}/);
          if (prefixVar) {
            const varName = prefixVar[1];
            // Check in the same directory for a JS file exporting this variable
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
        if (!statesPrefix) {
          statesPrefix = storybookId(`Screens/${area}/${name}/States`);
        }

        // Check for explicit stateKeys
        let explicitStateKeys = null;
        const keysMatch = src.match(/stateKeys=\{?\[([^\]]*)\]\}?/);
        if (keysMatch) {
          explicitStateKeys = keysMatch[1].split(',').map((s) => s.trim().replace(/^['"]|['"]$/g, '')).filter(Boolean);
        }

        // Check for owned parts in descriptor file
        const ownedPartNames = new Set();
        const descFile = posix.join(dir, `${name.charAt(0).toLowerCase() + name.slice(1)}Screen.js`);
        if (fs.existsSync(path.join(repoRoot, descFile))) {
          const descSrc = text(descFile, { root: repoRoot });
          for (const m of descSrc.matchAll(/name:\s*['"]([^'"]+)['"]/g)) {
            ownedPartNames.add(m[1]);
          }
        }

        screens.set(name, {
          name,
          area,
          file,
          dir,
          statesPrefix,
          explicitStateKeys,
          ownedPartNames,
          statesFile: null,
          statesTitle: null,
          activeStates: [],
          allExports: [],
        });
      } else if (partMatch) {
        const area = partMatch[1];
        const screenName = partMatch[2];
        const partTitle = partMatch[3];
        if (partTitle === 'States') continue;

        parts.push({
          name: partTitle,
          area,
          screenName,
          file,
        });
      }
    }

    // Now look for States stories for each screen
    for (const file of storyFiles) {
      const src = text(file, { root: repoRoot });
      const title = titleOf(src);
      if (!title) continue;

      const statesMatch = title.match(/^Screens\/([^/]+)\/([^/]+)\/States$/);
      if (statesMatch) {
        const screenName = statesMatch[2];
        const screen = screens.get(screenName);
        if (screen) {
          screen.statesFile = file;
          screen.statesTitle = title;
          const exportsList = storyExportsOf(src);
          screen.allExports = exportsList;
          screen.activeStates = exportsList.filter((exp) => !isTestStoryExport(exp, src));
        }
      }
    }

    // Associate parts found with screens
    for (const part of parts) {
      const screen = screens.get(part.screenName);
      if (screen) {
        screen.ownedPartNames.add(part.name);
      }
    }
  }

  // 2. Flows shelf (new phase shelves)
  if (fs.existsSync(path.join(repoRoot, flowsDir))) {
    const entries = fs.readdirSync(path.join(repoRoot, flowsDir), { withFileTypes: true });
    const legacyAreas = new Set(['admin', 'app', 'home', 'login', 'toolkit', 'training', 'shared']);

    for (const entry of entries) {
      if (!entry.isDirectory() || legacyAreas.has(entry.name)) continue;
      const phaseDir = posix.join(flowsDir, entry.name);

      // Find flow record files like preSessionFlows.js
      const jsFiles = fs.readdirSync(path.join(repoRoot, phaseDir)).filter((f) => f.endsWith('.js') && !f.endsWith('.test.js'));
      for (const jsFile of jsFiles) {
        const rel = posix.join(phaseDir, jsFile);
        const src = text(rel, { root: repoRoot });
        const records = flowRecordsOf(src);
        for (const record of records) {
          flows.push({
            name: record.name,
            phase: entry.name,
            file: rel,
            story: record.story,
            role: record.role,
            kind: record.kind,
            steps: record.steps || [],
            doneWhen: record.doneWhen,
            walk: record.walk,
          });
        }
      }
    }
  }

  return { screens, parts, flows };
}

/**
 * Runs the flow drift check and returns findings.
 */
export function checkFlowDrift(repoRoot = REPO_ROOT) {
  const { screens, parts, flows } = readShelves(repoRoot);
  const findings = [];

  // Rule (a) & Rule (d): Flow steps
  for (const flow of flows) {
    for (const step of flow.steps) {
      const screen = screens.get(step.screen);
      if (!screen) {
        findings.push({
          file: flow.file,
          message: `Flow "${flow.name}" step ${step.number} names Screen "${step.screen}" which does not exist on the new shelves.`,
        });
        continue;
      }

      // Rule (a): names a Screen state no state story exports
      if (!screen.allExports.includes(step.state)) {
        findings.push({
          file: flow.file,
          message: `Flow "${flow.name}" step ${step.number} names state "${step.state}" which is not exported by Screen "${step.screen}" states story (${screen.statesFile ?? 'missing'}).`,
        });
      }

      // Rule (d): Flow step part name that is not one of its Screen's Parts
      for (const partName of step.parts || []) {
        if (!screen.ownedPartNames.has(partName)) {
          findings.push({
            file: flow.file,
            message: `Flow "${flow.name}" step ${step.number} names part "${partName}" which is not a Part of Screen "${step.screen}".`,
          });
        }
      }
    }
  }

  // Rule (b): Screen state story no Screen page offers
  for (const screen of screens.values()) {
    if (!screen.statesFile) {
      findings.push({
        file: screen.file,
        message: `Screen "${screen.name}" has no matching States story file under Screens/${screen.area}/${screen.name}/States.`,
      });
      continue;
    }

    // Check states prefix
    const expectedPrefix = storybookId(screen.statesTitle);
    if (screen.statesPrefix !== expectedPrefix) {
      findings.push({
        file: screen.file,
        message: `Screen "${screen.name}" states prefix "${screen.statesPrefix}" does not match States story title "${screen.statesTitle}" (expected "${expectedPrefix}").`,
      });
    }

    // Check state picker entries
    const offered = screen.explicitStateKeys ? new Set(screen.explicitStateKeys) : new Set(screen.activeStates);
    for (const state of screen.activeStates) {
      if (!offered.has(state)) {
        findings.push({
          file: screen.statesFile,
          message: `Screen state story "${state}" is not offered by Screen page "${screen.name}" (no state picker entry).`,
        });
      }
    }
  }

  // Rule (c): A Part with no owning Screen on the new shelves
  for (const part of parts) {
    const screen = screens.get(part.screenName);
    if (!screen || screen.area !== part.area) {
      findings.push({
        file: part.file,
        message: `Part "${part.name}" has no owning Screen "${part.screenName}" in area "${part.area}" on the new shelves.`,
      });
    }
  }

  return findings;
}

export function run({ repoRoot = REPO_ROOT } = {}) {
  return checkFlowDrift(repoRoot);
}

export function summary({ repoRoot = REPO_ROOT } = {}) {
  const { screens, parts, flows } = readShelves(repoRoot);
  const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
  return `${plural(flows.length, 'flow')}, ${plural(screens.size, 'screen')}, ${plural(parts.length, 'part')} consistent across shelves.`;
}
