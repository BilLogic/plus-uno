#!/usr/bin/env node
/**
 * `npm run check:interaction-code` — mistakes a person meets as a broken press,
 * each held to the form source alone can prove. Six are in handlers and
 * effects, here; five are in how one PLUS part is written, in
 * `lib/part-faults.mjs`. Where a form can't be told from good code it passes,
 * and is listed as missed.
 *
 *   dead-class       A `.plus-*` class looked up in code that nothing sets, so
 *                    what depended on finding it never runs.
 *     passes         A class set on a template's start (`plus-tag--${tone}` sets
 *                    every `plus-tag--*`), in a story or on a docs page.
 *     misses         A name tested as text (`className.includes('plus-x')`).
 *
 *   held-click       A link with an `href` whose `onClick` calls
 *                    `preventDefault()` and, in the same branch, acts, without
 *                    asking about held keys: Cmd, Ctrl and Shift click open
 *                    nothing. A link that only saves is a Button.
 *     passes         A placeholder that only prevents; a branch that prevents
 *                    and stops; a link that moves focus or scrolls on this page;
 *                    a handler that reads `metaKey` or `ctrlKey`, or calls a
 *                    helper named for it (`isPlainClick`, `isModifiedClick`).
 *     misses         An `href` in a spread, a handler from another file, and one
 *                    that prevents and acts in different branches.
 *
 *   silent-failure   An awaited failure nobody hears: a `catch` that is empty or
 *                    only logs, with nothing after it that could tell; one that
 *                    puts null in place of the answer for a later line to return
 *                    on; and `save().catch(() => {})` as a statement.
 *     passes         A `try` with no `await`, such as reading storage; any catch
 *                    with code after it; a value handed on; an animation or a
 *                    sound (`.finished`, `.play()`, `.resume()`).
 *     misses         `.then(ok, () => {})`, `.catch(() => null)`, a catch with
 *                    unrelated code after it, and a save callback whose promise
 *                    is dropped: most `on*` callbacks only notify.
 *
 *   half-word        Enter or Escape read in a text field's `onKeyDown` without
 *                    `isComposing(event)`: the Enter that finishes a Japanese,
 *                    Chinese or Korean word sends the form.
 *     passes         A field that takes no words (`type="number"`), a shortcut
 *                    with Cmd or Ctrl, and anything that is not a text field.
 *     misses         `onKeyUp`, a key read by number, a field from another file.
 *
 *   refilled-form    An effect keyed on a whole record that copies it, or a field
 *                    of it, into state the person can also change: any new copy
 *                    of the record overwrites what they typed.
 *     passes         An effect keyed on the record's id; one that asks anything
 *                    else first (`if (dirty) return`, `if (last === tutor.id)`);
 *                    state only the effect sets; a value put into words
 *                    (`String(count)`). Read in Flows, Screens and
 *                    prototypes: a component's field follows its `value`.
 *     misses         `setValue(record)`, which looks like following a flag, and
 *                    a record read off `props`.
 *
 *   flag-off-screen  A FlagGroup in a Flow with `containerPosition="absolute"`:
 *                    its Flags sit in the page's content, off the screen once
 *                    the page scrolls or is wider than the window.
 *     passes         One inside a Modal, or in a `*Modal.jsx`: the Modal is its
 *                    stage.
 *
 *   one-item-menu    A DropdownMenu on a screen that always holds one action: two
 *                    presses for a thing one button in words does in one.
 *     passes         A table row's menu, told by a label built for its row
 *                    ("Actions for Ana"); items that may come or go, or that
 *                    are not plain actions.
 *     misses         A menu whose trigger or items come from elsewhere.
 *
 *   worded-dismiss   A SectionMessage action called Dismiss, in place of its own
 *                    corner ×.
 *     misses         Actions from another file, and the word built or renamed.
 *
 *   lost-warning     A warning or danger SectionMessage in a Modal that can be
 *                    dismissed: one press hides why, and the choice stays.
 *     passes         One on a page; a `dismissible` or an `appearance` that is
 *                    worked out.
 *     misses         A Modal's content written as a part of its own.
 *
 *   unsorted-table   A DynamicTable on a screen with sortable heads and no order
 *                    to open in, always or in one of its views.
 *     passes         One whose page holds `sortKey`; a head that can't be followed.
 *     misses         A page whose own sort starts empty.
 *
 *   unsaid-save      A SaveAndExit on a screen with no `saved`, so nobody hears it
 *                    was kept.
 *     misses         A way out drawn by hand, and a `saved` that is never true.
 *
 * WHERE. `design-system/src` and `prototypes`, without tests, stories and the
 * docs site's own chrome.
 *
 * THE RATCHET. `scripts/baselines/interaction-code.json` holds a count per
 * `<rule> <path>` and a reason: the ticket that fixes it, or `not a fault:` and
 * why, for good code a rule can't tell. A count may fall and never rise; a file
 * it does not hold starts at zero. When the last one in a file is fixed,
 * `npm run regenerate` removes the entry.
 */
import { REPO_ROOT } from './lib/corpus.mjs';
import { CONSUMER_ROOTS, FLOWS_ROOT, SCREENS_ROOT } from './lib/ds-facts.mjs';
import { byRoot, main } from './lib/findings.mjs';
import { attributeOf, bindingsOf, calleeOf, childrenOf, followed, functionsIn, isFunction, isNothing, nodesOf, ownNodesOf, parseSource, returnsOf } from './lib/js-ast.mjs';
import { openRatchet } from './lib/ratchet.mjs';
import { partFaults } from './lib/part-faults.mjs';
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
const isNullish = (node) => isNothing(node) || node.type === 'NullLiteral';
const isCall = (node) => /CallExpression$/.test(node?.type ?? '');
/** The string an attribute is given, in quotes or in braces. */
const textOf = (attribute) => attribute?.value?.value ?? attribute?.value?.expression?.value;
/** The functions an attribute hands over, each followed through one that only calls it. */
const handlersOf = (attribute, bindings) => functionsIn(attribute?.value?.expression, bindings).flatMap((fn) => followed(fn, bindings));

/* ---------------------------------------------------------------- dead-class */

/** Calls that look a class up by its bare name. */
const isLookup = (node) => calleeOf(node) === 'getElementsByClassName' || (calleeOf(node) === 'contains' && node.callee.object?.property?.name === 'classList');

/**
 * The PLUS classes a file looks up and the ones it sets. A class written after
 * a dot, or handed to `classList.contains`, is a lookup; any other is one set. `open` marks a name cut short by
 * `${…}` or left for a `+`, which stands for every name that starts with it.
 */
export function classesIn({ path, text }, program) {
  const lookups = [];
  const set = [];
  const read = (string, node, cut, asked = false) => {
    // `[class*="plus-tag"]` looks a class up without a dot.
    if (/\[class[*^$~|]?=/.test(string)) return;
    for (const m of string.matchAll(/(\.?)(?<![\w-])(plus-[\w-]*)/g)) {
      const open = m[2].endsWith('-') || (cut && m.index + m[0].length === string.length);
      if (m[1] || asked) lookups.push({ name: m[2], open, line: node.loc.start.line });
      else set.push({ name: m[2], open });
    }
  };
  if (path.endsWith('.mdx')) {
    read(text, null, false);
    return { lookups: [], set };
  }
  const nodes = nodesOf(program);
  const asked = new Set(nodes.filter((node) => isCall(node) && isLookup(node)).flatMap((node) => node.arguments));
  for (const node of nodes) {
    if (node.type === 'StringLiteral') read(node.value, node, false, asked.has(node));
    if (node.type === 'TemplateLiteral') node.quasis.forEach((quasi, i) => read(quasi.value.cooked ?? '', quasi, i < node.expressions.length, asked.has(node)));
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

const ASKS_KEYS = /^(?:metaKey|ctrlKey)$|(?:plain|modified)(?:Click|Press|Event)/i;
/** Calls that go nowhere, or stay on this page: a skip link focuses its target. */
const HARMLESS = new Set(['preventDefault', 'stopPropagation']);
const STAYS_HERE = new Set(['focus', 'scrollIntoView', 'scrollTo']);

/** `location.href = …`, `window.location = …`. */
const goesElsewhere = (node) => node.type === 'AssignmentExpression' && nodesOf(node.left).some((part) => part.type === 'Identifier' && part.name === 'location');

/** Whether a link's click handler takes the click from the browser and acts on it, held keys included. */
function takesHeldClicks(fn) {
  const own = ownNodesOf(fn);
  if (own.some((node) => node.type === 'Identifier' && ASKS_KEYS.test(node.name))) return false;
  if (own.some((node) => STAYS_HERE.has(calleeOf(node)))) return false;
  const prevents = (statement) => calleeOf(statement.expression ?? statement) === 'preventDefault';
  // Only what runs in the branch that prevents: `if (locked) { prevent; return; } track();` leaves a working link alone.
  return own.some(
    (node) =>
      node.type === 'BlockStatement' &&
      node.body.some(prevents) &&
      node.body
        .filter((statement) => !prevents(statement))
        .flatMap((statement) => nodesOf(statement, (inner) => !isFunction(inner)))
        .some((inner) => goesElsewhere(inner) || (isCall(inner) && !HARMLESS.has(calleeOf(inner)))),
  );
}

function heldClicks(element, bindings) {
  const onClick = attributeOf(element, 'onClick');
  if (!onClick || !attributeOf(element, 'href')) return [];
  return handlersOf(onClick, bindings).some(takesHeldClicks)
    ? [at('held-click', onClick, 'this link stops every click, Cmd, Ctrl and Shift included: check the held keys first, or make it a Button if it goes nowhere')]
    : [];
}

/* ------------------------------------------------------------ silent-failure */

const awaits = (block) => nodesOf(block, (node) => !isFunction(node)).some((node) => node.type === 'AwaitExpression');

const isBareReturn = (node) => node?.type === 'ReturnStatement' && isNullish(node.argument);
const isLog = (node) => isCall(node) && node.callee.object?.name === 'console';
/** A catch, or a handler, that is empty or only writes to the console. */
const onlyLogs = (statements) => statements.every((statement) => isLog(statement.expression ?? statement));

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

/** Whether nothing in the function runs after `node`, so nothing later can tell. */
function endsWith(fn, node) {
  let here = fn.body;
  while (here !== node) {
    if (/^(?:For|While|DoWhile|Switch)/.test(here.type)) return false;
    const next = (here.type === 'BlockStatement' ? here.body.slice(-1) : childrenOf(here)).find((child) => child.start <= node.start && node.end <= child.end);
    if (!next) return false;
    here = next;
  }
  return true;
}

function silentTry(node, fn, around) {
  if (node.type !== 'TryStatement' || !node.handler || !awaits(node.block)) return [];
  const { body } = node.handler.body;
  const stops = body.filter((statement) => (statement.type === 'ReturnStatement' && !statement.argument) || leavesNull(statement, around));
  if (!onlyLogs(body.filter((statement) => !stops.includes(statement)))) return [];
  if (!stops.length && !endsWith(fn, node)) return [];
  return [at('silent-failure', node.handler, 'what was awaited failed, and nobody is told: show what didn’t happen, or hand the failure on')];
}

/** A promise whose failure is no news to a person. */
const UNHEARD = new Set(['finished', 'play', 'resume']);

/** `save().catch(() => {})` as a statement of its own: nothing takes what it hands on. */
function silentCatch(statement) {
  if (statement.type !== 'ExpressionStatement') return [];
  const node = /^(?:Await|Unary)Expression$/.test(statement.expression.type) ? statement.expression.argument : statement.expression;
  const promise = calleeOf(node) === 'catch' ? node.callee.object : null;
  if (!promise || UNHEARD.has(promise.property?.name) || UNHEARD.has(calleeOf(promise)) || !isCall(promise)) return [];
  const [handler] = node.arguments;
  const drops = isFunction(handler)
    ? handler.body.type === 'BlockStatement' ? onlyLogs(handler.body.body) : isLog(handler.body) || isNothing(handler.body)
    : handler?.name === 'noop' || handler?.object?.name === 'console';
  return drops ? [at('silent-failure', node.callee.property, 'this catch drops the failure: show what didn’t happen, or hand the failure on')] : [];
}

/* ----------------------------------------------------------------- half-word */

const TEXT_FIELD = /^(?:input|textarea|TextField|TextArea|SearchField)$/;
const WORDLESS = new Set(['number', 'date', 'time', 'month', 'week', 'range', 'color', 'checkbox', 'radio', 'file', 'button', 'submit']);
const COMPOSING_KEY = 229;

function halfWords(element, bindings) {
  if (!TEXT_FIELD.test(element.name.name ?? '') || WORDLESS.has(textOf(attributeOf(element, 'type')))) return [];
  const handler = attributeOf(element, 'onKeyDown') ?? attributeOf(element, 'onKeyDownCapture');
  return handlersOf(handler, bindings).some((fn) => {
    const nodes = ownNodesOf(fn);
    return (
      nodes.some((node) => node.type === 'StringLiteral' && /^(?:Enter|Escape)$/.test(node.value)) &&
      !nodes.some((node) => (node.type === 'Identifier' && /^(?:isComposing|metaKey|ctrlKey)$/.test(node.name)) || (node.type === 'NumericLiteral' && node.value === COMPOSING_KEY))
    );
  })
    ? [at('half-word', handler, 'this field takes Enter or Escape while a word is still being typed: return early on `isComposing(event)` from `@ui-sdk/core`')]
    : [];
}

/* ------------------------------------------------------------- refilled-form */

const readsOnly = (test, record) => nodesOf(test).every((node) => node.type !== 'Identifier' || node.name === record || node.name === 'undefined') && !nodesOf(test).some((node) => /MemberExpression$/.test(node.type));

/** Turns a plain value into words or a number, so what it is handed is no record. */
const WRITES_A_VALUE = /^(?:String|Number|Boolean|parse\w*|format\w*)$/;

/** Whether an argument copies `record`, whole or by a field other than its id. */
function copiesRecord(argument, record) {
  const isRecord = (node) => node?.type === 'Identifier' && node.name === record;
  const isField = (node) => /MemberExpression$/.test(node?.type ?? '') && isRecord(node.object) && node.property.name !== 'id';
  if (isField(argument)) return true;
  if (isFunction(argument)) return returnsOf(argument).some((value) => copiesRecord(value, record));
  if (/^(?:Logical|Conditional)Expression$/.test(argument.type)) return childrenOf(argument).some((side) => copiesRecord(side, record));
  if (isCall(argument)) return !WRITES_A_VALUE.test(calleeOf(argument) ?? '') && argument.arguments.some(isRecord);
  return argument.type === 'ObjectExpression' && argument.properties.some((p) => (p.type === 'SpreadElement' ? isRecord(p.argument) : isField(p.value)));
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

/** Every time each setter is named, so state only an effect sets is told from state a person changes. */
const isSetter = (node) => node.type === 'Identifier' && /^set[A-Z]/.test(node.name);

function refilledForms(node, given, setters) {
  if (!/^use(?:Layout)?Effect$/.test(calleeOf(node) ?? '') || !isFunction(node.arguments[0]) || node.arguments[1]?.type !== 'ArrayExpression') return [];
  const [effect, deps] = node.arguments;
  const own = ownNodesOf(effect);
  const inside = nodesOf(effect).filter(isSetter);
  const record = deps.elements.find((dep) => {
    if (dep?.type !== 'Identifier' || !given.has(dep.name)) return false;
    // Any question but "is there a record?" may be the one that keeps what was typed.
    if (own.some((inner) => inner.type === 'IfStatement' && !readsOnly(inner.test, dep.name))) return false;
    return own.some((call) => isCall(call) && isSetter(call.callee) && call.arguments[0] && copiesRecord(call.arguments[0], dep.name) && isChangedElsewhere(call.callee.name, inside, setters));
  });
  return record ? [at('refilled-form', node, `this effect copies \`${record.name}\` into state again whenever a new copy arrives, over what was typed: fill once per record id`)] : [];
}

/** The setter is named somewhere besides its declaration and this effect. */
const isChangedElsewhere = (name, inside, setters) =>
  setters.filter((setter) => setter.name === name).length - inside.filter((setter) => setter.name === name).length > 1;

/* ----------------------------------------------------------- flag-off-screen */

/** FlagGroups placed in the page's content, outside any Modal of the file. */
function flagsOffScreen(program) {
  const found = [];
  const visit = (node) => {
    if (node.type === 'JSXElement') {
      const { openingElement } = node;
      if (openingElement.name.name === 'Modal') return;
      const place = openingElement.name.name === 'FlagGroup' ? attributeOf(openingElement, 'containerPosition') : null;
      if (textOf(place) === 'absolute') found.push(at('flag-off-screen', place, 'these Flags sit in the page\'s content, not on the screen: leave out `containerPosition`'));
    }
    childrenOf(node).forEach(visit);
  };
  visit(program);
  return found;
}

/* --------------------------------------------------------------------- run */

function handlerFaults(file, program) {
  const bindings = bindingsOf(program);
  const isScreen = SCREENS.some((root) => file.startsWith(`${root}/`));
  const given = isScreen ? givenNames(program) : null;
  const nodes = nodesOf(program);
  const setters = isScreen ? nodes.filter(isSetter) : [];
  const faults = nodes.flatMap((node) => {
    if (node.type === 'JSXOpeningElement') return [...heldClicks(node, bindings), ...halfWords(node, bindings)];
    if (isFunction(node)) {
      const own = ownNodesOf(node);
      return own.flatMap((inner) => silentTry(inner, node, own));
    }
    return [...silentCatch(node), ...(isScreen ? refilledForms(node, given, setters) : [])];
  });
  return [...faults, ...partFaults(nodes, { bindings, isScreen }), ...(file.startsWith(`${FLOWS_ROOT}/`) && !file.endsWith('Modal.jsx') ? flagsOffScreen(program) : [])];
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

export const summary = ({ repoRoot = REPO_ROOT } = {}) => `${faultsIn(repoRoot).length} recorded fault(s); none new`;

export const REMEDY = '  -> each line says what to do. Why each rule holds, and what passes, is in the header of scripts/check-interaction-code.mjs.';

main(import.meta.url, NAME, {
  run,
  summary,
  remedy: REMEDY,
  flags: { '--update': () => recordFall({ name: NAME, faults: faultsIn(REPO_ROOT), ratchet: ratchetFor(REPO_ROOT) }) },
});
