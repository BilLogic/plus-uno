import { test } from 'node:test';
import assert from 'node:assert/strict';

import { FLOW_SETS, REPO_ROOT, isName, loadRatchet, loadSet, rankOf, runBench, runFlowBench } from './bench-ds-find.mjs';
import { createLookup, render, speaksTokens } from './lib/ds-lookup.mjs';

const { flows: flowRatchet, ...ratchet } = loadRatchet();

test('the worked example: a brief that wants no Flow gets none, and no count falls below the ratchet while the Flows are the ones it was measured on', () => {
  const { scores, rows, on } = runFlowBench();
  // A wrong example costs more than a missing one, whatever Flows exist.
  for (const r of rows.filter((x) => x.want === null)) assert.equal(r.got, null, `"${r.q}" should get no Flow`);
  // A new Flow moves picks for briefs near it, so the counts hold only for the list they were measured on;
  // `--update` after labeling rows for the new Flow measures them again.
  const { on: measuredOn, ...floors } = flowRatchet ?? {};
  if (JSON.stringify(measuredOn) !== JSON.stringify(on)) {
    console.log(`worked-example counts not gated: measured on ${(measuredOn ?? []).length} Flows, ${on.length} live. Label rows for the new Flow and run --update.`);
    return;
  }
  for (const set of Object.keys(FLOW_SETS)) {
    const floor = floors[set];
    const got = scores[set];
    assert.ok(floor, `${set} has no ratchet entry: run --update`);
    assert.ok(got.right >= floor.right, `${set} right ${got.right} fell below the ratchet ${floor.right}`);
    assert.ok(got.wrong <= floor.wrong, `${set} wrong flow ${got.wrong} rose above the ratchet ${floor.wrong}`);
  }
});

for (const arm of Object.keys(ratchet)) {
  test(`${arm}: no hit@1 or hit@3 count falls below the ratchet`, () => {
    const { scores } = runBench({ aliases: arm === 'with-aliases' });
    for (const [set, kinds] of Object.entries(ratchet[arm])) {
      for (const [kind, floor] of Object.entries(kinds)) {
        const got = scores[set]?.[kind];
        assert.ok(got, `${set}/${kind} was not scored`);
        assert.ok(got.hit1 >= floor.hit1, `${arm} ${set}/${kind} hit@1 ${got.hit1} fell below the ratchet ${floor.hit1}`);
        assert.ok(got.hit3 >= floor.hit3, `${arm} ${set}/${kind} hit@3 ${got.hit3} fell below the ratchet ${floor.hit3}`);
      }
    }
  });
}

test('every name row is found at rank 1', () => {
  const { misses } = runBench();
  const names = misses.filter((m) => isName(m.kind));
  assert.ok(names.length > 0);
  for (const m of names) assert.equal(m.rank, 1, `name query "${m.q}" ranked ${m.rank || 'nowhere'}: ${m.top.join(', ')}`);
});

test('no intent query returns a constant', () => {
  const { misses } = runBench();
  for (const m of misses.filter((x) => x.kind.endsWith('intent'))) {
    const constants = m.results.filter((r) => /^[A-Z0-9_]+$/.test(r.name)).map((r) => r.name);
    assert.deepEqual(constants, [], `intent query "${m.q}" returned constants`);
  }
});

test('no query without token vocabulary returns a token', () => {
  const { misses } = runBench();
  const plain = misses.filter((m) => !speaksTokens(m.q));
  assert.ok(plain.length > 0);
  for (const m of plain) {
    const tokens = m.results.filter((r) => r.kind === 'token' || r.name.startsWith('--')).map((r) => r.name);
    assert.deepEqual(tokens, [], `"${m.q}" has no token vocabulary but returned tokens`);
  }
  assert.ok(speaksTokens('purple color token') && speaksTokens('--ds-text') && !speaksTokens('confirm before deleting'));
});

test('the everyday-word guard queries get neither a token row nor a guide row', () => {
  const guards = ['fill out a form', 'brand logo', 'copy to clipboard', 'grid of cards', 'an icon for calendar'];
  const labeled = new Set(loadSet('authored').map((r) => r.q));
  const { misses } = runBench();
  for (const q of guards) {
    assert.ok(labeled.has(q), `"${q}" is not a row of the authored set`);
    for (const m of misses.filter((x) => x.q === q)) {
      const stray = m.results.filter((r) => r.kind === 'token' || r.kind === 'guide').map((r) => `${r.kind}:${r.name}`);
      assert.deepEqual(stray, [], `"${q}" returned ${stray.join(', ')}`);
    }
  }
});

test('rankOf counts a not-here row whose redirect names a wanted component', () => {
  const results = [{ name: 'Switch', use: [{ name: 'Toggle' }] }, { name: 'Other' }];
  assert.equal(rankOf(results, ['Toggle']), 1);
  assert.equal(rankOf(results, ['Other']), 2);
  assert.equal(rankOf(results, ['Missing']), 0);
});

test('the sets are well formed', () => {
  for (const set of ['authored', 'heldout']) {
    for (const row of loadSet(set)) {
      assert.ok(row.q && row.kind && Array.isArray(row.want) && row.want.length, `${set}: malformed row ${JSON.stringify(row)}`);
    }
  }
});

test('every text line of ds_find stays within 160 characters for every bench query', () => {
  const lookup = createLookup(REPO_ROOT);
  for (const set of ['authored', 'heldout']) {
    for (const row of loadSet(set)) {
      for (const line of render('find', lookup.find(row.q)).split('\n')) {
        assert.ok(line.length <= 160, `"${row.q}" printed a ${line.length}-character line: ${line}`);
      }
    }
  }
});

test('a row summary is cut at a word boundary within 90 characters', () => {
  const lookup = createLookup(REPO_ROOT);
  let seen = 0;
  for (const row of [...loadSet('authored'), ...loadSet('heldout')]) {
    for (const r of lookup.find(row.q).results.filter((x) => x.summary)) {
      seen++;
      assert.ok(r.summary.length <= 90, `${r.name} summary is ${r.summary.length} characters`);
      assert.doesNotMatch(r.summary, /\s…$/);
    }
  }
  assert.ok(seen > 0);
});

test('a miss names the guideline topics the query carried', () => {
  const lookup = createLookup(REPO_ROOT);
  assert.match(lookup.find('zzzqq typography').next, /ds_guide\("typography"\)/);
  assert.doesNotMatch(lookup.find('zzzqq').next, /ds_guide\("/);
});

test('the hosted lookup (readPaths off) ranks the same names as the local one for every bench query', () => {
  const local = createLookup(REPO_ROOT);
  const hosted = createLookup(REPO_ROOT, { readPaths: false });
  const names = (lookup, q) => lookup.find(q).results.map((r) => `${r.kind}:${r.name}`);
  const queries = ['authored', 'heldout'].flatMap((set) => loadSet(set).map((row) => row.q));
  assert.ok(queries.length > 70);
  for (const q of queries) assert.deepEqual(names(hosted, q), names(local, q), `"${q}" ranks differently when hosted`);
});

// The best of five cold starts, each on a fresh lookup that builds its own
// index. The work takes about 200 ms alone; inside `test:scripts`, whose files
// run in parallel processes beside the rest of `check:harness`, the fastest of
// five still measured 320 ms, the scheduler and not the lookup. A wall-clock
// budget is only honest on a quiet machine, so this test runs only with
// DS_BENCH_TIMING=1: `npm run bench:ds-find:timing` runs it alone and serially,
// and CI runs that as its own step after the harness. A regression slows every
// sample, the fastest included, so the 300 ms budget still goes red on one.
test('the first find on a fresh lookup, index build included, takes under 300 ms', { skip: process.env.DS_BENCH_TIMING !== '1' && 'timing runs alone: npm run bench:ds-find:timing' }, (t) => {
  const samples = [];
  for (let i = 0; i < 5; i++) {
    const lookup = createLookup(REPO_ROOT, { readPaths: false });
    const start = performance.now();
    const { results } = lookup.find('confirm before deleting');
    samples.push(performance.now() - start);
    // The governing pattern ranks first (spec #2550); the component it names follows.
    assert.equal(results[0].name, 'Common actions');
    assert.ok(results.some((r) => r.name === 'Modal'), 'Modal still in the answer');
  }
  const ms = Math.min(...samples);
  t.diagnostic(`fastest of five first finds: ${ms.toFixed(1)} ms (${samples.map((s) => s.toFixed(1)).join(', ')})`);
  assert.ok(ms < 300, `the fastest of five first finds took ${ms.toFixed(0)} ms (${samples.map((t) => t.toFixed(0)).join(', ')})`);
});

// Kit cases: a brief-shaped query returns a kit whose Token roles line names each
// role and the call that lists its steps, never steps picked by name order.
const KIT_ROLES = ['stack', 'inline', 'pad', 'ds-text', 'ds-background', 'radius'];
const KIT_BRIEFS = [
  'queue page with a detail panel and a confirm modal',
  'Build a student list screen with search and filters',
  'Frame Sidebar Page PageHeader Section Table Panel',
];

test('the kit Token roles line names each role and its ds_tokens call, with no arbitrary steps', () => {
  const lookup = createLookup(REPO_ROOT);
  for (const q of KIT_BRIEFS) {
    const lines = render('find', lookup.find(q)).split('\n');
    const start = lines.findIndex((l) => l.startsWith('Token roles:'));
    assert.ok(start >= 0, `"${q}" printed no Token roles line`);
    // The kit line wraps at 160 characters; its continuation lines run to the first result row.
    const end = lines.findIndex((l, i) => i > start && /^(pattern|container|component|reference|token|icon|guide|not-here|Add to|These fill|Next)/.test(l));
    const line = lines.slice(start, end < 0 ? undefined : end).join(' ');
    for (const role of KIT_ROLES) assert.ok(line.includes(`ds_tokens("${role}")`), `"${q}" does not name ds_tokens("${role}")`);
    assert.doesNotMatch(line, /--[a-z]/, `"${q}" lists token steps in the kit`);
  }
});

// A form has no container of its own: its host is the container, and the Forms page picks the host by the task.
const FORM_HOST_BRIEFS = [
  ['form with select, time fields, radio, textarea with character count, save button, success message', 'Frame', true],
  ['form with day select, start and end time, save button', 'Frame', true],
  ['create student form in a modal with name and grade', 'Modal', false],
  ['quick edit form in a panel for a session row with notes and status', 'Panel', false],
  ['build a form in a dialog with name and email', 'Modal', false],
  ['detail page with a modal form for editing a student', 'Modal', false],
  ['detail page with a form to close an escalation', 'Frame', false],
  ['add availability form', 'Frame', true],
];

test('a form brief gets the host it names as its container, and the page with the Forms host choice when it names none', () => {
  const lookup = createLookup(REPO_ROOT);
  for (const [q, host, pointsAtForms] of FORM_HOST_BRIEFS) {
    const res = lookup.find(q);
    assert.ok(res.kit, `"${q}" returned no kit`);
    assert.equal(res.kit.container.name, host, `"${q}" got ${res.kit.container.name} as its container`);
    const next = render('find', res).split('\n').find((l) => l.startsWith('These fill'));
    assert.ok(next, `"${q}" printed no closing kit line`);
    assert.equal(next.includes('ds_guide("forms")'), pointsAtForms, `"${q}" closing line: ${next}`);
  }
});

const KIT_SITUATION_BRIEFS = [
  'build a queue page with search and filters',
  'create a form page with validation and errors',
];

// Room for the 13 rules of Common actions, the longest pattern a kit prints in full.
const KIT_SIZE_BUDGET = 3300;

test('the kit carries the container slots and the first three patterns Best practices headings inline', () => {
  const lookup = createLookup(REPO_ROOT);
  for (const q of KIT_SITUATION_BRIEFS) {
    const res = lookup.find(q);
    assert.ok(res.kit, `"${q}" returned no kit`);
    assert.ok(res.kit.container.slots?.length, `"${q}" kit container carries no slots`);
    const rendered = render('find', res);
    assert.match(rendered, /Slots:\s+\w+/, `"${q}" does not print container slots`);

    const topPatterns = res.kit.patterns.slice(0, 3);
    assert.ok(topPatterns.length > 0, `"${q}" kit has no patterns`);
    for (const p of topPatterns) {
      assert.ok(rendered.includes(`${p.name} → ds_guide("${p.name.toLowerCase().replace(/,/g, '').replace(/ /g, '-')}")`), `"${q}" does not keep ds_guide pointer for ${p.name}`);
      if (p.rules?.length) {
        for (const rule of p.rules) {
          assert.ok(rendered.includes(rule), `"${q}" does not print rule "${rule}" for ${p.name}`);
        }
      }
    }
  }
});

test('a pattern the brief names in another word form gets its rules in the kit', () => {
  const lookup = createLookup(REPO_ROOT);
  const top = (q) => lookup.find(q).kit.patterns.slice(0, 3).map((p) => p.name);
  assert.ok(top('build a queue page with search and filters').includes('Filtering'), 'the queue brief names filters, yet Filtering is not in the first three patterns');
  assert.ok(top('build a queue page with search and filters').includes('Search'));
  assert.ok(top('create a form page with validation and errors').includes('Errors'));
});

test('every form of a word has one root', async () => {
  const { rootOf } = await import('./lib/ds-rank.mjs');
  for (const forms of [['filter', 'filters', 'filtering', 'filtered'], ['load', 'loads', 'loading', 'loader', 'loaders'], ['error', 'errors'], ['pick', 'picker', 'pickers']]) {
    assert.equal(new Set(forms.map(rootOf)).size, 1, `${forms.join(', ')} root to ${forms.map(rootOf).join(', ')}`);
  }
});

test('the rendered kit stays inside the stated size budget', () => {
  const lookup = createLookup(REPO_ROOT);
  for (const q of [...KIT_BRIEFS, ...KIT_SITUATION_BRIEFS]) {
    const res = lookup.find(q);
    assert.ok(res.kit, `"${q}" returned no kit`);
    const lines = render('find', res).split('\n');
    const start = lines.findIndex((l) => l.startsWith('Container:'));
    assert.ok(start >= 0, `"${q}" printed no Container line`);
    const end = lines.findIndex((l, i) => i > start && /^(pattern\s|container\s|component\s|reference\s|token\s|icon\s|guide\s|not-here\s|Add to|These fill|Next)/.test(l));
    const kitText = lines.slice(start, end < 0 ? undefined : end).join('\n');
    assert.ok(kitText.length <= KIT_SIZE_BUDGET, `"${q}" kit exceeded size budget: ${kitText.length} > ${KIT_SIZE_BUDGET} characters`);
  }
});

test('a pattern page with no Best practices section degrades to the pointer alone', () => {
  const lookup = createLookup(REPO_ROOT);
  const res = lookup.find('build a queue page with search and filters');
  assert.ok(res.kit);
  // Simulate a pattern in top 3 with no Best practices rules
  const degradedRes = {
    ...res,
    kit: {
      ...res.kit,
      patterns: [
        { name: 'Overview', next: 'ds_guide("overview")', rules: [] },
        ...res.kit.patterns.slice(1),
      ],
    },
  };
  const rendered = render('find', degradedRes);
  const lines = rendered.split('\n');
  const overviewIdx = lines.findIndex((l) => l.includes('Overview → ds_guide("overview")'));
  assert.ok(overviewIdx >= 0, 'Overview pattern pointer is present');
  const nextLine = lines[overviewIdx + 1];
  // Next line should not be an indented rule for Overview; it should be another pattern or component line
  assert.ok(!nextLine || !nextLine.startsWith('    '), `Overview with no rules did not degrade to pointer alone; followed by: ${nextLine}`);
});

test("a container's slot names are its content slots: settings and Planned rows are left out", async () => {
  const { extractContainerSlots } = await import('./lib/component-context.mjs');
  const table = [
    '| Slot or prop | Holds |',
    '| --- | --- |',
    '| `trigger` | The control it hangs off. |',
    '| `width` | `auto` (default) or `3-col`. |',
    '| `panel` · `panelKind` | The Panel area. |',
    '| `rows` | The list. |',
    '| `docsOnly` | A slot the record does not list. |',
    '| `status` | Planned. Not built yet. |',
  ].join('\n');
  const record = { props: [{ name: 'trigger', type: 'node' }, { name: 'width', type: 'enum' }, { name: 'panel', type: 'node' }, { name: 'panelKind', type: 'enum' }, { name: 'rows', type: 'arrayOf' }] };
  assert.deepEqual(extractContainerSlots(table, record), ['trigger', 'panel', 'rows', 'docsOnly']);
  assert.deepEqual(extractContainerSlots(undefined, record), []);
});
