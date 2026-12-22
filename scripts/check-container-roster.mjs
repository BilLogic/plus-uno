#!/usr/bin/env node
/**
 * Container roster check.
 *
 * The containers are the `@/components` barrel's exports that have a folder
 * under `design-system/src/components/containers/`, and
 * six other layers list them: the glossary's Container entry, the Containers
 * overview, the agent-view list, the components index, the guidelines' first
 * two stages and the `Components/Containers/*` Storybook titles. This holds every layer to the roster, and fails
 * when a container's page has a visible child title in Storybook.
 * Each agent-view row and hand-typed overview tile also reads as its page's
 * `purpose`, and each row keeps its group, its place and only its own fields
 * (`scripts/lib/containers-index.mjs`). `ListPage` is a CLI registry starter, not a container.
 * `scripts/lib/container-roster.mjs` holds the rule.
 *
 * Run: npm run check:container-roster
 */
import { REPO_ROOT } from './lib/corpus.mjs';
import { byRoot, main } from './lib/findings.mjs';
import { checkRoster, readRoster } from './lib/container-roster.mjs';
import { CONTAINERS_FILE, checkCommitted } from './lib/containers-index.mjs';

const REMEDY = '  -> change the barrel first, then the layer that disagrees; the components index is generated (npm run regenerate).';

const read = byRoot((repoRoot) => readRoster(repoRoot));

/** @returns {import('./lib/findings.mjs').Finding[]} */
export function run({ repoRoot = REPO_ROOT } = {}) {
  return [
    ...checkRoster(read(repoRoot)).map((message) => ({ message })),
    ...checkCommitted(repoRoot).map((message) => ({ file: CONTAINERS_FILE, message })),
  ];
}

export function summary({ repoRoot = REPO_ROOT } = {}) {
  const { roster, layers } = read(repoRoot);
  return `${roster.length} containers (${roster.join(', ')}) agree across the barrel and ${Object.keys(layers).length} layers`;
}

main(import.meta.url, 'check:container-roster', { run, summary, remedy: REMEDY });
