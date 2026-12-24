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
 * AN ACTION NEVER RETURNS QUIETLY (`quiet-action`). An agent hears "ok" for any
 * action that returns without a value, so one that did nothing must throw, with
 * the reason and what it could do instead. Three shapes fail in `actions`:
 *   - a bare `return;` (or `return undefined;`) that is all its `if` does;
 *   - an `if` with no `else` as the last thing the action does;
 *   - `find(name)?.press()` as the last thing, where what is found depends on
 *     what the agent asked for.
 * These pass, because the agent isn't misled:
 *   - an `if` that ends in a `throw`;
 *   - anything after a call the action already made on every path, one named
 *     `refuse…`, `check…`, `assert…`, `ensure…` or `require…` aside. Where the
 *     answer is kept, the name has to say it acts: `const saved = await save()`
 *     does, `const item = await find(name)` only looks;
 *   - a guard on the value the layer's state gives as `disabled` or `readOnly`,
 *     since that state already took the actions away, or on an empty ref;
 *   - a check of whether it is already so: `next === open`; `open` or `isOpen`
 *     in an action that calls `setOpen` or `onOpenChange`; `selected.has(id)`;
 *   - a `return` with a value, null included: the agent hears that value.
 * It follows an action to a function of the same file, and through one that only
 * calls another. An `actions` it can't read whole, such as an imported or a
 * spread one, fails as `unread-actions` rather than passing unread; one a
 * component is handed is read where it is written.
 * WHAT IT CAN'T SEE: `ready && act()`, `ready ? act() : undefined`, `onPick?.()`,
 * a `switch` with no default, a handler in another file, and a refusal that
 * reads like "already so" (`if (locked.has(id)) return`).
 * Known faults are counted in `scripts/baselines/agent-layer.json`, each with
 * its ticket (or `not a fault:` and why), and only fall: `npm run regenerate`
 * takes a fixed one off.
 *
 * Run: `npm run check:agent-layer`.
 */
import fs from 'node:fs';
import path from 'node:path';

import { REPO_ROOT } from './lib/corpus.mjs';
import { loadExceptions } from './lib/exceptions.mjs';
import { byRoot, main } from './lib/findings.mjs';
import { attributeOf, bindingsOf, calleeOf, followed, functionsIn, isFunction, isNothing, namesIn, nodesOf, ownNodesOf, parseSource, propertyOf, valuesIn } from './lib/js-ast.mjs';
import { openRatchet } from './lib/ratchet.mjs';
import { countedFindings, recordFall } from './lib/ratcheted-rules.mjs';
import { trackedFiles, trackedSources } from './lib/tracked-sources.mjs';

export { REPO_ROOT };

export const BASELINE = 'scripts/baselines/agent-layer.json';
const ratchetFor = (repoRoot) => openRatchet({ file: BASELINE, repoRoot });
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

/**
 * The agent layers a file declares: a `{ name, state, actions }` object, or
 * the props a component of the file hands on to one. `off` holds the names whose value
 * the state gives as `disabled` or `readOnly`, which take the actions away.
 * @returns {{ at: object, actions: object[], off: Set<string>, unread: boolean }[]}
 */
function layersIn(program, bindings) {
  const nodes = nodesOf(program);
  const parameters = new Set(nodes.filter(isFunction).flatMap((fn) => fn.params.flatMap((param) => nodesOf(param))).map((node) => node.name));
  const layer = (at, actions, state) => {
    const off = valuesIn(state, bindings)
      .filter((node) => node.type === 'ObjectExpression')
      .flatMap((node) => [propertyOf(node, 'disabled'), propertyOf(node, 'readOnly')].filter(Boolean))
      .flatMap((property) => nodesOf(property.value))
      .map((node) => node.name);
    // A spread, or one side of a condition, can bring actions this file doesn't hold.
    const read = (value) =>
      valuesIn(value, bindings).flatMap((node) =>
        node.type === 'ObjectExpression' ? node.properties.flatMap((property) => (property.type === 'SpreadElement' ? read(property.argument) : [property])) : [node],
      );
    const found = read(actions).filter((node) => !isNothing(node) && !/^(?:Null|Boolean)Literal$/.test(node.type));
    const written = found.filter((node) => /^Object(?:Property|Method)$/.test(node.type));
    return { at, actions: written, off: new Set(off), unread: written.length < found.length };
  };
  const declared = nodes
    .filter((node) => node.type === 'ObjectExpression' && propertyOf(node, 'name') && propertyOf(node, 'actions')?.value)
    .map((node) => ({ node, actions: propertyOf(node, 'actions').value, state: propertyOf(node, 'state')?.value }));
  const isHanded = ({ actions }) => actions.type === 'Identifier' && parameters.has(actions.name) && !bindings.get(actions).length;
  // A component handed its actions is read at its tag, under the props it names them by.
  const handed = declared.filter(isHanded).flatMap(({ actions, state }) =>
    nodes
      .filter((node) => node.type === 'JSXOpeningElement' && attributeOf(node, actions.name)?.value?.expression)
      .map((node) => layer(node, attributeOf(node, actions.name).value.expression, attributeOf(node, state?.name)?.value)),
  );
  return [...declared.filter((one) => !isHanded(one)).map(({ node, actions, state }) => layer(node, actions, state)), ...handed];
}

/** Whether an agent can never meet this guard: the state took the action away first, or nothing is mounted. */
function neverMet(test, off) {
  if (test.type === 'LogicalExpression' && test.operator === '||') return neverMet(test.left, off) && neverMet(test.right, off);
  if (test.type === 'Identifier') return off.has(test.name);
  return test.type === 'UnaryExpression' && test.operator === '!' && test.argument.property?.name === 'current';
}

/** Whether a test asks if what was asked is already so: `next === open`, or `open` or `isOpen` where the action calls `setOpen`. */
function asksIfAlreadySo(test, asked, calls) {
  if (test.type === 'BinaryExpression') {
    const sides = [test.left, test.right];
    // Against what is so now, not a literal: `if (id === 'locked') return` refuses.
    return /^[!=]==?$/.test(test.operator) && sides.some((side) => asked.has(side.name)) && sides.every((side) => /^(?:Identifier|MemberExpression)$/.test(side.type) && !isNothing(side));
  }
  const name = (test.type === 'UnaryExpression' && test.operator === '!' ? test.argument : test).name?.replace(/^is(?=[A-Z])/, '');
  if (!name) return false;
  const Name = name[0].toUpperCase() + name.slice(1);
  return calls.has(`set${Name}`) || calls.has(`on${Name}Change`);
}

/** `selected.includes(id)` or `selected.has(id)`, about what was asked. */
const isListed = (test, asked) => /^(?:includes|has)$/.test(calleeOf(test) ?? '') && asked.has(test.arguments[0]?.name);

const only = (statement) => (statement.type === 'BlockStatement' && statement.body.length === 1 ? statement.body[0] : statement);
const callOf = (statement) => {
  const expression = statement?.expression?.type === 'AwaitExpression' ? statement.expression.argument : statement?.expression;
  return expression && /CallExpression$/.test(expression.type) ? expression : null;
};

/** Whether `call` is `find(name)?.press()`, with what is found depending on what was asked. */
function pressesWhatItMayNotFind(call, asked, fn) {
  const target = call?.type === 'OptionalCallExpression' && /MemberExpression$/.test(call.callee.type) ? call.callee.object : null;
  if (!target) return false;
  const found = target.type === 'Identifier' ? ownNodesOf(fn).find((node) => node.type === 'VariableDeclarator' && node.id.name === target.name)?.init : target;
  return /CallExpression$/.test(found?.type ?? '') && found.arguments.some((argument) => nodesOf(argument).some((node) => node.type === 'Identifier' && asked.has(node.name)));
}

/** A call that settles whether the action may run, and does none of its work. */
const ASKS_FIRST = /^(?:refuse|check|assert|ensure|require)/;
/** A name that does something, so `const moved = tryMove(id)` is work where `const item = find(id)` only looks. */
const DOES = /^(?:try|set|on|save|send|post|move|add|remove|update|submit|create|delete)(?=[A-Z]|$)/;

/** Whether a statement does some of the action's work: a call, or an answer taken from one that acts. */
function isWork(statement) {
  const taken = statement.type === 'VariableDeclaration' ? statement.declarations[0].init : statement.expression?.type === 'AssignmentExpression' ? statement.expression.right : null;
  const call = taken ? (taken.type === 'AwaitExpression' ? taken.argument : taken) : callOf(statement);
  if (call?.type !== 'CallExpression' || call.callee.object?.name === 'console' || ASKS_FIRST.test(calleeOf(call) ?? '')) return false;
  return !taken || DOES.test(calleeOf(call) ?? '');
}

const throws = (statement) => (statement.type === 'BlockStatement' ? statement.body.at(-1) : statement)?.type === 'ThrowStatement';

/** The places one action returns having done nothing. */
function quietPlaces(fn, off) {
  const asked = new Set(fn.params.flatMap(namesIn));
  if (fn.body.type !== 'BlockStatement') return pressesWhatItMayNotFind(fn.body, asked, fn) ? [fn.body] : [];
  const statements = fn.body.body;
  // `const next = clamp(asked)` is still what was asked.
  for (const node of ownNodesOf(fn)) {
    if (node.type === 'VariableDeclarator' && node.init && nodesOf(node.init).some((part) => part.type === 'Identifier' && asked.has(part.name))) namesIn(node.id).forEach((name) => asked.add(name));
  }
  // What the action calls on every path before a place is work done, so stopping there is no silence.
  const worked = statements.findIndex(isWork);
  const before = worked === -1 ? statements : statements.slice(0, worked);
  const calls = new Set(ownNodesOf(fn).map(calleeOf));
  const passes = (test) => neverMet(test, off) || asksIfAlreadySo(test, asked, calls);
  const places = before
    .flatMap((statement) => nodesOf(statement, (node) => !isFunction(node)))
    .filter((node) => node.type === 'IfStatement' && !passes(node.test) && !isListed(node.test, asked))
    .flatMap((node) => [node.consequent, node.alternate].filter(Boolean).map(only))
    .filter((statement) => statement.type === 'ReturnStatement' && isNothing(statement.argument));
  if (worked !== -1) return places;
  const last = statements.at(-1);
  if (pressesWhatItMayNotFind(callOf(last), asked, fn)) return [...places, last];
  const chain = [];
  for (let here = last; here?.type === 'IfStatement'; here = here.alternate) chain.push(here);
  const isPlain = ({ test, consequent }) => throws(consequent) || passes(test) || (test.type === 'UnaryExpression' && isListed(test.argument, asked));
  return chain.length && !chain.at(-1).alternate && !chain.some(isPlain) ? [...places, last] : places;
}

/**
 * Every place an agent's action returns having done nothing and said nothing.
 * @returns {{rule: string, file: string, line: number, message: string}[]}
 */
export const quietActionsIn = byRoot((repoRoot) =>
  trackedSources(repoRoot, ['design-system/src', 'prototypes'], SOURCE_EXT, { untracked: true })
    .filter(({ path: file, text }) => !TEST_OR_STORY.test(file) && /\buseAgentLayer\b/.test(text))
    .flatMap((source) => {
      const program = parseSource(source);
      const bindings = bindingsOf(program);
      // Two layers can share one handler: a place is said once.
      const said = new Set();
      const fault = (rule, node, message) => ({ rule, file: source.path, line: node.loc.start.line, message });
      return layersIn(program, bindings).flatMap(({ at, actions, off, unread }) => [
        ...(unread ? [fault('unread-actions', at, 'this layer\'s actions can\'t be read here: write them in this file, so each is checked for a quiet return')] : []),
        ...actions.flatMap((action) =>
          functionsIn(isFunction(action) ? action : action.value, bindings)
            .flatMap((fn) => followed(fn, bindings))
            .flatMap((fn) => quietPlaces(fn, off))
            .filter((node) => !said.has(node) && said.add(node))
            .map((node) => fault('quiet-action', node, `\`${action.key.name ?? action.key.value}\` can do nothing and return, and the agent hears "ok": throw, with the reason and what it can do instead`)),
        ),
      ]);
    }),
);

/** @returns {import('./lib/findings.mjs').Finding[]} */
export function run({ repoRoot = REPO_ROOT, facts } = {}) {
  const read = facts ?? JSON.parse(fs.readFileSync(path.join(repoRoot, FACTS), 'utf8'));
  return [
    ...findingsOf(read, loadExceptions('check:agent-layer', 'allowed'), repoRoot),
    ...untestedOf(read, loadExceptions('check:agent-layer', 'untested'), repoRoot),
    ...countedFindings({ faults: quietActionsIn(repoRoot), ratchet: ratchetFor(repoRoot), update: 'npm run check:agent-layer -- --update' }),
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
  return `${found} interactive components missing an agent layer or an agent test (${allowed} without a layer and ${untested} without a test excepted); ${quietActionsIn(repoRoot).length} quiet action(s) recorded, none new`;
}

main(import.meta.url, 'check:agent-layer', {
  run,
  summary,
  remedy: REMEDY,
  flags: { '--update': () => recordFall({ name: 'check:agent-layer', faults: quietActionsIn(REPO_ROOT), ratchet: ratchetFor(REPO_ROOT) }) },
});
