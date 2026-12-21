/**
 * `npm run check:docs-token-literals` — no hand-picked color or size in the
 * docs stylesheet that the design system already has a token for.
 *
 * WHY IT EXISTS. `.storybook/storybook-overrides.css` is the one stylesheet in
 * this repo that styles the DOCUMENTATION rather than a component, and nothing
 * watched it. It accumulated `clamp(2.5rem, 5vw, 4rem)`, `0.625rem`, `1.5rem`
 * and a `#e4e4e7` — every one of them hand-picked, every one of them sitting a
 * few lines from a `var(--space-…)` doing the same job. #251 deleted some of
 * them by hand. Nothing stopped the next edit re-introducing them, and a defect
 * class that has to be swept by hand every few months is a defect class with no
 * gate on it.
 *
 * WHY NOT THE DESIGN SYSTEM'S OWN SCSS. That is where literals legitimately
 * live: `design-system/src/tokens/*.scss` is what DEFINES `--space-…`, and
 * `--palette-lagoon-700: #…` is not a violation, it is the token. A check
 * that walked `design-system/src` would report thousands of "violations" that
 * are the source of truth, and a check nobody can act on gets switched off
 * (`scripts/check-harness.mjs` § rule 2). So the corpus is the docs stylesheets
 * and only those.
 *
 * WHAT IT LOOKS AT. Declaration values, split into two kinds of literal:
 *
 *   color     `#abc` / `#aabbcc` / `rgb()` / `rgba()` / `hsl()` / `hsla()`
 *              matched against every `--ds-*` and `--palette-*` token, by value.
 *   dimension  `<n>px` / `<n>rem` / `<n>%`, normalized to px at 16px/rem, and
 *              matched against `--type-size-*` for a `font-size`,
 *              `--type-line-height-*` for a `line-height`, and the size, space,
 *              radius and stroke primitives and spacing semantics otherwise.
 *
 * THE DOCS CHROME IS STRICTER. In `.storybook/` and `design-system/src/storybook-docs/`
 * (tests excepted), any raw px/rem/em size or `rgb()`/`hsl()`/`color-mix()` is a
 * finding, matched or not: the docs are styled from the app's tokens only. Media
 * conditions are exempt (they cannot read custom properties); anything else with
 * no token carries a `docs-literal:` comment saying why.
 *
 * The token table is `tokenCorpus` (#620): one read, aliases followed, family
 * from the name, color and dimension keys from the same module. This check
 * used to carry its own copies of all four; they disagreed with `parseColor`
 * on alpha and with each other on a bare `0`. Indexing prefers the semantic
 * name over the primitive a component never names.
 *
 * WHAT HAPPENS WHEN A TOKEN MOVES. There is no baseline file and no snapshot.
 * Adding a token whose value equals a literal already in the docs stylesheet
 * turns this check RED on a commit that did not touch the stylesheet — which is
 * the correct moment to be told, because that is the moment the hand-picked
 * value became avoidable. Removing a token turns a finding green. Both are
 * intended; a ratchet or a recorded baseline would hide exactly the transition
 * this exists to catch.
 *
 * ─── WHAT IT DELIBERATELY CANNOT SEE ────────────────────────────────────────
 * Written down because the sibling check this is modeled on,
 * `check-token-collision.mjs`, only ever catches a foreground token IDENTICAL
 * to its background — near-misses are invisible to it — and it says so. The
 * same honesty is owed here.
 *
 *  1. A NEAR MISS. `13px` is not `12px`, so `font-size: 13px` passes even
 *     though `--type-size-075` is plainly what was meant. This check tests
 *     equality, never proximity. Choosing a tolerance would mean choosing which
 *     deliberate one-off is a mistake, and that is a judgment no exit code
 *     should make.
 *  2. A FALLBACK THAT DISAGREES WITH ITS OWN TOKEN. `var(--token, fallback)` is
 *     an allowance (see below), and this check does not compare the fallback to
 *     the token. A fallback only ever paints when the token sheet failed to load, so they are a different
 *     defect — a wrong emergency color, not a hand-picked one — and they need
 *     their own check, not a widening of this one. They now have two:
 *     `check:color-fallbacks` and `check:size-fallbacks` (#268), which read
 *     the same token sources this does. This limitation stays written down
 *     because it is still true OF THIS CHECK; it is no longer unguarded.
 *  3. ANYTHING OUTSIDE A DECLARATION. Media-query preludes especially:
 *     `@media (min-width: 768px)` is NOT a finding, because custom properties
 *     are invalid in a media prelude —
 *     there is no `var()` that could replace it. Flagging it would be
 *     instructing the author to write code that does not work.
 *  4. WHICH token is the right one. It reports every token that carries the
 *     value and leaves the role to the author: `24px` is `--space-150` and
 *     `--page-pad`, and only a human
 *     knows whether this is a card or a section. It filters by property family
 *     (a `font-size` is never offered a spacing token) and it prefers semantic
 *     names over the primitives — but it does not choose.
 *  5. TOKEN FAMILIES OUTSIDE `BUCKET_OF`. The container and layout tokens (`--page-*`,
 *     `--grid-*`, `--screen-*`, `--content-*`) describe the app-shell layout; a
 *     docs-chrome pixel that happened to equal a column width would be a
 *     coincidence, not a token being ignored, and reporting it would train
 *     people to ignore the report.
 *  6. WHETHER THE PAGE STILL LOOKS RIGHT. Swapping `1.5rem` for
 *     `var(--space-150)` is only value-preserving while the
 *     root font size is 16px. Nothing here renders anything; `check:storybook`
 *     drives the browser.
 *  7. SHORTHAND POSITION. `padding: 8px 12px` is read as two dimensions, not as
 *     a y and an x. It cannot tell you that only one of them was deliberate.
 *
 * ─── THE ALLOWANCES, AND WHY EACH ONE ───────────────────────────────────────
 *  • `0` in any unit. Zero is zero; there is no design decision in it, and
 *    `--space-0` exists only so Figma has a row for it.
 *  • `100%`. "As wide as the thing containing it" is a layout instruction, not
 *    a measurement, and no token can express it.
 *  • `1px` and `-1px`. A hairline is the thinnest line a border can be and the
 *    one-pixel pull-up that sits a tab underline ON a strip's border. Both are
 *    device facts rather than design values.
 *  • A fallback inside `var(--token, fallback)`. That is the token being used
 *    CORRECTLY — the fallback exists for the frame before the token sheet
 *    lands. Flagging it would mean the only way to pass this check is to write
 *    fragile `var()` calls, which is the opposite of the point. (Its cost is
 *    limitation 2 above, stated rather than buried.)
 *  • An adjacent comment: a `/* … *\/` that ends on the declaration's own line,
 *    or on the line directly above it, INSIDE the rule block.
 *
 * ON THAT LAST ONE, since an escape hatch any author can take by writing a
 * comment is only as good as the comments. It is kept, deliberately, for three
 * reasons. First, the corpus contains a value that EQUALS a token and still
 * must not use it: `scroll-padding-top: 5rem/6rem` is the height of Storybook's
 * own sticky chrome, and the same number is duplicated as a plain integer in
 * `unsafeTocbotOptions.headingsOffset` in preview.jsx, because Tocbot scrolls in
 * JS and reads no custom property. Tokenizing one half of a measurement whose
 * other half cannot be tokenized is how the two drift. A gate with no
 * legitimate way past a case like that is a gate that gets deleted rather than
 * satisfied (`check-harness.mjs` § rule 2 again). Second, the hatch is not free and not
 * quiet: the comment must sit against the declaration, so it lands in the diff
 * beside the literal, it is what a reviewer reads first, and `git log -S` finds
 * every use of it. Third — and this is the part the check cannot help with — it
 * cannot judge whether a comment is a justification or the word "intentional".
 * That is review's job. This gate's job is narrower and it is worth stating
 * exactly: to make hand-picking a value IMPOSSIBLE TO DO SILENTLY. It does not
 * make it impossible.
 *
 * Usage:
 *   npm run check:docs-token-literals            report every literal; exit 1 if any
 *   npm run check:docs-token-literals -- --list  print the corpus and the token
 *                                                counts, run nothing, exit 0
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { TOKEN_NAME, TOKEN_NAME_TAIL, resolveToken } from '../design-system/src/lib/tokens.mjs';
import {
  TOKEN_DIR,
  colorKey,
  dimensionKey,
  familyOf,
  tokenCorpus,
} from '../design-system/src/lib/tokens-node.mjs';
import { documents } from './lib/corpus.mjs';
import { byRoot, main } from './lib/findings.mjs';
import { rowsOfRule } from './lib/retirement.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');

/**
 * The corpus: stylesheets that dress the DOCS. Everything under `.storybook/`
 * qualifies by construction — that directory holds nothing but the docs shell —
 * and a new docs stylesheet dropped there is picked up without editing this
 * file.
 *
 * `design-system/src/storybook-docs/storybook-tailwind.css` is docs-only too and
 * is still NOT here: it contains no declarations at all, only custom-property
 * definitions for the docs Tailwind theme layer. It is a token sheet, and the paragraph
 * above about the DS SCSS applies to it word for word.
 */
const docsStyleDir = (root = REPO_ROOT) => path.join(root, '.storybook');
const tokensDir = (root = REPO_ROOT) => path.join(root, TOKEN_DIR);

/** The primitive files: a component never names them, so semantic names sort first. */
const PRIMITIVES_FILES = new Set(['_scales.scss', 'color/_palette.scss']);

/**
 * Which index bucket each token family fills (limitation 5). Colors are the
 * `--ds-*` roles and the ramps under them; a `font-size` is offered the font
 * size steps, a `line-height` the line height steps, and every other dimension
 * the size, space, radius and stroke primitives and the spacing semantics.
 */
const BUCKET_OF = {
  ds: 'color',
  palette: 'color',
  'type-size': 'font-size',
  'type-line-height': 'font-line-height',
  size: 'size',
  space: 'size',
  radius: 'size',
  stroke: 'size',
  'pad-x': 'size',
  'pad-y': 'size',
  stack: 'size',
  inline: 'size',
};

// ── the token table ─────────────────────────────────────────────────────────

/**
 * Index token names by comparable value. `defs` is injected so the tests can
 * run against a stub table; production reads `tokenCorpus`.
 *
 * Family comes from `familyOf`. Alias follow and the color/dimension keys
 * come from the tokens module. What stays this check's is WHICH of the
 * families it offers — limitation 5 in the header.
 *
 * @param {Map<string, {value: string, file: string}>} [defs]
 */
export function buildTokenIndex(defs = new Map()) {
  const index = {
    color: new Map(),
    'font-size': new Map(),
    'font-line-height': new Map(),
    size: new Map(),
  };
  const push = (bucket, key, name, file) => {
    if (!index[bucket].has(key)) index[bucket].set(key, []);
    index[bucket].get(key).push({ name, primitive: PRIMITIVES_FILES.has(file) });
  };

  const values = new Map([...defs].map(([name, def]) => [name, def.value]));
  for (const [name, def] of defs) {
    const value = resolveToken(name, values);
    if (value === undefined) continue;
    const bucket = BUCKET_OF[familyOf(name)];
    if (!bucket) continue;
    const key = bucket === 'color' ? colorKey(value) : dimensionKey(value);
    if (key) push(bucket, key, name, def.file);
  }

  // Semantic names before primitives, then alphabetical — the report's first
  // suggestion should be the semantic one a component reaches for.
  for (const bucket of Object.values(index)) {
    for (const list of bucket.values()) {
      list.sort((a, b) => a.primitive - b.primitive || a.name.localeCompare(b.name));
    }
  }
  return index;
}

// ── the stylesheet front end ────────────────────────────────────────────────

/**
 * Blanks comment BODIES with spaces (newlines kept, so `:line` stays the line on
 * disk — the lesson `check-token-collision.mjs` records at its own `blank`) and
 * returns, separately, the line each comment ENDS on while inside a rule block.
 *
 * Only comments at brace depth ≥ 1 are recorded, which is what keeps the file's
 * long rule-level banners from justifying the first declaration underneath them:
 * the allowance is for a comment against a declaration, not for a rule that
 * happens to be introduced.
 */
export function blankComments(source) {
  let out = '';
  let depth = 0;
  let line = 1;
  const justifying = new Set();

  for (let i = 0; i < source.length; ) {
    if (source[i] === '/' && source[i + 1] === '*') {
      const startDepth = depth;
      let j = i + 2;
      while (j < source.length && !(source[j] === '*' && source[j + 1] === '/')) j++;
      j = Math.min(j + 2, source.length);
      for (let k = i; k < j; k++) out += source[k] === '\n' ? '\n' : ' ';
      for (let k = i; k < j; k++) if (source[k] === '\n') line++;
      if (startDepth >= 1) justifying.add(line);
      i = j;
      continue;
    }
    const c = source[i];
    if (c === '\n') line++;
    else if (c === '{') depth++;
    else if (c === '}') depth = Math.max(0, depth - 1);
    out += c;
    i++;
  }
  return { text: out, justifying };
}

/**
 * Declarations, with the line the property name sits on. At-rule PRELUDES are
 * skipped whole (limitation 3): a prelude is not a declaration and cannot hold a
 * `var()`. At-rule BODIES are not — a `@media` block is full of ordinary rules.
 */
export function declarations(text) {
  const out = [];
  let buffer = '';
  let bufferLine = 1;
  let line = 1;
  let depth = 0;

  const flush = () => {
    const decl = buffer.trim();
    buffer = '';
    if (!decl || depth === 0 || decl.startsWith('@') || decl.startsWith('--')) return;
    const m = decl.match(/^([-a-z]+)\s*:\s*([\s\S]+)$/i);
    if (m) out.push({ prop: m[1].toLowerCase(), value: m[2].replace(/!important\s*$/i, '').trim(), line: bufferLine });
  };

  for (const ch of text) {
    if (!buffer.trim() && !/\s/.test(ch)) bufferLine = line;
    if (ch === '{') {
      depth++;
      buffer = '';
    } else if (ch === '}') {
      flush();
      depth = Math.max(0, depth - 1);
      buffer = '';
    } else if (ch === ';') {
      flush();
    } else {
      buffer += ch;
    }
    if (ch === '\n') line++;
  }
  return out;
}

/**
 * Blanks every `var(--token, fallback)` FALLBACK — everything after the first
 * top-level comma inside the `var(`. Nested `var()`s inside a fallback go with
 * it, which is what makes `var(--a, var(--b, #5c5c5c))` one allowance and not a
 * finding. The token name itself is left in place; it is not a literal.
 */
export function blankFallbacks(value) {
  let out = '';
  for (let i = 0; i < value.length; ) {
    if (!value.startsWith('var(', i)) {
      out += value[i++];
      continue;
    }
    out += 'var(';
    let j = i + 4;
    let depth = 1;
    let comma = -1;
    while (j < value.length && depth > 0) {
      if (value[j] === '(') depth++;
      else if (value[j] === ')') depth--;
      else if (value[j] === ',' && depth === 1 && comma === -1) comma = j;
      if (depth > 0) j++;
    }
    const end = Math.min(j, value.length);
    const head = comma === -1 ? value.slice(i + 4, end) : value.slice(i + 4, comma);
    out += head + (comma === -1 ? '' : ' '.repeat(end - comma));
    out += value[end] === ')' ? ')' : '';
    i = end + 1;
  }
  return out;
}

/** Literals that carry no design decision. See § THE ALLOWANCES. */
export function alwaysAllowed(literal) {
  const key = dimensionKey(literal);
  return key === '0px' || key === '0%' || key === '100%' || key === '1px' || key === '-1px';
}

/**
 * `\b` after the unit would be wrong for `%`: `%` is not a word character, so
 * `50%;` has no boundary after it and the literal would never match — which is
 * how the `100%` allowance nearly shipped as an allowance for something the
 * scanner had never once looked at. A negative lookahead bounds `12px` against
 * `12pxel` without depending on what kind of character the unit ends with.
 */
const DIMENSION = /-?\d*\.?\d+(?:px|rem|%)(?![a-z0-9%-])/gi;
const COLOR = /#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?)\([^)]*\)/gi;

const bucketFor = (prop) =>
  prop === 'font-size' ? 'font-size' : prop === 'line-height' ? 'font-line-height' : 'size';

/**
 * Every finding in one stylesheet. `index` is injected so the tests can run
 * against a tiny fixed token table instead of whatever the design system
 * happens to define this week — the allowances have to hold whatever the DS
 * does, and a test that drifts with the corpus is not a test.
 */
export function findings(source, index) {
  const { text, justifying } = blankComments(source);
  const found = [];

  for (const decl of declarations(text)) {
    if (justifying.has(decl.line) || justifying.has(decl.line - 1)) continue;
    const value = blankFallbacks(decl.value);
    const seen = new Set();

    const add = (literal, bucket, key) => {
      const tokens = index[bucket]?.get(key);
      if (!tokens?.length || seen.has(literal)) return;
      seen.add(literal);
      found.push({ ...decl, literal, tokens: tokens.map((t) => t.name) });
    };

    for (const m of value.matchAll(COLOR)) add(m[0], 'color', colorKey(m[0]));
    for (const m of value.matchAll(DIMENSION)) {
      if (alwaysAllowed(m[0])) continue;
      add(m[0], bucketFor(decl.prop), dimensionKey(m[0]));
    }
  }
  return found;
}

// ── the chrome vocabulary guard ─────────────────────────────────────────────
//
// The value check above only sees a literal that some token happens to carry,
// so a hex nobody tokenized, or a `var()` of a name the design system retired,
// walked past it. The docs chrome is the design system's
// own showcase: it speaks the current vocabulary (`--ds-*` color, the spacing
// ladder, `--type-*`) and carries no raw hex. Two rules, by NAME, so they hold
// whatever the token table says this week:
//
//   1. no hex color in a chrome stylesheet or a string in a chrome component;
//   2. no `var()` use of a pre-ladder name: `--color-*`, `--size-*`,
//      `--element-*`, `--layout-*`, or the old `--font-*` role names.
//
// Comments are blanked first, so prose may still say `#d63384` or name a
// retired token. `.storybook/manager.js` and `preview.jsx` are outside the
// corpus on purpose: they hold brand ink and the canvas backgrounds list as
// data, not styling. A hex that genuinely belongs in the chrome goes in a
// comment-justified declaration of its own and is read in review.

/**
 * Retired names, as consumed through `var()`: the retirement list's `read:old-token`
 * spelling row, whose first group is the name. Definitions (Tailwind's `@theme`) are not uses.
 * A list with no such row throws `MissingRows`.
 */
export const oldTokenReads = (repoRoot = REPO_ROOT) => new RegExp(rowsOfRule('read:old-token', repoRoot)[0].pattern, 'g');
const CHROME_HEX_CSS = /#[0-9a-f]{3,8}\b/gi;
/** In a component a hex is a literal anywhere in a string or class (`bg-[#fff]`, `1px solid #ccc`); `href="#add"` has no digit-or-hex run of 3+ ending at a word edge after a quote or space only. */
const CHROME_HEX_STRING = /(?:['"`\s\[(])#(?=[0-9a-f]*\d)[0-9a-f]{3,8}\b/gi;

/** Block comments and whole-line `//` comments, blanked to spaces so lines keep their numbers. */
export function blankProse(source) {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
    .replace(/^[ \t]*\/\/.*$/gm, (m) => ' '.repeat(m.length));
}

/** @returns {{line:number, literal:string, kind:'hex'|'old-token'}[]} */
// The docs chrome is styled from the app's tokens only: a raw size or a color
// function is a finding wherever it appears, whether or not a token shares its
// value. Media queries cannot read custom properties, so their conditions are
// exempt; anything else that genuinely has no token says why in a
// `docs-literal:` comment on its line or the line above.
const CHROME_DIMENSION = /(?<![\w.#-])\d*\.?\d+(?:px|rem|em)\b/g;
const CHROME_COLOR_FN = /\b(?:rgba?|hsla?|color-mix)\(/g;
const DOCS_LITERAL = /docs-literal:/;

// The illustration kit draws with SVG attributes, which carry no unit for the
// dimension rule to see. Inside the kit a paint is a `--ds-*` token (or none /
// currentColor), and a stroke width or corner radius is a token too.
const KIT_PAINT = /\b(fill|stroke|stopColor|floodColor)\s*[=:]\s*\{?\s*(["'])([^"']*)\2/g;
const KIT_GEOMETRY = /\b(strokeWidth|rx|ry)\s*[=:]\s*\{?\s*(?:(["'])([^"']*)\2|(-?\d*\.?\d+)\s*\})/g;
const KIT_PAINT_OK = new RegExp(`^(?:var\\(--ds-${TOKEN_NAME_TAIL}\\)|none|transparent|currentColor|inherit)$`);
const KIT_GEOMETRY_OK = new RegExp(`^var\\(${TOKEN_NAME}\\)$`);

function kitFindings(text, lineOf) {
  const found = [];
  for (const m of text.matchAll(KIT_PAINT)) {
    if (!KIT_PAINT_OK.test(m[3].trim())) found.push({ line: lineOf(m.index), literal: `${m[1]}=${m[3]}`, kind: 'kit' });
  }
  for (const m of text.matchAll(KIT_GEOMETRY)) {
    if (m[4] !== undefined || !KIT_GEOMETRY_OK.test(m[3].trim())) {
      found.push({ line: lineOf(m.index), literal: `${m[1]}=${m[3] ?? m[4]}`, kind: 'kit' });
    }
  }
  return found;
}

export function chromeFindings(source, { css, kit = false, reads = oldTokenReads() }) {
  const text = blankProse(source);
  const found = [];
  const lineOf = (offset) => text.slice(0, offset).split('\n').length;
  const sourceLines = source.split('\n');
  const textLines = text.split('\n');
  const justified = (line) => DOCS_LITERAL.test(sourceLines[line - 1] ?? '') || DOCS_LITERAL.test(sourceLines[line - 2] ?? '');
  const inMedia = (line) => /^\s*@media\b/.test(textLines[line - 1] ?? '');
  for (const m of text.matchAll(css ? CHROME_HEX_CSS : CHROME_HEX_STRING)) {
    found.push({ line: lineOf(m.index), literal: m[0], kind: 'hex' });
  }
  for (const re of [CHROME_DIMENSION, CHROME_COLOR_FN]) {
    for (const m of text.matchAll(re)) {
      const line = lineOf(m.index);
      if (inMedia(line) || justified(line)) continue;
      found.push({ line, literal: m[0], kind: re === CHROME_DIMENSION ? 'dimension' : 'color-fn' });
    }
  }
  for (const m of text.matchAll(reads)) {
    found.push({ line: lineOf(m.index), literal: m[1], kind: 'old-token' });
  }
  if (kit) found.push(...kitFindings(text, lineOf));
  return found.sort((a, b) => a.line - b.line);
}

const CHROME_EXT = ['.css', '.jsx', '.tsx', '.js', '.mdx', '.html'];
const chromeFiles = (repoRoot) =>
  ['.storybook', 'design-system/src/storybook-docs']
    .flatMap((dir) => documents(dir, { root: repoRoot, ext: CHROME_EXT }))
    .filter((rel) => !/\.storybook\/(manager|preview)\.jsx?$/.test(rel))
    .filter((rel) => !/storybook-docs\/lib\/contrast\.js$/.test(rel))
    // Tests build fixtures with literal geometry; they style nothing.
    .filter((rel) => !/\.test\.[jt]sx?$/.test(rel))
    .map((rel) => path.join(repoRoot, rel));

// ── the runner ──────────────────────────────────────────────────────────────

const cssFiles = (dir, repoRoot = REPO_ROOT) =>
  documents(`${path.relative(repoRoot, dir)}/*.css`, { root: repoRoot, ext: ['.css'] }).map((rel) =>
    path.join(repoRoot, rel),
  );

/**
 * The corpus and the token table, read once per repo root: the findings, the
 * green line and `--list` all three stand on the same two reads.
 */
const inputs = byRoot((repoRoot) => {
  const tokens = tokensDir(repoRoot);
  const corpus = tokenCorpus({ root: repoRoot, precedence: 'first' });
  const defs = new Map(
    [...corpus].map(([name, entry]) => [name, { value: entry.raw, file: entry.file }]),
  );
  const index = buildTokenIndex(defs);
  return {
    styleDir: docsStyleDir(repoRoot),
    tokensDir: tokens,
    files: cssFiles(docsStyleDir(repoRoot), repoRoot),
    index,
    tokenCount: Object.values(index).reduce((n, b) => n + [...b.values()].reduce((k, l) => k + l.length, 0), 0),
  };
});

export const REMEDY =
  '  -> Use the token whose ROLE fits — the list above is every token carrying' +
  '\n     that value, semantic names first. If the value genuinely has no token,' +
  '\n     say why in a comment on the declaration or the line above it; that is' +
  '\n     the only way past this check, and it is meant to be read in review.';

/** Indexed tokens. A vanished table exonerates every literal. */
export const MIN_TOKENS = 200;

/** @returns {import('./lib/findings.mjs').Finding[]} */
export function run({ repoRoot = REPO_ROOT } = {}) {
  const { styleDir, tokensDir: tokens, files, index, tokenCount } = inputs(repoRoot);

  // A corpus that vanished is not a clean corpus, and a token table that
  // vanished exonerates every literal in it. Both floors report rather than
  // pass silently — the same reason `check-token-collision.mjs` refuses to run
  // over fewer than 100 stylesheets.
  if (!files.length) {
    return [
      {
        message:
          `no .css under ${path.relative(repoRoot, styleDir)}.\n` +
          '  -> The docs stylesheet moved. A check over nothing passes over everything.',
      },
    ];
  }
  if (tokenCount < MIN_TOKENS) {
    return [
      {
        message:
          `indexed ${tokenCount} tokens from ${path.relative(repoRoot, tokens)} — expected at least ${MIN_TOKENS}.\n` +
          '  -> The token SCSS moved or the parse broke. With no tokens, every literal looks fine.',
      },
    ];
  }

  const found = [];
  for (const file of files) {
    for (const f of findings(fs.readFileSync(file, 'utf8'), index)) {
      const offered = `${f.tokens.slice(0, 4).join('  ')}${f.tokens.length > 4 ? `  (+${f.tokens.length - 4} more)` : ''}`;
      found.push({
        file: path.relative(repoRoot, file),
        line: f.line,
        message: `${f.prop}: … ${f.literal} …  -> ${offered}`,
      });
    }
  }

  const reads = oldTokenReads();
  for (const file of chromeFiles(repoRoot)) {
    const isCss = file.endsWith('.css');
    // MDX prose says `#167`; its component styles are the .jsx beside it, where hex is scanned.
    const skipHex = file.endsWith('.mdx');
    for (const f of chromeFindings(fs.readFileSync(file, 'utf8'), {
      css: isCss || file.endsWith('.html'),
      kit: file.includes('/storybook-docs/illustrations/'),
      reads,
    })) {
      if (skipHex && f.kind === 'hex') continue;
      found.push({
        file: path.relative(repoRoot, file),
        line: f.line,
        message:
          f.kind === 'hex'
            ? `raw hex ${f.literal}  -> a --ds-* color token`
            : f.kind === 'dimension'
              ? `raw size ${f.literal}  -> the token whose role fits (--page-*/--section-*/--card-*/--stack-* spacing, --border-*, --radius-*, --icon-*, a type token), or a docs-literal: comment saying why none does`
              : f.kind === 'kit'
                ? `kit drawing ${f.literal}  -> a var(--ds-*) paint, or a var(--stroke-*) / var(--radius-*) width and corner; the kit draws from tokens only`
              : f.kind === 'color-fn'
                ? `color function ${f.literal}  -> a --ds-* color token (a tint is a token too: --ds-background-*-subtle, --ds-surface-*)`
                : `retired token ${f.literal}  -> its current name (--ds-* color, --section-*/--stack-*/--pad-* spacing, --type-* type)`,
      });
    }
  }
  return found;
}

/** The green line, which carries the size of the corpus that was read. */
export function summary({ repoRoot = REPO_ROOT } = {}) {
  const { files } = inputs(repoRoot);
  return `${files.length} docs stylesheet(s), no literal the design system already tokenizes`;
}

/**
 * `--list` prints the corpus and the token counts and asserts nothing, so it
 * stays outside `run`: a check the runner imports writes nothing on its own.
 */
function list(repoRoot = REPO_ROOT) {
  const { files, index, tokenCount, tokensDir: tokens } = inputs(repoRoot);
  console.log(`check:docs-token-literals reads ${files.length} docs stylesheet(s):\n`);
  for (const f of files) console.log(`  ${path.relative(repoRoot, f)}`);
  console.log(`\nagainst ${tokenCount} token definitions in ${path.relative(repoRoot, tokens)}:\n`);
  for (const [bucket, map] of Object.entries(index)) {
    console.log(`  ${bucket.padEnd(18)} ${[...map.values()].reduce((k, l) => k + l.length, 0)} tokens over ${map.size} distinct values`);
  }
}

main(import.meta.url, 'check:docs-token-literals', {
  run,
  summary,
  remedy: REMEDY,
  flags: { '--list': list },
});
