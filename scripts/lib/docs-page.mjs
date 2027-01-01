/**
 * The page model: one design-system docs page (`.mdx`) read into one fixed
 * shape, so every reader of a page reads it the same way and a heading rename
 * is a one-place change.
 *
 *   readDocsPage(source, {kind?, root?, file?})   the page model:
 *     { kind, title, intro, sections, alternatives, rules, related, aliases, figmaMeta }
 *       title         a foundation page's FoundationHero or DocsLanding title, or the page's `#` heading, or null
 *       sections      [{title, level, text, subsections: [{title, level, text}]}]
 *       alternatives  [{text, routesTo}]  the lines under Alternatives, each with the component it names
 *       rules         [{id, sentence, text, tag}]  one per `###` under Best practices, id from the slug,
 *                     tag the `<RuleTag kind>` under its heading (`automatic` or `review`), or null
 *       related       the lines under Related
 *       aliases       the page's `export const aliases = [...]`, or []
 *       figmaMeta     the page's `export const figmaMeta = {...}`, parsed, or null
 *       foldedFigmaMeta  the page's `export const foldedFigmaMeta = {...}`, parsed, or null: the Figma record of each component
 *                     whose docs page folded into this page, keyed by component name (see the registry generator)
 *   sectionText(page, title)        one section's text, or null
 *   pageText(page)                  the whole page as markdown: `#` title, intro, `##` sections
 *   withoutFolded(page)             the page without the sections its folded components read as their own, for ranking its subject
 *   foldedViewOf(page, name)        the page as one folded component reads it: its own sections, or the page itself
 *   createPageFinder(root, registry?)  ({name, source}) → the page's repo path, or null
 *   pagesUnder(root, dir?)          every authored `.mdx` under the design-system source, or under `dir`
 *   topLevelEntries(text, open)     the entries of the literal group opening at `open`, as written
 *   importedConstants(root, file, source)  the literal constants a page imports: name → value
 *   exportedValue(root, file, name)        one literal constant a module exports, or undefined
 *
 * TWO ADAPTERS. A component page is markdown under `##` headings (a page with
 * none reads its `###` headings as its sections). A foundation page has no
 * markdown headings: its sections are `<FoundationSection title>` and
 * `<FoundationSubsection title>`, its facts `<TokenTable>` and `<RefTable>`
 * props. `kind` says which; left out, a page with a FoundationSection is a
 * foundation page.
 *
 * JSX TO TEXT. No raw JSX reaches the model's text. A docs table (`DocsTable`,
 * `table`, `RefTable`) becomes one markdown row per line; a `TokenTable` one
 * line per token. A do/don't pair (`DoDontPair`, `DoDont` with `Do`/`Dont`, or a `DoDontStory`'s caption props)
 * keeps its captions as `Do:` and `Don't:` lines and drops the examples.
 * A `DocsLink` keeps its text; a container's `TypeCard` (or an overview's `ThumbTile`) becomes `- **Title.** line`. Layout wrappers (`DocsTabs`, `DocsTab`, `div`, fragments) give up their
 * children; a `Banner` keeps its text, since foundation pages state rules in
 * one; inline tags become markdown (`code` and `C` to backticks, `strong` to
 * bold). A component that only shows a value gives that value (`VoiceTag`,
 * `SpringMs`, `Ms`, `Hz`). A do/don't example keeps its `<Say>` lines, a `Callout` its
 * title and words, a `FoundationExample` its caption. A table column left empty by dropped elements goes,
 * and a foundation section of examples alone lists their titles. Every other
 * element is dropped. Code fences and code spans are kept
 * as written. ESM (`import`, `export`) is read for figmaMeta and aliases and
 * never reaches the text.
 *
 * EXPRESSIONS. A string literal is its text (`{' '}` is a space). A constant
 * the page imports from design-system source, when its export is a literal,
 * is its value: `` `MAX_STACKED`{` (${MAX_STACKED})`} `` reads
 * "`MAX_STACKED` (2)", an array joined with ` · `. The reference
 * grammar is a name, member steps and one `.join()`, read statically; nothing on
 * the page is evaluated. Constants resolve only when the caller passes `root`
 * and `file`; `check:ds-writing` passes neither, so a number shown through a
 * constant never reads as a bare number there. Every other expression is dropped.
 *
 * FINDING A PAGE. A component's page is the page whose `<Meta of>` stories
 * file names it as `component`, matched by the source file the stories import
 * it from (or by name, when they import it from a barrel); failing that, the
 * component registry's `mdxPath`, when the registry entry's source is the
 * component's. Never by guessing from the folder: a folder can hold another
 * component's page, and a name can belong to three files.
 *
 * No MDX parser: line and character scanning, which never throws on a page it
 * cannot follow (a bad figmaMeta literal is the one error, as the registry
 * generator has always reported it).
 */

import fs from 'node:fs';
import path from 'node:path';
import { readStorybookPage, resolveStorybookSource as resolveSpec } from './storybook-pages.mjs';
import { trackedFiles } from './tracked-sources.mjs';
import { measureSpring } from '../../design-system/src/tokens/spring.js';
import { SPRINGS } from '../../design-system/src/tokens/ladder/springs.generated.js';

// ── scanning ────────────────────────────────────────────────────────────────

const isTagStart = (s, i) => s[i] === '<' && /[A-Za-z>]/.test(s[i + 1] ?? '');
const atLineStart = (s, i) => i === 0 || s[i - 1] === '\n';

/** The index after a quoted string starting at `i`. */
function skipString(s, i) {
  const q = s[i];
  for (let j = i + 1; j < s.length; j++) {
    if (s[j] === '\\') j++;
    else if (s[j] === q) return j + 1;
  }
  return s.length;
}

/** The index after a line or block comment starting at `i`, or `i` when none starts there. */
function skipComment(s, i) {
  if (s[i] !== '/') return i;
  if (s[i + 1] === '*') {
    const end = s.indexOf('*/', i + 2);
    return end === -1 ? s.length : end + 2;
  }
  if (s[i + 1] === '/') {
    const end = s.indexOf('\n', i);
    return end === -1 ? s.length : end;
  }
  return i;
}

/** The index after the balanced `{`, `[` or `(` group starting at `i`, or -1 when it never closes: strings, comments and JSX inside are skipped whole. */
function groupEnd(s, i) {
  const close = { '{': '}', '[': ']', '(': ')' };
  const stack = [close[s[i]]];
  let j = i + 1;
  while (j < s.length && stack.length) {
    const ch = s[j];
    if (ch === '"' || ch === "'" || ch === '`') j = skipString(s, j);
    else if (skipComment(s, j) !== j) j = skipComment(s, j);
    else if (isTagStart(s, j)) j = readElement(s, j).end;
    else if (close[ch]) {
      stack.push(close[ch]);
      j++;
    } else {
      if (ch === stack[stack.length - 1]) stack.pop();
      j++;
    }
  }
  return stack.length ? -1 : j;
}

/** The index after the balanced group starting at `i`; a group that never closes runs to the end of the text. */
function skipGroup(s, i) {
  const end = groupEnd(s, i);
  return end === -1 ? s.length : end;
}

/** The index after a fenced code block whose opening line starts at `i`. */
function skipFence(s, i) {
  const open = s.slice(i).match(/^[ \t]*(`{3,}|~{3,})/)[1];
  let j = s.indexOf('\n', i);
  while (j !== -1) {
    const lineEnd = s.indexOf('\n', j + 1);
    const line = s.slice(j + 1, lineEnd === -1 ? undefined : lineEnd);
    if (line.trim().startsWith(open)) return lineEnd === -1 ? s.length : lineEnd;
    j = lineEnd;
  }
  return s.length;
}

const fenceAt = (s, i) => atLineStart(s, i) && /^[ \t]*(`{3}|~{3})/.test(s.slice(i, i + 12));

/** The index after the code span starting at `i`, or -1 when the backticks never close. */
function skipCodeSpan(s, i) {
  const ticks = s.slice(i).match(/^`+/)[0];
  const end = s.indexOf(ticks, i + ticks.length);
  return end === -1 || s.slice(i, end).includes('\n\n') ? -1 : end + ticks.length;
}

/**
 * One JSX element starting at `i` (`<Name …>…</Name>`, `<Name … />` or a
 * fragment): `{name, attrs, children, end}`. An element that never closes runs
 * to the end of the text.
 */
export function readElement(s, i) {
  const name = s[i + 1] === '>' ? '' : s.slice(i + 1).match(/^[A-Za-z][\w.:-]*/)[0];
  let j = i + 1 + name.length;
  const attrsStart = j;
  while (j < s.length && s[j] !== '>') {
    if (s[j] === '"' || s[j] === "'") j = skipString(s, j);
    else if (s[j] === '{') j = skipGroup(s, j);
    else j++;
  }
  const selfClosing = s[j - 1] === '/';
  const attrs = s.slice(attrsStart, selfClosing ? j - 1 : j);
  j++;
  if (selfClosing || /^(br|hr|img|input|col|meta)$/i.test(name)) return { name, attrs, children: '', end: j };
  const childrenStart = j;
  while (j < s.length) {
    if (fenceAt(s, j)) j = skipFence(s, j);
    else if (s[j] === '`') {
      const end = skipCodeSpan(s, j);
      j = end === -1 ? j + 1 : end;
    } else if (s.startsWith('<!--', j)) {
      const end = s.indexOf('-->', j);
      j = end === -1 ? s.length : end + 3;
    } else if (s[j] === '{') j = skipGroup(s, j);
    else if (s[j] === '<' && s[j + 1] === '/') {
      const close = s.indexOf('>', j);
      return { name, attrs, children: s.slice(childrenStart, j), end: close === -1 ? s.length : close + 1 };
    } else if (isTagStart(s, j)) j = readElement(s, j).end;
    else j++;
  }
  return { name, attrs, children: s.slice(childrenStart), end: s.length };
}

/** The index after the ESM block (`import` / `export` statements and the comment lines among them) starting at `i`: it ends at a blank line. */
function skipEsm(s, i) {
  let j = i;
  while (j < s.length) {
    const ch = s[j];
    if (ch === '"' || ch === "'" || ch === '`') j = skipString(s, j);
    else if (ch === '{' || ch === '[' || ch === '(') j = skipGroup(s, j);
    else if (ch === '/' && s[j + 1] === '/') {
      const end = s.indexOf('\n', j);
      j = end === -1 ? s.length : end;
    } else if (ch === '\n' && /^\n[ \t]*(\n|$)/.test(s.slice(j))) return j;
    else j++;
  }
  return s.length;
}

// ── attribute and literal values ────────────────────────────────────────────

/** A JS string literal's value. */
function unquote(lit) {
  return lit.slice(1, -1).replace(/\\(.)/g, '$1');
}
const isStringLiteral = (t) => /^(["'`])[\s\S]*\1$/.test(t) && skipString(t, 0) === t.length;

/** Split `text` at top-level commas: strings, comments, groups and JSX stay whole. */
function splitTop(text) {
  const parts = [];
  let start = 0;
  let j = 0;
  while (j < text.length) {
    const ch = text[j];
    if (ch === '"' || ch === "'" || ch === '`') j = skipString(text, j);
    else if (skipComment(text, j) !== j) j = skipComment(text, j);
    else if (ch === '{' || ch === '[' || ch === '(') j = skipGroup(text, j);
    else if (isTagStart(text, j)) j = readElement(text, j).end;
    else if (ch === ',') {
      parts.push(text.slice(start, j));
      start = ++j;
    } else j++;
  }
  parts.push(text.slice(start));
  return parts.map((p) => p.trim()).filter(Boolean);
}

/**
 * The top-level entries of the `{`, `[` or `(` group starting at `open`, each
 * as written and trimmed (`key: value` for an object): strings, comments,
 * nested groups and JSX stay whole. An entry's leading comment stays on it.
 */
export function topLevelEntries(text, open) {
  return splitTop(text.slice(open + 1, skipGroup(text, open) - 1));
}

/** An element's attributes: name → raw value (`"…"`, `'…'`, `{…}`, or true). */
export function attrsOf(raw) {
  const out = {};
  let j = 0;
  while (j < raw.length) {
    const m = raw.slice(j).match(/^\s*([A-Za-z_][\w.:-]*)/);
    if (!m) {
      j++;
      continue;
    }
    j += m[0].length;
    if (raw[j] !== '=') {
      out[m[1]] = true;
      continue;
    }
    j++;
    const start = j;
    if (raw[j] === '"' || raw[j] === "'") j = skipString(raw, j);
    else if (raw[j] === '{') j = skipGroup(raw, j);
    out[m[1]] = raw.slice(start, j);
  }
  return out;
}

/** A value as text: a string literal unquoted, JSX as inline markdown, anything else as written. */
function valueText(raw) {
  if (raw === undefined || raw === true) return '';
  let t = String(raw).trim();
  if (/^["']/.test(t)) return unquote(t);
  if (t.startsWith('{') && t.endsWith('}')) t = t.slice(1, -1).trim();
  if (isStringLiteral(t)) return unquote(t);
  if (isTagStart(t, 0)) return inline(convert(t));
  return t;
}

/** The items of an array literal (`[a, b]`, or `{[a, b]}`). */
function arrayItems(raw) {
  let t = String(raw ?? '').trim();
  if (t.startsWith('{') && t.endsWith('}')) t = t.slice(1, -1).trim();
  if (!t.startsWith('[') || !t.endsWith(']')) return [];
  return splitTop(t.slice(1, -1));
}

/** An object literal's fields: key → raw value. */
function objectFields(raw) {
  const t = raw.trim();
  if (!t.startsWith('{') || !t.endsWith('}')) return {};
  const out = {};
  for (const part of splitTop(t.slice(1, -1))) {
    const m = part.match(/^["']?([\w-]+)["']?\s*:\s*([\s\S]*)$/);
    if (m) out[m[1]] = m[2];
  }
  return out;
}

// ── expressions ─────────────────────────────────────────────────────────────

/**
 * The constants a page's expressions may show, set by `readDocsPage` for the
 * page it is reading: name → value. Empty when the caller passed no `root`.
 */
let scope = new Map();

/**
 * A literal's value, statically: a number, a string with no `${}`, `true`,
 * `false`, `null`, or an array or object of these. `undefined` for anything
 * else, so a computed value is never guessed at.
 */
export function literalValue(text) {
  const t = String(text ?? '').trim();
  if (/^-?\d+(\.\d+)?$/.test(t)) return Number(t);
  if (/^(true|false|null)$/.test(t)) return JSON.parse(t);
  if (isStringLiteral(t)) return t.startsWith('`') && t.includes('${') ? undefined : unquote(t);
  if (t.startsWith('[') && skipGroup(t, 0) === t.length) {
    const items = splitTop(t.slice(1, -1)).map(literalValue);
    return items.includes(undefined) ? undefined : items;
  }
  if (t.startsWith('{') && skipGroup(t, 0) === t.length) {
    const out = {};
    for (const part of splitTop(t.slice(1, -1))) {
      const m = part.match(/^(?:["']([^"']+)["']|([A-Za-z_$][\w$]*))\s*:\s*([\s\S]+)$/);
      const value = m ? literalValue(m[3]) : undefined;
      if (value === undefined) return undefined;
      out[m[1] ?? m[2]] = value;
    }
    return out;
  }
  return undefined;
}

/**
 * A reference's value from `scope`: `NAME`, then any of `.key`, `['key']`,
 * `[0]`, `.length`, and at most one `.join('sep')` at the end. `undefined`
 * when a step does not resolve. Nothing is evaluated: the grammar is the whole
 * of what a page may compute.
 */
function referenceValue(expr) {
  const m = expr.trim().match(/^([A-Za-z_$][\w$]*)((?:\.[A-Za-z_$][\w$]*|\[\s*(?:\d+|'[^']*'|"[^"]*")\s*\])*)(?:\.join\(\s*('[^']*'|"[^"]*")\s*\))?$/);
  if (!m || !scope.has(m[1])) return undefined;
  let value = scope.get(m[1]);
  for (const [, dot, idx] of m[2].matchAll(/\.([A-Za-z_$][\w$]*)|\[\s*(\d+|'[^']*'|"[^"]*")\s*\]/g)) {
    const key = dot ?? (/^\d/.test(idx) ? Number(idx) : unquote(idx));
    if (value === null || typeof value !== 'object' || !(key in value)) return undefined;
    value = value[key];
  }
  if (m[3] !== undefined) return Array.isArray(value) ? value.join(unquote(m[3])) : undefined;
  return value;
}

const shown = (value) => (Array.isArray(value) ? value.join(' · ') : value !== null && typeof value === 'object' ? undefined : String(value));

/**
 * An `{expression}` as text: a string literal is its value (`{' '}` is a
 * space), a reference to an imported constant is that constant's value (an
 * array joined with ` · `), a template literal is its text with each `${}`
 * filled the same way. Anything else, a comment or a call, is dropped whole.
 */
function expressionText(expr) {
  const t = expr.trim();
  if (!t || /^\/\*[\s\S]*\*\/$/.test(t)) return '';
  if (/^["']/.test(t) && isStringLiteral(t)) return unquote(t);
  if (t.startsWith('`') && isStringLiteral(t)) {
    let missing = false;
    const text = t.slice(1, -1).replace(/\$\{([^}]*)\}/g, (_, ref) => {
      const value = referenceValue(ref);
      const s = value === undefined ? undefined : shown(value);
      if (s === undefined) missing = true;
      return s ?? '';
    });
    return missing ? '' : text;
  }
  const value = referenceValue(t);
  return (value !== undefined && shown(value)) || '';
}

// ── JSX to text ─────────────────────────────────────────────────────────────

const inline = (md) => md.replace(/\s*\n\s*/g, ' ').replace(/\s{2,}/g, ' ').trim();
const block = (md) => `\n\n${md.trim()}\n\n`;
const tableRow = (cells) => `| ${cells.join(' | ')} |`;

/** The child elements of `children`, in order. */
function elementsIn(children) {
  const out = [];
  let j = 0;
  while (j < children.length) {
    if (fenceAt(children, j)) j = skipFence(children, j);
    else if (children[j] === '{') j = skipGroup(children, j);
    else if (isTagStart(children, j)) {
      const el = readElement(children, j);
      out.push(el);
      j = el.end;
    } else j++;
  }
  return out;
}

/** Every `<tr>` under an element, however deep (thead, tbody). */
function rowsIn(children) {
  const rows = [];
  for (const el of elementsIn(children)) {
    if (el.name === 'tr') rows.push(el);
    else rows.push(...rowsIn(el.children));
  }
  return rows;
}

/** A table's lines, without the columns no body row has words for: a cell that held only a drawing. */
function tableLines(rows) {
  const body = rows.filter((r) => !r.head);
  const width = Math.max(0, ...rows.map((r) => r.cells.length));
  const kept = [...Array(width).keys()].filter((k) => !body.length || body.some((r) => r.cells[k]));
  return rows.flatMap((r) => {
    const cells = kept.filter((k) => k < r.cells.length).map((k) => r.cells[k]);
    return r.head ? [tableRow(cells), tableRow(cells.map(() => '---'))] : [tableRow(cells)];
  });
}

function htmlTable(children) {
  const rows = rowsIn(children).map((tr) => {
    const cells = elementsIn(tr.children).filter((c) => c.name === 'th' || c.name === 'td');
    return { head: cells.length > 0 && cells.every((c) => c.name === 'th'), cells: cells.map((c) => inline(convert(c.children))) };
  });
  return block(tableLines(rows).join('\n'));
}

function refTable(attrs) {
  const head = arrayItems(attrs.head).map(valueText);
  const rows = arrayItems(attrs.rows).map((row) => ({ cells: arrayItems(row).map(valueText) }));
  return block(tableLines(head.length ? [{ head: true, cells: head }, ...rows] : rows).join('\n'));
}

function tokenTable(attrs) {
  const lines = arrayItems(attrs.rows).map((row) => {
    const f = objectFields(row);
    const figma = f.figma ? ` (${valueText(f.figma)})` : '';
    const use = f.use ?? f.description;
    return `- \`${valueText(f.token)}\`${figma}${use ? `: ${valueText(use)}` : ''}`;
  });
  return block(lines.join('\n'));
}

/** The `<Say>` lines anywhere in an example: the product copy it shows, which is the point of a wording pair. */
function saidIn(markup) {
  return elementsIn(String(markup ?? '')).flatMap((el) => (el.name === 'Say' ? [inline(convert(el.children))] : saidIn(el.children)));
}

/** A Do or Don't line: the copy the example says, if any, then its caption. */
function doLine(label, caption, example) {
  const raw = String(example ?? '').trim().replace(/^\{\s*\(?|\)?\s*\}$/g, '');
  const said = saidIn(raw).filter(Boolean).map((t) => `“${t}”`).join(' ');
  return `${label}: ${said && caption ? `${said} (${caption})` : said || caption}`.trim();
}

const msOf = (seconds) => (typeof seconds === 'number' ? `${Math.round(seconds * 1000)} ms` : '');

/** What `<SpringMs>` shows: the token's time, by the maths the token generator samples. */
function springText({ token, of = '"t90"', mode = '"productive"' }) {
  const entry = SPRINGS[valueText(token)];
  const config = entry?.[valueText(mode)] ?? entry?.productive;
  if (!config) return '';
  const { stiffness, damping, mass = 1 } = config;
  const ratio = Math.round((damping / (2 * Math.sqrt(stiffness * mass))) * 100) / 100;
  return msOf(measureSpring({ stiffness, ratio, mass })[valueText(of)]);
}

/** What `<Hz of>` shows: a sound key's note and pitch. */
function pitchText({ of }) {
  const key = scope.get('SOUND_SPEC')?.key?.[valueText(of)];
  return key ? `${key.note} (${key.hz} Hz)` : '';
}

/** A section's body; one that holds only examples lists their titles, not a bare heading. */
function sectionBody(el) {
  const body = convert(el.children);
  if (body.trim()) return body;
  return elementsIn(el.children).filter((c) => EXAMPLES.has(c.name)).map(keyStateText).join('');
}

/** One element as markdown text, by the JSX-to-text policy above. */
function elementText(el) {
  const attrs = attrsOf(el.attrs);
  const kids = () => convert(el.children);
  switch (el.name) {
    case 'FoundationSection':
      return `\n\n## ${valueText(attrs.title)}\n\n${sectionBody(el)}\n\n`;
    case 'FoundationSubsection':
      return `\n\n### ${valueText(attrs.title)}\n\n${sectionBody(el)}\n\n`;
    // The label of a folded block on the page; the headings inside say the same in the agent file.
    case 'summary':
      return '';
    case 'FoundationHero':
      return attrs.summary ? block(valueText(attrs.summary)) : '';
    case 'DocsLanding':
      return attrs.purpose ? block(valueText(attrs.purpose)) : '';
    case 'TokenTable':
      return tokenTable(attrs);
    case 'RefTable':
      return refTable(attrs);
    case 'DocsTable':
    case 'table':
      return htmlTable(el.children);
    case 'DoDontPair':
      return block([attrs.doExample || attrs.doCaption ? doLine('Do', valueText(attrs.doCaption), attrs.doExample) : null, attrs.dontExample || attrs.dontCaption ? doLine("Don't", valueText(attrs.dontCaption), attrs.dontExample) : null].filter(Boolean).join('\n'));
    case 'DoDontStory':
      return block([doLine('Do', valueText(attrs.doCaption)), doLine("Don't", valueText(attrs.dontCaption))].join('\n'));
    case 'DoDont':
      return block(elementsIn(el.children).map(elementText).map((t) => t.trim()).filter(Boolean).join('\n'));
    case 'Do':
      return block(doLine('Do', valueText(attrs.caption), el.children));
    case 'VoiceTag':
      // Self-closing: the word it shows is its prop, so without this a table cell comes out empty.
      return valueText(attrs.word).replace(/^./, (c) => c.toUpperCase());
    case 'Dont':
      return block(doLine("Don't", valueText(attrs.caption), el.children));
    case 'C':
    case 'code':
      return `\`${inline(kids())}\``;
    case 'strong':
    case 'b':
      return `**${inline(kids())}**`;
    case 'em':
      return `*${inline(kids())}*`;
    case 'DocsLink':
    case 'Say':
      return kids();
    case 'Callout':
      return block(`${attrs.title ? `**${valueText(attrs.title)}.** ` : ''}${kids().trim()}`);
    case 'FoundationExample':
      return block([valueText(attrs.caption), kids().trim()].filter(Boolean).join('\n\n'));
    case 'RuleHead':
      return block(`Serves: ${inline(kids())}`);
    case 'SpringMs':
      return springText(attrs);
    case 'Ms':
      return msOf(referenceValue(String(attrs.s ?? '').replace(/^\{|\}$/g, '')));
    case 'Hz':
      return pitchText(attrs);
    case 'TypeCard':
    case 'ThumbTile':
      return `- **${valueText(attrs.title)}.** ${inline(kids())}`;
    case 'TypeGrid':
    case 'ThumbGrid':
      return block(kids());
    case 'br':
      return '\n';
    case 'li':
      return `\n- ${inline(kids())}`;
    case 'p':
    case 'ul':
    case 'ol':
    case 'Banner':
    case 'Description':
    case 'FoundationProse':
    case 'LayerDetailRow':
    case 'DocsTabs':
    case 'DocsTab':
    case 'div':
    case '':
      return block(kids());
    default:
      // Any other lowercase tag gives up its text; any component is an example or a widget, and is dropped.
      return /^[a-z]/.test(el.name) ? kids() : '';
  }
}

/** Is the position `j` inside a `## Key states` section: the last `##` heading before it names one. */
function inKeyStates(s, j) {
  const heads = s.slice(0, j).match(/^## .*$/gm);
  return heads ? /^##\s+Key states\s*$/.test(heads[heads.length - 1]) : false;
}

/** The kind of the page being read, for the rules that differ by kind. */
let kindInRead = null;

const EXAMPLES = new Set(['ComponentExample', 'DocsInteractivePlayground']);

/**
 * Is the position `j` inside a `##` section that holds nothing but examples:
 * between its heading and the next, only example elements (`EXAMPLES`). Such a
 * section's words live in its examples' titles and descriptions, so dropping
 * them would leave a bare heading. A component page is left alone: its props
 * and Key states carry what its example-only sections show.
 */
function inExamplesOnlySection(s, j) {
  if (kindInRead === 'component') return false;
  const at = s.lastIndexOf('\n## ', j);
  const head = at !== -1 ? at + 1 : s.startsWith('## ') ? 0 : -1;
  if (head === -1) return false;
  const start = s.indexOf('\n', head);
  const next = s.slice(j).search(/^## /m);
  const end = next === -1 ? s.length : j + next;
  let k = start === -1 ? end : start;
  while (k < end) {
    if (/\s/.test(s[k])) k++;
    else if (isTagStart(s, k)) {
      const el = readElement(s, k);
      if (!EXAMPLES.has(el.name)) return false;
      k = el.end;
    } else return false;
  }
  return true;
}

/**
 * An example as one line, `- **Title.** what it shows`. A Key states section,
 * or any section of examples alone, is a run of live examples with nothing
 * else to read, so without this the heading comes out empty and every state
 * is lost.
 */
function keyStateText(el) {
  const attrs = attrsOf(el.attrs);
  const title = valueText(attrs.title);
  const line = inline(valueText(attrs.description));
  if (!title) return line ? `\n- ${line}\n` : '';
  return `\n- **${title}.** ${line}\n`;
}

/** MDX body text to markdown: elements by `elementText`, expressions by `expressionText`, ESM dropped, code kept. */
function convert(s) {
  let out = '';
  let j = 0;
  let text = 0;
  const flush = (to) => {
    out += s.slice(text, to);
  };
  while (j < s.length) {
    if (fenceAt(s, j)) {
      j = skipFence(s, j);
    } else if (s[j] === '`') {
      const end = skipCodeSpan(s, j);
      j = end === -1 ? j + 1 : end;
    } else if (atLineStart(s, j) && /^(import|export)\s/.test(s.slice(j, j + 7))) {
      flush(j);
      j = text = skipEsm(s, j);
    } else if (s.startsWith('<!--', j)) {
      flush(j);
      const end = s.indexOf('-->', j);
      j = text = end === -1 ? s.length : end + 3;
    } else if (s[j] === '{') {
      flush(j);
      const end = skipGroup(s, j);
      out += expressionText(s.slice(j + 1, end - 1));
      j = text = end;
    } else if (isTagStart(s, j)) {
      flush(j);
      const el = readElement(s, j);
      out += (el.name === 'ComponentExample' && inKeyStates(s, j)) || (EXAMPLES.has(el.name) && inExamplesOnlySection(s, j)) ? keyStateText(el) : elementText(el);
      j = text = el.end;
    } else j++;
  }
  flush(s.length);
  return out;
}

/** Tidy converted text: no trailing spaces, at most one blank line, outside code fences. */
function tidy(md) {
  const lines = md.split('\n');
  const out = [];
  let inFence = false;
  for (const raw of lines) {
    if (/^[ \t]*(`{3}|~{3})/.test(raw)) inFence = !inFence;
    const line = inFence || /^[ \t]*(`{3}|~{3})/.test(raw) ? raw.replace(/\s+$/, '') : raw.replace(/^[ \t]+(?=[|#]|Do:|Don't:)/, '').replace(/\s+$/, '');
    if (!inFence && line === '' && out[out.length - 1] === '') continue;
    out.push(line);
  }
  return out.join('\n').trim();
}

// ── sections ────────────────────────────────────────────────────────────────

/** The markdown headings of a text, outside code fences: `[{level, title, line}]`. */
function headingsOf(lines) {
  const out = [];
  let inFence = false;
  lines.forEach((l, line) => {
    if (/^[ \t]*(`{3}|~{3})/.test(l)) inFence = !inFence;
    const m = !inFence && l.match(/^(#{1,6})\s+(.*?)\s*#*\s*$/);
    if (m) out.push({ level: m[1].length, title: m[2], line });
  });
  return out;
}

/** Split text at headings of `level`: the text before the first one, and one part per heading. */
function splitAt(text, level) {
  const lines = text.split('\n');
  const heads = headingsOf(lines).filter((h) => h.level === level);
  const bound = (k) => {
    const next = headingsOf(lines).find((h) => h.line > heads[k].line && h.level <= level);
    return next ? next.line : lines.length;
  };
  return {
    before: lines.slice(0, heads.length ? heads[0].line : lines.length).join('\n').trim(),
    parts: heads.map((h, k) => ({ title: h.title, level, text: lines.slice(h.line + 1, bound(k)).join('\n').trim() })),
  };
}

/** The items of a list section: its bullets, each with its continuation lines; a section with no bullets reads as its paragraphs. */
function linesOf(text) {
  if (!text) return [];
  const items = [];
  for (const line of text.split('\n')) {
    const bullet = line.match(/^\s*(?:[-*+]|\d+\.)\s+(.*)$/);
    if (bullet) items.push(bullet[1].trim());
    else if (line.trim() && items.length && /^\s/.test(line)) items[items.length - 1] += ` ${line.trim()}`;
  }
  if (items.length) return items;
  return text.split(/\n\s*\n/).map(inline).filter((p) => p && !/^(#|\|)/.test(p));
}

/**
 * The Alternatives section's routes. A two-column table headed `When you need`
 * and `Use` reads as the same lines the list form gives: `For <need>, use <name>.`
 */
function routeLinesOf(text) {
  const rows = String(text ?? '').split('\n').filter((l) => l.startsWith('|')).map((l) => l.slice(1, -1).split(/(?<!\\)\|/).map((c) => c.trim()));
  if (rows[0]?.[0] !== 'When you need' || rows[0]?.[1] !== 'Use') return linesOf(text);
  return rows.slice(2).map(([need, use]) => `For ${need.charAt(0).toLowerCase()}${need.slice(1)}, use ${use}.`);
}

/**
 * Each captioned live example on the page, `{section, title, description}`, in
 * page order. The demos themselves do not travel to an agent; what each caption
 * says about picking that option does.
 */
function examplesOf(src) {
  const out = [];
  let section = null;
  let at = 0;
  for (const m of String(src).matchAll(/^## +(.+?)\s*$|<ComponentExample\b/gm)) {
    if (m[1]) section = m[1];
    else if (m.index >= at) {
      const el = readElement(src, m.index);
      at = el.end;
      const attrs = attrsOf(el.attrs);
      const title = valueText(attrs.title);
      // A JSX attribute spells a quote as an entity; an agent reads the character.
      const description = inline(valueText(attrs.description)).replace(/&quot;/g, '"').replace(/&(apos|#39);/g, "'").replace(/&amp;/g, '&');
      if (title && description) out.push({ section, title, description });
    }
  }
  return out;
}

/** A heading's slug: lowercase words joined by hyphens. */
export const slugOf = (title) =>
  title
    .toLowerCase()
    .replace(/[`*_]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

/**
 * Each rule's tag by its id: the `<RuleTag kind="automatic|review" />` under a
 * `###` heading, until the next heading. A component tag, so the text drops it;
 * read from the source instead.
 */
export function ruleTags(source) {
  const tags = {};
  let current = null;
  for (const line of String(source ?? '').split('\n')) {
    const heading = line.match(/^###\s+(.*?)\s*$/);
    if (heading) {
      current = slugOf(heading[1]);
      continue;
    }
    if (/^#{1,2}\s/.test(line)) current = null;
    const tag = current && line.match(/<RuleTag\b[^>]*?\bkind=["'](automatic|review)["']/);
    if (tag) tags[current] = tag[1];
  }
  return tags;
}

/** The first component name a line names in backticks (`Flag`, not `width`). */
const routeOf = (line) => line.match(/`([A-Z][A-Za-z0-9]*)`/)?.[1] ?? null;

/** The `export const <name> = {...}` literal, JSON-parsed; null when the page has none. */
function literalOf(source, name, label = name) {
  const m = source.search(new RegExp(`export\\s+const\\s+${name}\\s*=`));
  if (m === -1) return null;
  const braceStart = source.indexOf('{', m);
  if (braceStart === -1) return null;
  const end = groupEnd(source, braceStart);
  if (end === -1) return null;
  try {
    return JSON.parse(source.slice(braceStart, end));
  } catch (err) {
    throw new Error(`Failed to parse ${label} object: ${err.message}`);
  }
}

/** The `export const figmaMeta = {...}` literal, JSON-parsed; null when the page has none. */
const figmaMetaOf = (source) => literalOf(source, 'figmaMeta');

/** The `export const foldedFigmaMeta = {...}` literal, JSON-parsed; null when the page has none. */
const foldedFigmaMetaOf = (source) => literalOf(source, 'foldedFigmaMeta');

function aliasesOf(source) {
  const m = source.match(/export\s+const\s+aliases\s*=\s*(\[[\s\S]*?\])/);
  return m ? arrayItems(m[1]).filter(isStringLiteral).map(unquote) : [];
}

const sectionNamed = (sections, title) => sections.find((s) => s.title.toLowerCase() === title.toLowerCase()) ?? null;

/** One docs page as the page model (see the header). */
export function readDocsPage(source, { kind, root, file } = {}) {
  const src = String(source ?? '');
  const pageKind = kind ?? (/<FoundationSection\b/.test(src) ? 'foundation' : 'component');
  const outer = scope;
  const outerKind = kindInRead;
  kindInRead = pageKind;
  scope = root && file ? importedConstants(root, file, src) : new Map();
  let md;
  try {
    md = tidy(convert(src));
  } finally {
    scope = outer;
    kindInRead = outerKind;
  }
  const heads = headingsOf(md.split('\n'));
  const top = heads.some((h) => h.level === 2) ? 2 : heads.some((h) => h.level === 3) ? 3 : 2;
  const { before, parts } = splitAt(md, top);
  const sections = parts.map((p) => ({ ...p, subsections: splitAt(p.text, top + 1).parts }));
  const best = sectionNamed(sections, 'Best practices');
  const tags = ruleTags(src);
  return {
    kind: pageKind,
    title: src.match(/<(?:FoundationHero|DocsLanding)\b[^>]*?\btitle=["']([^"']*)["']/s)?.[1] ?? src.match(/<Title>([^<]+)<\/Title>/)?.[1].trim() ?? heads.find((h) => h.level === 1)?.title ?? null,
    intro: before.split(/\n\s*\n/).map((p) => p.trim()).filter((p) => p && !p.startsWith('#')).join('\n\n'),
    sections,
    alternatives: routeLinesOf(sectionNamed(sections, 'Alternatives')?.text).map((text) => ({ text, routesTo: routeOf(text) })),
    rules: (best?.subsections ?? []).map((r) => ({ id: slugOf(r.title), sentence: r.title, text: r.text, tag: tags[slugOf(r.title)] ?? null })),
    related: linesOf(sectionNamed(sections, 'Related')?.text),
    examples: examplesOf(src),
    aliases: aliasesOf(src),
    figmaMeta: figmaMetaOf(src),
    foldedFigmaMeta: foldedFigmaMetaOf(src),
  };
}

/** The whole page as markdown, by the model: its title, its intro, then each section under its `##` heading. */
export function pageText(page) {
  const parts = [page.title ? `# ${page.title}` : null, page.intro || null, ...page.sections.map((s) => `${'#'.repeat(s.level)} ${s.title}\n\n${s.text}`.trim())];
  return parts.filter(Boolean).join('\n\n');
}

/** A section's text by title (any case), or null. */
export function sectionText(page, title) {
  return sectionNamed(page.sections, title)?.text ?? null;
}

/** The first heading titled `title` at any depth, with the text under it: `{level, text}`, or null. */
function headingBlock(page, title) {
  const lines = pageText(page).split('\n');
  const heads = headingsOf(lines);
  const at = heads.find((h) => h.title.toLowerCase() === title.toLowerCase());
  if (!at) return null;
  const end = heads.find((h) => h.line > at.line && h.level <= at.level)?.line ?? lines.length;
  return { level: at.level, text: lines.slice(at.line + 1, end).join('\n').trim() };
}

/** The text without the headings in `titles` (lowercase) and what sits under each. */
function withoutBlocks(text, titles) {
  const lines = text.split('\n');
  const heads = headingsOf(lines);
  const drop = new Set();
  for (const at of heads.filter((h) => titles.has(h.title.toLowerCase()))) {
    const end = heads.find((h) => h.line > at.line && h.level <= at.level)?.line ?? lines.length;
    for (let i = at.line; i < end; i++) drop.add(i);
  }
  return drop.size ? lines.filter((_, i) => !drop.has(i)).join('\n').trim() : text;
}

/** A folded view with no usage section of its own reads its row of the page's type table. */
function typeRow(page, prefix) {
  const text = page.sections.find((s) => s.title === 'Usage');
  const all = [text?.text, ...(text?.subsections ?? []).map((s) => s.text)].join('\n');
  const row = all.split('\n').map((l) => l.split('|').map((c) => c.trim())).find((c) => c[2] === prefix);
  if (!row) return null;
  const example = `${row[3].charAt(0).toLowerCase()}${row[3].slice(1)}`;
  const when = row[1].replace(/^Otherwise: /, '');
  return { title: 'Usage', level: 2, text: `Use a ${prefix} when ${when.charAt(0).toLowerCase()}${when.slice(1)} For example, ${example}.`, subsections: [] };
}

/**
 * A component whose docs page folded into another page reads that page through
 * its own `view`, so its doc and its rank are its own sections and not the
 * whole page's: `foldedFigmaMeta[name].view = { prefix, rules }`. Its Usage,
 * Parts and Accessibility are the subsections the fold added, titled
 * `<prefix> usage`, `<prefix> parts` and `<prefix> accessibility`, and its Best
 * practices are the rules `rules` names, by sentence. The view has no path of
 * its own (`foldedView`): nothing that names a page names the one it was folded
 * into. A page with no such view is returned as it is.
 */
export function foldedViewOf(page, name) {
  const view = page.foldedFigmaMeta?.[name]?.view;
  if (!view) return page;
  // The subsection may sit anywhere on the page, such as under the Code tab, so it reads as a `##` section wherever it is.
  const own = (title, suffix) => {
    const block = headingBlock(page, `${view.prefix} ${suffix}`);
    if (!block) return null;
    const shift = block.level - 3;
    const text = shift > 0 ? block.text.replace(new RegExp(`^#{${shift}}(?=#{3,} )`, 'gm'), '') : block.text;
    return { title, level: 2, text, subsections: [] };
  };
  const rules = page.rules.filter((r) => view.rules.includes(r.sentence));
  const best = rules.length
    ? { title: 'Best practices', level: 2, text: rules.map((r) => `### ${r.sentence}\n\n${r.text}`).join('\n\n'), subsections: rules.map((r) => ({ title: r.sentence, level: 3, text: r.text })) }
    : null;
  return {
    ...page,
    title: view.prefix,
    sections: [own('Usage', 'usage') ?? typeRow(page, view.prefix), own('Parts', 'parts'), best, own('Accessibility', 'accessibility')].filter(Boolean),
    alternatives: [],
    examples: [],
    rules,
    related: [],
    intro: '',
    foldedFigmaMeta: null,
    foldedView: true,
    ownFigma: page.foldedFigmaMeta[name].figma ?? null,
  };
}

/**
 * The page without the sections its folded components read as their own: what the
 * page's subject is ranked on, so a component folded into it is not outranked by
 * the page that holds its text. The page itself, when nothing is folded into it.
 */
export function withoutFolded(page) {
  const folded = Object.values(page?.foldedFigmaMeta ?? {}).map((entry) => entry.view).filter(Boolean);
  if (!folded.length) return page;
  const ownTitles = new Set(folded.flatMap((v) => ['usage', 'parts', 'accessibility'].map((x) => `${v.prefix} ${x}`.toLowerCase())));
  const foldedRules = new Set(folded.flatMap((v) => v.rules));
  const sections = page.sections.map((section) => {
    const subsections = section.subsections.filter((sub) => !ownTitles.has(sub.title.toLowerCase()) && !(section.title === 'Best practices' && foldedRules.has(sub.title)));
    const trimmed = subsections.map((sub) => ({ ...sub, text: withoutBlocks(sub.text, ownTitles) }));
    if (trimmed.length === section.subsections.length && trimmed.every((sub, i) => sub.text === section.subsections[i].text)) return section;
    const lead = section.text.split(/(?:^|\n)#{3,} /)[0];
    return { ...section, subsections: trimmed, text: [lead, ...trimmed.map((sub) => `${'#'.repeat(sub.level)} ${sub.title}\n\n${sub.text}`)].join('\n\n').trim() };
  });
  return { ...page, sections, rules: page.rules.filter((r) => !foldedRules.has(r.sentence)) };
}

// ── finding a component's page ──────────────────────────────────────────────

const DS_SRC = 'design-system/src';

/** Every authored `.mdx` under the design-system source (or the folder `dir` names), repo-relative. A ` 2.mdx` name is a Finder copy, not a page. */
export function pagesUnder(root, dir = DS_SRC) {
  return trackedFiles(root, [dir], { untracked: true, skipHidden: true })
    .filter((file) => file.endsWith('.mdx') && !/ \d+\.mdx$/.test(file))
    .sort();
}

/** The literal an `export const NAME =` in `text` binds, as text, or null. */
function exportedLiteral(text, name) {
  const m = new RegExp(String.raw`^export\s+const\s+${name}\s*=\s*`, 'm').exec(text);
  if (!m) return null;
  const start = m.index + m[0].length;
  const ch = text[start];
  const end = '[{('.includes(ch) ? skipGroup(text, start) : `'"\``.includes(ch) ? skipString(text, start) : (text.slice(start).search(/[;\n]/) + 1 || text.length - start + 1) - 1 + start;
  // A literal followed by anything but the statement's end (`[1, 2].map(…)`) is computed: '' reads as no value.
  return /^[ \t]*;?[ \t]*(\/\/[^\n]*)?(\n|$)/.test(text.slice(end)) ? text.slice(start, end) : '';
}

/**
 * The value a module exports under `name`, statically: its own
 * `export const name = <literal>`, or one it re-exports (`export { name } from`,
 * `export * from`), a few hops at most. `undefined` when it is computed or not found.
 */
export function exportedValue(root, file, name, hops = 0) {
  if (!file || hops > 4) return undefined;
  const text = fs.readFileSync(path.join(root, file), 'utf8');
  const literal = exportedLiteral(text, name);
  if (literal !== null) return literalValue(literal);
  for (const m of text.matchAll(/export\s*(\*|\{([^}]*)\})\s*from\s*['"]([^'"]+)['"]/g)) {
    const names = m[2]?.split(',').map((p) => p.trim().split(/\s+as\s+/));
    const hit = names?.find(([orig, local]) => (local ?? orig) === name);
    if (m[1] !== '*' && !hit) continue;
    const value = exportedValue(root, resolveSpec(root, file, m[3]), hit ? hit[0] : name, hops + 1);
    if (value !== undefined || hit) return value;
  }
  return undefined;
}

/**
 * The constants a page imports by name from design-system source (`@/…` or a
 * relative path), each one whose export is a literal: name → value. A page
 * shows them through `{NAME}` and template-literal expressions, so an agent
 * reads the value the code holds, never a copy typed into the prose.
 */
export function importedConstants(root, file, source) {
  const out = new Map();
  for (const m of String(source).matchAll(/^import\s*\{([^}]*)\}\s*from\s*['"]([^'"]+)['"]/gm)) {
    const from = resolveSpec(root, file, m[2]);
    if (!from || !/\.(js|jsx|ts|tsx)$/.test(from)) continue;
    for (const part of m[1].split(',').map((p) => p.trim()).filter(Boolean)) {
      const [orig, local = orig] = part.split(/\s+as\s+/);
      if (!/^[A-Z][A-Z0-9_]*$/.test(orig)) continue;
      const value = exportedValue(root, from, orig);
      if (value !== undefined) out.set(local, value);
    }
  }
  return out;
}

/**
 * The page finder for one tree: `({name, source}) → page path | null`. The
 * index of pages is built on the first call. `registry` is the component
 * registry (`design-system/figma/component-registry.json`), the fallback.
 */
export function createPageFinder(root, registry = null) {
  let index;
  const build = () => {
    const bySource = new Map();
    const byName = new Map();
    const byFolded = new Map();
    const add = (map, key, page) => map.set(key, [...(map.get(key) ?? []), page]);
    for (const page of pagesUnder(root)) {
      const text = fs.readFileSync(path.join(root, page), 'utf8');
      if (text.includes('export const foldedFigmaMeta')) {
        for (const [name, meta] of Object.entries(foldedFigmaMetaOf(text) ?? {})) byFolded.set(`${name}\0${meta.source}`, page);
      }
      const { componentSource, componentName } = readStorybookPage(root, page);
      if (componentSource) add(bySource, componentSource, page);
      else if (componentName) add(byName, componentName, page);
    }
    return { bySource, byName, byFolded };
  };
  /** Several pages for one component: the one beside its source, else the first. */
  const pick = (pages, source) => (pages ? (pages.find((p) => source && path.posix.dirname(p) === path.posix.dirname(source)) ?? pages[0]) : null);
  return function pageFor({ name, source }) {
    index ??= build();
    // A component whose page folded into another reads that page, as its own view of it (`foldedViewOf`).
    const folded = index.byFolded.get(`${name}\0${source}`);
    if (folded) return folded;
    const found = pick(index.bySource.get(source), source) ?? pick(index.byName.get(name), source);
    if (found) return found;
    const entry = registry?.components?.[name]?.code;
    if (entry?.mdxPath && source && entry.source === source && fs.existsSync(path.join(root, entry.mdxPath))) return entry.mdxPath;
    return null;
  };
}
