/**
 * The two usage rules about ui-sdk: import the PLUS twin of a ui-sdk component,
 * and don't hand-make behavior ui-sdk ships. `swapTwins` is the rewrite behind
 * `check:ds-usage -- --fix`.
 *
 * Pure, like `ds-usage.mjs`. The twins are read from the two tables people
 * read: the generated one in `docs/engineering/ui-sdk.md`, and the hand-kept
 * one in `docs/engineering/ui-sdk-parts.md`, which wins where imports mislead.
 */

import { blankComments, closeOf, importsOf, jsxElementsOf, literalOf, stringsOf } from './jsx-scan.mjs';

export const TWIN_TABLE = 'docs/engineering/ui-sdk.md';
export const PARTS_TABLE = 'docs/engineering/ui-sdk-parts.md';

/**
 * The ui-sdk components `--fix` can swap: one element, whose twin is one
 * element too. Every other one is composed from pieces its twin takes as props,
 * so a person moves it.
 *
 *   same    props both sides name alike, read in both sources to mean the same
 *   rename  ui-sdk name → PLUS name
 *   refuse  what stops the swap, given one tag: a sentence, or nothing
 */
const ONE_ELEMENT = {
  button: { same: ['disabled', 'focusableWhenDisabled', 'type', 'onClick', 'role'], refuse: labelRefusal },
  separator: {
    same: ['orientation', 'decorative'],
    refuse: ({ el, attr }) => (!el.selfClosing || attr('children')) && 'the PLUS line drops children when vertical, and is no separator to a screen reader when horizontal',
  },
  toggle: {
    same: ['disabled', 'focusableWhenDisabled', 'onClick'],
    rename: { pressed: 'isSelected' },
    refuse: (tag) => labelRefusal(tag)
      // Without a boolean the ui-sdk Toggle keeps its own state, or a mixed one, and the PLUS Button has neither.
      || (!isBoolean(tag.attr('pressed')) && '`isSelected` needs a value that is always `true` or `false`')
      || (tag.attr('role') && 'the PLUS button says it is selected another way when it has a `role`'),
  },
};

/** What the PLUS Button does otherwise with a label or a title. */
function labelRefusal({ attr, children }) {
  if (attr('children') || mayBeFunction(children)) return 'its children may be a function, which the PLUS button does not call';
  if (attr('title') && attr('disabled')) return 'the PLUS button drops its `title` while disabled, so put the reason in visible text';
  return null;
}

/** Whether a value can only be `true` or `false`. */
const isBoolean = (attr) => Boolean(attr) && (attr.value.kind === 'bare'
  || (attr.value.kind === 'expression' && /^(?:true|false|!+[\w$.]+|Boolean\([\w$.]+\)|[\w$.]+\s*[!=]==\s*(?:[\w$.]+|'[^'\n]*'|"[^"\n]*"))$/.test(attr.value.text)));

/** Whether children are one `{…}` that isn't a literal. Beside other content, neither side calls a function. */
function mayBeFunction(children) {
  const only = children.replace(/\{\s*\}/g, '').trim();
  if (!only.startsWith('{')) return false;
  const end = closeOf(only, 0);
  return end === -1 || (end === only.length && literalOf(only.slice(1, -1)).kind === 'expression');
}

const codes = (cell) => [...cell.matchAll(/`([^`]+)`/g)].map((m) => m[1]);

/** The rows of the page's table whose first header cell is `ui-sdk component`: [first cell, second cell]. */
function sdkRows(page) {
  const lines = page.split('\n');
  const head = lines.findIndex((line) => /^\| ui-sdk component \|/.test(line));
  if (head === -1) return [];
  const rows = [];
  for (let i = head + 2; lines[i]?.startsWith('|'); i += 1) rows.push(lines[i].split('|').slice(1, 3));
  return rows;
}

/**
 * ui-sdk component → the PLUS components to use for it. `partly` marks one
 * whose PLUS components cover only some needs. A component PLUS doesn't wrap
 * is absent. A capitalized key is one export with needs of its own, which wins
 * over its component's row; its `names` are empty when PLUS has nothing for it.
 * @param {string} guide  the text of `TWIN_TABLE`
 * @param {string} parts  the text of `PARTS_TABLE`
 * @returns {Map<string, {names: string[], partly: boolean}>}
 */
export function twinsFrom(guide, parts) {
  const twins = new Map();
  for (const [sdk, use] of [...sdkRows(guide), ...sdkRows(parts)]) {
    const names = codes(use).filter((name) => /^[A-Z]/.test(name));
    for (const component of codes(sdk)) {
      if (names.length || /^[A-Z]/.test(component)) twins.set(component, { names, partly: use.includes('**not wrapped**') });
      else twins.delete(component);
    }
  }
  return twins;
}

/** The library's own source, which builds on ui-sdk; Flows and Screens are built from the library. */
const isLibrary = (path) => /^design-system\/src\/(?!flows\/|screens\/)/.test(path);

/** Props every element takes under the same name, so a report leaves them out. */
const isCommon = (name) => /^(?:key|ref|className|style|id|role|title|tabIndex|(?:aria|data)-.+)$/.test(name);

const IMPORT_STATEMENT = /^import\s+[^;'"]*?\s+from\s+(['"])[^'"\n]+\1[ \t]*;?/;
const BARREL = /^(?:@|@plus-ds)\/components\/?$/;
/** A regex literal, which the scanner can't tell from the brackets and quotes around it. */
const REGEX = /(?:[(,=:[!&|?{;]|=>|\breturn)\s*\/(?![/*>])/;

const statementAt = (text, index) => text.slice(index).match(IMPORT_STATEMENT)?.[0] ?? '';
const blank = (text, index, length) => text.slice(0, index) + ' '.repeat(length) + text.slice(index + length);
const inside = (spans, index) => spans.some(([start, end]) => index > start && index < end);

/** What a file takes from each ui-sdk component that has a PLUS twin. */
function twinImports(text, imports, elements, ctx) {
  const out = [];
  for (const imp of [...imports, ...otherRoutes(text)]) {
    const sdk = imp.source.match(/^@ui-sdk\/react\/([\w-]+)$/)?.[1];
    if (!sdk) continue;
    const statement = statementAt(text, imp.index);
    if (/^import\s+type\b/.test(statement)) continue;
    const taken = imp.named.filter((n) => /^[A-Z]/.test(n.imported) && !new RegExp(`\\btype\\s+${n.imported}\\b`).test(statement));
    if (!taken.length && !imp.namespace) continue;
    const twin = taken.map((n) => ctx.twins.get(n.imported)).find(Boolean) ?? ctx.twins.get(sdk);
    if (!twin?.names.length) continue;
    const locals = new Set(taken.map((n) => n.local));
    const uses = elements.filter((el) => locals.has(el.name) || (imp.namespace && el.name.startsWith(`${imp.namespace}.`)));
    const props = [...new Set(uses.flatMap((el) => el.attributes.map((a) => a.name)))].filter((name) => !isCommon(name));
    const found = { imp, sdk, twin, statement, taken, uses, props };
    out.push({ ...found, plan: planFor(text, imports, found, ctx) });
  }
  return out;
}

/** The two ways to take a component without an import statement: `export … from` and `import()`. */
function otherRoutes(text) {
  const out = [];
  // `import` is as long as `export`, so every offset holds.
  for (const m of text.matchAll(/\bexport\s+(\{[^}]*\}|\*(?:\s+as\s+[\w$]+)?)\s+from\s+(['"])(@ui-sdk\/react\/[\w-]+)\2/g)) {
    const [{ named }] = importsOf(m[0].replace('export', 'import'));
    out.push({ source: m[3], index: m.index, default: null, namespace: m[1].startsWith('*') ? '*' : null, named: named.filter((n) => !new RegExp(`\\btype\\s+${n.imported}\\b`).test(m[1])) });
  }
  for (const m of text.matchAll(/\bimport\(\s*(['"])(@ui-sdk\/react\/[\w-]+)\1\s*\)/g)) {
    out.push({ source: m[2], index: m.index, default: null, namespace: '*', named: [] });
  }
  return out;
}

/** The barrel import a swap can join: one that takes values by name. */
function barrelIn(text, imports) {
  for (const imp of imports) {
    if (!BARREL.test(imp.source) || !imp.named.length) continue;
    const statement = statementAt(text, imp.index);
    if (statement && !/\btype\s/.test(statement)) return { ...imp, statement };
  }
  return null;
}

/**
 * How to swap one import for its twin, or `refused`: why a person has to. Null
 * for a ui-sdk component that is never swapped. It swaps only what it can
 * prove, so the one question about a name is whether every place it appears is
 * a tag the scanner read; anything else could be a second binding or a value.
 */
function planFor(text, imports, { imp, sdk, twin, statement, taken, uses, props }, ctx) {
  const map = Object.hasOwn(ONE_ELEMENT, sdk) ? ONE_ELEMENT[sdk] : null;
  const record = ctx.components.get(twin.names[0]);
  if (!map || twin.names.length > 1 || twin.partly || !record?.props) return null;
  const rename = map.rename ?? {};
  const known = new Set(record.props.map((p) => p.name));
  const left = props.filter((p) => !Object.hasOwn(rename, p) && !known.has(p));
  const refused = (why) => ({ refused: why, rename, left });
  if (!statement || imp.namespace || imp.default || imp.named.length !== 1) return refused('it is not one named import');

  const { local } = taken[0];
  const barrel = barrelIn(text, imports);
  const have = barrel?.named.find((n) => n.imported === record.name)?.local;
  const target = have ?? record.name;
  const strings = stringsOf(text);
  let rest = blank(text, imp.index, statement.length);
  if (barrel) rest = blank(rest, barrel.index, barrel.statement.length);
  /** The tags named `name`, as [offset of the name], or null when the name appears anywhere else. */
  const tagsOf = (name) => {
    const word = name.replace(/\$/g, '\\$');
    const opened = jsxElementsOf(rest).filter((el) => el.name === name && !inside(strings, el.index));
    const closed = [...rest.matchAll(new RegExp(`</${word}\\s*>`, 'g'))].map((m) => m.index + 2);
    const all = rest.match(new RegExp(`(?<![\\w$])${word}(?![\\w$])`, 'g')) ?? [];
    const isWhole = closed.length === opened.filter((el) => !el.selfClosing).length && all.length === opened.length + closed.length;
    return isWhole ? { closed, at: [...opened.map((el) => el.index + 1), ...closed] } : null;
  };
  const own = tagsOf(local);
  if (!own) return refused(`\`${local}\` appears somewhere other than a tag this check can read`);
  const others = target === local ? own : tagsOf(target);
  if (!others || (others.at.length && !have && target !== local)) return refused(`\`${target}\` is already a word in this file`);

  for (const el of uses) {
    const attr = (name) => el.attributes.find((a) => a.name === name);
    const close = own.closed.filter((at) => at > el.index).sort((a, b) => a - b)[0];
    const children = el.selfClosing ? '' : text.slice(el.end, close - 2);
    const odd = el.attributes.find((a) => known.has(a.name) && !isCommon(a.name) && !map.same.includes(a.name));
    const why = (el.spread && 'a spread may carry props that differ')
      || (el.attributes.some((a) => a.value.kind === 'expression' && REGEX.test(`{${a.value.text}`)) && 'a prop holds a regex, which this check can\'t read')
      || (attr('className') && attr('className').value.kind !== 'string' && '`className` may be a function, which the PLUS component drops')
      || (attr('style') && !attr('style').value.text?.startsWith('{') && '`style` may be a function')
      || map.refuse({ el, attr, children })
      || (odd && `\`${odd.name}\` is a prop of its own on \`${record.name}\``);
    if (why) return refused(why);
  }
  return { name: record.name, local, target, have, barrel, closed: own.closed, rename, left };
}

const list = (names, last = 'and') => {
  const shown = names.map((n) => `\`${n}\``);
  return shown.length < 2 ? shown.join('') : `${shown.slice(0, -1).join(', ')} ${last} ${shown.at(-1)}`;
};

function twinFix({ twin, taken, props, plan }) {
  const [name] = twin.names;
  if (plan) {
    const renamed = props.filter((p) => Object.hasOwn(plan.rename, p)).map((p) => `; \`${p}\` becomes \`${plan.rename[p]}\``).join('');
    const left = plan.left.length ? `; no PLUS prop for ${list(plan.left)}: do it another way` : '';
    const byHand = plan.refused ? `; swap it by hand: ${plan.refused}` : '';
    return `\`import { ${name} } from '@/components';\`${renamed}${left}${byHand}`;
  }
  if (twin.partly) return `use ${list(twin.names, 'or')} from \`@/components\` where it does the job, by ${PARTS_TABLE}; otherwise the ui-sdk component is right`;
  if (twin.names.length > 1) return `use ${list(twin.names, 'or')} from \`@/components\`, by what the person needs: ${PARTS_TABLE}`;
  const pieces = taken.length > 1 ? ` in place of ${list(taken.map((n) => n.imported))}` : '';
  const carry = props.length ? `; carry over ${list(props)} by hand, from its own props` : '; set it by hand, from its own props';
  return `use \`${name}\` from \`@/components\`${pieces}${carry}`;
}

/** `ds/use-plus-twin`: a ui-sdk component imported where PLUS has its own. */
export function twinEscapes(text, path, imports, elements, ctx, add) {
  if (isLibrary(path)) return;
  for (const found of twinImports(text, imports, elements, ctx)) {
    const { sdk, twin } = found;
    const has = twin.partly ? 'has a PLUS twin for some needs'
      : twin.names.length > 1 ? 'has several PLUS twins' : `has a PLUS twin, \`${twin.names[0]}\``;
    add('ds/use-plus-twin', found.imp.index, `the ui-sdk component \`${sdk}\` ${has}`, twinFix(found), twin.partly ? 'warn' : undefined, found.plan && !found.plan.refused ? { fixable: true } : undefined);
  }
}

const DRAG = /^(?:draggable|onDrag(?:Start|End|Enter|Leave|Over)?|onDrop)$/;
const PREVENTS = /^\(?\s*([\w$]+)\s*\)?\s*=>\s*(?:\{\s*)?\1\.preventDefault\(\);?\s*\}?$/;
/** What turns a drag off, or says what the browser does anyway: a link and a picture drag already. */
const isHarmless = (el, attr) =>
  (attr.name === 'draggable' && (attr.value.text === 'false' || /^(?:a|img)$/.test(el.name)))
  || (attr.name === 'onDragStart' && PREVENTS.test(attr.value.text ?? ''));

const isListbox = ({ value }) =>
  value.kind === 'string' ? value.text === 'listbox' : value.kind === 'expression' && /(?:\?|:|&&)\s*(['"])listbox\1/.test(value.text);

/**
 * `ds/no-hand-made-behavior`: a listbox or a drag built from raw elements. On a
 * component these are its own props, which `ds/no-unknown-prop` judges.
 * `composes`: the file builds on ui-sdk, so a role on its elements has the behavior.
 */
export function handMadeEscapes(text, path, elements, composes, add) {
  if (isLibrary(path)) return;
  const strings = stringsOf(text);
  for (const el of elements) {
    if (!/^[a-z]/.test(el.name) || inside(strings, el.index)) continue;
    const role = el.attributes.find((a) => a.name === 'role');
    if (role && !composes && isListbox(role)) {
      add('ds/no-hand-made-behavior', role.index, `\`<${el.name}>\` with \`role="listbox"\` is a hand-made list of options`,
        'use `Select`, `PopupSelect` or `SearchField` from `@/components`; for a list that stays open, the ui-sdk component `listbox` (docs/engineering/ui-sdk.md)');
    }
    const drag = el.attributes.filter((a) => DRAG.test(a.name) && !isHarmless(el, a));
    if (drag.length) {
      add('ds/no-hand-made-behavior', drag[0].index, `\`<${el.name}>\` drags with the browser's own ${list(drag.map((a) => a.name)).replace(' and ', ', ')}, which a keyboard can't use`,
        'use `SortableList` to put a list in order or `FileUpload` to take files, from `@/components`; for any other drag, `bindDrag` from `@ui-sdk/core` (docs/engineering/ui-sdk.md)');
    }
  }
}

/** The edits that swap one import: its tags, its props, and the import line. */
function editsFor(text, { imp, statement, uses, plan }) {
  const { barrel, target } = plan;
  const edits = plan.closed.map((at) => ({ at, cut: plan.local.length, put: target }));
  for (const el of uses) {
    edits.push({ at: el.index + 1, cut: el.name.length, put: target });
    for (const a of el.attributes) if (Object.hasOwn(plan.rename, a.name)) edits.push({ at: a.index, cut: a.name.length, put: plan.rename[a.name] });
  }
  if (!barrel) return [...edits, { at: imp.index, cut: statement.length, put: `import { ${target} } from '@/components';` }];
  const after = text[imp.index + statement.length] === '\n' ? 1 : 0;
  edits.push({ at: imp.index, cut: statement.length + after, put: '' });
  if (!plan.have) {
    // First in the list, spaced as the name that was first.
    const open = text.indexOf('{', barrel.index) + 1;
    edits.push({ at: open, cut: 0, put: `${text.slice(open).match(/^\s*/)[0]}${target},` });
  }
  return edits;
}

/**
 * The file with every ui-sdk import it can prove a swap for swapped. A
 * prop with no PLUS name stays as written, so the check still names it.
 * @returns {{text: string, swaps: {sdk: string, name: string, left: string[]}[]}}
 */
export function swapTwins({ path, text }, ctx) {
  const swaps = [];
  if (isLibrary(path) || !/\.[cm]?[jt]sx?$/.test(path)) return { text, swaps };
  let out = text;
  // One at a time: each swap moves every offset after it.
  for (;;) {
    const clean = blankComments(out);
    const imports = importsOf(clean);
    const next = twinImports(clean, imports, jsxElementsOf(clean), ctx).find((found) => found.plan && !found.plan.refused);
    if (!next) return { text: out, swaps };
    for (const { at, cut, put } of editsFor(clean, next).sort((a, b) => b.at - a.at)) out = out.slice(0, at) + put + out.slice(at + cut);
    swaps.push({ sdk: next.sdk, name: next.plan.name, left: next.plan.left });
  }
}
