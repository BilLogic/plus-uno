/**
 * Props that were renamed to ui-sdk's name for the same job, per component.
 *
 * No old name has an alias, and React ignores a prop a component does not take,
 * so a leftover would do nothing and say nothing. This table is what makes it
 * fail instead: `check:prop-names` reads it for every use in the tree, and
 * `ds/no-unknown-prop` reads it for its fix, in the repo and in `ds check`.
 *
 * A name is per component: `TextField` keeps the native `onChange` that
 * `Select` lost. When a component is renamed, move its row with it; the check
 * fails while a row names a prop its component does not have.
 */
import path from 'node:path';

import { exampleFences } from '../doc-identifiers.mjs';
import { blankComments, closeOf, importsOf, jsxElementsOf, positionAt, topLevelParts } from './jsx-scan.mjs';
import { newNameOf, RENAMED_PROPS } from './renamed-prop-table.mjs';

export { newNameOf, RENAMED_PROPS };

const COMPONENTS = 'design-system/src/components';

/** The PLUS component an import brings in, or null for anyone else's. */
function plusName(from, imp, imported) {
  if (!/^(@\/|\.)/.test(imp.source)) return null;
  const at = imp.source.startsWith('@/')
    ? `design-system/src/${imp.source.slice(2)}`
    : path.posix.join(path.posix.dirname(from), imp.source);
  if (at !== COMPONENTS && !at.startsWith(`${COMPONENTS}/`)) return null;
  if (imported !== 'default') return imported;
  const [last, folder] = at.replace(/\.[cm]?[jt]sx?$/, '').split('/').reverse();
  return last === 'index' ? folder : last;
}

/** Tag name in this file -> PLUS component. A name nothing binds is example code in a string or a fence. */
function namesIn(from, text) {
  const bound = new Map();
  const spaces = new Set();
  for (const imp of importsOf(text)) {
    if (imp.default) bound.set(imp.default, plusName(from, imp, 'default'));
    if (imp.namespace && plusName(from, imp, '*')) spaces.add(imp.namespace);
    for (const { imported, local } of imp.named) {
      bound.set(local, plusName(from, imp, imported === 'default' ? 'default' : imported));
    }
  }
  return (tag) => {
    const [head, member] = tag.split('.');
    if (member) return spaces.has(head) ? member : null;
    if (bound.has(head)) return bound.get(head);
    return new RegExp(`\\b(?:const|let|var|function|class)\\s+${head}\\b`).test(text) ? null : head;
  };
}

/** Old names no other component or library here uses. */
const ONLY_ONE = new Map([
  ['defaultTags', 'TagInput'], ['expandedIds', 'TreeTable'], ['defaultExpandedIds', 'TreeTable'],
  ['onSetPage', 'DynamicTable'], ['defaultSearchTerm', 'Select'], ['onViewDateChange', 'Calendar'], ['onSlideChange', 'Carousel'],
]);

/** This file's own functions, by name, that spread a parameter onto a renamed component. */
function helpersIn(text, nameOf) {
  const out = new Map();
  for (const h of text.matchAll(/\b(?:const|function)\s+([a-z][\w$]*)\s*(?:=\s*)?(?:\(\s*([\w$]+)?|([\w$]+)\s*=>)/g)) {
    const params = text[h.index + h[0].length - 1] === '(' ? text.slice(h.index + h[0].length, closeOf(text, h.index + h[0].length - 1)) : '';
    const rest = h[2] ?? h[3] ?? params.match(/\.\.\.\s*([\w$]+)\s*,?\s*\}/)?.[1];
    if (!rest) continue;
    const next = text.slice(h.index + 1).search(/^(?:export\s+)?(?:const|function|describe)\b/m);
    const body = text.slice(h.index, next === -1 ? undefined : h.index + 1 + next);
    const el = jsxElementsOf(body).find((e) => e.spread && nameOf(e.name) in RENAMED_PROPS && new RegExp(`\\{\\s*\\.\\.\\.\\s*${rest}\\s*\\}`).test(body.slice(e.index, e.end)));
    if (el) out.set(h[1], { component: nameOf(el.name), own: new Set(topLevelParts(params.replace(/^\s*\{|\}[\s\S]*$/g, ''), 0).map((p) => p.text.match(/[\w$]+/)?.[0])) });
  }
  return out;
}

/** This file's own names for a renamed component: one that hands the rest of its props on, as a test's helper does, or a choice of two. */
function wrappersIn(text, nameOf) {
  const out = new Map();
  // `const Group = isMultiple ? CheckboxGroup : RadioGroup`: whichever of the two has old names.
  for (const m of text.matchAll(/\bconst\s+([A-Z][\w$]*)\s*=[^;{}]*?\?\s*([A-Z][\w$.]*)\s*:\s*([A-Z][\w$.]*)/g)) {
    const component = [m[2], m[3]].map(nameOf).find((name) => name in RENAMED_PROPS);
    if (component) out.set(m[1], { component, own: new Set() });
  }
  const heads = [...text.matchAll(/^(?:export\s+)?(?:const|function)\s+([A-Z][\w$]*)\s*(?:=\s*)?\(\s*\{/gm)];
  for (const el of jsxElementsOf(text)) {
    const component = nameOf(el.name);
    const head = component in RENAMED_PROPS && el.spread && heads.findLast((h) => h.index < el.index);
    if (!head) continue;
    const open = head.index + head[0].length - 1;
    const params = text.slice(open, closeOf(text, open));
    const rest = params.match(/\.\.\.\s*([\w$]+)\s*,?\s*\}$/)?.[1];
    if (!rest || !new RegExp(`\\{\\s*\\.\\.\\.\\s*${rest}\\s*\\}`).test(text.slice(el.index, el.end))) continue;
    out.set(head[1], { component, own: new Set(topLevelParts(params.slice(1, -1), 0).map((p) => p.text.match(/[\w$]+/)?.[0])) });
  }
  return out;
}

/** The keys an object literal sets itself, with their offsets; `open` is its brace. */
function keysAt(text, open) {
  const end = closeOf(text, open);
  if (end === -1) return [];
  return topLevelParts(text.slice(open + 1, end - 1), open + 1).flatMap((part) => {
    const key = part.text.match(/^(\s*)(?:async\s+)?(['"]?)([\w$]+)\2\s*(?:$|[:(])/);
    return key ? [{ name: key[3], index: part.index + key[1].length }] : [];
  });
}

/**
 * Every use of a renamed prop in one file: on a tag, on a helper that hands its props on, in an object spread onto
 * one, in `createElement`, and in a story's `args` and `argTypes`. A spread
 * whose object is built in another file cannot be read here.
 * @param {{path: string, text: string}} file
 * @returns {import('./findings.mjs').Finding[]}
 */
export function renamedUses({ path: file, text: raw }) {
  if (/\.mdx?$/.test(file)) return pageUses(file, raw);
  const text = blankComments(raw);
  const bound = namesIn(file, text);
  const wrappers = wrappersIn(text, bound);
  const nameOf = (tag, prop) => bound(tag) ?? (wrappers.get(tag)?.own.has(prop) ? null : wrappers.get(tag)?.component ?? null);
  const found = new Map();
  const add = (component, prop, index) => {
    const use = newNameOf(component, prop);
    if (use) found.set(index, { file, line: positionAt(text, index).line, message: `\`${component}\` no longer takes \`${prop}\`: name it \`${use}\`` });
  };
  const addKeys = (component, open) => { for (const key of keysAt(text, open)) add(component, key.name, key.index); };
  /** The objects a local name is set to. */
  const addObject = (component, name) => {
    for (const m of text.matchAll(new RegExp(`\\b(?:const|let|var)\\s+${name}\\s*=\\s*\\{`, 'g'))) addKeys(component, m.index + m[0].length - 1);
  };

  const storied = new Set();
  for (const el of jsxElementsOf(text)) {
    const component = nameOf(el.name);
    if (!(component in RENAMED_PROPS)) continue;
    for (const attr of el.attributes) add(nameOf(el.name, attr.name), attr.name, attr.index);
    if (!el.spread) continue;
    for (const m of text.slice(el.index, el.end).matchAll(/\{\s*\.\.\.\s*/g)) {
      const from = el.index + m.index;
      const to = closeOf(text, from) - 1;
      const name = text.slice(from + m[0].length, to).trim();
      if (/^[\w$]+$/.test(name)) {
        if (/args$/i.test(name)) storied.add(component);
        else addObject(component, name);
        continue;
      }
      // `{...(open ? { value, onChange } : {})}`: every object the spread can give.
      for (let i = text.indexOf('{', from + 1); i !== -1 && i < to; i = text.indexOf('{', i + 1)) {
        if (/[(:?]\s*$|&&\s*$|\|\|\s*$|\.\.\.\s*$/.test(text.slice(from, i))) addKeys(component, i);
        i = Math.max(i, closeOf(text, i) - 1);
      }
    }
  }
  // `const setup = (props) => render(<TagInput {...props} />)`: what each call passes.
  for (const [name, { component, own }] of helpersIn(text, nameOf)) {
    for (const m of text.matchAll(new RegExp(`(?<![\\w$.])${name}\\(\\s*\\{`, 'g'))) {
      for (const key of keysAt(text, m.index + m[0].length - 1)) if (!own.has(key.name)) add(component, key.name, key.index);
    }
  }
  // A name only one prop ever had is old as an object key whoever the object goes to, as Table's `tableProps`.
  for (const [prop, component] of ONLY_ONE) {
    for (const m of text.matchAll(new RegExp(`[{,]\\s*(${prop})\\s*:`, 'g'))) if (!found.has(m.index + m[0].indexOf(prop))) add(component, prop, m.index + m[0].indexOf(prop));
  }
  for (const m of text.matchAll(/\bcreateElement\(\s*([\w$.]+)\s*,\s*\{/g)) {
    const component = nameOf(m[1]);
    if (component in RENAMED_PROPS) addKeys(component, m.index + m[0].length - 1);
  }
  if (/\.stories\.[jt]sx?$/.test(file)) {
    for (const m of text.matchAll(/\bcomponent\s*:\s*([\w$.]+)/g)) if (nameOf(m[1]) in RENAMED_PROPS) storied.add(nameOf(m[1]));
    for (const m of text.matchAll(/\b(?:args|argTypes)\s*[:=]\s*\{/g)) for (const component of storied) addKeys(component, m.index + m[0].length - 1);
  }
  return [...found].sort(([a], [b]) => a - b).map(([, finding]) => finding);
}

function pageUses(file, text) {
  const fences = exampleFences(text);
  const found = fences.flatMap((fence) => (!/^(jsx?|tsx?|javascript|typescript|react)$/.test(fence.lang) ? [] :
    renamedUses({ path: `${file}.jsx`, text: fence.code }).map((f) => ({ ...f, file, line: fence.startLine + f.line - 1 }))));
  if (!/\.mdx$/.test(file)) return found;
  const lines = text.split('\n');
  for (const fence of fences) for (let i = 0; i < fence.code.split('\n').length; i += 1) lines[fence.startLine - 1 + i] = '';
  const page = lines.join('\n').replace(/`[^`\n]*`/g, (code) => ' '.repeat(code.length));
  return [...found, ...renamedUses({ path: file.replace(/\.mdx$/, '.jsx'), text: page }).map((f) => ({ ...f, file }))]
    .sort((a, b) => a.line - b.line);
}
