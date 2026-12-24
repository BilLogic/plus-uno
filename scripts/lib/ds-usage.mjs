/**
 * The escape rules behind `check:ds-usage`: one place where agent-written code
 * leaves the design system, found in one file, from the manifests alone.
 *
 * Pure. The caller reads the files and the two manifests
 * (`design-system/agent-views/components.json`, `tokens.json`) and hands them
 * in; this module never touches the disk, so every rule is tested on strings.
 *
 * Each finding names its rule, where it is, what is wrong and what to write
 * instead (the closest real name from the manifest, where one is close). The
 * rules and what each holds are documented one per section in
 * `docs/engineering/ds-usage-rules.md`; a rule's id is its anchor there.
 */

import slotMetadata from '../../design-system/agent-views/_slots.json' with { type: 'json' };
import { placementsFromSlots } from './ds-placements.mjs';
import { SHARED_UI_ROOTS } from './ds-facts.mjs';
import { TOKEN_NAME, varReferencePattern } from '../../design-system/src/lib/tokens.mjs';
import { EXTERNAL, isInterpolated } from '../undefined-tokens.mjs';
import { handMadeEscapes, twinEscapes } from './ds-twins.mjs';
import { blankComments, builtStyleObjectsOf, closeOf, importsOf, jsxElementsOf, literalOf, positionAt, styleObjectsOf, topLevelParts } from './jsx-scan.mjs';
import { newNameOf } from './renamed-prop-table.mjs';

export const RULES_DOC = 'docs/engineering/ds-usage-rules.md';

/** A value that is nothing but one `var()` of a token: the next hop of an alias chain. */
const ALIAS_OF_TOKEN = new RegExp(`^var\\((${TOKEN_NAME})\\)$`);

/** id -> level. `fail` blocks; `warn` is printed and never blocks. */
export const RULES = {
  'ds/no-unknown-component': { level: 'fail' },
  'ds/no-deep-import': { level: 'fail' },
  'ds/no-unknown-prop': { level: 'fail' },
  'ds/no-raw-literal': { level: 'fail' },
  'ds/no-raw-motion': { level: 'fail' },
  'ds/no-unknown-token': { level: 'fail' },
  'ds/no-primitive-read': { level: 'fail' },
  'ds/fa-free-only': { level: 'fail' },
  'ds/no-retired-name': { level: 'fail' },
  'ds/page-starts-from-pattern': { level: 'fail' },
  'ds/placement': { level: 'fail' },
  'ds/no-raw-control': { level: 'fail' },
  'ds/table-head-shape': { level: 'fail' },
  'ds/frame-sidebar': { level: 'fail' },
  'ds/use-plus-twin': { level: 'fail' },
  'ds/no-hand-made-behavior': { level: 'fail' },
  'ds/token-job': { level: 'fail' },
};

/** The rule's section in the rules doc, as a link a terminal can open. */
export const docLink = (rule) => `${RULES_DOC}#${rule.replace('/', '')}`;

const SCRIPT = /\.(jsx|js|mjs|cjs|tsx|ts)$/;
const STYLE = /\.(scss|css)$/;
const DS_STYLE_ROOTS = ['design-system/src/components', ...SHARED_UI_ROOTS];
export const isDsStyle = (path) => STYLE.test(path) && DS_STYLE_ROOTS.some((root) => path.startsWith(`${root}/`));
const MARKUP = /\.html$/;

/**
 * Specifiers that are a public barrel: the components barrel. The capture is
 * `@/components`, whichever alias wrote it.
 */
const BARREL = /^(?:@|@plus-ds)\/(components)\/?$/;
const barrelOf = (source) => `@/${source.match(BARREL)[1]}`;
/** The barrel a manifest record imports from: its import line's specifier, or `@/components`. */
const homeOf = (record) => record.import?.match(/from '([^']+)'/)?.[1] ?? '@/components';
/** Specifiers that reach past a barrel into design-system source or use the retired templates alias. */
const DEEP = /^(?:@|@plus-ds)\/(?:components\/.+|templates(?:\/.*)?|dataviz\/.+)|(?:^|\/)design-system\/(?:src\/)?components(?:\/|$)|(?:^|\/)design-system\/src\//;

/**
 * Props every component takes without declaring them: React's own, and the
 * attribute families a component forwards to its DOM node.
 */
const UNDECLARED = new Set(['key', 'ref', 'children', 'className', 'style', 'id', 'role', 'title', 'tabIndex']);
const isUndeclaredProp = (name) => UNDECLARED.has(name) || /^(aria|data)-/.test(name);

/** JSX style keys React turns a bare number into pixels for. */
const PX_KEYS =
  /^(?:width|height|(?:min|max)(?:Width|Height)|(?:padding|margin)(?:Top|Right|Bottom|Left|Inline|Block|InlineStart|InlineEnd|BlockStart|BlockEnd)?|gap|rowGap|columnGap|top|right|bottom|left|inset|borderRadius|border(?:Top|Right|Bottom|Left)?Width|borderWidth|fontSize|letterSpacing|outlineWidth|outlineOffset|flexBasis)$/;

const COLOR = /#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab|hwb|lab|lch)\(/;
/** CSS's named colors, as a whole word: not part of a name, a path or a function such as `tan()`. */
const NAMED_COLOR = new RegExp(`(?<![\\w$.#/-])(?:${[
  'aliceblue', 'antiquewhite', 'aqua', 'aquamarine', 'azure', 'beige', 'bisque', 'black', 'blanchedalmond', 'blue', 'blueviolet',
  'brown', 'burlywood', 'cadetblue', 'chartreuse', 'chocolate', 'coral', 'cornflowerblue', 'cornsilk', 'crimson', 'cyan',
  'darkblue', 'darkcyan', 'darkgoldenrod', 'darkgray', 'darkgreen', 'darkgrey', 'darkkhaki', 'darkmagenta', 'darkolivegreen',
  'darkorange', 'darkorchid', 'darkred', 'darksalmon', 'darkseagreen', 'darkslateblue', 'darkslategray', 'darkslategrey',
  'darkturquoise', 'darkviolet', 'deeppink', 'deepskyblue', 'dimgray', 'dimgrey', 'dodgerblue', 'firebrick', 'floralwhite',
  'forestgreen', 'fuchsia', 'gainsboro', 'ghostwhite', 'gold', 'goldenrod', 'gray', 'green', 'greenyellow', 'grey', 'honeydew',
  'hotpink', 'indianred', 'indigo', 'ivory', 'khaki', 'lavender', 'lavenderblush', 'lawngreen', 'lemonchiffon', 'lightblue',
  'lightcoral', 'lightcyan', 'lightgoldenrodyellow', 'lightgray', 'lightgreen', 'lightgrey', 'lightpink', 'lightsalmon',
  'lightseagreen', 'lightskyblue', 'lightslategray', 'lightslategrey', 'lightsteelblue', 'lightyellow', 'lime', 'limegreen',
  'linen', 'magenta', 'maroon', 'mediumaquamarine', 'mediumblue', 'mediumorchid', 'mediumpurple', 'mediumseagreen',
  'mediumslateblue', 'mediumspringgreen', 'mediumturquoise', 'mediumvioletred', 'midnightblue', 'mintcream', 'mistyrose',
  'moccasin', 'navajowhite', 'navy', 'oldlace', 'olive', 'olivedrab', 'orange', 'orangered', 'orchid', 'palegoldenrod',
  'palegreen', 'paleturquoise', 'palevioletred', 'papayawhip', 'peru', 'pink', 'plum', 'powderblue', 'purple', 'rebeccapurple',
  'red', 'rosybrown', 'royalblue', 'saddlebrown', 'salmon', 'sandybrown', 'seagreen', 'seashell', 'sienna', 'silver', 'skyblue',
  'slateblue', 'slategray', 'slategrey', 'snow', 'springgreen', 'steelblue', 'tan', 'teal', 'thistle', 'tomato', 'turquoise',
  'violet', 'wheat', 'white', 'whitesmoke', 'yellow', 'yellowgreen',
].join('|')})(?![\\w(./-])`, 'i');
/**
 * Properties whose value can paint a named color. Elsewhere a word such as
 * `orange` is an animation, grid area or counter name, not a color.
 */
const PAINTS = /color|background|border|outline|shadow|^fill$|^stroke$|mask|decoration|emphasis|caret|column-rule|filter|^--|^\$/i;
const MASK = /^(?:-webkit-)?mask(?:-image|-border(?:-source)?)?$/i;
const SIZE = /(?<![\w.#-])-?(?:\d+\.?\d*|\.\d+)(?:px|rem|em)\b/g;
const FONT_FAMILY = /^font-?family$/i;
const FONT_WEIGHT = /^font-?weight$/i;

/**
 * The lookup tables a check needs, built once from the manifests.
 * @param {{components: {components: object[]}, tokens: {tokens: object[]},
 *   defined?: Set<string>, freeRegular?: Set<string>,
 *   freeIcons?: {solid: Set<string>, brands: Set<string>}|null,
 *   retired?: Map<string, string>, promoted?: Set<string>, exported?: Set<string>}} input
 *
 * `retired` is retired token name -> its replacement (the token plan's
 * `retiredRenames()`); `promoted` holds primitive names a semantic row of the
 * plan uses as its own name (`--radius-full`), which consumer code may read.
 * `exported` is every name the `@/components` barrel makes importable (parts
 * such as `TableRow` and constants included); a name there is never an unknown
 * component, though only a manifest record holds its props. `barrels` holds the
 * same for the other barrels (none other now: the containers' hooks and constants are in `@/components`).
 * `inventions` is the not-here component rows (`name`, `use`, `why`): a name
 * used with no import that one of them lists is answered with its replacement.
 * `twins` is ui-sdk component -> the PLUS components to use for it (`ds-twins.mjs`).
 */
export function contextFrom({
  components,
  tokens,
  defined = new Set(),
  freeRegular = new Set(),
  freeIcons = null,
  retired = new Map(),
  promoted = new Set(),
  exported = new Set(),
  barrels = {},
  placements = placementsFromSlots(slotMetadata),
  inventions = [],
  twins = new Map(),
  keptColors = [],
}) {
  const byName = new Map(components.components.map((c) => [c.name, c]));
  const tokenByName = new Map(
    tokens.tokens.map((t) => [t.name, promoted.has(t.name) && t.tier === 'primitive' ? { ...t, tier: 'semantic' } : t]),
  );
  const usable = [...tokenByName.values()].filter((t) => t.tier !== 'primitive');
  // Each usable token's chain of `var(--x)` hops to its literal: what lets a
  // primitive read or a raw literal be answered with the token that holds it,
  // however many tiers sit between.
  const byValue = new Map();
  const byPrimitive = new Map();
  const push = (map, key, name, hops) => {
    if (!map.has(key)) map.set(key, []);
    map.get(key).push({ name, hops });
  };
  for (const t of usable) {
    let value = t.value;
    for (let hops = 1; hops <= 8; hops += 1) {
      const ref = String(value).trim().match(ALIAS_OF_TOKEN);
      if (!ref) {
        push(byValue, normalizeValue(value), t.name, hops);
        break;
      }
      const next = tokenByName.get(ref[1]);
      if (next?.tier === 'primitive') push(byPrimitive, ref[1], t.name, hops);
      if (!next) break;
      value = next.value;
    }
  }
  const ranked = (map) =>
    new Map([...map].map(([k, v]) => [k, v.sort((a, b) => a.hops - b.hops || a.name.length - b.name.length).map((x) => x.name)]));
  return {
    keptColors,
    components: byName,
    componentNames: [...byName.keys()],
    tokens: tokenByName,
    usableTokenNames: usable.map((t) => t.name),
    tokensByValue: ranked(byValue),
    tokensByPrimitive: ranked(byPrimitive),
    defined,
    freeRegular,
    freeIcons,
    retired,
    exported,
    barrels: { '@/components': exported, ...barrels },
    placements,
    inventions: new Map(inventions.map((r) => [r.not, r])),
    twins,
  };
}

const normalizeValue = (v) => String(v).trim().toLowerCase().replace(/\s+/g, ' ');

/** Levenshtein distance, capped for speed. */
function distance(a, b) {
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    let diag = prev[0];
    prev[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const temp = prev[j];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1));
      diag = temp;
    }
  }
  return prev[b.length];
}

/** The candidate nearest `name`, when it is near enough to be the one meant; else null. */
export function closest(name, candidates) {
  const limit = Math.max(2, Math.floor(name.length / 3));
  let best = null;
  let bestDistance = Infinity;
  const lower = name.toLowerCase();
  for (const c of candidates) {
    if (Math.abs(c.length - name.length) > limit) continue;
    const d = distance(lower, c.toLowerCase());
    if (d < bestDistance) {
      best = c;
      bestDistance = d;
    }
  }
  return bestDistance <= limit ? best : null;
}

/** Edit distance where two swapped neighbors count as one slip ("Tabel" is one from "Table"). */
function slipDistance(a, b) {
  const rows = [Array.from({ length: b.length + 1 }, (_, j) => j)];
  for (let i = 1; i <= a.length; i += 1) {
    rows[i] = [i];
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1);
    }
  }
  return rows[a.length][b.length];
}

/**
 * Up to `count` candidates a slip away from `name`, nearest first and in the order given among equals.
 * Tighter than `closest` for a short word: one slip under six letters, where two reach unrelated names.
 */
export function nearest(name, candidates, count = 3) {
  const limit = name.length < 6 ? 1 : Math.max(2, Math.floor(name.length / 3));
  const lower = name.toLowerCase();
  return [...new Set(candidates)]
    .filter((c) => Math.abs(c.length - name.length) <= limit)
    .map((c, i) => ({ c, i, d: slipDistance(lower, c.toLowerCase()) }))
    .filter((x) => x.d <= limit)
    .sort((x, y) => x.d - y.d || x.i - y.i)
    .slice(0, count)
    .map((x) => x.c);
}

const didYouMean = (name, candidates, otherwise) => {
  const near = closest(name, candidates);
  return near ? `did you mean \`${near}\`?` : otherwise;
};

/** A component whose name another one had before, with that one: a prop only the other declares means the page wants it. */
const HAD_THE_NAME = { Toggle: { name: 'Switch', job: 'a setting that is on or off' } };

function propOfSibling(ctx, name, prop) {
  const sibling = Object.hasOwn(HAD_THE_NAME, name) ? HAD_THE_NAME[name] : null;
  const declares = sibling && ctx.components.get(sibling.name)?.props?.some((p) => p.name === prop);
  return declares ? `for ${sibling.job}, use \`${sibling.name}\`, which has \`${prop}\`` : null;
}

/**
 * Every escape in one file.
 * @param {{path: string, text: string}} file
 * @param {ReturnType<typeof contextFrom>} ctx
 * @returns {{rule: string, level: 'fail'|'warn', file: string, line: number, col: number, message: string, fix: string, fixable?: true}[]}
 *   `fixable`: `check:ds-usage -- --fix` makes this one's swap.
 */
export function escapesIn({ path, text: raw, page = isPageModule(path), fragment = false }, ctx) {
  if (path.endsWith('.mdx')) {
    const found = [];
    // Check each fenced example independently; padding keeps source locations.
    const fences = [...raw.matchAll(/^([ \t]*)(`{3,}|~{3,})(jsx?|tsx?|javascript|typescript|html|css|scss)[^\n]*\n([\s\S]*?)^\1\2[ \t]*$/gm)];
    let outside = raw;
    for (const fence of fences) outside = outside.slice(0, fence.index) + fence[0].replace(/[^\n]/g, ' ') + outside.slice(fence.index + fence[0].length);
    const imports = [...outside.matchAll(/import\s+\{[^}]*\}\s+from\s+['"]@\/(?:components|templates)['"];?/g)];
    for (const fence of fences) {
      const offset = fence.index + fence[0].indexOf('\n') + 1;
      let prefix = raw.slice(0, offset).replace(/[^\n]/g, ' ');
      for (const i of imports.filter((i) => i.index + i[0].length <= offset)) prefix = prefix.slice(0, i.index) + i[0] + prefix.slice(i.index + i[0].length);
      const ext = { javascript: 'js', typescript: 'ts' }[fence[3]] ?? fence[3];
      found.push(...escapesIn({ path: path.replace(/\.mdx$/, `.${ext}`), text: prefix + fence[4], page: false, fragment: true }, ctx).map((f) => ({ ...f, file: path })));
    }
    return found;
  }
  const text = blankComments(raw);
  const found = [];
  const add = (rule, index, message, fix, level = RULES[rule].level, more = {}) => {
    const { line, col } = positionAt(text, index);
    found.push({ rule, level, file: path, line, col, message, fix, ...more });
  };

  // DS implementation styles own their dimensions: a component sets the size a
  // token cannot. Their colors and motion are checked; the other usage rules
  // apply to consumers of the system.
  if (isDsStyle(path)) {
    for (const m of blankAtRules(text).matchAll(DECLARATION)) {
      const [, lead, property, value] = m;
      if (rawColor(property, value)) {
        colorEscape(path, m.index + lead.length, property, value, ctx, add);
        continue;
      }
      // Stagger delays have their own documented cadence (Listbox: 20 ms,
      // capped at 500 ms); this rule guards duration and easing only.
      if (!/^(?:transition|animation)(?:-(?:duration|timing-function))?$/.test(property)) continue;
      if (!/(?<![\w-])(?:\d*\.)?\d+(?:ms|s)\b|\bease(?:-in-out|-in|-out)?\b|\bcubic-bezier\s*\(/.test(value)) continue;
      add('ds/no-raw-motion', m.index + lead.length,
        `\`${property}: ${value.trim()}\` hardcodes motion`,
        'use the matching --ds-motion-* easing and duration; loops use --ds-motion-loop and progress uses --ds-motion-linear');
    }
  } else if (SCRIPT.test(path)) {
    scriptEscapes(text, ctx, add, fragment, path);
    iconEscapes(text, ctx, add);
    tokenEscapes(text, ctx, add);
    if (page) pageEscapes(text, add, /\.stories\.[jt]sx$/.test(path));
  } else if (STYLE.test(path)) {
    styleEscapes(path, text, ctx, add);
    tokenEscapes(text, ctx, add);
  } else if (MARKUP.test(path)) {
    iconEscapes(text, ctx, add);
    tokenEscapes(text, ctx, add);
  }
  return found.sort((a, b) => a.line - b.line || a.col - b.col);
}

function nameIndex(text, from, name) {
  const re = new RegExp(`\\b${name.replace(/\$/g, '\\$')}\\b`, 'g');
  re.lastIndex = from;
  const m = re.exec(text);
  return m ? m.index : from;
}

/**
 * What `name` from `barrel` is: its record, `true` for an export with no
 * record, `{wrongBarrel}` for a record another barrel exports, or null.
 */
function resolveFrom(ctx, barrel, name) {
  const record = ctx.components.get(name);
  if (record && (homeOf(record) === barrel || ctx.barrels[barrel]?.has(name))) return record;
  if (ctx.barrels[barrel]?.has(name)) return true;
  return record ? { wrongBarrel: record } : null;
}

function scriptEscapes(text, ctx, add, fragment, path) {
  const bound = new Map(); // local name -> component record
  const importedNames = new Map(); // local name -> canonical imported name
  const namespaces = new Map(); // local name -> barrel

  const unknown = (index, name, barrel, otherwise) => {
    const found = resolveFrom(ctx, barrel, name);
    if (found?.wrongBarrel) {
      add('ds/no-unknown-component', index, `\`${name}\` is not exported from \`${barrel}\``, found.wrongBarrel.import);
    } else {
      add('ds/no-unknown-component', index, `\`${name}\` is not a component the design system exports`, didYouMean(name, ctx.componentNames, otherwise));
    }
  };

  const imports = importsOf(text);
  for (const imp of imports) {
    if (BARREL.test(imp.source)) {
      const barrel = barrelOf(imp.source);
      if (imp.namespace) namespaces.set(imp.namespace, barrel);
      for (const { imported, local } of imp.named) {
        const found = resolveFrom(ctx, barrel, imported);
        if (found && !found.wrongBarrel) {
          importedNames.set(local, found !== true ? found.name : imported);
          if (found !== true) bound.set(local, found);
          continue;
        }
        unknown(nameIndex(text, imp.index, imported), imported, barrel, 'check design-system/agent-views/components/index.md, or propose a new component');
      }
    } else if (DEEP.test(imp.source)) {
      const names = [imp.default, ...imp.named.map((n) => n.imported)].filter(Boolean);
      const shown = names.length ? names.join(', ') : '…';
      const home = names.map((n) => ctx.components.get(n)).find(Boolean);
      add(
        'ds/no-deep-import',
        imp.index,
        `\`${imp.source}\` reaches past the barrel into design-system source`,
        `import { ${shown} } from '${home ? homeOf(home) : '@/components'}'`,
      );
      for (const { imported, local } of imp.named) {
        importedNames.set(local, imported);
        const record = ctx.components.get(imported);
        if (record) bound.set(local, record);
      }
      if (imp.default) {
        importedNames.set(imp.default, imp.default);
        if (ctx.components.has(imp.default)) bound.set(imp.default, ctx.components.get(imp.default));
      }
    }
  }

  const elements = jsxElementsOf(text);
  const declared = declaredNames(text, imports);
  for (const el of elements) {
    let record = bound.get(el.name);
    if (!record && isUnboundComponent(el.name, declared, importedNames)) {
      const found = missingImport(ctx, el.name);
      if (found) {
        const [barrel, hit] = found;
        // A docs example is a fragment of a file: it owes no import line, but its props are still read.
        if (!fragment) add(
          'ds/no-unknown-component',
          el.index + 1,
          `\`${el.name}\` is used but not imported`,
          `${hit !== true && hit.import ? hit.import : `import { ${el.name} } from '${barrel}';`}`,
        );
        if (hit !== true) record = hit;
      } else if (ctx.inventions?.has(el.name)) {
        const row = ctx.inventions.get(el.name);
        add('ds/no-unknown-component', el.index + 1, `\`${el.name}\` is not a component the design system exports`,
          `use ${row.use.map((u) => `\`${u}\``).join(' or ')}${row.why ? ` (${row.why})` : ''}`);
      }
    }
    const dot = el.name.indexOf('.');
    if (!record && dot > 0 && namespaces.has(el.name.slice(0, dot))) {
      const member = el.name.slice(dot + 1);
      const found = resolveFrom(ctx, namespaces.get(el.name.slice(0, dot)), member);
      if (!found || found.wrongBarrel) {
        unknown(el.index + 1, member, namespaces.get(el.name.slice(0, dot)), 'check design-system/agent-views/components/index.md');
        continue;
      }
      if (found !== true) record = found;
    }
    if (!record || !record.props) continue;
    const props = new Map(record.props.map((p) => [p.name, p]));
    for (const attr of el.attributes) {
      const prop = props.get(attr.name);
      if (!prop) {
        if (isUndeclaredProp(attr.name)) continue;
        add(
          'ds/no-unknown-prop',
          attr.index,
          `\`${record.name}\` has no prop \`${attr.name}\``,
          propOfSibling(ctx, record.name, attr.name) ?? (newNameOf(record.name, attr.name) ? `name it \`${newNameOf(record.name, attr.name)}\`` : didYouMean(attr.name, [...props.keys()], `see the props in design-system/agent-views/components.json (${record.name})`)),
        );
        continue;
      }
      if (prop.deprecated) {
        add(
          'ds/no-retired-name',
          attr.index,
          `\`${record.name}.${attr.name}\` is deprecated`,
          prop.deprecated.replacement ? `use \`${prop.deprecated.replacement}\`` : `see ${record.name}'s docs`,
        );
      }
      const literal = attr.value.kind === 'string' || attr.value.kind === 'number';
      if (prop.values && literal && !prop.values.includes(attr.value.text)) {
        add(
          'ds/no-unknown-prop',
          attr.index,
          `\`${record.name}.${attr.name}\` does not accept "${attr.value.text}"`,
          didYouMean(attr.value.text, prop.values, `one of: ${prop.values.join(', ')}`),
        );
      }
    }
  }

  placementEscapes(text, elements, importedNames, namespaces, ctx.placements ?? [], add);
  rawControlEscapes(text, imports, elements, importedNames, namespaces, add);
  tableHeadEscapes(text, elements, importedNames, namespaces, declared, add);
  frameSidebarEscapes(elements, importedNames, namespaces, declared, add);
  twinEscapes(text, path, imports, elements, ctx, add);
  handMadeEscapes(text, path, elements, imports.some(buildsOnUiSdk), add);

  const styles = [...styleObjectsOf(text), ...builtStyleObjectsOf(text)];
  for (const obj of styles) {
    for (const { key, value, index } of obj.properties) {
      const reason = rawInJsxStyle(key, value);
      if (reason) add('ds/no-raw-literal', index, `\`${key}: ${value}\` is a raw ${reason}`, rawFix(reason, key, literalOf(value).text, ctx));
    }
  }
  tokenJobEscapes(styles, elements, add);
}

const FILL = /^background(?:-?color)?$/i;
/** A string that is one `var()` and nothing more, wherever it stands in a value: `on ? 'var(--a)' : 'var(--b)'` holds two. */
const ONLY_A_TOKEN = new RegExp(`(['"\`])var\\(\\s*(${TOKEN_NAME})\\s*(?:,[^'"\`]*)?\\)\\1`, 'g');
const tokensIn = (value) => [...value.matchAll(ONLY_A_TOKEN)].map((m) => m[2]);
const PAINTS_TEXT = /^--ds-text(?:-|$)/;
const textFill = (key, token) => [`\`${key}\` paints a ground with \`${token}\`, a color for words`, 'a ground takes --ds-background-*, a mark drawn by hand --chart-*, a hairline --ds-border*'];

/**
 * A color token that exists, doing another token's job. Words can't be a
 * ground, wherever the style is built. The other two need the element: an empty
 * one filled with neutral subtle is invisible, and an \`aria-hidden\` one, so no
 * control, turns light in dark mode with neutral bold.
 */
function tokenJobEscapes(styles, elements, add) {
  const elementAt = new Map(elements.flatMap((el) => el.attributes.filter((a) => a.name === 'style').map((a) => [a.index, el])));
  for (const obj of styles) {
    const el = elementAt.get(obj.index);
    const isRaw = el && /^[a-z]/.test(el.name);
    // A hidden badge sets the color of its words beside its ground; a picture has none.
    const isPicture = isRaw && el.attributes.some((a) => a.name === 'aria-hidden' && a.value?.text !== 'false') && !obj.properties.some(({ key }) => key === 'color');
    const hasEdge = obj.properties.some(({ key }) => /^(?:border(?!Radius)|outline|boxShadow)/.test(key));
    for (const { key, value, index } of obj.properties) {
      if (!FILL.test(key)) continue;
      for (const token of tokensIn(value)) {
        if (PAINTS_TEXT.test(token)) add('ds/token-job', index, ...textFill(key, token));
        else if (token === '--ds-background-neutral-subtle' && isRaw && el.selfClosing && !hasEdge) {
          add('ds/token-job', index, `\`${token}\` is transparent at rest, so this empty \`<${el.name}>\` can't be seen`, 'use an accent or neutral fill, such as var(--ds-background-accent-gray-subtler)');
        } else if (token === '--ds-background-neutral-bold' && isPicture) {
          add('ds/token-job', index, `\`${token}\` turns light in dark mode and is for controls, and this \`<${el.name}>\` is a picture or a mark`, 'use var(--ds-background-accent-gray-bolder) for a picture, or --chart-* for a mark');
        }
      }
    }
  }
}

/** A capitalized, undotted tag the file neither imports nor declares. */
const isUnboundComponent = (name, declared, importedNames) =>
  /^[A-Z]/.test(name) && !name.includes('.') && !declared.has(name) && !importedNames.has(name);

/** The barrel (and record, or `true`) that exports `name`, preferring the record's home. */
function missingImport(ctx, name) {
  const record = ctx.components.get(name);
  if (record) {
    const home = homeOf(record);
    const hit = resolveFrom(ctx, home, name);
    if (hit && !hit.wrongBarrel) return [home, hit];
  }
  for (const barrel of Object.keys(ctx.barrels)) {
    const hit = resolveFrom(ctx, barrel, name);
    if (hit && !hit.wrongBarrel) return [barrel, hit];
  }
  return null;
}

/**
 * Names the file brings in itself: every import's local name (a barrel's
 * included, handled by the caller), and each function, class, const, let, var,
 * type, interface or enum it declares, destructured or a parameter.
 */
function declaredNames(text, imports) {
  const names = new Set();
  for (const imp of imports) {
    if (imp.default) names.add(imp.default);
    if (imp.namespace) names.add(imp.namespace);
    for (const n of imp.named) names.add(n.local);
  }
  for (const m of text.matchAll(/\b(?:function\*?|class|const|let|var|type|interface|enum)\s+([A-Za-z_$][\w$]*)/g)) names.add(m[1]);
  const patterns = [
    /\b(?:const|let|var)\s*[[{]([^=]*?)[\]}]\s*=/g, // const { A, B: C } = …
    /\(\s*\{([^()]*?)\}\s*(?::[^)]*)?\)/g, // ({ A, B }) parameters
    /\bfunction\s*[\w$]*\s*\(([^()]*)\)/g, // function f(A, B)
    /\(([^()]*)\)\s*=>/g, // (A, B) =>
  ];
  for (const re of patterns) {
    for (const m of text.matchAll(re)) for (const id of m[1].matchAll(/[A-Za-z_$][\w$]*/g)) names.add(id[0]);
  }
  return names;
}

const RAW_CONTROL_FIX = {
  button: 'use `Button`, `IconButton` or `CloseButton` from `@/components` (or a ui-sdk component for new interactive behavior: docs/engineering/ui-sdk.md)',
  input: 'use `TextField`, `SearchField`, `Checkbox`, `Radio`, `Switch` or `Range` from `@/components`',
  select: 'use `Select`, `PopupSelect`, `FilterButton` or `FilterMenu` from `@/components`',
  textarea: 'use `TextArea` from `@/components`',
};

/** A file that composes a ui-sdk component, or builds a primitive from core behaviors, draws its own elements. */
const buildsOnUiSdk = (imp) =>
  /^@ui-sdk\/react(?:\/|$)/.test(imp.source) ||
  (/^@ui-sdk\/core(?:\/|$)/.test(imp.source) && imp.named.some((n) => /^(?:definePrimitive$|create[A-Z]|bind[A-Z])/.test(n.imported)));

/** Elements whose own click handler is fine: native controls, their labels, and the lists and tables that catch clicks from the links inside them. */
const TAKES_CLICKS = new Set(['label', 'summary', 'option', 'area', 'form', 'dialog', 'ul', 'ol', 'dl', 'table', 'thead', 'tbody']);

const PRESS_FIX = 'use `Button`, `IconButton`, `Link`, `Card` (with `role="button"` and `onClick`), or a ui-sdk component (`@ui-sdk/react`: docs/engineering/ui-sdk.md)';

/**
 * What is wrong with an element people press that is not a real button or
 * link, or null. A `role` typed as a string counts; one written as an
 * expression is not judged. A Card is one button, or holds controls, never both.
 */
function pressFault(text, el, elements, name, isSdkFile) {
  const attr = (key) => el.attributes.find((a) => a.name === key);
  const isRaw = /^[a-z][a-z0-9]*$/.test(el.name);
  const role = attr('role')?.value.text;
  if ((role === 'button' || role === 'link') && !(name === 'Card' && role === 'button')) {
    return `\`<${el.name}>\` with \`role="${role}"\` is not a real ${role}`;
  }
  if (!attr('onClick') || (isSdkFile && el.spread)) return null;
  if (isRaw) {
    if (TAKES_CLICKS.has(el.name) || (el.name === 'a' && (attr('href') || el.spread))) return null;
    return `click handler on a raw \`<${el.name}>\` is not an accessible control`;
  }
  if (name !== 'Card' || (attr('role') && role !== 'button') || el.spread) return null;
  const close = el.selfClosing ? -1 : text.indexOf(`</${el.name}>`, el.end);
  const end = close === -1 ? el.end : close;
  const hasControl = elements.some((inner) => inner.index > el.index && inner.index < end
    && inner.attributes.some((a) => a.name === 'onClick' || a.name === 'href'));
  if (role === 'button') return hasControl ? 'a `<Card role="button">` is one button, so the control inside it cannot be used' : null;
  return hasControl ? null : 'a `<Card>` with `onClick` and no `role="button"` cannot be reached by keyboard';
}

function rawControlEscapes(text, imports, elements, importedNames, namespaces, add) {
  const isSdkFile = imports.some(buildsOnUiSdk);
  const renderSpans = elements.flatMap((el) =>
    el.attributes.filter((a) => a.name === 'render' && a.end !== undefined).map((a) => [a.index, a.end]),
  );
  const inRenderProp = (idx) => renderSpans.some(([s, e]) => idx >= s && idx < e);
  for (const el of elements) {
    if (inRenderProp(el.index)) continue;
    if (Object.hasOwn(RAW_CONTROL_FIX, el.name)) {
      if (!isSdkFile) add('ds/no-raw-control', el.index + 1, `raw \`<${el.name}>\` where a design-system control belongs`, RAW_CONTROL_FIX[el.name]);
      continue;
    }
    const fault = pressFault(text, el, elements, canonicalTagName(el.name, importedNames, namespaces) ?? el.name, isSdkFile);
    if (fault) add('ds/no-raw-control', el.index + 1, fault, PRESS_FIX);
  }
}

/** The tables whose `head` is one `{ cells }` object, and the Table container kinds that draw them. */
const CELLS_HEAD_TABLES = new Set(['DynamicTable', 'TreeTable']);
const CELLS_HEAD_KINDS = new Set(['dynamic', 'tree']);
const HEAD_FIX = 'write `head={{ cells: [...] }}`: one object whose `cells` hold one cell per column';

/** A value without the parentheses that wrap the whole of it. */
function unwrapped(value) {
  let v = value.trim();
  while (v.startsWith('(') && closeOf(v, 0) === v.length) v = v.slice(1, -1).trim();
  return v;
}

/** Where a name is bound other than by `const|let|var NAME =`: a parameter or a destructured binding. */
const PARAMETER_LISTS = [
  /\b(?:const|let|var)\s*[[{]([^=]*?)[\]}]\s*=/g, // const { A, B: C } = …
  /\(\s*\{([^()]*?)\}\s*(?::[^)]*)?\)/g, // ({ A, B }) parameters
  /\bfunction\s*[\w$]*\s*\(([^()]*)\)/g, // function f(A, B)
  /\(([^()]*)\)\s*=>/g, // (A, B) =>
  /([A-Za-z_$][\w$]*)\s*=>/g, // A =>
];
const boundAsParameter = (text, name) =>
  PARAMETER_LISTS.some((re) => [...text.matchAll(re)].some((m) => [...m[1].matchAll(/[A-Za-z_$][\w$]*/g)].some((id) => id[0] === name)));

/**
 * Whether a `head` value is a list of columns: an array literal, or a name
 * the file binds only to array literals and never binds or assigns any other
 * way. Anything it cannot read is not judged.
 */
function headIsList(text, value, attributeAt) {
  const v = unwrapped(value);
  if (v.startsWith('[')) return true;
  if (!/^[A-Za-z_$][\w$]*$/.test(v)) return false;
  const name = v.replace(/\$/g, '\\$');
  const declarations = [...text.matchAll(new RegExp(`\\b(?:const|let|var)\\s+${name}\\s*(?::[^=;]+)?=\\s*(\\S)`, 'g'))];
  if (!declarations.length || !declarations.every((m) => m[1] === '[')) return false;
  if (boundAsParameter(text, v)) return false;
  // Any `NAME =` beyond the declarations (and a JSX attribute of that name) is a reassignment.
  const assignments = [...text.matchAll(new RegExp(`(?<![\\w$.])${name}\\s*=(?![=>])`, 'g'))].filter((m) => !attributeAt.has(m.index));
  return assignments.length === declarations.length;
}

const headFix = (value) => {
  const v = unwrapped(value);
  return /^[A-Za-z_$][\w$]*$/.test(v) ? `${HEAD_FIX} (here \`head={{ cells: ${v} }}\`)` : HEAD_FIX;
};

function tableHeadEscapes(text, elements, importedNames, namespaces, declared, add) {
  const attributeAt = new Set(elements.flatMap((el) => el.attributes.map((a) => a.index)));
  const isList = (value) => headIsList(text, value, attributeAt);
  for (const el of elements) {
    // A barrel binding, or a bare name the file neither imports nor declares (a snippet); never a local or another library's table.
    const name = canonicalTagName(el.name, importedNames, namespaces)
      ?? (isUnboundComponent(el.name, declared, importedNames) ? el.name : null);
    if (CELLS_HEAD_TABLES.has(name)) {
      const head = el.attributes.find((a) => a.name === 'head');
      if (head?.value.kind === 'expression' && isList(head.value.text)) {
        add('ds/table-head-shape', head.index, `\`${name}.head\` is a list of columns; the table reads \`head.cells\``, headFix(head.value.text));
      }
    } else if (name === 'Table') {
      const kind = el.attributes.find((a) => a.name === 'kind');
      const props = el.attributes.find((a) => a.name === 'tableProps');
      if (!CELLS_HEAD_KINDS.has(kind?.value.text) || props?.end === undefined) continue;
      const open = text.indexOf('{', text.indexOf('{', props.index) + 1);
      if (open === -1 || open >= props.end || text.slice(text.indexOf('{', props.index) + 1, open).trim()) continue;
      const close = closeOf(text, open);
      if (close === -1) continue;
      for (const part of topLevelParts(text.slice(open + 1, close - 1), open + 1)) {
        const m = part.text.match(/^(\s*)(?:(['"])head\2|head)\s*(?::\s*([\s\S]*?))?\s*$/);
        if (!m) continue;
        const value = m[3] ?? 'head';
        if (isList(value)) {
          add('ds/table-head-shape', part.index + m[1].length,
            `\`tableProps.head\` for a ${kind.value.text} Table is a list of columns; the table reads \`head.cells\``,
            headFix(value));
        }
      }
    }
  }
}

const SIDEBAR_FIX = 'pass `sidebar={<Sidebar user="tutor" activeId="home" />}`: the Sidebar brings the app\'s navigation itself (`user` is `tutor` or `supervisor`; `activeId` is the row of the area the page belongs to)';

/**
 * A default Frame with no `sidebar`. `surfaceDirect` (a bare column or a
 * full-bleed view) is not judged, unless it is `{false}`, the default type;
 * nor is a Frame with a spread, which may carry the Sidebar.
 */
function frameSidebarEscapes(elements, importedNames, namespaces, declared, add) {
  for (const el of elements) {
    // A barrel binding, or a bare name the file neither imports nor declares (a snippet); never a local or another library's Frame.
    const name = canonicalTagName(el.name, importedNames, namespaces)
      ?? (isUnboundComponent(el.name, declared, importedNames) ? el.name : null);
    if (name !== 'Frame' || el.spread) continue;
    // A literal `sidebar={null}`, `{undefined}` or `{false}` passes no Sidebar.
    const hasSidebar = (a) => a.name === 'sidebar' && !/^(?:null|undefined|false)$/.test(a.value.text?.trim() ?? '');
    if (el.attributes.some((a) => hasSidebar(a) || (a.name === 'surfaceDirect' && a.value.text?.trim() !== 'false'))) continue;
    add('ds/frame-sidebar', el.index + 1, 'a default `Frame` has no `sidebar`, so the page renders with no navigation', SIDEBAR_FIX);
  }
}

/**
 * The local names a module binds to the design-system barrels, as
 * `canonicalTagName` reads them: named imports to their canonical name, and
 * namespace imports to their barrel.
 */
export function barrelBindings(text, ctx) {
  const importedNames = new Map();
  const namespaces = new Map();
  for (const imp of importsOf(text)) {
    if (!BARREL.test(imp.source)) continue;
    const barrel = barrelOf(imp.source);
    if (imp.namespace) namespaces.set(imp.namespace, barrel);
    for (const { imported, local } of imp.named) {
      const found = resolveFrom(ctx, barrel, imported);
      if (found && !found.wrongBarrel) importedNames.set(local, found !== true ? found.name : imported);
    }
  }
  return { importedNames, namespaces };
}

/** The design-system component a JSX tag names, through aliases and namespaces; null for anything else. */
export function canonicalTagName(name, importedNames, namespaces) {
  const dot = name.indexOf('.');
  if (dot === -1) return importedNames.get(name) ?? null;
  const head = name.slice(0, dot);
  const rest = name.slice(dot + 1);
  if (namespaces.has(head)) return rest;
  const base = importedNames.get(head);
  return base ? `${base}.${rest}` : null;
}

function placementEscapes(text, elements, importedNames, namespaces, placements, add) {
  if (!placements.length) return;
  const parents = placements.some((row) => row.before) ? siblingParents(text, elements) : new Map();
  for (const row of placements) {
    const spans = [];
    for (const target of row.in ?? []) {
      const dot = target.lastIndexOf('.');
      const isPropSlot = dot > 0 && /^[a-z]/.test(target.slice(dot + 1));
      if (isPropSlot) {
        const owner = target.slice(0, dot);
        const propName = target.slice(dot + 1);
        for (const el of elements) {
          if (canonicalTagName(el.name, importedNames, namespaces) !== owner) continue;
          const attr = el.attributes.find((a) => a.name === propName);
          if (attr?.end !== undefined) spans.push([attr.index, attr.end]);
        }
      } else {
        for (const el of elements) {
          if (canonicalTagName(el.name, importedNames, namespaces) !== target) continue;
          let end = el.end;
          if (!el.selfClosing) {
            const closeIdx = text.indexOf(`</${el.name}>`, el.end);
            if (closeIdx !== -1) end = closeIdx;
          }
          spans.push([el.index + 1, end]);
        }
      }
    }
    if (!spans.length && !row.before) continue;
    const disallowed = new Set(row.components ?? []);
    for (const el of elements) {
      const comp = canonicalTagName(el.name, importedNames, namespaces);
      if (!comp || !disallowed.has(comp)) continue;
      if (row.before) {
        if (!parents.has(el) || !elements.some((next) => next.index > el.index
          && parents.get(next) === parents.get(el)
          && row.before.includes(canonicalTagName(next.name, importedNames, namespaces)))) continue;
      } else if (!spans.some(([s, e]) => el.index >= s && el.index < e)) continue;
      const exemptProp = row.unlessProp?.[comp];
      if (exemptProp && (el.spread || el.attributes.some((a) => a.name === exemptProp))) continue;
      add('ds/placement', el.index + 1, `\`<${comp}>\` ${row.message}`, row.fix, row.level);
    }
  }
}

/** Direct JSX siblings, excluding JSX passed through an opening tag's props. */
function siblingParents(text, elements) {
  const parents = new Map();
  const stack = [];
  const tags = [
    ...elements.map((el) => ({ index: el.index, el })),
    ...[...text.matchAll(/<\/([\w.$:-]*)\s*>|<>/g)].map((m) => ({ index: m.index, name: m[1] })),
  ].sort((a, b) => a.index - b.index);
  let openingEnd = 0;
  for (const tag of tags) {
    if (tag.index < openingEnd) continue;
    if (tag.el) {
      if (stack.length) parents.set(tag.el, stack.at(-1));
      openingEnd = tag.el.end;
      if (!tag.el.selfClosing) stack.push(tag.el);
    } else if (tag.name === undefined) {
      stack.push({ name: '' }); // Fragment boundary.
    } else if (stack.at(-1)?.name === tag.name) {
      stack.pop();
    }
  }
  return parents;
}

function rawInJsxStyle(key, value) {
  const literal = literalOf(value);
  if (literal.kind === 'string') return rawInCss(key, literal.text);
  if (literal.kind === 'number') {
    if (FONT_WEIGHT.test(key)) return 'font value';
    if (Number(literal.text) !== 0 && PX_KEYS.test(key)) return 'size';
  }
  return null;
}

/** `var(...)` calls replaced by spaces, so a fallback is not read as a literal. */
function withoutVars(value) {
  let out = value;
  for (let i = out.indexOf('var('); i !== -1; i = out.indexOf('var(', i + 1)) {
    const end = closeOf(out, i + 3);
    if (end === -1) break;
    out = out.slice(0, i) + ' '.repeat(end - i) + out.slice(end);
  }
  return out;
}

/**
 * Whether a CSS value types a fixed color: hex, a color function, or one of
 * CSS's named colors where the property can paint one. `transparent` and
 * `currentColor` follow something else, so they are not fixed.
 */
/** A blend paints a mix no token holds, and `multiply` turns black in dark mode. `plus-lighter` only evens a cross-fade. */
const BLEND = /^mix-?blend-?mode$/i;
const BLENDS = /^['"]?(?:multiply|screen|overlay|darken|lighten|color(?:-dodge|-burn)?|hard-light|soft-light|difference|exclusion|hue|saturation|luminosity|plus-darker)\b/;

function rawColor(property, value) {
  // A mask reads only opacity: its black or white never paints.
  if (MASK.test(property)) return false;
  if (BLEND.test(property)) return BLENDS.test(value.trim());
  const bare = withoutVars(value).replace(/(['"])(?:\\.|(?!\1).)*\1/g, '');
  return COLOR.test(bare) || (PAINTS.test(property) && NAMED_COLOR.test(bare));
}

/** Why a CSS value is a raw literal ('color', 'size', 'font value'), or null. */
function rawInCss(property, value) {
  const bare = withoutVars(value);
  if (FONT_FAMILY.test(property)) return /[A-Za-z]/.test(bare.replace(/\b(?:inherit|initial|unset)\b/g, '')) ? 'font value' : null;
  if (FONT_WEIGHT.test(property)) return /\b(?:[1-9]00|bold|bolder|lighter|normal)\b/.test(bare) ? 'font value' : null;
  if (rawColor(property, value)) return 'color';
  for (const m of bare.matchAll(SIZE)) if (Number.parseFloat(m[0]) !== 0) return 'size';
  return null;
}

/**
 * The tokens that hold a value, nearest first. The match is by value, not by
 * role, so the reader picks: a 32px gap and a 32px image both resolve here.
 */
const holding = (names) =>
  names.length === 1
    ? `use var(${names[0]})`
    : `tokens that hold this value: ${names.slice(0, 3).join(', ')}; use the one named for this role`;

/**
 * Words a token name carries for the role a CSS property plays, so a value
 * match prefers a padding token for `padding` over an icon size that happens
 * to share the value.
 */
const ROLE_WORDS = [
  [/^(?:padding|pad)/i, /pad/],
  [/^(?:gap|row-?gap|column-?gap|margin)/i, /stack|inline|gap|space/],
  [/radius/i, /radius/],
  [/^(?:width|height|min|max|inset|top|right|bottom|left|flex-?basis)/i, /size|width|height/],
  [/^font|^letter/i, /font|type|text|letter/],
  [/border|outline|stroke/i, /border|stroke|focus/],
  [/color|background|fill|shadow/i, /^--ds-/],
];

function rawFix(reason, property, literal, ctx) {
  if (BLEND.test(property)) return 'drop the blend and layer a --ds-* color under the content';
  const exact = ctx.tokensByValue.get(normalizeValue(literal));
  if (exact) {
    const words = ROLE_WORDS.find(([prop]) => prop.test(property))?.[1];
    const fitting = words ? exact.filter((name) => words.test(name)) : [];
    return holding(fitting.length ? fitting : exact);
  }
  if (reason === 'color') return 'use a --ds-* color token (design-system/agent-views/tokens/tokens.md)';
  if (reason === 'size') return 'use a spacing or size token (design-system/agent-views/tokens/tokens.md)';
  return 'use a typography token (design-system/agent-views/tokens/tokens.md)';
}

/** At-rule preludes (`@media (...)`, `@include x(...)`) blanked: their values are not declarations. */
const blankAtRules = (text) => text.replace(/@[a-z-]+[^{;]*/g, (m) => m.replace(/[^\n]/g, ' '));

const DECLARATION = new RegExp(`(^|[;{\\s])(\\$[\\w-]+|${TOKEN_NAME}|[a-z][a-z-]*)\\s*:\\s*([^;{}]+?)\\s*(?=;|})`, 'gm');

function styleEscapes(path, text, ctx, add) {
  const body = blankAtRules(text);
  for (const m of body.matchAll(DECLARATION)) {
    const [, lead, property, value] = m;
    const reason = rawInCss(property, value);
    if (reason === 'color') colorEscape(path, m.index + lead.length, property, value, ctx, add);
    else if (reason) add('ds/no-raw-literal', m.index + lead.length, `\`${property}: ${flat(value)}\` is a raw ${reason}`, rawFix(reason, property, value, ctx));
    const token = FILL.test(property) && tokensIn(`'${flat(value)}'`).find((name) => PAINTS_TEXT.test(name));
    if (token) add('ds/token-job', m.index + lead.length, ...textFill(property, token));
  }
}

/** A declaration's value on one line, as a finding quotes it. */
const flat = (value) => value.trim().replace(/\s+/g, ' ');

/**
 * The kept-colors entry (`check:ds-usage` in `scripts/exceptions.json`) for a
 * color at this file and declaration: same file and property, and a value
 * that holds the entry's.
 */
const keptColor = (file, property, value, kept = []) =>
  kept.find((entry) => entry.at === file && entry.property === property && flat(value).includes(entry.value));

/**
 * A fixed color in a stylesheet. One the kept list holds is recorded at level
 * `kept`, which never blocks, so the caller can tell which entries are in use.
 */
function colorEscape(path, index, property, value, ctx, add) {
  const kept = keptColor(path, property, value, ctx.keptColors);
  add('ds/no-raw-literal', index, `\`${property}: ${flat(value)}\` is a raw color`, rawFix('color', property, value, ctx),
    kept ? 'kept' : undefined, kept ? { kept } : {});
}

function tokenEscapes(text, ctx, add) {
  for (const m of text.matchAll(varReferencePattern())) {
    const name = m[1];
    if (isInterpolated(name) || EXTERNAL.has(name)) continue;
    const index = m.index + m[0].indexOf(name);
    const token = ctx.tokens.get(name);
    const replacement = ctx.retired.get(name);
    if (replacement) {
      // Still declared somewhere, it renders and only speaks the old name; declared
      // nowhere, it renders nothing, which is an unknown token.
      const live = Boolean(token) || ctx.defined.has(name);
      add(
        live ? 'ds/no-retired-name' : 'ds/no-unknown-token',
        index,
        live ? `\`${name}\` is a retired token name` : `\`${name}\` was retired and is no longer a token`,
        `use var(${replacement})`,
      );
    } else if (token?.tier === 'primitive') {
      const tiers = ctx.tokensByPrimitive.get(name) ?? [];
      add(
        'ds/no-primitive-read',
        index,
        `\`${name}\` is a primitive; consumer code reads a semantic or component token`,
        tiers.length ? holding(tiers) : 'read the semantic token that holds this value (design-system/agent-views/tokens/tokens.md)',
      );
    } else if (!token && !ctx.defined.has(name)) {
      add(
        'ds/no-unknown-token',
        index,
        `\`${name}\` is not a token`,
        didYouMean(name, ctx.usableTokenNames, 'pick a token from design-system/agent-views/tokens/tokens.md'),
      );
    }
  }
}

const PRO_FAMILY = /\bfa-(?:sharp-duotone|sharp|duotone|light|thin)\b|\bfa[ltd]\b(?=[\s'"`])/g;
const MODIFIER = /^(?:solid|regular|brands|fw|xs|sm|lg|xl|2xs|2xl|\d{1,2}x|spin|spin-pulse|spin-reverse|pulse|beat|beat-fade|fade|bounce|flip|shake|inverse|border|li|ul|stack|stack-1x|stack-2x|pull-(?:left|right|start|end)|rotate-(?:90|180|270|by)|flip-(?:horizontal|vertical|both)|width-auto)$/;

function iconEscapes(text, ctx, add) {
  for (const m of text.matchAll(PRO_FAMILY)) {
    add('ds/fa-free-only', m.index, `\`${m[0]}\` is a Font Awesome Pro family, not licensed here`, 'use fa-solid, fa-regular or fa-brands');
  }
  // A class string: the run of icon classes around a family name.
  for (const m of text.matchAll(/\bfa-(regular|solid|brands)\b/g)) {
    const family = m[1];
    const known = family === 'regular' ? ctx.freeRegular : ctx.freeIcons?.[family];
    if (!known || known.size === 0) continue;
    const lineStart = text.lastIndexOf('\n', m.index) + 1;
    const lineEnd = text.indexOf('\n', m.index);
    const line = text.slice(lineStart, lineEnd === -1 ? undefined : lineEnd);
    const at = m.index - lineStart;
    const open = Math.max(line.lastIndexOf('"', at), line.lastIndexOf("'", at), line.lastIndexOf('`', at));
    const closeAt = [line.indexOf('"', at), line.indexOf("'", at), line.indexOf('`', at)].filter((x) => x !== -1);
    const segment = line.slice(open + 1, closeAt.length ? Math.min(...closeAt) : undefined);
    for (const icon of segment.matchAll(/\bfa-([a-z0-9-]+)\b/g)) {
      if (MODIFIER.test(icon[1]) || /^(?:sharp|duotone|light|thin)/.test(icon[1])) continue;
      if (!known.has(icon[1])) {
        add(
          'ds/fa-free-only',
          lineStart + open + 1 + icon.index,
          `\`fa-${family} fa-${icon[1]}\` is not in Font Awesome Free`,
          didYouMean(icon[1], [...known], family === 'regular' ? 'use fa-solid for this icon' : 'pick an icon Font Awesome Free ships'),
        );
      }
    }
  }
}

/**
 * A page-level module, by its path alone: an app entry (`src/App.jsx`), a
 * module directly in a `pages/` folder or a page folder's own module
 * (`pages/Home/Home.jsx`), or a module named for a page (`SessionsPage.jsx`).
 * `pagesOf` adds the module an app entry renders as its root.
 */
const PAGE_MODULE = /(?:^|\/)src\/App\.[jt]sx$|(?:^|\/)pages\/[^/]+\.[jt]sx$|(?:^|\/)pages\/([^/]+)\/\1\.[jt]sx$|Page\.[jt]sx$/;
export const isPageModule = (path) => PAGE_MODULE.test(path) && !/\.(?:test|spec|stories)\.[jt]sx$/.test(path);

/** The containers a page may not hand-style as its outer element. */
const SHELL_TAGS = new Set(['div', 'main', 'section']);
const LAYOUT_KEYS = /\b(?:display|grid\w*|flex\w*|gap|rowGap|columnGap|(?:padding|margin)\w*|(?:min|max)?(?:Width|Height)|width|height|alignItems|justifyContent|placeItems)\s*:/;

/**
 * The body of the module's default-exported component, as an offset range:
 * `export default function X() {…}`, `export default () => …`, or
 * `export default X` naming a function or an arrow. An arrow with an expression body is its own range. Null when
 * the module exports no component this can read.
 */
function defaultComponentOf(text, story = false) {
  const direct = (story ? /\brender\s*:\s*(?:function\s*[\w$]*\s*)?\(/ : /\bexport\s+default\s+(?:function\s*[\w$]*\s*)?\(/).exec(text);
  let at = direct ? direct.index + direct[0].length - 1 : -1;
  if (at === -1) {
    const named = /\bexport\s+default\s+([A-Z][\w$]*)\s*;?\s*$/m.exec(text);
    if (!named) return null;
    const name = named[1];
    const decl =
      new RegExp(`\\bfunction\\s+${name}\\s*\\(`).exec(text) ??
      new RegExp(`\\b(?:const|let)\\s+${name}\\s*(?::[^=]+)?=\\s*(?:async\\s*)?(?:\\(|[\\w$]+\\s*=>)`).exec(text);
    if (!decl) return null;
    at = decl.index + decl[0].length - 1;
  }
  let arrow = text.slice(at - 1, at + 1) === '=>'; // `name => …`
  if (arrow) at += 1;
  else {
    const end = closeOf(text, at);
    if (end === -1) return null;
    const head = /^(?:\s*:[^={]+)?\s*(=>)?/.exec(text.slice(end));
    arrow = Boolean(head[1]);
    at = end + head[0].length;
  }
  const start = at + /^\s*/.exec(text.slice(at))[0].length;
  if (text[start] !== '{') return arrow ? { start, end: text.length, expression: true } : null;
  // A top-level component closes at the first `}` that starts a line.
  const close = story ? closeOf(text, start) - 1 : text.indexOf('\n}', start);
  return { start: start + 1, end: close === -1 ? text.length : close, expression: false };
}

/** Offset of the JSX a `return` (or an arrow's expression body) at `from` renders, else -1. */
function jsxAt(text, from) {
  const m = /^\s*\(?\s*</.exec(text.slice(from));
  return m ? from + m[0].length - 1 : -1;
}

/**
 * The element a page renders outermost: the JSX of its component's last
 * return at the shallowest indent, a fragment or a `*Provider` stepped
 * through to its first child. Null when there is none to read.
 */
export function pageRootOf(text, story = false) {
  const body = defaultComponentOf(text, story);
  if (!body) return null;
  let at = -1;
  if (body.expression) at = jsxAt(text, body.start);
  else {
    // Returns nested in callbacks or blocks sit deeper; of the shallowest, the last renders.
    let indent = Infinity;
    const returns = /^([ \t]*)return\b/gm;
    returns.lastIndex = body.start;
    for (let m = returns.exec(text); m && m.index < body.end; m = returns.exec(text)) {
      if (m[1].length > indent) continue;
      indent = m[1].length;
      at = jsxAt(text, m.index + m[0].length);
    }
  }
  if (at === -1) return null;
  const jsx = text.slice(at, body.end);
  for (const el of jsxElementsOf(jsx)) {
    // Only a child written directly inside the wrapper is outermost; one behind `{cond && …}` is not.
    if (el.index > 0 && !jsx.slice(0, el.index).trimEnd().endsWith('>')) return null;
    if (!/Provider$/.test(el.name)) return { ...el, index: el.index + at };
  }
  return null;
}

/** A relative import's candidate paths, from the importing module's path. */
function candidatesOf(from, source) {
  const parts = from.split('/').slice(0, -1);
  for (const seg of source.split('/')) {
    if (seg === '..') parts.pop();
    else if (seg !== '.') parts.push(seg);
  }
  const base = parts.join('/');
  const ext = ['.jsx', '.tsx', '.js', '.ts'];
  return [base, ...ext.map((e) => base + e), ...ext.map((e) => `${base}/index${e}`)];
}

/**
 * The page-level modules among `files`: those `isPageModule` names, and the
 * local module each app entry renders as its root (`<Reviews />` from
 * `./Reviews`), one hop. Pure, like the rules.
 * @param {{path: string, text: string}[]} files
 */
export function pagesOf(files) {
  const known = new Set(files.map((f) => f.path));
  const pages = new Set(files.filter((f) => isPageModule(f.path)).map((f) => f.path));
  for (const file of files) {
    if (!/(?:^|\/)src\/App\.[jt]sx$/.test(file.path)) continue;
    const text = blankComments(file.text);
    const root = pageRootOf(text);
    if (!root || !/^[A-Z]/.test(root.name)) continue;
    const imp = importsOf(text).find(
      (i) => i.source.startsWith('.') && (i.default === root.name || i.named.some((n) => n.local === root.name)),
    );
    const target = imp && candidatesOf(file.path, imp.source).find((c) => known.has(c));
    if (target) pages.add(target);
  }
  return pages;
}

function pageEscapes(text, add, story = false) {
  const roots = story
    ? [...text.matchAll(/\brender\s*:\s*(?:function\s*[\w$]*\s*)?\(/g)].map((m) => {
      const root = pageRootOf(text.slice(m.index), true);
      return root && { ...root, index: root.index + m.index };
    })
    : [pageRootOf(text)];
  for (const root of roots) {
    if (!root || !SHELL_TAGS.has(root.name)) continue;
    const className = root.attributes.find((a) => a.name === 'className');
    const style = root.attributes.find((a) => a.name === 'style');
    const laidOut = style && (style.value.kind !== 'expression' || !/^\{/.test(style.value.text) || LAYOUT_KEYS.test(style.value.text));
    if (!className && !laidOut) continue;
    add(
      'ds/page-starts-from-pattern',
      root.index,
      `the page's outer element is a hand-styled \`<${root.name}>\`, not a container`,
      "start the page from a container: `Frame` with the PLUS `Sidebar` (import { Frame } from '@/components'), or `Page` or `Card` (@/components)",
    );
  }
}
