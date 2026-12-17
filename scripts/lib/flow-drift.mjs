/**
 * Drift check for Flows, Screens, and Parts:
 * (a) Flow step naming an unexported / unoffered Screen state
 * (b) Screen state story not offered by Screen page or mismatched state prefix
 * (c) Part with no owning Screen on the new shelves
 * (d) Flow step naming a part not owned by its Screen
 */
import { REPO_ROOT } from './corpus.mjs';
import {
  flowRecordsOf,
  isTestStoryExport,
  readShelves,
  storyExportsOf,
  titleOf,
} from './flow-shelves.mjs';
import { storybookId } from './storybook-id.mjs';

export { flowRecordsOf, isTestStoryExport, readShelves, storyExportsOf, titleOf };

export const REMEDY =
  '  -> Fix the drift between Flows, Screens, and Parts:\n' +
  '     - Flow steps must name Screen states offered in the Screen\'s state picker.\n' +
  '     - Screen state stories must be under the screen\'s states prefix and offered in the state picker.\n' +
  '     - Every Part on the new shelves must belong to an owning Screen.\n' +
  '     - Flow steps must only name Parts owned by the Screen.';

/**
 * Checks consistency across Flows, Screens, and Parts on the new shelves.
 */
export function checkFlowDrift(repoRoot = REPO_ROOT) {
  const { screens, parts, flows, loadFailures = [] } = readShelves(repoRoot);
  const findings = [...loadFailures];

  // Helper to find a screen by exact key `${area}/${name}` or just `${name}`.
  // When multiple areas share a screen name (e.g. Admin/Sessions and Toolkit/Sessions),
  // prefer the one offering the step's state so neither area shadows the other.
  const findScreen = (screenName, stepState = null) => {
    if (screens.has(screenName)) return screens.get(screenName);
    const matches = [];
    for (const [key, scr] of screens.entries()) {
      if (key.endsWith(`/${screenName}`) || scr.name === screenName) {
        matches.push(scr);
      }
    }
    if (matches.length <= 1) return matches[0] ?? null;
    if (stepState) {
      const byState = matches.find((scr) => {
        const offered = scr.offeredStates && scr.offeredStates.length > 0
          ? scr.offeredStates
          : (scr.explicitStateKeys && scr.explicitStateKeys.length > 0 ? scr.explicitStateKeys : scr.activeStates);
        return offered.includes(stepState);
      });
      if (byState) return byState;
    }
    return matches[0];
  };

  // Rule (a) & Rule (d): Flow steps
  for (const flow of flows) {
    for (const step of flow.steps) {
      const screen = findScreen(step.screen, step.state);
      if (!screen) {
        findings.push({
          file: flow.file,
          message: `Flow "${flow.name}" step ${step.number} names Screen "${step.screen}" which does not exist on the new shelves.`,
        });
        continue;
      }

      // Rule (a): names a Screen state not offered in the Screen page picker
      const offered = screen.offeredStates && screen.offeredStates.length > 0
        ? screen.offeredStates
        : (screen.explicitStateKeys && screen.explicitStateKeys.length > 0 ? screen.explicitStateKeys : screen.activeStates);

      if (!offered.includes(step.state)) {
        findings.push({
          file: flow.file,
          message: `Flow "${flow.name}" step ${step.number} names state "${step.state}" which is not offered by Screen "${screen.name}" (${screen.statesFile ?? 'missing'}).`,
        });
      }

      // Rule (d): Flow step part name that is not one of its Screen's Parts
      for (const partName of step.parts || []) {
        if (!screen.ownedPartNames.has(partName)) {
          findings.push({
            file: flow.file,
            message: `Flow "${flow.name}" step ${step.number} names part "${partName}" which is not a Part of Screen "${screen.name}".`,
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
    const offered = new Set(screen.offeredStates && screen.offeredStates.length > 0
      ? screen.offeredStates
      : (screen.explicitStateKeys && screen.explicitStateKeys.length > 0 ? screen.explicitStateKeys : screen.activeStates));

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
    const screen = screens.get(`${part.area}/${part.screenName}`);
    if (!screen) {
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
  const findings = checkFlowDrift(repoRoot);
  if (findings.length > 0) {
    return `${findings.length} finding${findings.length === 1 ? '' : 's'} across shelves.`;
  }
  const { screens, parts, flows } = readShelves(repoRoot);
  const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
  return `${plural(flows.length, 'flow')}, ${plural(screens.size, 'screen')}, ${plural(parts.length, 'part')} consistent across shelves.`;
}
