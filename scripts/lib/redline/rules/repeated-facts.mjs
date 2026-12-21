/**
 * Say each fact once per view: the same fact shown twice in one view is a
 * candidate for one home. Two kinds of repeat are reported:
 *
 * - identical visible text (two places that set the same words);
 * - the same number with its noun (a Count tag "12" in a tab named
 *   "Unexcused" and a toolbar "12 unexcused absences").
 *
 * A repeat names both places. The guideline's "not a repeat" cases stay quiet:
 * a summary and its detail (one behind a disclosure, the other not),
 * wayfinding (the selected navigation item and the page title), a Dialog
 * naming what it acts on (one place inside the Dialog, one outside it), a
 * selected filter naming what its rows show (a row of the list), and the same
 * label on separate objects (each in its own row, Section, accordion item,
 * Card, form or select), a Section title that matches one of its own view tabs
 * (wayfinding), a view tab, filter button or segmented option against a heading,
 * row or description (wayfinding), a Button label (an action) against a title,
 * a text against the phrase it sits in, a container slot label or a clock time, a Section description against the rows it names, a status, avatar or
 * flag label in a gallery, a shared denominator ("of 60 min" twice), and a generic word ("All", "Cancel") that names no fact. Telling
 * a summary from a repeat takes judgement, so the rule only reports: it is not
 * a candidate for the gate.
 *
 * The page under an open Modal's Blanket is out of reach, so it is not
 * compared. What counts as one place is read in the page (`text`, `phrase`
 * and `place` in measure.mjs); this only compares.
 */

import { is } from '../parts.mjs';
import { elementsInView } from './shared.mjs';

/** Words that carry no fact: they are not the noun a number counts. */
const STOP = new Set(['the', 'and', 'for', 'with', 'from', 'your', 'you', 'all', 'new', 'more', 'than', 'this', 'that', 'are', 'was', 'were', 'of', 'in', 'on', 'at', 'to', 'a', 'an']);
/** Words that name no fact: a quantifier, a yes or no, a verb every control carries. */
const GENERIC = new Set(['all', 'any', 'none', 'other', 'others', 'more', 'less', 'yes', 'no', 'ok', 'back', 'next', 'previous', 'close', 'cancel', 'done', 'view', 'show', 'hide', 'open', 'clear', 'reset', 'apply', 'edit', 'add', 'delete', 'remove', 'save', 'search', 'filter', 'sort', 'select', 'selected', 'today']);
const MONTHS = new Set(['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'sept', 'oct', 'nov', 'dec']);

/** A container slot label ("Content slot") names a region of the container, and a clock time stamps whatever it sits beside: neither is a fact said twice. */
const isPlaceholder = (key) => /\bslot$/.test(key) || /^\d{1,2}:\d{2}(\s?[ap]m)?$/.test(key);

const norm = (text) => text.toLowerCase().replace(/\s+/g, ' ').replace(/[:.]+$/, '').trim();
const letters = (text) => (text.match(/\p{L}/gu) ?? []).length;
const stem = (word) => (word.length > 3 && word.endsWith('s') ? word.slice(0, -1) : word);

/**
 * The numbers in a phrase that count something, each with the noun it counts:
 * the word right after it, or right before it when it ends the phrase ("Unexcused 12").
 * Not a time or a date, not a bare year, and not a number with no noun beside it.
 */
function countsIn(phrase) {
  const out = [];
  for (const m of phrase.matchAll(/\b\d[\d,]*(?:\.\d+)?\b/g)) {
    const before = phrase.slice(0, m.index);
    const after = phrase.slice(m.index + m[0].length);
    if (/:$/.test(before) || /^:\d/.test(after)) continue; // a time
    if (/^\s?(am|pm|st|nd|rd|th)\b/i.test(after)) continue; // a time or an ordinal
    const prev = before.trim().split(/\s+/).pop()?.toLowerCase().replace(/[^a-z]/g, '');
    const next = after.trim().split(/\s+/)[0]?.toLowerCase().replace(/[^a-z]/g, '');
    if (MONTHS.has(prev) || MONTHS.has(next)) continue; // a date
    if (/^(19|20)\d\d$/.test(m[0])) continue; // a year
    const word = (after.match(/^\s*(\p{L}+)/u) ?? (after.trim() ? [] : before.match(/(\p{L}+)\s*$/u) ?? []))[1]?.toLowerCase();
    if (!word || word.length < 2 || STOP.has(word)) continue;
    out.push({ number: m[0].replace(/,/g, ''), noun: stem(word), denominator: /\bof\s*$|\/\s*$/i.test(before) });
  }
  return out;
}

/** Whether `text` says `number` as a whole number (2 is not in 12). */
const says = (text, number) => new RegExp(`(?<![\\d.])${number.replace('.', '\\.')}(?!\\d)`).test(text.replace(/(\d),(?=\d)/g, '$1'));

/** Whether two places are a repeat the guideline allows. */
function exempt(a, b) {
  const p = a.place;
  const q = b.place;
  if ((p.disclosure === null) !== (q.disclosure === null)) return true; // a summary and its detail: one is behind a disclosure, the other is not
  if ((p.selectedNav && q.title && !q.nav) || (q.selectedNav && p.title && !p.nav)) return true; // wayfinding: the selected item and the page title
  if (p.dialog !== q.dialog) return true; // a Dialog naming what it acts on
  if ((p.nav && p.selectedNav && !q.nav && q.rows) || (q.nav && q.selectedNav && !p.nav && p.rows)) return true; // a selected filter naming what its rows show
  // Wayfinding: a Section's title and one of its own view tabs say where the reader is, not a fact twice.
  if (p.section && p.section === q.section && ((p.tab && q.heading) || (q.tab && p.heading))) return true;
  // Wayfinding: a view tab, filter button or segmented option says where the reader is, against a heading, a row or a description.
  const way = (x) => Boolean(x.tab || x.filter || x.segmented);
  const names = (x) => Boolean(x.heading || x.rows || x.description);
  if ((way(p) && names(q)) || (way(q) && names(p))) return true;
  // A Section titled like the selected page tab is wayfinding too.
  if ((p.tab && p.selectedNav && q.heading) || (q.tab && q.selectedNav && p.heading)) return true;
  // A Section description that names its rows is wayfinding, not a fact the rows repeat.
  if ((p.description && q.rows) || (q.description && p.rows)) return true;
  // A Button label is an action, not a fact: against a title or another button.
  if (p.button || q.button) return true;
  const [pa] = p.objects;
  const [qa] = q.objects;
  return pa !== undefined && qa !== undefined && pa !== qa && !q.objects.includes(pa) && !p.objects.includes(qa); // separate objects
}

/** One repeat: the anchor place and the places that say it again. */
const report = (anchor, partners, { label, expected, where }) => ({
  selector: anchor.selector,
  label,
  expected,
  measured: `also at ${partners.map(where).join('; ')}`,
  offset: partners.length,
  at: anchor.id,
});

const quote = (e) => `"${e.text.length > 40 ? `${e.text.slice(0, 40)}…` : e.text}"`;

export default {
  id: 'repeated-facts',
  description: 'The same fact shown twice in one view: identical visible text, or the same number with its noun.',
  severity: 'report',
  source: 'design-system/guidelines/foundations/content/language.md § Screens',
  text: true, // the judge hands this rule the text-only elements too
  judge({ elements }, { gallery = false } = {}) {
    const all = elements.filter((e) => e.text);
    const inView = new Set(elementsInView(elements, (e) => is(e, 'blanket')));
    // A gallery sets a status, avatar or flag label beside its siblings on purpose: they are examples, not facts said twice.
    const places = all.filter((t) => t.place && inView.has(t) && !(gallery && t.place.part));
    const findings = [];
    const paired = new Set();
    const pair = (a, b) => [a.id, b.id].sort().join('|');

    // Identical visible text.
    const byText = new Map();
    for (const t of places) {
      const key = norm(t.text);
      if (letters(key) < 2 || GENERIC.has(key) || isPlaceholder(key)) continue;
      if (!byText.has(key)) byText.set(key, []);
      byText.get(key).push(t);
    }
    for (const group of byText.values()) {
      const taken = new Set();
      for (const [i, a] of group.entries()) {
        if (taken.has(a)) continue;
        // A text is compared with other texts, never with the phrase it sits in.
        const partners = group.slice(i + 1).filter((b) => !taken.has(b) && b.phraseId !== a.phraseId && !exempt(a, b));
        if (!partners.length) continue;
        for (const b of [a, ...partners]) taken.add(b);
        for (const b of partners) paired.add(pair(a, b));
        findings.push(report(a, partners, { label: a.text, expected: `${quote(a)} shown once in the view`, where: (b) => `${b.selector} ${quote(b)}` }));
      }
    }

    // The same number with its noun: each phrase says a number once, at the element that holds it.
    const facts = [];
    const seen = new Set();
    for (const t of places) {
      if (seen.has(t.phraseId)) continue;
      seen.add(t.phraseId);
      const sameScope = places.filter((o) => o.phraseId === t.phraseId);
      for (const { number, noun, denominator } of countsIn(t.phrase)) {
        const holder = sameScope.find((o) => says(o.text, number)) ?? t;
        facts.push({ number, noun, denominator, selector: holder.selector, holder, phrase: t.phrase, phraseId: t.phraseId });
      }
    }
    const taken = new Set();
    for (const [i, a] of facts.entries()) {
      if (taken.has(a)) continue;
      const partners = facts.slice(i + 1).filter(
        (b) => !taken.has(b) && b.number === a.number && b.noun === a.noun && b.phraseId !== a.phraseId && !(a.denominator && b.denominator) && !paired.has(pair(a.holder, b.holder)) && !exempt(a.holder, b.holder),
      );
      if (!partners.length) continue;
      for (const b of [a, ...partners]) taken.add(b);
      findings.push(report(a, partners, { label: a.phrase, expected: `${a.number} (${a.phrase}) shown once in the view`, where: (b) => `${b.selector} "${b.phrase}"` }));
    }
    return findings;
  },
};
