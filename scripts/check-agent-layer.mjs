#!/usr/bin/env node
/**
 * `npm run check:agent-layer` — every interactive component has a ui-sdk agent layer.
 *
 * A component built on `@ui-sdk/react/*` already has an agent layer; a custom
 * interactive component gets one through `useAgentLayer` (`@/lib/agentLayer`) or
 * `definePrimitive`. Display-only components are exempt, decided from their
 * source rather than a hand-written list. A component that only draws another
 * PLUS component, or only looks interactive, is listed in `scripts/exceptions.json`
 * under `check:agent-layer.allowed` with its reason, and fails as stale once it passes.
 *
 * Run: `npm run check:agent-layer`.
 */
import fs from 'node:fs';
import path from 'node:path';

import { REPO_ROOT } from './lib/corpus.mjs';
import { loadExceptions } from './lib/exceptions.mjs';
import { main } from './lib/findings.mjs';
import { trackedFiles } from './lib/tracked-sources.mjs';

export { REPO_ROOT };

const FACTS = 'design-system/agent-views/components.json';
const SOURCE_EXT = /\.(jsx?|tsx?)$/;
const TEST_OR_STORY = /\.(stories|test)\./;
const IMPORT_RE = /(?:from|import)\s+['"]([^'"]+)['"]/g;

const resolveImport = (fromFile, spec, repoRoot) => {
  let target;
  if (spec.startsWith('@/')) {
    target = path.join(repoRoot, 'design-system/src', spec.slice(2));
  } else if (spec.startsWith('.')) {
    target = path.resolve(path.dirname(fromFile), spec);
  } else {
    return null;
  }
  const rel = path.relative(repoRoot, target).replace(/\\/g, '/');
  if (!rel.includes('/_internal/') && !rel.startsWith('design-system/src/lib/')) return null;
  // The helper itself is built on ui-sdk; importing it is not using it.
  if (rel.startsWith('design-system/src/lib/agentLayer')) return null;

  for (const candidate of [target, `${target}.js`, `${target}.jsx`, `${target}.ts`, `${target}.tsx`, path.join(target, 'index.js'), path.join(target, 'index.jsx')]) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return candidate;
  }
  return null;
};

/** Comments name packages too, and only code counts. */
const stripComments = (text) => text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '$1');

/** @returns {{code: string, own: string}} the component with the shared files it imports, and its own folder alone */
const readComponentCode = (sourceRel, repoRoot, files) => {
  const queue = files
    .filter((f) => path.posix.dirname(f) === path.posix.dirname(sourceRel) && SOURCE_EXT.test(f) && !TEST_OR_STORY.test(f))
    .map((f) => path.join(repoRoot, f));

  const ownFiles = new Set(queue);
  const seen = new Set();
  const chunks = [];
  const own = [];

  while (queue.length) {
    const file = queue.shift();
    if (seen.has(file) || !fs.existsSync(file)) continue;
    seen.add(file);
    const text = stripComments(fs.readFileSync(file, 'utf8'));
    chunks.push(text);
    if (ownFiles.has(file)) own.push(text);
    for (const match of text.matchAll(IMPORT_RE)) {
      const next = resolveImport(file, match[1], repoRoot);
      if (next && !seen.has(next)) queue.push(next);
    }
  }
  return { code: chunks.join('\n'), own: own.join('\n') };
};

const OTHER_BEHAVIOR_LIBS = /@(?:base-ui|radix-ui|headlessui)\/|react-aria/;

const hasAgentLayer = ({ code, own }) =>
  /@ui-sdk\/react\/|useAgentLayer\(|definePrimitive\(/.test(code) && !OTHER_BEHAVIOR_LIBS.test(own);

const isInteractive = (code) =>
  /@ui-sdk\/react|definePrimitive\b|useAgentLayer\b/.test(code) ||
  OTHER_BEHAVIOR_LIBS.test(code) ||
  /<(button|input|select|textarea)\b/.test(code) ||
  /<a\b[^>]*\bhref/.test(code) ||
  /\brole=["'](button|checkbox|radio|switch|tab|slider|combobox|listbox|menu|menuitem|dialog|alertdialog|textbox|spinbutton|grid|tree|option)["']/.test(code) ||
  /\b(onClick|onChange|onSelect|onKeyDown|onPress|onOpenChange|onValueChange|onCheckedChange|onDismiss|onRemove|onToggle|onPick|onClose)\b/.test(code);

/**
 * @param {{components: {name: string, kind?: string, source?: string}[]}} facts
 * @param {{at: string, reason: string}[]} [allowed]
 * @param {string} [repoRoot]
 * @returns {import('./lib/findings.mjs').Finding[]}
 */
export function findingsOf(facts, allowed = loadExceptions('check:agent-layer', 'allowed'), repoRoot = REPO_ROOT) {
  const allowedSet = new Set(allowed.map((e) => e.at));
  const needed = new Set();
  const files = trackedFiles(repoRoot, ['design-system/src'], { untracked: true });
  const findings = [];

  for (const component of facts.components) {
    if (!component.source) continue;
    const source = readComponentCode(component.source, repoRoot, files);
    if (!isInteractive(source.code) || hasAgentLayer(source)) continue;
    if (allowedSet.has(component.name)) {
      needed.add(component.name);
      continue;
    }
    findings.push({
      file: component.source,
      message: `${component.name} is interactive and has no agent layer`,
    });
  }

  for (const entry of allowed) {
    if (!needed.has(entry.at)) {
      findings.push({
        file: 'scripts/exceptions.json',
        message: `stale exception: ${entry.at} now passes (remove it from check:agent-layer.allowed)`,
      });
    }
  }

  return findings;
}

/** A test file, and whether it drives ui-sdk's agent: `createAgent` from `@ui-sdk/react/agent`. */
const TEST_FILE = /\.test\.[cm]?[jt]sx?$/;
const DRIVES_AGENT = /\bcreateAgent\b[\s\S]*?from\s+['"]@ui-sdk\/react\/agent['"]|from\s+['"]@ui-sdk\/react\/agent['"][\s\S]*?\bcreateAgent\s*\(/;

/**
 * The agent tests under `design-system/src`: test files that create a ui-sdk
 * agent, with comments stripped so a mention is not a render.
 * @returns {{file: string, code: string}[]}
 */
function agentTests(repoRoot, files) {
  return files
    .filter((f) => TEST_FILE.test(f) && fs.existsSync(path.join(repoRoot, f)))
    .map((file) => ({ file, code: stripComments(fs.readFileSync(path.join(repoRoot, file), 'utf8')) }))
    .filter(({ code }) => DRIVES_AGENT.test(code));
}

/**
 * Every interactive component needs an agent test: a test file under
 * `design-system/src` that creates a ui-sdk agent and renders the component
 * (`<Name`). Which file holds it doesn't matter, so a Flow's test that renders
 * a Card counts for Card. A component listed under `check:agent-layer.untested`
 * passes with its reason, and fails as stale once it has a test or stops
 * being interactive.
 *
 * @param {{components: {name: string, kind?: string, source?: string}[]}} facts
 * @param {{at: string, reason: string}[]} [untested]
 * @param {string} [repoRoot]
 * @returns {import('./lib/findings.mjs').Finding[]}
 */
export function untestedOf(facts, untested = loadExceptions('check:agent-layer', 'untested'), repoRoot = REPO_ROOT) {
  const files = trackedFiles(repoRoot, ['design-system/src'], { untracked: true });
  const tests = agentTests(repoRoot, files);
  const excused = new Set(untested.map((e) => e.at));
  const needed = new Set();
  const findings = [];
  for (const component of facts.components) {
    if (!component.source) continue;
    if (!isInteractive(readComponentCode(component.source, repoRoot, files).code)) continue;
    const renders = new RegExp(`<${component.name}(?![\\w$])`);
    if (tests.some(({ code }) => renders.test(code))) continue;
    if (excused.has(component.name)) {
      needed.add(component.name);
      continue;
    }
    findings.push({
      file: component.source,
      message: `${component.name} is interactive and has no agent test: no test under design-system/src renders <${component.name}> and creates a ui-sdk agent`,
    });
  }
  for (const entry of untested) {
    if (!needed.has(entry.at)) {
      findings.push({
        file: 'scripts/exceptions.json',
        message: `stale exception: ${entry.at} now has an agent test or is not interactive (remove it from check:agent-layer.untested)`,
      });
    }
  }
  return findings;
}

/** @returns {import('./lib/findings.mjs').Finding[]} */
export function run({ repoRoot = REPO_ROOT, facts } = {}) {
  const read = facts ?? JSON.parse(fs.readFileSync(path.join(repoRoot, FACTS), 'utf8'));
  return [
    ...findingsOf(read, loadExceptions('check:agent-layer', 'allowed'), repoRoot),
    ...untestedOf(read, loadExceptions('check:agent-layer', 'untested'), repoRoot),
  ];
}

export const REMEDY =
  '  -> build interactive components on @ui-sdk/react/* parts or add useAgentLayer (@/lib/agentLayer),\n' +
  '     and give each an agent test: render it, `createAgent()` from @ui-sdk/react/agent, assert every\n' +
  '     snapshot entry has a label, then `act` on it (ui-sdk\'s skill: references/agent-ready.md).';

export function summary({ repoRoot = REPO_ROOT, facts } = {}) {
  const found = run({ repoRoot, facts }).length;
  const allowed = loadExceptions('check:agent-layer', 'allowed').length;
  const untested = loadExceptions('check:agent-layer', 'untested').length;
  return `${found} interactive components missing an agent layer or an agent test (${allowed} without a layer and ${untested} without a test excepted)`;
}

main(import.meta.url, 'check:agent-layer', { run, summary, remedy: REMEDY });
