/**
 * What ui-sdk's own docs say about each of its parts, for the lookup:
 *
 *   readUiSdkFacts(root)   `{ version, parts, gaps }` from the installed package, built into `ds-index.json`
 *   pageFacts(page)        one docs page as `{ summary, keys, states, events }`
 *   partLines(name, …)     those facts as text
 *   gapFor(query, gaps)    the ui-sdk part to build on for a need PLUS has no component for
 *
 * Read from the installed docs, so a new ui-sdk version changes them on the
 * next `npm run regenerate` and nobody writes them by hand. Keys come from the
 * page's Keyboard section; a page without one lists its tested behavior, and
 * its lines that press a key are used. Gaps are the rows `ui-sdk-parts.md`
 * marks **not wrapped**.
 */
import fs from 'node:fs';
import path from 'node:path';

import { rootOf, tokenize } from './ds-rank.mjs';

const SDK_REACT = 'node_modules/@ui-sdk/react';
export const SDK_PART_DOCS = `${SDK_REACT}/docs/components`;
const PARTS_PAGE = 'docs/engineering/ui-sdk-parts.md';

const KEY = /\b(?:Enter|Space|Escape|Tab|Arrow(?: keys?|Up|Down|Left|Right)|Home|End|PageUp|PageDown|Backspace|Delete|F6)\b/;
const OTHER_FRAMEWORK = /\b(?:Vue|web components)\b[^.]*\bonly\b/i;

const plain = (text) => text.replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/\s+/g, ' ').trim();
/** Up to the first full stop that ends a sentence; one inside backticks doesn't. */
const firstSentence = (text) => text.match(/^(?:`[^`]*`|[^`])*?[.?](?= [A-Z`"]|$)/)?.[0] ?? text;
const codes = (text) => [...text.matchAll(/`([^`]+)`/g)].map((m) => m[1]);
const cells = (row) => row.replace(/\\\|/g, '\u0000').split('|').slice(1, -1).map((cell) => cell.replace(/\u0000/g, '|').trim());

/** The text under a heading, up to the next one of its level or higher; '' when there is none. */
function section(page, level, title) {
  const lines = page.split('\n');
  const from = lines.indexOf(`${'#'.repeat(level)} ${title}`);
  if (from < 0) return '';
  let code = false;
  const to = lines.findIndex((line, i) => {
    if (i <= from) return false;
    if (line.startsWith('```')) code = !code;
    return !code && new RegExp(`^#{1,${level}} `).test(line);
  });
  return lines.slice(from + 1, to < 0 ? undefined : to).join('\n');
}

/** The body rows of the tables in `text`, as cells. */
const tableRows = (text) =>
  text.split('\n').filter((line, i, all) => line.startsWith('|') && !/^\|[\s:|-]+\|$/.test(line) && !/^\|[\s:|-]+\|$/.test(all[i + 1] ?? '')).map(cells);

const paragraphs = (text) => text.replace(/```[\s\S]*?```/g, '').split(/\n{2,}/).map((p) => p.trim()).filter((p) => p && !/^[|#-]/.test(p));

function keysOf(accessibility) {
  const keyboard = section(accessibility, 3, 'Keyboard');
  if (keyboard) {
    const rows = tableRows(keyboard).map(([key, does]) => `${plain(key).replace(/`/g, '')}: ${plain(does)}`);
    return [...rows, ...paragraphs(keyboard).map(plain)];
  }
  const tested = [...accessibility.matchAll(/^- (.+)$/gm)].map((m) => plain(m[1])).filter((line) => KEY.test(line) && !OTHER_FRAMEWORK.test(line));
  if (tested.length) return tested;
  return paragraphs(accessibility).flatMap((p) => plain(p).split(/(?<=\.) (?=[A-Z])/)).filter((line) => KEY.test(line));
}

function statesOf(api) {
  const states = [];
  let part = null;
  for (const line of section(api, 3, 'State').split('\n')) {
    if (/^`[A-Z].*:$/.test(line)) part = codes(line).join(', ');
    const name = line.match(/^- `(\w+)\??`/)?.[1];
    if (!name) continue;
    if (states.at(-1)?.part !== part || !states.length) states.push({ part, names: [] });
    states.at(-1).names.push(name);
  }
  return states;
}

function eventsOf(api) {
  const events = [];
  for (const [, title, body] of api.matchAll(/^### (.+)\n([\s\S]*?)(?=^### |(?![\s\S]))/gm)) {
    if (['State', 'Events', 'Reasons', 'Controller'].includes(title)) continue;
    for (const m of body.matchAll(/^- `(on[A-Z]\w*)\??` \(`.*?`\): (.+)$/gm)) events.push({ part: title, name: m[1], does: firstSentence(plain(m[2])) });
  }
  for (const row of tableRows(section(api, 3, 'Events'))) {
    const [name] = codes(row[0]);
    const part = row.length > 2 ? codes(row[1]).join(', ') : null;
    if (name && !events.some((e) => e.name === name && (part === null || e.part.split(', ').some((p) => part.includes(p))))) events.push({ part, name, does: firstSentence(plain(row.at(-1))) });
  }
  return events;
}

/** What one ui-sdk docs page says a part does. */
export function pageFacts(page) {
  const api = section(page, 2, 'API Reference');
  return {
    summary: plain(paragraphs(page)[0] ?? ''),
    keys: keysOf(section(page, 2, 'Accessibility')),
    states: statesOf(api),
    events: eventsOf(api),
  };
}

const NOT_WRAPPED = '**not wrapped**';
/** The clause of a cell that says what is not wrapped, less what the parentheses and the backticks name. */
const gapClause = (cell) => {
  const clauses = cell.split(';').find((clause) => clause.includes(NOT_WRAPPED)) ?? '';
  return clauses.replace(NOT_WRAPPED, '').replace(/\([^)]*\)|`[^`]*`/g, '').replace(/^[\s:,]+/, '').replace(/\s+/g, ' ').replace(/ is\s*$/, '').trim();
};

/**
 * The needs PLUS has no component for, from the tables of `ui-sdk-parts.md`:
 * `need` in the page's words and the ui-sdk `names` to build on. `partly` marks
 * a part PLUS covers for other needs, whose `need` is only what it leaves.
 */
export function gapsFrom(page) {
  const gaps = [];
  let partTable = false;
  for (const line of page.split('\n')) {
    if (line.startsWith('| ui-sdk component |')) partTable = true;
    if (!line.startsWith('|') || !line.includes(NOT_WRAPPED)) continue;
    const [first, use] = cells(line);
    if (partTable) {
      const need = gapClause(use);
      // "as the rows above say" adds no need of its own.
      if (!/rows above/.test(need)) gaps.push({ names: codes(first), need, partly: true });
    } else {
      const names = codes(use.match(/\(([^)]*)\)/)?.[1] ?? '').filter((name) => !name.startsWith('@'));
      gaps.push({ names, need: plain(first), partly: false });
    }
  }
  return gaps;
}

const roots = (text) => new Set(tokenize(text).map(rootOf));
/** Words the needs and the `create…` names use that say nothing about which one is asked for. */
const FILLER = new Set(['creat', 'other', 'around', 'plu', 'control', 'use', 'otherwise', 'such', 'only', 'select', 'keep', 'trigger', 'group'].map((w) => rootOf(w)));

/**
 * The gap a query asks about, or null. It names a part PLUS wraps nowhere, or
 * shares two words with a need. A part PLUS wraps for other needs has to be
 * asked for by half the words of the need it leaves, or by the export's own name.
 */
export function gapFor(query, gaps) {
  const asked = roots(query);
  let best = null;
  for (const gap of gaps) {
    const name = new Set(gap.names.flatMap((n) => [...roots(n)]).filter((w) => !FILLER.has(w)));
    const need = new Set([...roots(gap.need)].filter((w) => !FILLER.has(w) && !name.has(w)));
    const named = [...name].filter((w) => asked.has(w)).length;
    const shared = [...need].filter((w) => asked.has(w)).length;
    const isExport = /^[A-Z]/.test(gap.names[0]);
    const whole = gap.names.some((n) => /^[a-z-]+$/.test(n) && [...roots(n)].every((w) => asked.has(w)));
    const hit = gap.partly ? named + shared >= 2 && (shared >= need.size / 2 || (isExport && named >= 2)) : whole || named + shared >= 2;
    const score = named + shared;
    if (hit && score > (best?.score ?? 0)) best = { gap, score };
  }
  return best?.gap ?? null;
}

/** The facts of every part the installed ui-sdk documents; null when the package or the PLUS page is missing. */
export function readUiSdkFacts(root) {
  const dir = path.join(root, SDK_PART_DOCS);
  const map = path.join(root, PARTS_PAGE);
  if (!fs.existsSync(dir) || !fs.existsSync(map)) return null;
  const read = (file) => fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  const pages = Object.fromEntries(fs.readdirSync(dir).filter((f) => f.endsWith('.md')).sort().map((f) => [f.slice(0, -3), read(path.join(dir, f))]));
  const parts = Object.fromEntries(Object.entries(pages).map(([name, page]) => [name, pageFacts(page)]));
  // A page whose keys are another part's says so with a link to that part's Keyboard section.
  for (const [name, page] of Object.entries(pages)) {
    const same = section(page, 2, 'Accessibility').match(/keys are the same as in \[[^\]]+\]\(\.\/([\w-]+)\.md#keyboard\)/)?.[1];
    if (same && parts[same]) parts[name].keys = parts[same].keys;
  }
  return { version: JSON.parse(read(path.join(root, SDK_REACT, 'package.json'))).version, parts, gaps: gapsFrom(read(map)) };
}

/** The documented parts a Behavior block names (`react/select` and `core/toast` both count), the one named like the component first. */
export function partsNamed(component, behavior, facts) {
  const own = component.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase();
  const named = [...new Set([...(behavior ?? '').matchAll(/`(?:react|core)\/([a-z-]+)`/g)].map((m) => m[1]))].filter((name) => facts?.parts[name]);
  return named.sort((a, b) => Number(b === own) - Number(a === own));
}

/** What stands above ui-sdk's facts on a PLUS component, so its events are not taken for PLUS props. */
export const UNDERNEATH = 'What ui-sdk does underneath. These are not props of the PLUS component: take props from section "props", and where the PLUS page says otherwise, follow the PLUS page.';

/** A part's facts as text. */
export function partLines(name, { version, parts }) {
  const { keys, states, events } = parts[name];
  return [
    `### ui-sdk \`${name}\`, ${version}`,
    ...(keys.length ? ['', 'Keys:', '', ...keys.map((k) => `- ${k}`)] : []),
    ...(states.length ? ['', `States: ${states.map((s) => `${s.part ? `${s.part} ` : ''}${s.names.map((n) => `\`${n}\``).join(', ')}`).join('; ')}.`] : []),
    ...(events.length ? ['', 'Events:', '', ...events.map((e) => `- \`${e.name}\`${e.part && events.some((o) => o !== e && o.name === e.name) ? ` on ${e.part}` : ''}: ${e.does}`)] : []),
  ].join('\n');
}
