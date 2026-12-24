/**
 * A small reader for the parts of a JSX file `check:ds-usage` holds to the
 * design system: import statements, JSX opening tags with their attributes,
 * and the objects a `style` takes, written in it or built beside it.
 *
 * WHY NOT A PARSER. The packaged `ds check` and the hosted `ds_check` run this
 * where no JavaScript parser is installed (`lib/js-ast.mjs` is for the checks
 * that stay in this repo). The checker needs four shapes, not a syntax tree, so
 * this reads those four and rejects anything that does not fit them: a `<` only becomes a tag when the
 * text after it parses as a tag, which is what keeps `a < b && c > d` and
 * `useState<Item>()` out.
 *
 * Every result carries `index`, an offset into the text it was given;
 * `positionAt` turns one into a line and column. Pass text through
 * `blankComments` first: it keeps every offset, so positions stay true.
 */

/**
 * Comments removed, positions preserved.
 *
 * `SessionManagementSnackbar.scss` carries `// 6px based on Figma
 * var(--modal/radius-md)`, and read literally that is a `var(--modal)` on a
 * token named `--modal` — a finding about a sentence. Replacing each comment
 * with the same number of spaces keeps every line number and offset intact, so
 * the report still points at the right line.
 *
 * `//` is only treated as a comment at a line start or after whitespace, which
 * is what keeps `https://` inside a string from swallowing the rest of its line.
 */
export function blankComments(text) {
  const blank = (m) => m.split('\n').map((line) => ' '.repeat(line.length)).join('\n');
  return text
    .replace(/\/\*[\s\S]*?\*\//g, blank)
    .replace(/(^|\s)\/\/[^\n]*/g, (m, lead) => lead + blank(m.slice(lead.length)));
}

/** 1-based line and column of an offset. */
export function positionAt(text, index) {
  let line = 1;
  let start = 0;
  for (let i = text.indexOf('\n'); i !== -1 && i < index; i = text.indexOf('\n', i + 1)) {
    line += 1;
    start = i + 1;
  }
  return { line, col: index - start + 1 };
}

const IMPORT = /\bimport\s+(?:([^;'"]*?)\s+from\s+)?(['"])([^'"\n]+)\2/g;

/**
 * Every import statement.
 * @returns {{source: string, index: number, default: string|null, namespace: string|null,
 *   named: {imported: string, local: string}[]}[]}
 */
export function importsOf(text) {
  const out = [];
  for (const m of text.matchAll(IMPORT)) {
    const clause = (m[1] ?? '').trim();
    const record = { source: m[3], index: m.index, default: null, namespace: null, named: [] };
    const braces = clause.match(/\{([\s\S]*)\}/);
    if (braces) {
      for (const raw of braces[1].split(',')) {
        const s = raw.trim().replace(/^type\s+/, '');
        if (!s) continue;
        const [imported, local] = s.split(/\s+as\s+/).map((x) => x.trim());
        record.named.push({ imported, local: local ?? imported });
      }
    }
    const rest = clause.replace(/\{[\s\S]*\}/, '').split(',').map((x) => x.trim()).filter(Boolean);
    for (const part of rest) {
      const ns = part.match(/^\*\s+as\s+([\w$]+)$/);
      if (ns) record.namespace = ns[1];
      else if (/^[\w$]+$/.test(part)) record.default = part;
    }
    out.push(record);
  }
  return out;
}

/**
 * The offset just past the bracket that closes the one at `start`, skipping
 * strings and template literals; -1 if it never closes. A quote left open on
 * its line is read as text, so an apostrophe in JSX text does not end the scan.
 */
export function closeOf(text, start) {
  const open = text[start];
  const close = { '{': '}', '(': ')', '[': ']' }[open];
  let depth = 0;
  for (let i = start; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === '"' || ch === "'") {
      const end = endOfString(text, i);
      if (end !== -1) i = end - 1;
    } else if (ch === '`') {
      const end = endOfTemplate(text, i);
      if (end === -1) return -1;
      i = end - 1;
    } else if (ch === open) depth += 1;
    else if (ch === close) {
      depth -= 1;
      if (depth === 0) return i + 1;
    }
  }
  return -1;
}

function endOfString(text, start) {
  const quote = text[start];
  for (let i = start + 1; i < text.length; i += 1) {
    if (text[i] === '\\') i += 1;
    else if (text[i] === quote) return i + 1;
    else if (text[i] === '\n') return -1;
  }
  return -1;
}

function endOfTemplate(text, start) {
  for (let i = start + 1; i < text.length; i += 1) {
    if (text[i] === '\\') i += 1;
    else if (text[i] === '`') return i + 1;
    else if (text[i] === '$' && text[i + 1] === '{') {
      const end = closeOf(text, i + 1);
      if (end === -1) return -1;
      i = end - 1;
    }
  }
  return -1;
}

/** A quote where a value can start; an apostrophe in JSX text is not one. */
const VALUE_QUOTE = /["'`](?<=(?:[=(,:[{?+&|;]|=>|\breturn)\s*.)/g;

/** The `[start, end)` of every string and template literal. */
export function stringsOf(text) {
  const out = [];
  for (const { index, 0: quote } of text.matchAll(VALUE_QUOTE)) {
    if (index < (out.at(-1)?.[1] ?? 0)) continue;
    const end = quote === '`' ? endOfTemplate(text, index) : endOfString(text, index);
    if (end !== -1) out.push([index, end]);
  }
  return out;
}

const TAG_START = /<([A-Za-z_$][\w$]*(?:\.[\w$]+)*)/g;
const ATTR_NAME = /[A-Za-z_$][\w$:.-]*/y;
const NUMBER = /^-?\d+(?:\.\d+)?$/;

/** A literal written inside `{...}`: `'x'`, `"x"`, a template with no `${}`, or a number. */
export function literalOf(inner) {
  const s = inner.trim();
  const str = s.match(/^(['"`])((?:(?!\1)[^\\]|\\.)*)\1$/);
  if (str && !(str[1] === '`' && str[2].includes('${'))) return { kind: 'string', text: str[2] };
  if (NUMBER.test(s)) return { kind: 'number', text: s };
  return { kind: 'expression', text: s };
}

/**
 * Every JSX opening tag, lowercase and capitalized.
 * @returns {{name: string, index: number, spread: boolean, spreads: {index: number, value: string}[],
 *   attributes: {name: string, index: number, value: {kind: 'string'|'number'|'expression'|'bare', text?: string}}[]}[]}
 */
export function jsxElementsOf(text) {
  const out = [];
  for (const m of text.matchAll(TAG_START)) {
    const before = text[m.index - 1];
    if (before && /[\w$)\].]/.test(before)) continue; // `a<B`, `useState<T>`, `x)<y`
    const el = tagAt(text, m.index, m[1]);
    if (el) out.push(el);
  }
  return out;
}

function tagAt(text, index, name) {
  const el = { name, index, end: index, selfClosing: false, spread: false, spreads: [], attributes: [] };
  let i = index + 1 + name.length;
  for (;;) {
    while (/\s/.test(text[i] ?? '')) i += 1;
    if (text[i] === '>' || (text[i] === '/' && text[i + 1] === '>')) {
      el.selfClosing = text[i] === '/';
      el.end = el.selfClosing ? i + 2 : i + 1;
      return el;
    }
    if (text[i] === '{') {
      if (!/^\{\s*\.\.\./.test(text.slice(i, i + 8))) return null;
      const end = closeOf(text, i);
      if (end === -1) return null;
      el.spread = true;
      el.spreads.push({ index: i, value: text.slice(i + 1, end - 1).trim().slice(3).trim() });
      i = end;
      continue;
    }
    ATTR_NAME.lastIndex = i;
    const n = ATTR_NAME.exec(text);
    if (!n) return null;
    const attr = { name: n[0], index: i, value: { kind: 'bare' } };
    i += n[0].length;
    let j = i;
    while (/\s/.test(text[j] ?? '')) j += 1;
    if (text[j] === '=') {
      j += 1;
      while (/\s/.test(text[j] ?? '')) j += 1;
      if (text[j] === '"' || text[j] === "'") {
        const end = text.indexOf(text[j], j + 1);
        if (end === -1) return null;
        attr.value = { kind: 'string', text: text.slice(j + 1, end) };
        i = end + 1;
      } else if (text[j] === '{') {
        const end = closeOf(text, j);
        if (end === -1) return null;
        attr.value = literalOf(text.slice(j + 1, end - 1));
        attr.end = end;
        i = end;
      } else return null;
    } else if (j === i && !/[\s/>]/.test(text[i] ?? '')) return null;
    el.attributes.push(attr);
  }
}

/** Split at depth-0 commas, keeping each part's offset. */
export function topLevelParts(text, base) {
  const parts = [];
  let start = 0;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if ('{(['.includes(ch)) {
      const end = closeOf(text, i);
      if (end === -1) break;
      i = end - 1;
    } else if (ch === '"' || ch === "'") {
      const end = endOfString(text, i);
      if (end === -1) break;
      i = end - 1;
    } else if (ch === '`') {
      const end = endOfTemplate(text, i);
      if (end === -1) break;
      i = end - 1;
    } else if (ch === ',') {
      parts.push({ text: text.slice(start, i), index: base + start });
      start = i + 1;
    }
  }
  parts.push({ text: text.slice(start), index: base + start });
  return parts;
}

/** The top-level `key: value` pairs of the object literal that opens at `open`, or null where it never closes. */
function propertiesOf(text, open) {
  const end = closeOf(text, open);
  if (end === -1) return null;
  const properties = [];
  for (const part of topLevelParts(text.slice(open + 1, end - 1), open + 1)) {
    const kv = part.text.match(/^(\s*)(?:(['"])([^'"]+)\2|([\w$]+))\s*:\s*([\s\S]*?)\s*$/);
    if (kv) properties.push({ key: kv[3] ?? kv[4], value: kv[5], index: part.index + kv[1].length });
  }
  return properties;
}

/**
 * Every `style={{ ... }}` object literal and its top-level properties.
 * @returns {{index: number, properties: {key: string, value: string, index: number}[]}[]}
 */
export function styleObjectsOf(text) {
  return [...text.matchAll(/\bstyle\s*=\s*\{\s*\{/g)].flatMap((m) => {
    const properties = propertiesOf(text, m.index + m[0].length - 1);
    return properties ? [{ index: m.index, properties }] : [];
  });
}

/** The offset where the expression that starts at `start` ends: its `;` or `,`, or the line where every bracket is closed. */
function endOfExpression(text, start) {
  for (let i = start; i < text.length; i += 1) {
    if ('{(['.includes(text[i])) {
      const end = closeOf(text, i);
      if (end === -1) return text.length;
      i = end - 1;
    } else if (';,)}]'.includes(text[i])) return i;
    else if (text[i] === '\n' && /\S/.test(text.slice(start, i)) && !/(?:=>|[?:&|=(])\s*$/.test(text.slice(start, i)) && !/^\s*[?:&|.]/.test(text.slice(i))) return i;
  }
  return text.length;
}

/** The innermost `{` whose block holds `index`, or -1 at the top of the file. `ends` keeps each block's end between questions. */
function blockAround(text, index, ends) {
  for (let i = text.lastIndexOf('{', index - 1); i !== -1; i = i === 0 ? -1 : text.lastIndexOf('{', i - 1)) {
    if (!ends.has(i)) ends.set(i, closeOf(text, i));
    if (ends.get(i) > index) return i;
  }
  return -1;
}

/** The pieces of an expression that can be its value: both results of `?:`, both sides of `||` and `??`, and the right of `&&`. A test is not a value. */
function branchesOf(text, start, end) {
  const out = [];
  let from = start;
  for (let i = start; i < end; i += 1) {
    const ch = text[i];
    if ('{(['.includes(ch)) i = closeOf(text, i) - 1 || end;
    else if (/["']/.test(ch)) i = (endOfString(text, i) - 1) || i;
    else if (ch === '`') i = endOfTemplate(text, i) - 1;
    else if ('?:&|'.includes(ch)) {
      const isTest = ch === '&' || (ch === '?' && text[i + 1] !== '?');
      if (!isTest) out.push([from, i]);
      if (text[i + 1] === ch) i += 1;
      from = i + 1;
    }
    if (i < start) return [[start, end]]; // a bracket or quote that never closes: read it as one piece
  }
  return [...out, [from, end]];
}

/**
 * Every object literal a file builds away from the tag and then hands to a
 * `style`: `style={card}`, `style={on ? card : null}`, `style={markOf(status)}`,
 * `style={MARKS[status]}`, or `...bar` inside one of those. A name is followed
 * to where this file declares it in reach of the tag, and a function to what it
 * returns; what a call is handed is not a style.
 * @returns {{index: number, properties: {key: string, value: string, index: number}[]}[]}
 */
export function builtStyleObjectsOf(text) {
  const opens = new Set();
  const followed = new Set();
  const ends = new Map();

  /** Whether a function between the declaration and `use` takes a parameter of this name, which hides it. */
  const isParameter = (word, from, use) => {
    const names = new RegExp(`(?<![\\w$])${word}(?![\\w$])`);
    for (const m of text.slice(from, use).matchAll(/(?:\(([^()]*)\)|([\w$]+))\s*=>\s*|\bfunction\b[^(]*\(([^()]*)\)\s*/g)) {
      // `{ card: c }` gives `c`, and `on = card` only reads it.
      const given = (m[1] ?? m[2] ?? m[3]).replace(/=\s*[^,{}]+/g, '').replace(/\{[^{}]*\}/g, (inner) => inner.replace(/[\w$]+\s*:/g, ''));
      if (!names.test(given)) continue;
      const body = from + m.index + m[0].length;
      if (use < (text[body] === '{' ? closeOf(text, body) : endOfExpression(text, body))) return true;
    }
    return false;
  };

  /** Where the values a name stands for start, as seen from `use`: its declaration, and what it is set to beside it. */
  const valuesOf = (name, use) => {
    const word = name.replace(/\$/g, '\\$&');
    const declared = [];
    for (const m of text.matchAll(new RegExp(`\\b(?:const|let|var)\\s+${word}\\s*=\\s*`, 'g'))) declared.push({ at: m.index, start: m.index + m[0].length });
    for (const m of text.matchAll(new RegExp(`\\bfunction\\s+${word}\\s*\\(`, 'g'))) declared.push({ at: m.index, start: m.index });
    const inReach = declared
      .map((entry) => ({ ...entry, block: blockAround(text, entry.at, ends) }))
      .filter(({ block }) => block === -1 || (block < use && use < ends.get(block)))
      .sort((one, other) => other.block - one.block);
    if (!inReach.length || isParameter(word, inReach[0].at, use)) return [];
    const [{ block, start, at }] = inReach;
    const until = block === -1 ? text.length : ends.get(block);
    const set = [];
    if (/^(?:let|var)\b/.test(text.slice(at))) {
      for (const m of text.slice(0, until).matchAll(new RegExp(`(?<![\\w$.]|(?:const|let|var)\\s+)${word}\\s*=(?![=>])\\s*(?=[^\\s{]|\\{[^{])`, 'g'))) if (m.index > at) set.push(m.index + m[0].length);
    }
    return [start, ...set];
  };

  const readObject = (open) => {
    if (opens.has(open)) return;
    opens.add(open);
    readSpreads(open);
  };
  const readSpreads = (open) => {
    const end = closeOf(text, open);
    if (end === -1) return;
    for (const part of topLevelParts(text.slice(open + 1, end - 1), open + 1)) {
      const spread = part.text.match(/^\s*\.\.\./);
      if (spread) readValue(part.index + spread[0].length, part.index + part.text.length);
    }
  };
  const readFunction = (start) => {
    const isArrow = !/^(?:async\s+)?function\b/.test(text.slice(start, start + 20));
    const params = text.indexOf('(', start);
    const named = isArrow && /^(?:async\s+)?[\w$]+\s*=>/.test(text.slice(start, start + 80));
    const after = named ? start : closeOf(text, params);
    if (after === -1) return;
    const body = isArrow ? text.indexOf('=>', after) + 2 + text.slice(text.indexOf('=>', after) + 2).search(/\S/) : text.indexOf('{', after);
    if (text[body] !== '{') {
      readValue(body, endOfExpression(text, body));
      return;
    }
    const end = closeOf(text, body);
    for (let i = body + 1; i < end; i += 1) {
      // A callback's own return is the callback's, not this function's.
      if ('(['.includes(text[i])) i = Math.max(i, closeOf(text, i) - 1);
      else if (/^return\b/.test(text.slice(i, i + 7)) && !/[\w$.]/.test(text[i - 1])) {
        const value = i + 6 + text.slice(i + 6).search(/\S/);
        readValue(value, endOfExpression(text, value));
        i = Math.max(i, endOfExpression(text, value) - 1);
      }
    }
  };
  const readValue = (from, end) => {
    const start = from + Math.max(0, text.slice(from, end).search(/\S/));
    if (start >= end) return;
    const here = text.slice(start, end).trimEnd();
    const key = `${start}:${end}`;
    if (followed.has(key)) return;
    followed.add(key);
    if (/^(?:async\s+)?(?:function\b|[\w$]+\s*=>)/.test(here) || (here[0] === '(' && /^\s*(?::[^=]+)?=>/.test(text.slice(closeOf(text, start), end)))) {
      readFunction(start);
      return;
    }
    const branches = branchesOf(text, start, start + here.length);
    if (branches.length > 1 || branches[0][0] !== start) {
      branches.forEach(([one, other]) => readValue(one, other));
      return;
    }
    if (here[0] === '{') readObject(start);
    else if (here[0] === '(' && closeOf(text, start) === start + here.length) readValue(start + 1, start + here.length - 1);
    else {
      const called = here.match(/^(?:React\.)?([A-Za-z_$][\w$]*)\s*(\(|\[|\.|$)/);
      if (!called) return;
      const [, name, next] = called;
      if (name === 'useMemo' && next === '(') {
        const inner = start + here.indexOf('(') + 1;
        readValue(inner, endOfExpression(text, inner));
      } else if (next === '(' || next === '') {
        for (const value of valuesOf(name, start)) readValue(value, text.startsWith('function', value) ? closeOf(text, text.indexOf('{', closeOf(text, text.indexOf('(', value)))) : endOfExpression(text, value));
      } else {
        // `MARKS[status]` can be any entry of the map; `MARKS.missed` is that one.
        const entry = next === '.' ? here.match(/^[\w$]+\.([\w$]+)$/)?.[1] : null;
        if (next === '.' && !entry) return;
        for (const value of valuesOf(name, start)) {
          if (text[value] !== '{') continue;
          for (const property of propertiesOf(text, value) ?? []) {
            if (entry && property.key !== entry) continue;
            const at = text.indexOf(property.value, property.index + property.key.length);
            if (property.value[0] === '{') readObject(at);
          }
        }
      }
    }
  };

  for (const m of text.matchAll(/\bstyle\s*=\s*\{\s*/g)) {
    const inner = m.index + m[0].length;
    const outer = m.index + m[0].indexOf('{');
    const end = closeOf(text, outer);
    if (end === -1) continue;
    // `style={{ ... }}` is read by `styleObjectsOf`; only what it spreads is built elsewhere.
    if (text[inner] === '{') readSpreads(inner);
    else readValue(inner, end - 1);
  }
  return [...opens].sort((one, other) => one - other).flatMap((open) => {
    const properties = propertiesOf(text, open);
    return properties?.length ? [{ index: open, properties }] : [];
  });
}
