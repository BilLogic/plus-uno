/**
 * Parsed JavaScript and JSX, for the checks that ask what a handler DOES
 * rather than which words a file holds.
 *
 * The parser is `@babel/parser`, a root devDependency the harness job installs
 * among its pinned packages. Without it, or on a file it can't read, this
 * throws: a check never passes a file it did not read.
 */
import { createRequire } from 'node:module';

let babel;
function parser() {
  if (babel) return babel;
  try {
    babel = createRequire(import.meta.url)('@babel/parser');
  } catch (error) {
    throw new Error(`cannot load @babel/parser: run \`npm ci\` at the repo root. (${error.message.split('\n')[0]})`);
  }
  return babel;
}

/** @returns {import('@babel/types').Program} the file's program node, with `loc` on every node */
export function parseSource({ path, text }) {
  try {
    return parser().parse(text, {
      sourceType: 'module',
      // `<T>(x: T) => x` is TypeScript in a `.ts` file and a broken tag where JSX is on.
      plugins: [...(path.endsWith('.ts') ? [] : ['jsx']), ...(/\.tsx?$/.test(path) ? ['typescript'] : [])],
    }).program;
  } catch (error) {
    throw new Error(`${path} does not parse: ${error.message}`);
  }
}

const SKIPPED_KEYS = new Set(['type', 'start', 'end', 'loc', 'extra', 'leadingComments', 'trailingComments', 'innerComments']);

/** A node's children, in source order. */
export function childrenOf(node) {
  const out = [];
  for (const key in node) {
    const value = node[key];
    if (value === null || typeof value !== 'object' || SKIPPED_KEYS.has(key)) continue;
    if (Array.isArray(value)) {
      for (const child of value) if (typeof child?.type === 'string') out.push(child);
    } else if (typeof value.type === 'string') out.push(value);
  }
  return out;
}

/** Every node under `node`, itself first. Where `into(node)` is false the node is listed and not entered. */
export function nodesOf(node, into = () => true) {
  const out = [];
  const visit = (here) => {
    out.push(here);
    if (into(here)) childrenOf(here).forEach(visit);
  };
  visit(node);
  return out;
}

export const isFunction = (node) =>
  /^(?:FunctionDeclaration|FunctionExpression|ArrowFunctionExpression|ObjectMethod|ClassMethod)$/.test(node?.type ?? '');

/** What runs when `fn` is called: its nodes, leaving out the bodies of functions inside it. */
export const ownNodesOf = (fn) => nodesOf(fn.body, (node) => !isFunction(node));

const SCOPE = /^(?:Program|BlockStatement|For\w*Statement|CatchClause|SwitchStatement)$/;

/**
 * What each name stands for, read by where it is used: two functions may each
 * have their own `save`, and a parameter hides a function of the same name.
 * @returns {{ get: (identifier: object) => object[] }} the values the name is declared with, none for a parameter or an import
 */
export function bindingsOf(program) {
  const declared = new Map();
  const add = (name, value, scope) => declared.set(name, [...(declared.get(name) ?? []), { value, start: scope.start, end: scope.end }]);
  const addAll = (pattern, scope) => nodesOf(pattern).forEach((node) => node.type === 'Identifier' && add(node.name, null, scope));
  const visit = (node, scope) => {
    if (node.type === 'VariableDeclarator') {
      if (node.id.type === 'Identifier') add(node.id.name, node.init ?? null, scope);
      else addAll(node.id, scope);
    }
    if (node.type === 'FunctionDeclaration' && node.id) add(node.id.name, node, scope);
    if (isFunction(node)) node.params.forEach((param) => addAll(param, node));
    const inner = isFunction(node) || SCOPE.test(node.type) ? node : scope;
    childrenOf(node).forEach((child) => visit(child, inner));
  };
  visit(program, program);
  return {
    get({ name, start }) {
      const seen = (declared.get(name) ?? []).filter((entry) => entry.start <= start && start < entry.end);
      const nearest = Math.max(...seen.map((entry) => entry.start));
      return seen.filter((entry) => entry.start === nearest && entry.value).map((entry) => entry.value);
    },
  };
}

/** What a function hands back, wherever it returns. */
export const returnsOf = (fn) =>
  fn.body.type === 'BlockStatement' ? ownNodesOf(fn).filter((node) => node.type === 'ReturnStatement' && node.argument).map((node) => node.argument) : [fn.body];

/**
 * The functions an expression can hand over: written in place, behind a
 * condition, in `useCallback`, named in this file, or returned by a function of
 * this file (`onClick={open(id)}`).
 */
export function functionsIn(node, bindings, seen = new Set()) {
  if (!node || seen.has(node)) return [];
  seen.add(node);
  const go = (next) => functionsIn(next, bindings, seen);
  if (isFunction(node)) return [node];
  if (node.type === 'ConditionalExpression') return [...go(node.consequent), ...go(node.alternate)];
  if (node.type === 'LogicalExpression') return [...go(node.left), ...go(node.right)];
  if (node.type === 'Identifier') return bindings.get(node).flatMap(go);
  if (node.type !== 'CallExpression') return [];
  if (calleeOf(node) === 'useCallback') return go(node.arguments[0]);
  if (node.callee.type !== 'Identifier') return [];
  return go(node.callee).flatMap(returnsOf).filter((value) => value.type !== 'Identifier').flatMap(go);
}

/** A function that only calls another one of this file is that one: `(event) => open(event)`. */
export function followed(fn, bindings) {
  const only = fn.body.type !== 'BlockStatement' ? fn.body : fn.body.body.length === 1 ? fn.body.body[0].expression ?? fn.body.body[0].argument : null;
  const called = /CallExpression$/.test(only?.type ?? '') && only.callee.type === 'Identifier' ? functionsIn(only.callee, bindings) : [];
  return called.length ? called : [fn];
}

/**
 * What an expression can be, followed behind a condition, through `useMemo` and
 * through names of this file. A value it can't follow, such as an import, comes
 * back as it stands, so a caller can tell it from nothing.
 */
export function valuesIn(node, bindings, seen = new Set()) {
  if (!node || seen.has(node)) return [];
  seen.add(node);
  const go = (next) => valuesIn(next, bindings, seen);
  if (node.type === 'JSXExpressionContainer') return go(node.expression);
  if (node.type === 'ConditionalExpression') return [...go(node.consequent), ...go(node.alternate)];
  if (node.type === 'LogicalExpression') return node.operator === '&&' ? go(node.right) : [...go(node.left), ...go(node.right)];
  if (calleeOf(node) === 'useMemo' && isFunction(node.arguments[0])) return returnsOf(node.arguments[0]).flatMap(go);
  const named = node.type === 'Identifier' ? bindings.get(node) : [];
  return named.length ? named.flatMap(go) : [node];
}

/** Every name a parameter gives, destructured or with a default. */
export function namesIn(pattern) {
  if (!pattern) return [];
  if (pattern.type === 'Identifier') return [pattern.name];
  if (pattern.type === 'AssignmentPattern') return namesIn(pattern.left);
  if (pattern.type === 'RestElement') return namesIn(pattern.argument);
  if (pattern.type === 'ObjectPattern') return pattern.properties.flatMap((property) => namesIn(property.value ?? property));
  return pattern.type === 'ArrayPattern' ? pattern.elements.flatMap(namesIn) : [];
}

/** No value at all: nothing written, `undefined` or `void 0`. */
export const isNothing = (node) =>
  !node || (node.type === 'Identifier' && node.name === 'undefined') || (node.type === 'UnaryExpression' && node.operator === 'void');

/** The property of an object literal written as `key: value` or `key() {}`, by name. */
export const propertyOf = (object, name) =>
  object.properties.find((property) => property.key && !property.computed && (property.key.name ?? property.key.value) === name);

/** A JSX attribute's node, by name. */
export const attributeOf = (element, name) => element.attributes.find((attribute) => attribute.name?.name === name);

/** What a call calls: `save` for `save()`, `props.save()` and `props.save?.()`. */
export const calleeOf = (node) => (/CallExpression$/.test(node.type) ? node.callee.name ?? node.callee.property?.name ?? null : null);
