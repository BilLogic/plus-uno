#!/usr/bin/env node
// Retrieval bench for ds_find. Scores the lookup against two labeled sets and
// prints hit@1, hit@3 and MRR per set and kind, plus every miss (rank > 3).
//
//   node scripts/bench-ds-find.mjs              the table and the misses
//   node scripts/bench-ds-find.mjs --no-aliases the ranker with the alias field zeroed
//   node scripts/bench-ds-find.mjs --verbose    every row, not only misses
//   node scripts/bench-ds-find.mjs --ledger     ds_find queries in the eval ledger not yet labeled
//   node scripts/bench-ds-find.mjs --update     rewrite the ratchet from this run
//
// It also scores the kit's Worked example on two sets of briefs (flows.json,
// flows-heldout.json): each row names the Flow a brief should get, or none.
//
// The sets and the ratchet live in scripts/bench/ds-find/. Method and what the
// ratchet means: docs/evals/ds-usage.md § Retrieval bench.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createLookup } from './lib/ds-lookup.mjs';

export const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const BENCH_DIR = path.join(REPO_ROOT, 'scripts/bench/ds-find');
const LEDGER = 'docs/evals/ds-usage-ledger.jsonl';
const SETS = ['authored', 'heldout'];

const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
export const loadSet = (name) => readJson(path.join(BENCH_DIR, `${name}.json`));
export const loadRatchet = () => readJson(path.join(BENCH_DIR, 'ratchet.json'));
export const isName = (kind) => kind === 'name' || kind === 'real-name';

// Rank of the first result that is a wanted component. A not-here row counts
// when its redirect names a wanted component.

export function rankOf(results, want) {
  const names = (r) => [r.name, ...(r.use ?? []).map((u) => u.name ?? u)];
  const wanted = new Set(want);
  return results.findIndex((r) => names(r).some((n) => wanted.has(n))) + 1;
}

// Scores both sets. Returns { scores: {set: {kind: {n, hit1, hit3, mrr}}}, misses };
// `misses` holds every scored row (rank, top four, and each result's kind and name).
export function runBench({ root = REPO_ROOT, aliases = true } = {}) {
  const lookup = createLookup(root, { aliases });
  const scores = {}; const misses = [];
  for (const set of SETS) {
    scores[set] = {};
    for (const row of loadSet(set)) {
      // A typo row wants the name it was a slip from: on a miss, the nearest names are the answer.
      const found = lookup.find(row.q);
      const results = row.kind === 'typo' ? [...(found.near ?? []), ...found.results] : found.results;
      const rank = rankOf(results, row.want);
      const a = (scores[set][row.kind] ??= { n: 0, hit1: 0, hit3: 0, rr: 0 });
      a.n++; if (rank === 1) a.hit1++; if (rank && rank <= 3) a.hit3++; if (rank) a.rr += 1 / rank;
      const top = results.slice(0, 4).map((r) => r.name + (r.use ? `→${r.use.map((u) => u.name ?? u).join('|')}` : ''));
      misses.push({ set, kind: row.kind, q: row.q, rank, top, results: results.map((r) => ({ kind: r.kind, name: r.name })) });
    }
    for (const a of Object.values(scores[set])) { a.mrr = Number((a.rr / a.n).toFixed(2)); delete a.rr; }
  }
  return { scores, misses };
}

// The kit's Worked example, per set: `right` rows got the Flow the label names
// (or none, where it names none); `wrong` rows got a Flow the label does not
// name, which sends a build to the wrong example. A row that wanted a Flow and
// got none is neither: the kit is still whole.
export const FLOW_SETS = { authored: 'flows', heldout: 'flows-heldout' };
export function runFlowBench({ root = REPO_ROOT } = {}) {
  const lookup = createLookup(root);
  // The Flows the counts were measured on: a new Flow moves picks, so the counts hold for this list only.
  const on = readJson(path.join(root, 'design-system/agent-views/ds-index.json')).flows.map((f) => `${f.area}/${f.name}`).sort();
  const scores = {}; const rows = [];
  for (const [set, file] of Object.entries(FLOW_SETS)) {
    const a = (scores[set] = { n: 0, right: 0, wrong: 0, wanted: 0, found: 0 });
    for (const row of loadSet(file)) {
      // A `file` row is a whole brief read from the repo: the usage eval's own, at full length.
      const q = row.file ? fs.readFileSync(path.join(root, row.file), 'utf8') : row.q;
      const got = lookup.find(q).kit?.flow?.name ?? null;
      a.n++; if (got === row.want) a.right++; else if (got) a.wrong++;
      if (row.want) { a.wanted++; if (got === row.want) a.found++; }
      rows.push({ set, q: row.file ?? row.q, want: row.want, got });
    }
  }
  return { scores, rows, on };
}

// The unlabeled part of the ledger: ds_find queries no set carries yet.
export function unlabeledLedgerQueries(root = REPO_ROOT) {
  const norm = (q) => q.trim().toLowerCase();
  const labeled = new Set(SETS.flatMap((s) => loadSet(s).map((r) => norm(r.q))));
  const file = path.join(root, LEDGER);
  const found = new Set();
  for (const line of fs.existsSync(file) ? fs.readFileSync(file, 'utf8').split('\n') : []) {
    if (!line.trim()) continue;
    for (const l of JSON.parse(line).read_set?.lookups ?? []) {
      const m = /^ds_find (\{.*\})$/.exec(l);
      if (!m) continue;
      let query; try { query = JSON.parse(m[1]).query; } catch { continue; }
      if (typeof query === 'string' && query.trim() && !labeled.has(norm(query))) found.add(query);
    }
  }
  return [...found];
}

function main() {
  const args = process.argv.slice(2);
  if (args.includes('--ledger')) {
    const open = unlabeledLedgerQueries();
    console.log(open.length ? `${open.length} ds_find queries in the ledger are not labeled yet:` : 'Every ds_find query in the ledger is labeled (0 unlabeled).');
    for (const q of open) console.log(`  ${q}`);
    return;
  }
  const aliases = !args.includes('--no-aliases');
  const { scores, misses } = runBench({ aliases });
  for (const m of misses) if (args.includes('--verbose') || !m.rank || m.rank > 3) console.log(`${m.set.padEnd(8)} ${String(m.rank || '-').padStart(2)}  ${m.q.padEnd(44)} → ${m.top.join(', ')}`);
  console.log(`\narm: ${aliases ? 'with-aliases' : 'no-aliases'}`);
  for (const set of SETS) for (const [kind, a] of Object.entries(scores[set])) console.log(`${set.padEnd(8)} ${kind.padEnd(12)} hit@1 ${a.hit1}/${a.n}  hit@3 ${a.hit3}/${a.n}  MRR ${a.mrr.toFixed(2)}`);
  const flows = runFlowBench();
  console.log('\nworked example (the Flow a brief gets)');
  for (const r of flows.rows) if (args.includes('--verbose') || r.got !== r.want) console.log(`${r.set.padEnd(8)} want ${r.want ?? 'none'}, got ${r.got ?? 'none'}: ${r.q}`);
  for (const [set, a] of Object.entries(flows.scores)) console.log(`${set.padEnd(8)} right ${a.right}/${a.n} (${a.found}/${a.wanted} of the briefs that want a Flow)  wrong flow ${a.wrong}`);
  if (args.includes('--update')) {
    const file = path.join(BENCH_DIR, 'ratchet.json');
    const ratchet = loadRatchet();
    // The worked example is read from the lookup as shipped, so only that arm's run records it.
    if (aliases) ratchet.flows = { on: flows.on, ...Object.fromEntries(Object.entries(flows.scores).map(([set, a]) => [set, { right: a.right, wrong: a.wrong }])) };
    const arm = (ratchet[aliases ? 'with-aliases' : 'no-aliases'] ??= {});
    for (const set of SETS) {
      arm[set] ??= {};
      for (const [kind, a] of Object.entries(scores[set])) arm[set][kind] = { hit1: a.hit1, hit3: a.hit3, mrr: a.mrr };
    }
    fs.writeFileSync(file, `${JSON.stringify(ratchet, null, 1)}\n`);
    console.log(`ratchet updated: ${path.relative(REPO_ROOT, file)} (${aliases ? 'with-aliases' : 'no-aliases'})`);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
