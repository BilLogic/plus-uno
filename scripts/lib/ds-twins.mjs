/**
 * The two usage rules about ui-sdk: import the PLUS twin of a ui-sdk component,
 * and don't hand-make behavior ui-sdk ships. `swapTwins` is the rewrite behind
 * `check:ds-usage -- --fix`.
 *
 * Pure, like `ds-usage.mjs`. The twins are read from the two tables people
 * read: the generated one in `docs/engineering/ui-sdk.md`, and the hand-kept
 * one in `docs/engineering/ui-sdk-parts.md`, which wins where imports mislead.
 */

import { blankComments, importsOf, jsxElementsOf } from './jsx-scan.mjs';

export const TWIN_TABLE = 'docs/engineering/ui-sdk.md';
export const PARTS_TABLE = 'docs/engineering/ui-sdk-parts.md';

/**
 * The PLUS prop for each ui-sdk prop, for the ui-sdk components that are one
 * element whose twin is one element too. A prop both name alike was read in
 * both sources to mean the same. Every other ui-sdk component is composed from
 * pieces its twin takes as props, so a person moves it.
 *
 *   rename  ui-sdk name → PLUS name
 *   needs   a prop without which the twin would lose the behavior
 */
const ONE_ELEMENT = {
  button: {},
  separator: {},
  // Without `pressed` the ui-sdk Toggle keeps its own state, which the PLUS Button does not.
  toggle: { rename: { pressed: 'isSelected' }, needs: 'pressed' },
};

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
 * is absent.
 * @param {string} guide  the text of `TWIN_TABLE`
 * @param {string} parts  the text of `PARTS_TABLE`
 * @returns {Map<string, {names: string[], partly: boolean}>}
 */
export function twinsFrom(guide, parts) {
  const twins = new Map();
  for (const [sdk, use] of [...sdkRows(guide), ...sdkRows(parts)]) {
    const names = codes(use).filter((name) => /^[A-Z]/.test(name));
    for (const component of codes(sdk)) {
      if (names.length) twins.set(component, { names, partly: use.includes('**not wrapped**') });
      else twins.delete(component);
    }
  }
  return twins;
}

/** The library's own source, which builds on ui-sdk; Flows and Screens are built from the library. */
const isLibrary = (path) => /^design-system\/src\/(?!flows\/|screens\/)/.test(path);

/** Props every element takes under the same name, so a report leaves them out. */
const isCommon = (name) => /^(?:key|ref|className|style|id|role|title|tabIndex|(?:aria|data)-.+)$/.test(name);

const ARROW = String.raw`(?:async\s*)?(?:\([^()]*\)|[\w$]+)\s*=>`;
const IS_FUNCTION = new RegExp(`^(?:${ARROW}|(?:async\\s+)?function\\b)`);
const FUNCTION_CHILD = new RegExp(`^\\s*\\{\\s*(?:${ARROW}|function\\b)`);
const IMPORT_STATEMENT = /^import\s+[^;'"]*?\s+from\s+(['"])[^'"\n]+\1[ \t]*;?/;
const BARREL = /^(?:@|@plus-ds)\/components\/?$/;

const statementAt = (text, index) => text.slice(index).match(IMPORT_STATEMENT)?.[0] ?? '';
const wordAt = (name) => `(?<![\\w$])${name.replace(/\$/g, '\\$')}(?![\\w$])`;

/** Whether `local` is read as a value anywhere but its import and its tags: `as={X}`, `[X]`, `X.Root`. */
function isReadAsValue(text, local, statement, index) {
  const rest = text.slice(0, index) + text.slice(index + statement.length);
  const word = wordAt(local);
  return new RegExp(`(?:[({[=,:?&|!]|\\.\\.\\.|\\b(?:return|default|typeof))\\s*${word}|${word}\\.[\\w$]`).test(rest);
}

/** What a file takes from each ui-sdk component that has a PLUS twin. */
function twinImports(text, imports, elements, ctx) {
  const out = [];
  for (const imp of imports) {
    const sdk = imp.source.match(/^@ui-sdk\/react\/([\w-]+)$/)?.[1];
    const twin = sdk && ctx.twins.get(sdk);
    if (!twin) continue;
    const statement = statementAt(text, imp.index);
    if (/^import\s+type\b/.test(statement)) continue;
    const taken = imp.named.filter((n) => /^[A-Z]/.test(n.imported) && !new RegExp(`\\btype\\s+${n.imported}\\b`).test(statement));
    if (!taken.length && !imp.namespace) continue;
    const locals = new Set(taken.map((n) => n.local));
    const uses = elements.filter((el) => locals.has(el.name) || (imp.namespace && el.name.startsWith(`${imp.namespace}.`)));
    const props = [...new Set(uses.flatMap((el) => el.attributes.map((a) => a.name)))].filter((name) => !isCommon(name));
    out.push({ imp, sdk, twin, statement, taken, uses, props, plan: planFor(text, { imp, sdk, twin, statement, uses, props }, ctx) });
  }
  return out;
}

/** How to swap one import for its twin with nothing lost silently, or null when a person has to. */
function planFor(text, { imp, sdk, twin, statement, uses, props }, ctx) {
  const map = Object.hasOwn(ONE_ELEMENT, sdk) ? ONE_ELEMENT[sdk] : null;
  const record = ctx.components.get(twin.names[0]);
  if (!map || twin.names.length > 1 || twin.partly || !record?.props) return null;
  if (!statement || imp.namespace || imp.default || imp.named.length !== 1) return null;
  const { local } = imp.named[0];
  if (isReadAsValue(text, local, statement, imp.index)) return null;
  const isSafe = (el) =>
    !el.spread
    && (!map.needs || el.attributes.some((a) => a.name === map.needs))
    && !el.attributes.some((a) => /^(?:className|style)$/.test(a.name) && a.value.kind === 'expression' && IS_FUNCTION.test(a.value.text))
    && (el.selfClosing || !FUNCTION_CHILD.test(text.slice(el.end)));
  if (!uses.every(isSafe)) return null;
  const rename = map.rename ?? {};
  const known = new Set(record.props.map((p) => p.name));
  return { name: record.name, local, rename, left: props.filter((p) => !Object.hasOwn(rename, p) && !known.has(p)) };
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
    return `\`import { ${name} } from '@/components';\`${renamed}${left} (\`npm run check:ds-usage -- --fix\` makes the swap)`;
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
    add('ds/use-plus-twin', found.imp.index, `the ui-sdk component \`${sdk}\` ${has}`, twinFix(found), twin.partly ? 'warn' : undefined);
  }
}

const DRAG = /^(?:draggable|onDrag(?:Start|End|Enter|Leave|Over)?|onDrop)$/;
const isOff = (attr) => attr.name === 'draggable' && attr.value.text === 'false';

/** `ds/no-hand-made-behavior`: a listbox or a drag built from raw elements. */
export function handMadeEscapes(path, elements, add) {
  if (isLibrary(path)) return;
  for (const el of elements) {
    const role = el.attributes.find((a) => a.name === 'role');
    if (role?.value.kind === 'string' && role.value.text === 'listbox') {
      add('ds/no-hand-made-behavior', role.index, `\`<${el.name}>\` with \`role="listbox"\` is a hand-made list of options`,
        'use `Select`, `PopupSelect` or `SearchField` from `@/components`; for a list that stays open, the ui-sdk component `listbox` (docs/engineering/ui-sdk.md)');
    }
    // On a component these are its own props, which `ds/no-unknown-prop` judges.
    if (!/^[a-z]/.test(el.name)) continue;
    const drag = el.attributes.filter((a) => DRAG.test(a.name) && !isOff(a));
    if (drag.length) {
      add('ds/no-hand-made-behavior', drag[0].index, `\`<${el.name}>\` drags with the browser's own ${list(drag.map((a) => a.name)).replace(' and ', ', ')}, which a keyboard can't use`,
        'use `SortableList` to put a list in order or `FileUpload` to take files, from `@/components`; for any other drag, `bindDrag` from `@ui-sdk/core` (docs/engineering/ui-sdk.md)');
    }
  }
}

/** Whether the file binds `name` to anything but the import at `index`. */
const isTaken = (text, imports, name, index) =>
  imports.some((i) => i.index !== index && (i.default === name || i.namespace === name || i.named.some((n) => n.local === name)))
  || new RegExp(`\\b(?:function\\*?|class|const|let|var)\\s+${name}\\b`).test(text);

/** The edits that swap one import: its tags, its props, and the import line. */
function editsFor(text, imports, { imp, statement, uses, plan }) {
  const barrel = imports.find((i) => BARREL.test(i.source) && i.named.length && !/^import\s+type\b/.test(statementAt(text, i.index)));
  const have = barrel?.named.find((n) => n.imported === plan.name)?.local;
  const local = have ?? (isTaken(text, imports, plan.name, imp.index) ? `Plus${plan.name}` : plan.name);
  const specifier = local === plan.name ? local : `${plan.name} as ${local}`;

  const edits = [];
  for (const el of uses) {
    edits.push({ at: el.index + 1, cut: el.name.length, put: local });
    for (const a of el.attributes) if (Object.hasOwn(plan.rename, a.name)) edits.push({ at: a.index, cut: a.name.length, put: plan.rename[a.name] });
  }
  for (const m of text.matchAll(new RegExp(`</(${plan.local.replace(/\$/g, '\\$')})\\s*>`, 'g'))) edits.push({ at: m.index + 2, cut: m[1].length, put: local });

  if (barrel) {
    const after = text[imp.index + statement.length] === '\n' ? 1 : 0;
    edits.push({ at: imp.index, cut: statement.length + after, put: '' });
  } else edits.push({ at: imp.index, cut: statement.length, put: `import { ${specifier} } from '@/components';` });
  if (barrel && !have) {
    const close = text.indexOf('}', barrel.index);
    const names = text.slice(0, close).trimEnd();
    const indent = names.match(/\n([ \t]*)[^\n]*$/)?.[1];
    const isMultiLine = text.slice(names.length, close).includes('\n');
    const comma = names.endsWith(',') ? '' : ',';
    edits.push({ at: names.length, cut: 0, put: isMultiLine ? `${comma}\n${indent}${specifier},` : `${comma} ${specifier}` });
  }
  return edits;
}

/**
 * The file with every ui-sdk import that has one clear twin swapped for it. A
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
    const next = twinImports(clean, imports, jsxElementsOf(clean), ctx).find((found) => found.plan);
    if (!next) return { text: out, swaps };
    for (const { at, cut, put } of editsFor(clean, imports, next).sort((a, b) => b.at - a.at)) out = out.slice(0, at) + put + out.slice(at + cut);
    swaps.push({ sdk: next.sdk, name: next.plan.name, left: next.plan.left });
  }
}
