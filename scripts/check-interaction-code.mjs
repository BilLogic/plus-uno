#!/usr/bin/env node
/**
 * `npm run check:interaction-code` — five mistakes in handlers and effects that
 * a person meets as a broken press, and that source alone can show.
 *
 *   dead-class     A `.plus-*` class looked up in code that nothing sets. The
 *                  lookup finds nothing, and what depended on it never runs.
 *   held-click     A link (anything given an `href`) whose `onClick` calls
 *                  `preventDefault()` and then does something, without asking
 *                  about held keys. Cmd, Ctrl and Shift click then open
 *                  nothing. A link that only saves is a Button.
 *   silent-failure An `await` whose `catch` is empty, or puts null in place of
 *                  the answer for a later line to return on, and a
 *                  `.catch(() => {})`: it failed, and nobody is told.
 *   half-word      Enter or Escape handled on a text field without
 *                  `isComposing(event)`: the Enter that finishes a Japanese,
 *                  Chinese or Korean word sends the form.
 *   refilled-form  An effect keyed on a whole record that copies it into state.
 *                  Any new copy of the record then overwrites what was typed.
 *
 * WHAT PASSES, AND WHY.
 *   dead-class     A class built from a template or a `+` passes on its start
 *                  (`plus-tag--${tone}` sets every `plus-tag--*`), and a class
 *                  a story or a docs page sets counts as set.
 *   held-click     `preventDefault()` alone (a placeholder link); a handler that
 *                  reads `metaKey` or `ctrlKey`; `isPlainClick` or
 *                  `onPlainClick` (`@/lib/plainClick`); a list that catches the
 *                  clicks of its links, since it has no `href` itself.
 *   silent-failure A `try` with no `await` in it: reading storage, a URL or a
 *                  selector fails at once and the code has its fallback. A
 *                  catch that sets or returns a value hands the failure on,
 *                  null included, unless the next thing done with that null is
 *                  a bare return.
 *   half-word      A field that takes no words (`type="number"`, a checkbox),
 *                  and any element that is not a text field.
 *   refilled-form  An effect keyed on the record's id. Read only in Flows,
 *                  Screens and prototypes: a component's own field follows its
 *                  `value` on purpose.
 *
 * WHAT IT CANNOT SEE. A handler from another file, an `href` that arrives in a
 * spread, and a save callback whose promise is dropped: most `on*` callbacks
 * only notify, and the source doesn't say which ones save.
 *
 * WHERE. `design-system/src` and `prototypes`, without tests, stories and the
 * docs site's own chrome.
 *
 * THE RATCHET. `scripts/baselines/interaction-code.json` holds a count per
 * `<rule> <path>` and the ticket that fixes it. A count may fall and never rise;
 * a file it does not hold starts at zero. When the last one in a file is fixed,
 * `npm run regenerate` removes the entry.
 */
import { REPO_ROOT } from './lib/corpus.mjs';
import { CONSUMER_ROOTS, FLOWS_ROOT, SCREENS_ROOT } from './lib/ds-facts.mjs';
import { byRoot, main } from './lib/findings.mjs';
import { attributeOf, bindingsOf, calleeOf, functionsIn, isFunction, nodesOf, ownNodesOf, parseSource } from './lib/js-ast.mjs';
import { openRatchet } from './lib/ratchet.mjs';
import { countedFindings, recordFall } from './lib/ratcheted-rules.mjs';
import { trackedSources } from './lib/tracked-sources.mjs';

export { REPO_ROOT };
export const BASELINE = 'scripts/baselines/interaction-code.json';
const ratchetFor = (repoRoot) => openRatchet({ file: BASELINE, repoRoot });
const NAME = 'check:interaction-code';

const ROOTS = ['design-system/src', ...CONSUMER_ROOTS];
const SOURCE = /\.(?:jsx?|tsx?|mjs|mdx)$/;
const TEST = /\.(?:test|spec)\.[jt]sx?$|\.d\.ts$|\/__fixtures__\//;
/** Files that may set a class and are not themselves judged. */
const UNJUDGED = /\.stories\.[jt]sx$|\.mdx$|^design-system\/src\/storybook-docs\/chrome\//;
const SCREENS = [...CONSUMER_ROOTS, FLOWS_ROOT, SCREENS_ROOT];

const at = (rule, node, message) => ({ rule, line: node.loc.start.line, message });
const isNullish = (node) =>
  !node || node.type === 'NullLiteral' || (node.type === 'Identifier' && node.name === 'undefined') || (node.type === 'UnaryExpression' && node.operator === 'void');

/* ---------------------------------------------------------------- dead-class */

/**
 * The PLUS classes a file looks up and the ones it sets. A class written after
 * a dot is a lookup; any other is one set. `open` marks a name cut short by
 * `${…}` or left for a `+`, which stands for every name that starts with it.
 */
export function classesIn({ path, text }, program) {
  const lookups = [];
  const set = [];
  const read = (string, node, cut) => {
    // `[class*="plus-tag"]` looks a class up without a dot.
    if (/\[class[*^$~|]?=/.test(string)) return;
    for (const m of string.matchAll(/(?<![\w-])(\.?)(plus-[\w-]*)/g)) {
      const open = m[2].endsWith('-') || (cut && m.index + m[0].length === string.length);
      if (m[1]) lookups.push({ name: m[2], open, line: node.loc.start.line });
      else set.push({ name: m[2], open });
    }
  };
  if (path.endsWith('.mdx')) {
    read(text, null, false);
    return { lookups: [], set };
  }
  for (const node of nodesOf(program)) {
    if (node.type === 'StringLiteral') read(node.value, node, false);
    if (node.type === 'TemplateLiteral') node.quasis.forEach((quasi, i) => read(quasi.value.cooked ?? '', quasi, i < node.expressions.length));
  }
  return { lookups, set };
}

/** Lookups, from every file, of a class no file sets. */
function deadClasses(files) {
  const names = new Set();
  const starts = [];
  for (const { set } of files) for (const { name, open } of set) (open ? starts.push(name) : names.add(name));
  const isSet = ({ name, open }) =>
    names.has(name) || starts.some((start) => name.startsWith(start) || (open && start.startsWith(name))) || (open && [...names].some((full) => full.startsWith(name)));
  return files.flatMap(({ file, lookups }) =>
    lookups.filter((lookup) => !isSet(lookup)).map(({ name, line }) => ({ rule: 'dead-class', file, line, message: `looks for \`.${name}\`, and nothing sets that class` })),
  );
}

/* ---------------------------------------------------------------- held-click */

const ASKS_KEYS = new Set(['metaKey', 'ctrlKey', 'isPlainClick', 'onPlainClick']);

/** Whether a link's click handler takes the click from the browser and acts on it, held keys included. */
function takesHeldClicks(fn) {
  let prevents = false;
  let acts = false;
  for (const node of ownNodesOf(fn)) {
    if (node.type === 'Identifier' && ASKS_KEYS.has(node.name)) return false;
    if (/CallExpression$/.test(node.type)) {
      const name = calleeOf(node);
      if (name === 'preventDefault') prevents = true;
      else if (name !== 'stopPropagation') acts = true;
    }
  }
  return prevents && acts;
}

function heldClicks(element, bindings) {
  const onClick = attributeOf(element, 'onClick')?.value?.expression;
  if (!onClick || !attributeOf(element, 'href')) return [];
  return functionsIn(onClick, bindings).some(takesHeldClicks)
    ? [at('held-click', attributeOf(element, 'onClick'), 'this link stops every click, Cmd, Ctrl and Shift included: use `onPlainClick` or check the held keys, or make it a Button if it goes nowhere')]
    : [];
}

/* ------------------------------------------------------------ silent-failure */

const awaits = (block) => nodesOf(block, (node) => !isFunction(node)).some((node) => node.type === 'AwaitExpression');

const isBareReturn = (node) => node?.type === 'ReturnStatement' && isNullish(node.argument);

/** Whether `test` asks if `name` has no value: `!name`, `name == null`, `name === undefined`. */
const asksIfEmpty = (test, name) =>
  (test.type === 'UnaryExpression' && test.operator === '!' && test.argument.name === name) ||
  (test.type === 'BinaryExpression' && /^===?$/.test(test.operator) && test.left.name === name && isNullish(test.right));

/**
 * Whether the function stops without a word when `statement` left nothing: it
 * puts null in place of the answer, and a later line returns bare on that null.
 */
const leavesNull = (statement, around) =>
  statement.type === 'ExpressionStatement' &&
  statement.expression.type === 'AssignmentExpression' &&
  isNullish(statement.expression.right) &&
  around.some((node) => {
    if (node.type !== 'IfStatement' || node.start < statement.end || !asksIfEmpty(node.test, statement.expression.left.name)) return false;
    return isBareReturn(node.consequent.type === 'BlockStatement' ? node.consequent.body[0] : node.consequent);
  });

/** @param {object[]} around every node of the function (or module) the `try` is in */
function silentTry(node, around) {
  if (node.type !== 'TryStatement' || !node.handler || !awaits(node.block)) return [];
  const { body } = node.handler.body;
  if (!body.every((statement) => (statement.type === 'ReturnStatement' && !statement.argument) || leavesNull(statement, around))) return [];
  return [at('silent-failure', node.handler, 'what was awaited failed, and nobody is told: show what didn’t happen, or hand the failure on')];
}

function silentCatch(node) {
  if (calleeOf(node) !== 'catch' || !/MemberExpression$/.test(node.callee.type) || !isFunction(node.arguments[0])) return [];
  const { body } = node.arguments[0];
  if (body.type !== 'BlockStatement' || body.body.length) return [];
  return [at('silent-failure', node.callee.property, 'this catch drops the failure: show what didn’t happen, or hand the failure on')];
}

/* ----------------------------------------------------------------- half-word */

const TEXT_FIELD = /^(?:input|textarea|TextField|TextArea|SearchField)$/;
const WORDLESS = new Set(['number', 'date', 'time', 'month', 'week', 'range', 'color', 'checkbox', 'radio', 'file', 'button', 'submit']);
const COMPOSING_KEY = 229;

function halfWords(element, bindings) {
  if (!TEXT_FIELD.test(element.name.name ?? '') || WORDLESS.has(attributeOf(element, 'type')?.value?.value)) return [];
  const handler = attributeOf(element, 'onKeyDown') ?? attributeOf(element, 'onKeyDownCapture');
  return functionsIn(handler?.value?.expression, bindings).some((fn) => {
    const nodes = ownNodesOf(fn);
    return (
      nodes.some((node) => node.type === 'StringLiteral' && /^(?:Enter|Escape)$/.test(node.value)) &&
      !nodes.some((node) => (node.type === 'Identifier' && node.name === 'isComposing') || (node.type === 'NumericLiteral' && node.value === COMPOSING_KEY))
    );
  })
    ? [at('half-word', handler, 'this field takes Enter or Escape while a word is still being typed: return early on `isComposing(event)` from `@ui-sdk/core`')]
    : [];
}

/* ------------------------------------------------------------- refilled-form */

/** Whether `node` is read as a record: spread, passed on, handed over whole, or asked for a field other than its id. */
function copiesRecord(argument, record) {
  if (argument.type === 'Identifier') return argument.name === record;
  for (const node of nodesOf(argument, (n) => !isFunction(n))) {
    if (node.type === 'SpreadElement' && node.argument.name === record) return true;
    if (/CallExpression$/.test(node.type) && node.arguments.some((a) => a.name === record)) return true;
    if (node.type === 'ObjectExpression' && node.properties.some((p) => p.value?.type?.endsWith('MemberExpression') && p.value.object.name === record)) return true;
  }
  return false;
}

/** The names a component is given: its parameters, destructured or not. */
function givenNames(program) {
  const names = new Set();
  for (const fn of nodesOf(program)) {
    if (!isFunction(fn)) continue;
    for (const param of fn.params) {
      if (param.type !== 'ObjectPattern') continue;
      for (const property of param.properties) names.add(property.value?.left?.name ?? property.value?.name);
    }
  }
  return names;
}

function refilledForms(node, given) {
  if (calleeOf(node) !== 'useEffect' || !isFunction(node.arguments[0]) || node.arguments[1]?.type !== 'ArrayExpression') return [];
  const records = node.arguments[1].elements.filter((dep) => dep?.type === 'Identifier' && given.has(dep.name)).map((dep) => dep.name);
  const refill = ownNodesOf(node.arguments[0]).find(
    (call) => /^set[A-Z]/.test(calleeOf(call) ?? '') && call.callee.type === 'Identifier' && call.arguments[0] && records.some((record) => {
      const argument = call.arguments[0];
      // `setOpen(open)` follows a flag; a record is told by its fields being read or copied.
      return argument.type !== 'Identifier' && copiesRecord(argument, record);
    }),
  );
  return refill ? [at('refilled-form', refill, 'this effect copies the record into state again whenever a new copy arrives, over what was typed: fill once per record id')] : [];
}

/* --------------------------------------------------------------------- run */

function handlerFaults(file, program) {
  const bindings = bindingsOf(program);
  const given = SCREENS.some((root) => file.startsWith(`${root}/`)) ? givenNames(program) : null;
  return nodesOf(program).flatMap((node) => {
    if (node.type === 'JSXOpeningElement') return [...heldClicks(node, bindings), ...halfWords(node, bindings)];
    if (isFunction(node)) {
      const own = ownNodesOf(node);
      return own.flatMap((inner) => silentTry(inner, own));
    }
    return [...silentCatch(node), ...(given ? refilledForms(node, given) : [])];
  });
}

/** @returns {{rule: string, file: string, line: number, message: string}[]} every fault, baseline aside */
export const faultsIn = byRoot((repoRoot) => {
  const classes = [];
  const faults = [];
  for (const source of trackedSources(repoRoot, ROOTS, SOURCE, { untracked: true })) {
    const { path: file } = source;
    if (TEST.test(file)) continue;
    // Each tree is asked everything and let go: holding them all costs seconds.
    const program = file.endsWith('.mdx') ? null : parseSource(source);
    const { lookups, set } = classesIn(source, program);
    classes.push({ file, set, lookups: UNJUDGED.test(file) ? [] : lookups });
    if (!UNJUDGED.test(file)) faults.push(...handlerFaults(file, program).map((fault) => ({ ...fault, file })));
  }
  return [...faults, ...deadClasses(classes)].sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line);
});

/** @returns {import('./lib/findings.mjs').Finding[]} */
export function run({ repoRoot = REPO_ROOT } = {}) {
  return countedFindings({ faults: faultsIn(repoRoot), ratchet: ratchetFor(repoRoot), update: `npm run ${NAME} -- --update` });
}

export const summary = ({ repoRoot = REPO_ROOT } = {}) => `${faultsIn(repoRoot).length} recorded fault(s), each with its ticket; none new`;

export const REMEDY = '  -> each line says what to do. Why each rule holds, and what passes, is in the header of scripts/check-interaction-code.mjs.';

main(import.meta.url, NAME, {
  run,
  summary,
  remedy: REMEDY,
  flags: { '--update': () => recordFall({ name: NAME, faults: faultsIn(REPO_ROOT), ratchet: ratchetFor(REPO_ROOT) }) },
});
