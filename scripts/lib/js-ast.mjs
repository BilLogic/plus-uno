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
      plugins: ['jsx', ...(/\.tsx?$/.test(path) ? ['typescript'] : [])],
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

/** Every `const name = value` and `function name` in the program, by name: name -> values. */
export function bindingsOf(program) {
  const out = new Map();
  const add = (name, node) => out.set(name, [...(out.get(name) ?? []), node]);
  for (const node of nodesOf(program)) {
    if (node.type === 'VariableDeclarator' && node.id.type === 'Identifier' && node.init) add(node.id.name, node.init);
    if (node.type === 'FunctionDeclaration' && node.id) add(node.id.name, node);
  }
  return out;
}

/** The functions an expression can hand over: written in place, behind a condition, in `useCallback`, or named in this file. */
export function functionsIn(node, bindings, seen = new Set()) {
  if (!node) return [];
  const go = (next) => functionsIn(next, bindings, seen);
  if (isFunction(node)) return [node];
  if (node.type === 'ConditionalExpression') return [...go(node.consequent), ...go(node.alternate)];
  if (node.type === 'LogicalExpression') return [...go(node.left), ...go(node.right)];
  if (node.type === 'CallExpression' && node.callee.name === 'useCallback') return go(node.arguments[0]);
  if (node.type === 'Identifier' && !seen.has(node.name)) {
    seen.add(node.name);
    return (bindings.get(node.name) ?? []).flatMap(go);
  }
  return [];
}

/** The property of an object literal written as `key: value` or `key() {}`, by name. */
export const propertyOf = (object, name) =>
  object.properties.find((property) => property.key && !property.computed && (property.key.name ?? property.key.value) === name);

/** A JSX attribute's node, by name. */
export const attributeOf = (element, name) => element.attributes.find((attribute) => attribute.name?.name === name);

/** What a call calls: `save` for `save()`, `props.save()` and `props.save?.()`. */
export const calleeOf = (node) => (/CallExpression$/.test(node.type) ? node.callee.name ?? node.callee.property?.name ?? null : null);
