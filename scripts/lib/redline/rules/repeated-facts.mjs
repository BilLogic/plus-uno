/**
 * Say each fact once per view: the same fact shown twice in one view is a
 * candidate for one home. Two kinds of repeat are reported:
 *
 * - identical visible text (two places that set the same words);
 * - the same number with its noun (a Count tag "12" in a tab named
 *   "Unexcused" and a toolbar "12 unexcused absences").
 *
 * A repeat names both places. The guideline's four "not a repeat" cases stay
 * quiet: a summary and its detail at different depths (one sits in a
 * disclosure the other is not in), wayfinding (the selected navigation item
 * and a heading), a Dialog naming what it acts on (one place inside the
 * Dialog, one outside it), and the same label on separate objects (each in its
 * own row or Card, or a tab naming what its rows show). Telling a summary from a repeat takes judgement, so the
 * rule only reports: it is not a candidate for the gate.
 *
 * The page under an open Modal's Blanket is out of reach, so it is not
 * compared. What counts as one place is read in the page (`text`, `phrase`
 * and `place` in measure.mjs); this only compares.
 */

import { is } from '../parts.mjs';
import { elementsInView } from './shared.mjs';

/** Words that carry no fact: they are not the noun a number counts. */
const STOP = new Set(['the', 'and', 'for', 'with', 'from', 'your', 'you', 'all', 'new', 'more', 'than', 'this', 'that', 'are', 'was', 'were']);
const MONTHS = new Set(['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'sept', 'oct', 'nov', 'dec']);

const norm = (text) => text.toLowerCase().replace(/\s+/g, ' ').replace(/[:.]+$/, '').trim();
const letters = (text) => (text.match(/\p{L}/gu) ?? []).length;
const stem = (word) => (word.length > 3 && word.endsWith('s') ? word.slice(0, -1) : word);

/** The numbers in a phrase that count something: not a time or a date, and not a bare year. */
function numbersIn(phrase) {
  const out = [];
  for (const m of phrase.matchAll(/\d[\d,]*(?:\.\d+)?/g)) {
    const before = phrase.slice(0, m.index);
    const after = phrase.slice(m.index + m[0].length);
    if (/:$/.test(before) || /^:\d/.test(after)) continue; // a time
    if (/^\s?(am|pm|st|nd|rd|th)\b/i.test(after)) continue; // a time or an ordinal
    const prev = before.trim().split(/\s+/).pop()?.toLowerCase().replace(/[^a-z]/g, '');
    const next = after.trim().split(/\s+/)[0]?.toLowerCase().replace(/[^a-z]/g, '');
    if (MONTHS.has(prev) || MONTHS.has(next)) continue; // a date
    if (/^(19|20)\d\d$/.test(m[0])) continue; // a year
    out.push(m[0].replace(/,/g, ''));
  }
  return [...new Set(out)];
}

/** The words a phrase names, lowercased and singular, without the numbers. */
const nounsOf = (phrase) => new Set((phrase.toLowerCase().match(/\p{L}{3,}/gu) ?? []).filter((w) => !STOP.has(w)).map(stem));

/** Whether two places are a repeat the guideline allows. */
function exempt(a, b) {
  const p = a.place;
  const q = b.place;
  if (p.disclosure !== q.disclosure) return true; // a summary and its detail, at different depths
  if ((p.nav && p.selectedNav && q.heading && !q.nav) || (q.nav && q.selectedNav && p.heading && !p.nav)) return true; // wayfinding
  if (p.dialog !== q.dialog) return true; // a Dialog naming what it acts on
  if ((p.nav && !q.nav && q.objects.length) || (q.nav && !p.nav && p.objects.length)) return true; // a filter naming what its rows show
  const [pa] = p.objects;
  const [qa] = q.objects;
  return pa !== undefined && qa !== undefined && pa !== qa && !q.objects.includes(pa) && !p.objects.includes(qa); // separate objects
}

const quote = (e) => `"${e.text.length > 40 ? `${e.text.slice(0, 40)}…` : e.text}"`;

export default {
  id: 'repeated-facts',
  description: 'The same fact shown twice in one view: identical visible text, or the same number with its noun.',
  severity: 'report',
  source: 'design-system/guidelines/foundations/content/language.md § Screens',
  judge({ elements, texts }) {
    const all = texts ?? elements.filter((e) => e.text);
    const inView = new Set(elementsInView([...elements, ...all.filter((t) => t.textOnly)], (e) => is(e, 'blanket')));
    const places = all.filter((t) => t.place && inView.has(t));
    const findings = [];
    const paired = new Set();
    const pair = (a, b) => [a.id, b.id].sort().join('|');

    // Identical visible text.
    const byText = new Map();
    for (const t of places) {
      const key = norm(t.text);
      if (letters(key) < 2) continue;
      if (!byText.has(key)) byText.set(key, []);
      byText.get(key).push(t);
    }
    for (const group of byText.values()) {
      const taken = new Set();
      for (const [i, a] of group.entries()) {
        if (taken.has(a)) continue;
        const partners = group.slice(i + 1).filter((b) => !taken.has(b) && !exempt(a, b));
        if (!partners.length) continue;
        for (const b of [a, ...partners]) taken.add(b);
        for (const b of partners) paired.add(pair(a, b));
        findings.push({
          selector: a.selector,
          label: a.text,
          expected: `${quote(a)} shown once in the view`,
          measured: `also at ${partners.map((b) => `${b.selector} ${quote(b)}`).join('; ')}`,
          offset: partners.length,
        });
      }
    }

    // The same number with its noun: each phrase says a number once, at the element that holds it.
    const facts = [];
    const seen = new Set();
    for (const t of places) {
      if (seen.has(t.phraseId)) continue;
      seen.add(t.phraseId);
      const sameScope = places.filter((o) => o.phraseId === t.phraseId);
      const nouns = nounsOf(t.phrase);
      for (const number of numbersIn(t.phrase)) {
        const holder = sameScope.find((o) => o.text.includes(number)) ?? t;
        facts.push({ number, nouns, holder, phrase: t.phrase, phraseId: t.phraseId });
      }
    }
    const taken = new Set();
    for (const [i, a] of facts.entries()) {
      if (taken.has(a)) continue;
      const partners = facts.slice(i + 1).filter(
        (b) => !taken.has(b) && b.number === a.number && b.phraseId !== a.phraseId && !paired.has(pair(a.holder, b.holder)) && [...a.nouns].some((n) => b.nouns.has(n)) && !exempt(a.holder, b.holder),
      );
      if (!partners.length) continue;
      for (const b of [a, ...partners]) taken.add(b);
      findings.push({
        selector: a.holder.selector,
        label: a.phrase,
        expected: `${a.number} (${a.phrase}) shown once in the view`,
        measured: `also at ${partners.map((b) => `${b.holder.selector} "${b.phrase}"`).join('; ')}`,
        offset: partners.length,
      });
    }
    return findings;
  },
};
