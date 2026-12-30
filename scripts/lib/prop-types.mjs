/**
 * What a component's source says about its props: the `propTypes` block and the
 * destructured defaults. `generate:component-docs` and `generate:flow-parts` read
 * them here, so a component and a flow-local Part are documented the same way.
 */
import { prettyType } from './component-render.mjs';
import { resolveNamedOneOf } from '../doc-identifiers.mjs';

/**
 * `<Name>.propTypes = { ... }` → [{ name, type, enumValues }].
 *
 * Returns null when the block exists but cannot be read, so the caller can fail
 * the build. An empty props table for a component that has props is the same
 * class of defect as an index that silently under-reports.
 */
export function parsePropTypes(source, name) {
  const marker = `${name}.propTypes`;
  const at = source.indexOf(marker);
  if (at === -1) return [];
  const open = source.indexOf('{', at);
  const close = matchBrace(source, open);
  if (close === -1) return null;
  const body = source.slice(open + 1, close);

  // Split at depth-0 commas, keeping each entry's leading /** ... */ as its
  // description. Splitting on a regex instead dropped 3 of StaticBadgeSmart's
  // 4 props, because a JSDoc comment sits between every pair.
  //
  // A COMMENT IS ATOMIC, and that is what `inBlockComment` is for. Without it
  // this scanner reads the PROSE inside a JSDoc as source: depth is 0 while
  // scanning a comment, so the comma in "A color square, for a tag acting as a
  // chart legend entry" split the entry in two. Neither half survived — the
  // first has an unterminated `/**` and no `name:`, the second has a stray `*/`
  // and starts mid-sentence, so both failed the `^propName:` match below and
  // were dropped by `continue`. The prop then vanished from the generated page
  // with no error anywhere.
  //
  // It was silent because it deleted the DOCUMENTATION rather than the prop:
  // the component kept working, the table just stopped mentioning a prop it
  // had. Measured across the repo when this was found: 17 props on 7
  // components, 11 of them on `Tag` and `BadgeVariants` — the two components
  // #276 exists to document, whose props are the most heavily commented in the
  // corpus and so the most exposed to it.
  //
  // `//` line comments have the same latent flaw and no component source
  // exercises it today. Left alone deliberately rather than fixed blind: a fix
  // for a case with no example is a guess.
  //
  // WHERE THIS IS TESTED, since it is not here. This module runs its work in
  // its body with no `main()` guard, so importing it to unit-test the parser
  // would run the generator — nothing can import `parsePropTypes` from it. Two
  // things cover it instead, and both are real:
  //   1. `scripts/doc-identifiers.mjs` had this defect independently, in its
  //      own copy of the same scan. That copy IS exported, and
  //      `check-doc-identifiers.test.mjs` now asserts the comma case directly.
  //   2. The generated `.md` files are committed and `check:component-docs`
  //      compares them to a fresh run, so reintroducing this here turns that
  //      check red on the 7 files whose props would vanish again.
  const entries = [];
  let depth = 0;
  let buf = '';
  let inBlockComment = false;
  for (let i = 0; i < body.length; i += 1) {
    const ch = body[i];
    if (inBlockComment) {
      buf += ch;
      if (ch === '*' && body[i + 1] === '/') {
        buf += '/';
        i += 1;
        inBlockComment = false;
      }
      continue;
    }
    if (ch === '/' && body[i + 1] === '*') {
      inBlockComment = true;
      buf += ch;
      continue;
    }
    if ('([{'.includes(ch)) depth += 1;
    else if (')]}'.includes(ch)) depth -= 1;
    if (ch === ',' && depth === 0) {
      entries.push(buf);
      buf = '';
      continue;
    }
    buf += ch;
  }
  if (buf.trim()) entries.push(buf);

  const props = [];
  for (const raw of entries) {
    const jsdoc = raw.match(/\/\*\*([\s\S]*?)\*\//);
    const description = jsdoc
      ? jsdoc[1].replace(/\n[ \t]*\* @ds-context[^\n]*/g, '').replace(/\n[ \t]*\*[ \t]?/g, ' ').replace(/\s+/g, ' ').trim()
      : '';
    const cleaned = raw.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '').trim();
    if (!cleaned) continue;
    // A key is an identifier or a quoted name such as `'aria-label'`.
    const m = cleaned.match(/^(?:([A-Za-z_$][\w$]*)|'([^']+)'|"([^"]+)")\s*:\s*([\s\S]+)$/);
    if (!m) continue;
    // `PropTypes.oneOf(STYLES)` names an array; when this file declares it and
    // every element is a literal, it is documented as if written inline. An
    // array that cannot be read (a spread, an import) stays `oneOf(NAME)`.
    const type = resolveNamedOneOf(m[4].replace(/\s+/g, ' ').trim(), source);
    const oneOf = type.match(/^PropTypes\.oneOf\(\[([\s\S]*?)\]\)/);
    props.push({
      name: m[1] ?? m[2] ?? m[3],
      raw: type,
      type: prettyType(type),
      description,
      enumValues: oneOf
        ? [...oneOf[1].matchAll(/'([^']+)'|(?<![\w.'])(-?\d+(?:\.\d+)?)(?![\w.'])/g)].map((v) => v[1] ?? v[2])
        : null,
    });
  }
  return props;
}

/** Defaults from the destructured signature: `style = 'primary',`. */
export function parseDefaults(source, name) {
  const sig = source.match(new RegExp(`(?:export\\s+)?(?:default\\s+)?(?:const\\s+${name}\\s*=\\s*|function\\s+${name}\\s*)\\(\\s*\\{`, 'm'));
  if (!sig) return {};
  const open = sig.index + sig[0].length - 1;
  const close = matchBrace(source, open);
  if (close === -1) return {};
  const out = {};
  for (const entry of entriesOf(source.slice(open + 1, close))) {
    const m = entry.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/[^\n]*/g, '$1').trim()
      .match(/^([A-Za-z_$][\w$]*)(?:\s*:\s*[A-Za-z_$][\w$]*)?\s*=(?!>)\s*([\s\S]+)$/);
    if (m) out[m[1]] = m[2].replace(/\s+/g, ' ').trim();
  }
  return out;
}

/** The text of an object's body split at its own commas; a comment's commas and brackets don't count. */
export function entriesOf(body) {
  const entries = [];
  let depth = 0;
  let buf = '';
  for (let i = 0; i < body.length; i += 1) {
    const ch = body[i];
    const comment = ch === '/' && (body[i + 1] === '*' ? '*/' : body[i + 1] === '/' ? '\n' : null);
    if (comment) {
      const found = body.indexOf(comment, i + 2);
      const end = found === -1 ? body.length : found + comment.length;
      buf += body.slice(i, end);
      i = end - 1;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      let end = i + 1;
      while (end < body.length && body[end] !== ch) end += body[end] === '\\' ? 2 : 1;
      buf += body.slice(i, end + 1);
      i = end;
      continue;
    }
    if ('([{'.includes(ch)) depth += 1;
    else if (')]}'.includes(ch)) depth -= 1;
    if (ch === ',' && depth === 0) {
      entries.push(buf);
      buf = '';
      continue;
    }
    buf += ch;
  }
  if (buf.trim()) entries.push(buf);
  return entries;
}

/** Index of the `}` matching the `{` at `open`, or -1. */
export function matchBrace(src, open) {
  if (src[open] !== '{') return -1;
  let depth = 0;
  for (let i = open; i < src.length; i += 1) {
    if (src[i] === '{') depth += 1;
    else if (src[i] === '}') {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return -1;
}
