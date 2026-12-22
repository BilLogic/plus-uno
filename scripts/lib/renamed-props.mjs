/**
 * Props that were renamed to ui-sdk's name for the same job, per component.
 *
 * No old name has an alias. A component ignores one, or hands it to a DOM
 * element with the rest of its props: a leftover `onChange` there gets the
 * browser's event in place of the value. Nothing says so either way. This table
 * makes it fail instead: `check:prop-names` reads it for every use in the tree,
 * and `ds/no-unknown-prop` reads it for its fix, in the repo and in `ds check`.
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

/** Where an import of this repo's own points, without its extension when it leaves that out, or null for a package. */
function placeOf(from, source) {
  if (!/^(@\/|\.)/.test(source)) return null;
  return source.startsWith('@/') ? `design-system/src/${source.slice(2)}` : path.posix.join(path.posix.dirname(from), source);
}

/** The PLUS component an import brings in, or null for anyone else's. */
function plusName(from, imp, imported) {
  const at = placeOf(from, imp.source);
  if (!at) return null;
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

const messageFor = (component, prop, use) => `\`${component}\` no longer takes \`${prop}\`: name it \`${use}\``;

/** Old names no other component here had: one in an object a component hands on, as Table's `tableProps`, is old whoever gets it. */
const ONLY_ONE = new Map([
  ['defaultTags', 'TagInput'], ['expandedIds', 'TreeTable'], ['defaultExpandedIds', 'TreeTable'],
  ['onSetPage', 'DynamicTable'], ['defaultSearchTerm', 'Select'], ['onViewDateChange', 'Calendar'], ['onSlideChange', 'Carousel'],
  ['isMulti', 'Select'], ['alwaysOpen', 'Accordion'],
]);

/** Where the top-level statement at an offset ends: the next one's start. */
function endOfStatement(text, index) {
  const next = text.slice(index + 1).search(/^(?:export\s+)?(?:const|function|describe)\b/m);
  return next === -1 ? text.length : index + 1 + next;
}

/** This file's own functions, by name, that spread a parameter onto a renamed component. */
function helpersIn(text, nameOf) {
  const out = new Map();
  for (const h of text.matchAll(/\b(?:const|function)\s+([a-z][\w$]*)\s*(?:=\s*)?(?:\(\s*([\w$]+)?|([\w$]+)\s*=>)/g)) {
    const params = text[h.index + h[0].length - 1] === '(' ? text.slice(h.index + h[0].length, closeOf(text, h.index + h[0].length - 1)) : '';
    const rest = h[2] ?? h[3] ?? params.match(/\.\.\.\s*([\w$]+)\s*,?\s*\}/)?.[1];
    if (!rest) continue;
    const body = text.slice(h.index, endOfStatement(text, h.index));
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
  const heads = [...text.matchAll(/^(?:export\s+)?(?:default\s+)?(?:const|function)\s+([A-Z][\w$]*)\s*(?:=\s*)?(?:(?:React\.)?(?:forwardRef|memo)\(\s*)*(?:function\s*[\w$]*\s*)?(?:\(\s*(?:\{|([\w$]+)\s*[,)])|([\w$]+)\s*=>)/gm)];
  for (const el of jsxElementsOf(text)) {
    const component = nameOf(el.name);
    const head = component in RENAMED_PROPS && el.spread && heads.findLast((h) => h.index < el.index);
    if (!head || el.index > endOfStatement(text, head.index)) continue;
    const whole = head[2] ?? head[3];
    const open = head.index + head[0].length - 1;
    const params = whole ? '' : text.slice(open, closeOf(text, open));
    const rest = whole ?? params.match(/\.\.\.\s*([\w$]+)\s*,?\s*\}$/)?.[1];
    if (!rest || !new RegExp(`\\{\\s*\\.\\.\\.\\s*${rest}\\s*\\}`).test(text.slice(el.index, el.end))) continue;
    // What it takes for itself: a name it destructures, or reads as `props.name`.
    const own = whole
      ? [...text.slice(head.index, endOfStatement(text, head.index)).matchAll(new RegExp(`\\b${whole}\\.([\\w$]+)`, 'g'))].map((m) => m[1])
      : topLevelParts(params.slice(1, -1), 0).map((p) => p.text.match(/[\w$]+/)?.[0]);
    out.set(head[1], { component, own: new Set(own) });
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

/** The object literal behind a name this file imports: its file, that file's text and the brace. */
function importedObject(from, text, name, read) {
  for (const imp of importsOf(text)) {
    const imported = imp.default === name ? 'default' : imp.named.find((n) => n.local === name)?.imported;
    const at = imported && placeOf(from, imp.source);
    if (!at) continue;
    for (const end of ['', '.js', '.jsx', '.mjs', '.ts', '.tsx', '/index.js', '/index.jsx', '/index.ts']) {
      const raw = read(at + end);
      if (typeof raw !== 'string') continue;
      const there = blankComments(raw);
      const local = imported === 'default'
        ? there.match(/\bexport\s+default\s+([\w$]+)/)?.[1]
        : there.match(new RegExp(`\\bexport\\s*\\{[^}]*?([\\w$]+)\\s+as\\s+${imported}\\b`))?.[1] ?? imported;
      const m = there.match(new RegExp(`\\b(?:const|let|var)\\s+${local}\\s*=\\s*\\{`));
      return m && { file: at + end, text: there, open: m.index + m[0].length - 1 };
    }
  }
  return null;
}

/** The object literals an expression can give: `{ a }`, `on ? { a } : { b }`, `on && { a }`. `from` is the brace around it. */
function objectsIn(text, from, to) {
  const out = [];
  for (let i = text.indexOf('{', from + 1); i !== -1 && i < to; i = text.indexOf('{', i + 1)) {
    if (/^\{\s*$|[(:?]\s*$|&&\s*$|\|\|\s*$|\.\.\.\s*$/.test(text.slice(from, i))) out.push(i);
    i = Math.max(i, closeOf(text, i) - 1);
  }
  return out;
}

/** The brace of the nearest object or block around an offset, or -1 at the top of the file. */
function braceAround(text, index) {
  for (let i = text.lastIndexOf('{', index - 1); i !== -1; i = i === 0 ? -1 : text.lastIndexOf('{', i - 1)) {
    if (closeOf(text, i) > index) return i;
  }
  return -1;
}

/** Examples kept as a list of code lines, `['<Select', '  value={v}', '/>']`: each as code, at its own offsets. */
function lineListsOf(text) {
  const out = [];
  let run = [];
  let at = 0;
  const close = () => {
    if (run.length > 1 && run.some((line) => /^\s*<[A-Z]/.test(line.code))) {
      out.push(text.slice(0, run[0].at).replace(/[^\n]/g, ' ') + run.map((line) => line.code).join('\n'));
    }
    run = [];
  };
  for (const line of text.split('\n')) {
    const m = line.match(/^(\s*)(['"])(.*)\2(,?\s*)$/);
    if (m) run.push({ at, code: `${m[1]} ${m[3].replace(/\\(['"])/g, ' $1')} ${m[4].replace(',', ' ')}` });
    else close();
    at += line.length + 1;
  }
  close();
  return out;
}

/**
 * Every use of a renamed prop in one file: on a tag, on a wrapper or a helper in this file that hands its props on, in
 * an object spread onto one, in `createElement`, in a docs page's `defaultProps`, and in a story's `args` and
 * `argTypes`. An object literal imported from another file is read there. One that a function or a
 * hook returns, or that is imported and then picked from, is out of reach.
 * @param {{path: string, text: string}} file
 * @param {(path: string) => string|null} [read] another file's text
 * @returns {import('./findings.mjs').Finding[]}
 */
export function renamedUses({ path: file, text: raw }, read = () => null) {
  if (/\.mdx?$/.test(file)) return pageUses(file, raw, read);
  const text = blankComments(raw);
  const bound = namesIn(file, text);
  const wrappers = wrappersIn(text, bound);
  const nameOf = (tag, prop) => bound(tag) ?? (wrappers.get(tag)?.own.has(prop) ? null : wrappers.get(tag)?.component ?? null);
  const here = { file, text };
  const found = new Map();
  const away = new Map();
  const add = (component, prop, index, place = here) => {
    const use = newNameOf(component, prop);
    if (!use) return;
    const finding = { file: place.file, line: positionAt(place.text, index).line, message: messageFor(component, prop, use) };
    if (place === here) found.set(index, finding);
    else away.set(`${place.file}:${index}`, finding);
  };
  /** The object literals a local name is set to, here or in the file it is imported from. */
  const objectsNamed = (name) => {
    const out = [...text.matchAll(new RegExp(`\\b(?:const|let|var)\\s+${name}\\s*=\\s*\\{`, 'g'))].map((m) => ({ place: here, open: m.index + m[0].length - 1 }));
    const other = importedObject(file, text, name, read);
    return other ? [...out, { place: other, open: other.open }] : out;
  };
  /** An object of props a component hands on to another, as Table's `tableProps`: `from` is the brace before its value. */
  const addHandedOn = (prop, from, to, place) => {
    if (!/Props$/.test(prop)) return;
    const name = place.text.slice(from + 1, to).trim();
    const objects = /^[\w$]+$/.test(name) && place === here ? objectsNamed(name) : objectsIn(place.text, from, to).map((open) => ({ place, open }));
    for (const it of objects) for (const key of keysAt(it.place.text, it.open)) if (ONLY_ONE.has(key.name)) add(ONLY_ONE.get(key.name), key.name, key.index, it.place);
  };
  const addKeys = (component, open, place = here) => {
    for (const key of keysAt(place.text, open)) {
      add(component, key.name, key.index, place);
      const value = place.text.slice(key.index).match(/^[\w$'"]+\s*:\s*(?=\{)/);
      if (!value || !/Props$/.test(key.name)) continue;
      const at = key.index + value[0].length;
      for (const inner of keysAt(place.text, at)) if (ONLY_ONE.has(inner.name)) add(ONLY_ONE.get(inner.name), inner.name, inner.index, place);
    }
  };
  const addObject = (component, name) => { for (const it of objectsNamed(name)) addKeys(component, it.open, it.place); };

  /** Each tag a story's `args` are spread onto. */
  const argTags = [];
  const elements = jsxElementsOf(text);
  for (const el of elements) {
    const component = nameOf(el.name);
    const given = (name) => el.attributes.find((attr) => attr.name === name && attr.end);
    // `<PartPage component={Select} defaultProps={…} />`: the docs page draws the component with them.
    const [shown, props] = [given('component'), given('defaultProps')];
    if (shown && props) {
      const documented = nameOf(text.slice(text.indexOf('{', shown.index) + 1, shown.end - 1).trim());
      const from = text.indexOf('{', props.index);
      const name = text.slice(from + 1, props.end - 1).trim();
      if (documented && /^[\w$]+$/.test(name)) addObject(documented, name);
      else if (documented) for (const open of objectsIn(text, from, props.end - 1)) addKeys(documented, open);
    }
    for (const m of el.spread ? text.slice(el.index, el.end).matchAll(/\{\s*\.\.\.\s*([\w$]*args)\s*\}/gi) : []) argTags.push({ component, index: el.index + m.index });
    if (!component || !/^[A-Z]/.test(component)) continue;
    for (const attr of el.attributes) {
      add(nameOf(el.name, attr.name), attr.name, attr.index);
      if (attr.end) addHandedOn(attr.name, text.indexOf('{', attr.index), attr.end - 1, here);
    }
    if (!el.spread) continue;
    for (const m of text.slice(el.index, el.end).matchAll(/\{\s*\.\.\.\s*/g)) {
      const from = el.index + m.index;
      const to = closeOf(text, from) - 1;
      const name = text.slice(from + m[0].length, to).trim();
      if (!/^[\w$]+$/.test(name)) for (const open of objectsIn(text, from, to)) addKeys(component, open);
      else if (!/args$/i.test(name)) addObject(component, name);
    }
  }
  // `const setup = (props) => render(<TagInput {...props} />)`: what each call passes.
  for (const [name, { component, own }] of helpersIn(text, nameOf)) {
    for (const m of text.matchAll(new RegExp(`(?<![\\w$.])${name}\\(\\s*\\{`, 'g'))) {
      for (const key of keysAt(text, m.index + m[0].length - 1)) if (!own.has(key.name)) add(component, key.name, key.index);
    }
  }
  for (const m of text.matchAll(/\bcreateElement\(\s*([\w$.]+)\s*,\s*\{/g)) {
    const component = nameOf(m[1]);
    if (component) addKeys(component, m.index + m[0].length - 1);
  }
  if (/\.stories\.[jt]sx?$/.test(file)) {
    for (const m of text.matchAll(/(\bconst\s+|\.)?\b(?:args|argTypes)\s*[:=]\s*\{/g)) {
      for (const component of new Set(argsReach(text, m, argTags, nameOf))) if (component) addKeys(component, m.index + m[0].length - 1);
    }
  }
  for (const code of lineListsOf(text)) for (const f of renamedUses({ path: file, text: code })) found.set(`${f.line}:${f.message}`, f);
  return [...[...found.values()].sort((a, b) => a.line - b.line), ...away.values()];
}

/** The components one `args` object is spread onto: its own story's, or the file's when it is the meta's or the story draws nothing itself. */
function argsReach(text, match, argTags, nameOf) {
  const within = (from, to) => argTags.filter((tag) => from <= tag.index && tag.index < to).map((tag) => tag.component);
  const shown = text.match(/\bcomponent\s*:\s*([\w$.]+)/);
  const meta = shown ? [nameOf(shown[1])] : [];
  // `Story.args = {…}`: the story draws what the file's `component` names.
  const open = match[1] === '.' ? -1 : braceAround(text, match.index);
  if (open === -1) return match[1] === '.' ? meta : [...meta, ...within(0, text.length)];
  const keys = keysAt(text, open).map((key) => key.name);
  if (keys.includes('component')) return [...meta, ...within(0, text.length)];
  const own = within(open, closeOf(text, open));
  if (own.length) return own;
  const drawer = text.slice(open, closeOf(text, open)).match(/\brender\s*:\s*([\w$]+)\s*[,}]/)?.[1];
  const at = drawer ? text.search(new RegExp(`\\b(?:const|function)\\s+${drawer}\\b`)) : -1;
  const drawn = at === -1 ? [] : within(at, endOfStatement(text, at));
  if (drawn.length) return drawn;
  const file = shown ? braceAround(text, shown.index) : -1;
  return [...meta, ...(file === -1 ? [] : within(file, closeOf(text, file)))];
}

function pageUses(file, text, read) {
  const fences = exampleFences(text);
  const found = fences.flatMap((fence) => (!/^(jsx?|tsx?|javascript|typescript|react)$/.test(fence.lang) ? [] :
    renamedUses({ path: `${file}.jsx`, text: fence.code }).map((f) => ({ ...f, file, line: fence.startLine + f.line - 1 }))));
  if (!/\.mdx$/.test(file)) return found;
  const lines = text.split('\n');
  for (const fence of fences) for (let i = 0; i < fence.code.split('\n').length; i += 1) lines[fence.startLine - 1 + i] = '';
  const page = lines.join('\n').replace(/`[^`\n]*`/g, (code) => ' '.repeat(code.length));
  return [...found, ...renamedUses({ path: file.replace(/\.mdx$/, '.jsx'), text: page }, read).map((f) => (f.file === file.replace(/\.mdx$/, '.jsx') ? { ...f, file } : f))]
    .sort((a, b) => a.line - b.line);
}
