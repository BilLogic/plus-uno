#!/usr/bin/env node
/**
 * `npm run check:prop-names` — one naming rule for props.
 *
 * Boolean state props use ui-sdk's bare names (`disabled`, `readOnly`,
 * `required`, `open`, `checked`, `invalid`), and a component's look or kind is
 * `appearance` or `type`, never `variant` or `tone`
 * (`docs/conventions/design-system-glossary.md`, the `Boolean state prop`
 * entry). An old `is…` name fails unless it is kept beside its bare name as
 * an alias or listed in `allowed` in `scripts/exceptions.json` as still to
 * move. The rules live in `scripts/lib/prop-names.mjs`.
 *
 * WHAT IT READS. `design-system/agent-views/components.json`, the generated
 * component facts: every component's and template's props with their types. A
 * non-boolean prop or a `is…` prop that ui-sdk takes no prop for (`isLoading`,
 * `isSelected`) is left alone; one with no type is judged as a boolean.
 *
 * Run: `npm run check:prop-names`.
 */
import fs from 'node:fs';
import path from 'node:path';

import { REPO_ROOT } from './lib/corpus.mjs';
import { main } from './lib/findings.mjs';
import { allowedProps, ruleFor } from './lib/prop-names.mjs';

export { REPO_ROOT };
const FACTS = 'design-system/agent-views/components.json';

/**
 * @param {{components: {name: string, source?: string, props?: {name: string, type?: string|null}[]}[]}} facts
 * @returns {import('./lib/findings.mjs').Finding[]}
 */
export function findingsOf(facts, allowed = allowedProps()) {
  return facts.components.flatMap((component) => {
    const names = new Set((component.props ?? []).filter((p) => !p.type || /^bool|^unknown$/.test(p.type)).map((p) => p.name));
    return (component.props ?? []).flatMap((prop) => {
      const rule = ruleFor(prop);
      if (!rule) return [];
      if (rule.aliasable && names.has(rule.use)) return [];
      if (allowed.some((a) => a.component === component.name && a.prop === prop.name)) return [];
      return [{ file: component.source, message: `${component.name} \`${prop.name}\`: name it \`${rule.use}\`` }];
    });
  });
}

/** @returns {import('./lib/findings.mjs').Finding[]} */
export function run({ repoRoot = REPO_ROOT, facts } = {}) {
  return findingsOf(facts ?? JSON.parse(fs.readFileSync(path.join(repoRoot, FACTS), 'utf8')));
}

export const REMEDY =
  '  -> use ui-sdk\'s bare boolean name (disabled, readOnly, required, open, checked, invalid), `appearance` for look, and `type` for kind (docs/conventions/design-system-glossary.md).';

export function summary({ repoRoot = REPO_ROOT, facts } = {}) {
  const found = run({ repoRoot, facts }).length;
  return `${found} unallowed old is… or variant/tone props (${allowedProps().length} allowed)`;
}

main(import.meta.url, 'check:prop-names', { run, summary, remedy: REMEDY });
