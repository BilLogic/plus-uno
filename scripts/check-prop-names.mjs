#!/usr/bin/env node
/**
 * `npm run check:prop-names` — one naming rule for props.
 *
 * Boolean state props use ui-sdk's bare names (`disabled`, `readOnly`,
 * `required`, `open`, `checked`, `invalid`), and a component's look or kind is
 * `appearance` or `type`, never `variant` or `tone`
 * (`docs/conventions/design-system-glossary.md`, the `Boolean state prop`
 * entry). Any old `is…` name fails; the rules live in `scripts/lib/prop-names.mjs`.
 *
 * A prop renamed to ui-sdk's name for the same job (`value`, `onValueChange`,
 * `onCheckedChange`) has no alias, so an old name left on a tag is ignored or
 * handed to a DOM element. It fails here instead, with the new name, wherever
 * it is still written: the per-component table is `scripts/lib/renamed-prop-table.mjs`.
 *
 * WHAT IT READS. `design-system/agent-views/components.json`, the generated
 * component facts: every component's and container's props with their types. A
 * non-boolean prop or a `is…` prop that ui-sdk takes no prop for (`isLoading`,
 * `isSelected`) is left alone; one with no type is judged as a boolean.
 * Then every tracked component, story, test, Flow, screen, prototype, doc and
 * skill, for the renamed props. History (ADRs, evals, changesets) keeps its words.
 *
 * Run: `npm run check:prop-names`.
 */
import fs from 'node:fs';
import path from 'node:path';

import { REPO_ROOT } from './lib/corpus.mjs';
import { main } from './lib/findings.mjs';
import { ruleFor } from './lib/prop-names.mjs';
import { newNameOf, RENAMED_PROPS, renamedUses } from './lib/renamed-props.mjs';
import { trackedSources } from './lib/tracked-sources.mjs';

export { REPO_ROOT };
const FACTS = 'design-system/agent-views/components.json';
const SCOPE = ['design-system', 'prototypes', 'docs', 'skills', 'agents', 'packages', '.storybook'];
const HISTORY = /^docs\/(?:adr|evals)\/|^design-system\/agent-views\/|\.generated\./;

/**
 * @param {{components: {name: string, source?: string, props?: {name: string, type?: string|null}[]}[]}} facts
 * @returns {import('./lib/findings.mjs').Finding[]}
 */
export function findingsOf(facts) {
  const checkTarget = (source, displayName, props = []) =>
    props.flatMap((prop) => {
      const use = newNameOf(displayName, prop.name);
      if (use) return [{ file: source, message: `\`${displayName}\` no longer takes \`${prop.name}\`: name it \`${use}\`` }];
      const rule = ruleFor(prop);
      if (!rule) return [];
      return [{ file: source, message: `${displayName} \`${prop.name}\`: name it \`${rule.use}\`` }];
    });
  return facts.components.flatMap((component) => [
    ...checkTarget(component.source, component.name, component.props),
    ...staleRows(component),
    ...(component.subComponents ?? []).flatMap((sub) =>
      checkTarget(component.source, `${component.name}.${sub.name}`, sub.props),
    ),
  ]);
}

/** Rows of the rename table whose new prop the component does not have. */
function staleRows({ name, source, props = [] }) {
  const has = new Set(props.map((prop) => prop.name));
  return Object.entries(Object.hasOwn(RENAMED_PROPS, name) ? RENAMED_PROPS[name] : {})
    .filter(([, use]) => !has.has(use))
    .map(([old, use]) => ({ file: source, message: `\`${name}\` has no \`${use}\`, the new name scripts/lib/renamed-prop-table.mjs gives for \`${old}\`` }));
}

/** @returns {import('./lib/findings.mjs').Finding[]} */
export function run({ repoRoot = REPO_ROOT, facts } = {}) {
  if (facts) return findingsOf(facts);
  const files = trackedSources(repoRoot, SCOPE, /\.(?:[cm]?[jt]sx?|mdx?)$/).filter((file) => !HISTORY.test(file.path));
  const texts = new Map(files.map((file) => [file.path, file.text]));
  // Two files that import one object both report it: say it once.
  const uses = new Map(files.flatMap((file) => renamedUses(file, (at) => texts.get(at) ?? null)).map((f) => [`${f.file}:${f.line}:${f.message}`, f]));
  return [...findingsOf(JSON.parse(fs.readFileSync(path.join(repoRoot, FACTS), 'utf8'))), ...uses.values()];
}

export const REMEDY =
  '  -> use ui-sdk\'s bare boolean name (disabled, readOnly, required, open, checked, invalid), `appearance` for look, and `type` for kind; a renamed prop has no alias, so use the new name the line gives (docs/conventions/design-system-glossary.md).';

export function summary({ repoRoot = REPO_ROOT, facts } = {}) {
  const found = run({ repoRoot, facts }).length;
  return `${found} old prop names`;
}

main(import.meta.url, 'check:prop-names', { run, summary, remedy: REMEDY });
