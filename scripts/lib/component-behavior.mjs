/**
 * How a component behaves, read from its source and its declared props: the
 * `behavior` entry of `agent-views/components.json` and the `## Behavior`
 * section of its page (`component-render.mjs`).
 *
 *   parts   the `@ui-sdk/*` modules it imports, without the scope (`react/tabs`)
 *   uses    PLUS components it imports (candidates here; `buildComponentsManifest`
 *           keeps the names that are components)
 *   agent   each `useAgentLayer({ name, state, actions })` call: its name, and
 *           the state and action keys the source spells out
 *   states  boolean props named for a state (`disabled`, `defaultOpen`, `isLoading`)
 *   events  props named `on…`
 *
 * Only what the source declares. A state or action object the source does not
 * spell out (a parameter, a call's result) is left out, and a spread inside
 * one shows as `…`. Pure: it reads the text it is given, never the disk. It
 * reads the one file; a part imported in a sibling file is not seen.
 */

const OPEN = { '(': ')', '[': ']', '{': '}' };
const STATE_PROP = /^(?:default)?(?:is)?(?:disabled|readonly|required|invalid|valid|loading|saving|busy|error|open|checked|selected|pressed|expanded|active|indeterminate|dragging|highlighted|visible|show)$/i;

/** The index after the string, template or comment that starts at `i`, or `i` when none does. */
function skipLiteral(text, i) {
  const c = text[i];
  if (c === "'" || c === '"' || c === '`') {
    for (let j = i + 1; j < text.length; j += 1) {
      if (text[j] === '\\') j += 1;
      else if (text[j] === c) return j + 1;
    }
    return text.length;
  }
  if (c === '/' && text[i + 1] === '/') {
    const end = text.indexOf('\n', i);
    return end < 0 ? text.length : end;
  }
  if (c === '/' && text[i + 1] === '*') {
    const end = text.indexOf('*/', i + 2);
    return end < 0 ? text.length : end + 2;
  }
  return i;
}

/** The index of the bracket closing the one at `open`, or -1 when it never closes. */
function closeOf(text, open) {
  const stack = [];
  for (let i = open; i < text.length; i += 1) {
    const skipped = skipLiteral(text, i);
    if (skipped !== i) { i = skipped - 1; continue; }
    const c = text[i];
    if (OPEN[c]) stack.push(OPEN[c]);
    else if (c === ')' || c === ']' || c === '}') {
      if (stack.pop() !== c) return -1;
      if (!stack.length) return i;
    }
  }
  return -1;
}

/** The top-level comma-separated pieces of `text`, comments dropped, empty ones left out. */
function splitTop(text) {
  const pieces = [];
  let depth = 0;
  let piece = '';
  for (let i = 0; i < text.length; i += 1) {
    const skipped = skipLiteral(text, i);
    if (skipped !== i) {
      if (text[i] !== '/') piece += text.slice(i, skipped);
      i = skipped - 1;
      continue;
    }
    const c = text[i];
    if (OPEN[c]) depth += 1;
    else if (c === ')' || c === ']' || c === '}') depth -= 1;
    if (c === ',' && depth === 0) { pieces.push(piece.trim()); piece = ''; } else piece += c;
  }
  pieces.push(piece.trim());
  return pieces.filter(Boolean);
}

/** The keys an object literal spells out, in order; `…` for a spread or computed key. Null when `text` is not one. */
function keysOf(text) {
  const t = text.trim();
  if (t[0] !== '{' || closeOf(t, 0) !== t.length - 1) return null;
  return splitTop(t.slice(1, -1)).map((piece) => {
    if (piece.startsWith('...') || piece.startsWith('[')) return '…';
    const accessor = piece.match(/^(?:get|set)\s+([A-Za-z_$][\w$]*)\s*\(/);
    if (accessor) return accessor[1];
    return piece.match(/^(?:async\s+)?(?:'([^']+)'|"([^"]+)"|([A-Za-z_$][\w$]*))/)?.slice(1).find(Boolean) ?? '…';
  });
}

/** The value text of `key` in an object literal's inner text: `key: v`, or the shorthand `key` (returned as its own name). */
function valueOf(pieces, key) {
  for (const piece of pieces) {
    const m = piece.match(new RegExp(`^${key}\\s*(:|$)`));
    if (!m) continue;
    return m[1] ? piece.slice(m[0].length).trim() : key;
  }
  return null;
}

/** The object literal text of the nearest `const name = …` before `before`, directly or in a `useMemo(() => ({…}))`; null otherwise. */
function declaredObject(source, name, before) {
  const re = new RegExp(`\\b(?:const|let)\\s+${name}\\s*=\\s*(?:useMemo\\(\\s*\\(\\)\\s*=>\\s*\\(?\\s*)?\\{`, 'g');
  let m = null;
  for (const hit of source.matchAll(re)) if (hit.index < before) m = hit;
  if (!m) return null;
  const open = m.index + m[0].length - 1;
  const close = closeOf(source, open);
  return close < 0 ? null : source.slice(open, close + 1);
}

/** The keys of an object given as a literal, or as the name of a declared one; null when the source does not spell them out. */
function resolveKeys(source, value, before) {
  if (!value) return null;
  if (value.startsWith('{')) return keysOf(value);
  if (/^[A-Za-z_$][\w$]*$/.test(value)) {
    const declared = declaredObject(source, value, before);
    return declared ? keysOf(declared) : null;
  }
  return null;
}

/** Whether the line a match starts on is a comment line (`//`, `/*` or a block comment's ` *`). */
function inCommentLine(source, index) {
  return /^\s*(?:\/\/|\/\*|\*)/.test(source.slice(source.lastIndexOf('\n', index - 1) + 1, index));
}

/**
 * Every `useAgentLayer(` call as `{ name, state, actions }` of what the source
 * spells out. A name that is not a plain string (a template, a variable, an
 * argument the source does not spell out) is `null`: the layer is there.
 */
function agentCalls(source) {
  const calls = [];
  for (const m of source.matchAll(/\buseAgentLayer\(/g)) {
    if (inCommentLine(source, m.index)) continue;
    const open = m.index + m[0].length - 1;
    const close = closeOf(source, open);
    if (close < 0) continue;
    const first = splitTop(source.slice(open + 1, close))[0] ?? '';
    let objectText = first;
    if (/^[A-Za-z_$][\w$]*$/.test(first)) objectText = declaredObject(source, first, m.index) ?? '';
    if (objectText[0] !== '{' || closeOf(objectText, 0) !== objectText.length - 1) {
      calls.push({ name: null });
      continue;
    }
    const pieces = splitTop(objectText.slice(1, -1));
    const nameValue = valueOf(pieces, 'name');
    let name = nameValue?.match(/^(?:'([^']+)'|"([^"]+)")$/)?.slice(1).find(Boolean) ?? null;
    // A parameter default: `({ name = 'tag', … }) => useAgentLayer({ name, … })`, the nearest one before the call.
    if (!name && nameValue === 'name') {
      const defaults = [...source.slice(0, m.index).matchAll(/\bname\s*=\s*['"]([^'"]+)['"]/g)];
      name = defaults.at(-1)?.[1] ?? null;
    }
    const call = { name };
    const state = resolveKeys(source, valueOf(pieces, 'state'), m.index);
    const actions = resolveKeys(source, valueOf(pieces, 'actions'), m.index);
    if (state?.length) call.state = state;
    if (actions?.length) call.actions = actions;
    calls.push(call);
  }
  return calls;
}

/** One entry per layer name, a name's keys merged across its calls. */
function mergeAgent(calls) {
  const byName = new Map();
  for (const { name, state, actions } of calls) {
    const into = byName.get(name) ?? { name };
    for (const [field, keys] of [['state', state], ['actions', actions]]) {
      if (keys) into[field] = [...new Set([...(into[field] ?? []), ...keys])];
    }
    byName.set(name, into);
  }
  return [...byName.values()];
}

/** The ranges of the source's comments, found with strings skipped, so a `/*` inside a string opens none. */
function commentRanges(source) {
  const ranges = [];
  for (let i = 0; i < source.length; i += 1) {
    const skipped = skipLiteral(source, i);
    if (skipped === i) continue;
    if (source[i] === '/') ranges.push([i, skipped]);
    i = skipped - 1;
  }
  return ranges;
}

/** Every `import … from 'spec'` of the source, outside comments, `import type` left out: its clause text and specifier. */
function importsOf(source) {
  const comments = commentRanges(source);
  const out = [];
  for (const m of source.matchAll(/^[ \t]*import\s+(?!\()([^'";]*?)\s*from\s*['"]([^'"]+)['"]/gm)) {
    if (comments.some(([from, to]) => m.index >= from && m.index < to)) continue;
    if (/^type\s+[{*\w]/.test(m[1])) continue;
    out.push({ clause: m[1], spec: m[2] });
  }
  return out;
}

/** What an import clause takes: named imports as exported, `default`, and `*` for a namespace. */
function importedNames(clause) {
  const names = [];
  for (const part of (clause.match(/\{([^}]*)\}/)?.[1] ?? '').split(',')) if (part.trim()) names.push(part.trim().split(/\s+as\s+/)[0].trim());
  const rest = clause.replace(/\{[^}]*\}/, '').replace(/,/g, ' ').trim();
  if (/\*\s+as\s/.test(rest)) names.push('*');
  else if (rest) names.push('default');
  return names;
}

/** Plain functions of a ui-sdk module that are not a part of it: importing only these does not make the component built on it. */
const UTILITIES = new Set(['mergeProps']);

/** The names a PLUS import brings in, as exported: the default's local name, each named import's own name. */
function plusNames(clause) {
  const names = [];
  const named = clause.match(/\{([^}]*)\}/)?.[1];
  for (const part of (named ?? '').split(',')) {
    const name = part.trim().split(/\s+as\s+/)[0].trim();
    if (/^[A-Z]\w*$/.test(name)) names.push(name);
  }
  const dflt = clause.replace(/\{[^}]*\}/, '').split(',')[0].trim();
  if (/^[A-Z]\w*$/.test(dflt)) names.push(dflt);
  return names;
}

const isPlusPath = (spec) => spec.startsWith('.') || /^(?:@|@plus-ds)\/(?:components|templates)(?:\/|$)/.test(spec);

/**
 * @param {string} source  the component's file
 * @param {{name: string, type: string}[]} props  its parsed props
 * @param {string[]} [helpers]  the texts of the helper files it reaches; their `@ui-sdk/*` imports count as parts
 */
export function behaviorOf(source, props, helpers = []) {
  const parts = new Set();
  const uses = new Set();
  for (const [at, text] of [source, ...helpers].entries()) {
    for (const { clause, spec } of importsOf(text)) {
      const sdk = spec.match(/^@ui-sdk\/(.+)$/);
      if (sdk) {
        const names = importedNames(clause);
        if (!names.length || names.some((n) => !UTILITIES.has(n))) parts.add(sdk[1]);
      } else if (at === 0 && isPlusPath(spec)) for (const name of plusNames(clause)) uses.add(name);
    }
  }
  return {
    parts: [...parts].sort(),
    uses: [...uses].sort(),
    agent: mergeAgent(agentCalls(source)),
    states: props.filter((p) => /^bool/.test(p.type) && STATE_PROP.test(p.name)).map((p) => p.name),
    events: props.filter((p) => /^on[A-Z]/.test(p.name)).map((p) => p.name),
  };
}

/** Whether a record's behavior has anything to say: a page with nothing has no Behavior block. */
export const hasBehavior = (b) => Boolean(b.parts?.length || b.uses?.length || b.agent?.length || b.states?.length || b.events?.length);

/** The `## Behavior` lines of a record's `behavior` (see `renderComponent`). */
export function behaviorLines(b) {
  const code = (s) => `\`${s}\``;
  const list = (xs) => xs.map(code).join(', ');
  const lines = [];
  const uses = b.uses?.length ? `Composes: ${list(b.uses)}.` : '';
  // An agent layer is not a ui-sdk component: say so, so "No ui-sdk component." never sits as a bare line above one.
  const agentOnly = b.agent?.length ? ', agent layer only' : '';
  if (b.parts.length) lines.push(`ui-sdk: ${list(b.parts)}.${uses && ` ${uses}`}`);
  else lines.push(uses ? `No ui-sdk component of its own${agentOnly}. ${uses}` : `No ui-sdk component${agentOnly}.`);
  for (const a of b.agent ?? []) {
    const bits = [a.state && `state ${list(a.state)}`, a.actions && `actions ${list(a.actions)}`].filter(Boolean);
    lines.push(`Agent layer ${a.name === null ? '(name not static)' : code(a.name)}${bits.length ? `: ${bits.join('; ')}` : ''}.`);
  }
  if (b.states?.length) lines.push(`States: ${list(b.states)}.`);
  if (b.events?.length) lines.push(`Events: ${list(b.events)}.`);
  return lines;
}
