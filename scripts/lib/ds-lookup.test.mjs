/**
 * The design-system lookup through its interface, against the real repo:
 * what the `ds` command and the local MCP server answer.
 *
 * Run: npm run test:scripts
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { REPO_ROOT } from './corpus.mjs';
import { sectionsOf } from './component-render.mjs';
import ORIENTATION_FIXTURE from './__fixtures__/ds-orientation.mjs';
import { INSTRUCTIONS, TOOLS, instructionsFor, toolsFor } from './ds-mcp-server.mjs';
import { DS_INDEX, ORIENTATION, PATHS_REFUSAL, PathsRefused, createLookup, featuresOf, parseDsIndex, render, serializeDsIndex } from './ds-lookup.mjs';

const lookup = createLookup(REPO_ROOT);

test('brief-shaped list, queue, review and detail queries return reference stories', () => {
  for (const query of ['review queue with filters', 'a list of students', 'review sessions', 'session detail with a panel']) {
    const result = lookup.find(query);
    const reference = result.results.find((r) => r.kind === 'reference');
    assert.ok(reference, query);
    assert.equal(reference.name, query.includes('detail') ? 'Detail with panel' : 'List with filters');
    assert.match(reference.file, /ReferenceScreens\.stories\.jsx$/);
    assert.match(reference.url, /\/storybook\/\?path=\/story\/components-containers-page-reference-screens--/);
    assert.match(render('find', result), /reference.*ReferenceScreens\.stories\.jsx#/);
    assert.match(render('find', result), /https:\/\/plus-uno.netlify.app\/storybook/);
  }
  assert.equal(lookup.find('Button').results.some((r) => r.kind === 'reference'), false);
});

test('check refuses paths when built with readPaths off, and still checks code', () => {
  const closed = createLookup(REPO_ROOT, { readPaths: false });
  assert.throws(() => closed.check({ paths: ['package.json'] }), (err) => err instanceof PathsRefused && err.message === PATHS_REFUSAL);
  assert.ok(Array.isArray(closed.check({ code: '<div />', path: 'prototypes/a.jsx' }).findings));
  assert.doesNotThrow(() => createLookup(REPO_ROOT).check({ paths: ['package.json'] }));
});

test('the hosted check reads the committed Free lists, so solid and brands names are checked without Font Awesome installed', () => {
  const hosted = createLookup(REPO_ROOT, { readPaths: false });
  const rules = (cls) => hosted.check({ code: `export const X = () => <i className="${cls}" />;`, path: 'prototypes/a.jsx' }).findings.map((f) => f.rule);
  assert.deepEqual(rules('fa-solid fa-grid-2'), ['ds/fa-free-only']);
  assert.deepEqual(rules('fa-brands fa-not-a-brand'), ['ds/fa-free-only']);
  assert.deepEqual(rules('fa-solid fa-house'), []);
  assert.deepEqual(rules('fa-brands fa-figma'), []);
});

test('a JSDoc that opens "<Name>: …" or "<Name> — …" keeps that line as its summary', () => {
  const summary = (n) => lookup.get([n], 'props').records[0].summary;
  assert.match(summary('PageHeader'), /^PageHeader: a page's title row/);
  assert.match(summary('Banner'), /^Banner: a prominent message/);
  assert.match(summary('Checkbox'), /^Checkbox — single boolean control/);
});

test('find answers how to show an AI suggestion a supervisor accepts with the AI UI page AI suggests, you decide, and guide opens it', () => {
  const first = lookup.find('how do I show an AI suggestion a supervisor accepts').results[0];
  assert.deepEqual([first.kind, first.name, first.next], ['pattern', 'AI suggests, you decide', 'ds_guide("ai-suggests-you-decide")']);
  const g = lookup.guide('ai-suggests-you-decide');
  assert.equal(g.path, 'design-system/agent-views/ai/AiSuggestions.md');
  assert.match(g.text, /^# AI suggests, you decide\n/);
  assert.match(g.text, /^## Kinds of suggestion$/m);
  assert.match(lookup.guide('ai-suggestions', { full: true }).text, /Not a violation/);
});

test('a bare accept or dismiss does not route to the AI suggests, you decide page', () => {
  for (const q of ['accept terms checkbox', 'dismiss a banner']) {
    const names = lookup.find(q).results.map((r) => r.name);
    assert.ok(!names.includes('AI suggests, you decide'), `${q} -> ${names.join(', ')}`);
  }
  const hit = lookup.find('dismiss an AI suggestion').results.map((r) => r.name);
  assert.ok(hit.includes('AI suggests, you decide'));
});

test('find answers "card" with Card as a container from @/components', () => {
  const { results, next } = lookup.find('card');
  const card = results.find((r) => r.name === 'Card');
  assert.equal(card.kind, 'container');
  assert.equal(card.import, "import { Card } from '@/components';");
  assert.match(next, /ds_get/);
});

test('find ranks a task in words, resolves a Figma name, and flags a Pro icon', () => {
  assert.equal(lookup.find('a table of students').results[0].name, 'Table');
  const figma = lookup.find('Breadcrumbs').results[0];
  assert.deepEqual([figma.name, figma.figma], ['Breadcrumb', 'Breadcrumbs']);
  const pro = lookup.find('fa-light fa-house').results[0];
  assert.deepEqual([pro.kind, pro.status], ['icon', 'pro']);
  assert.ok(lookup.find('house icon').results.some((r) => r.name === 'fa-regular fa-house'));
});

test('icons answer only when the query asks for an icon', () => {
  assert.equal(lookup.find('house').results.some((r) => r.kind === 'icon'), false);
  assert.equal(lookup.find('check that it saved').results.some((r) => r.kind === 'icon'), false);
  assert.ok(lookup.find('house icon').results.some((r) => r.kind === 'icon'));
});

test('the icon lane drops stopwords before it joins the words into a name', () => {
  const names = lookup.find('an icon for calendar').results.filter((r) => r.kind === 'icon').map((r) => r.name);
  assert.ok(names.includes('fa-regular fa-calendar') && names.includes('fa-solid fa-calendar'), names.join(', '));
  assert.equal(lookup.find('an icon for calendar').results[0].name, lookup.find('calendar icon').results[0].name);
});

test('a bare Pro family word gives the Pro row first, then the Free match on the other words', () => {
  // Font Awesome metadata may not be installed; a stub set stands in for it.
  const stubbed = createLookup(REPO_ROOT, { iconMetadata: { 'graduation-cap': { free: ['solid'] }, house: { free: ['solid', 'regular'] } } });
  const { results } = stubbed.find('duotone graduation cap icon');
  assert.deepEqual([results[0].kind, results[0].status], ['icon', 'pro']);
  assert.match(results[0].why, /duotone/);
  assert.equal(results[1].name, 'fa-solid fa-graduation-cap');
  assert.equal(stubbed.find('graduation-cap').results[0].name, 'fa-solid fa-graduation-cap');
  assert.equal(stubbed.find('light background color').results.some((r) => r.status === 'pro'), false);
});

test('tokens answer only on token vocabulary, and then lead', () => {
  assert.equal(lookup.find('confirm before deleting').results.some((r) => r.kind === 'token'), false);
  assert.equal(lookup.find('selected').results.some((r) => r.kind === 'token'), false);
  assert.equal(lookup.find('purple color token').results[0].kind, 'token');
  assert.equal(lookup.find('brand text color').results[0].name, '--ds-text-brand');
  assert.equal(lookup.find('--ds-text-brand').results[0].name, '--ds-text-brand');
});

test('an everyday token word alone never opens the token lane; beside a strong one it narrows', () => {
  for (const q of ['fill out a form', 'brand logo', 'surface of the page', 'space between', 'neutral tone', 'stroke width', 'palette']) {
    assert.equal(lookup.find(q).results.some((r) => r.kind === 'token'), false, q);
  }
  assert.equal(lookup.find('brand logo').results[0].name, 'Logo');
  assert.equal(lookup.find('brand background color').results[0].kind, 'token');
  assert.match(lookup.find('brand background color').results[0].name, /brand/);
  // stopwords do not score a step through its intent
  assert.deepEqual(
    lookup.find('the color of the brand text').results.filter((r) => r.kind === 'token').map((r) => r.name),
    lookup.find('brand text color').results.filter((r) => r.kind === 'token').map((r) => r.name),
  );
});

test('constants answer only to their exact name; other exports follow the components', () => {
  assert.equal(lookup.find('BUTTON_APPEARANCES').results[0].name, 'BUTTON_APPEARANCES');
  assert.equal(lookup.find('button appearances').results.some((r) => /^[A-Z0-9_]+$/.test(r.name)), false);
  const table = lookup.find('table').results;
  const firstExport = table.findIndex((r) => r.kind === 'export');
  const lastRanked = table.findLastIndex((r) => r.kind === 'component' || r.kind === 'pattern');
  assert.ok(firstExport === -1 || firstExport > lastRanked, table.map((r) => r.name).join(', '));
});

test('a query that names a guideline topic ends with a guide row', () => {
  const { results } = lookup.find('icon');
  assert.deepEqual(results.at(-1), { kind: 'guide', name: 'iconography', next: 'ds_guide("iconography")' });
  assert.equal(lookup.find('heading text typography').results.at(-1).name, 'typography');
  assert.equal(lookup.find('confirm before deleting').results.some((r) => r.kind === 'guide'), false);
  for (const q of ['color palette', 'layout of the page', 'accessibility of a modal', 'a11y']) assert.equal(lookup.find(q).results.at(-1).kind, 'guide', q);
  assert.match(render('find', { results: [results.at(-1)], next: '' }), /^guide {5}iconography {2}→ ds_guide\("iconography"\)/);
});

test('an everyday topic word gives a guide row only beside a cue or another topic word', () => {
  const guide = (q) => lookup.find(q).results.filter((r) => r.kind === 'guide').map((r) => r.name);
  assert.deepEqual(guide('copy to clipboard'), []);
  assert.deepEqual(guide('grid of cards'), []);
  assert.deepEqual(guide('an icon for calendar'), []);
  assert.deepEqual(guide('copy guidelines'), ['content']);
  assert.deepEqual(guide('grid rules'), ['grid']);
  // another topic word seconds it: the row names the first topic the query carries
  assert.deepEqual(guide('grid layout'), ['grid']);
  assert.deepEqual(guide('grid'), ['grid']);
});

test('find names the tool to call instead on a miss', () => {
  const miss = lookup.find('xyzzy');
  assert.deepEqual(miss.results, []);
  assert.match(miss.next, /ds_tokens|ds_guide/);
});

test('get returns props, one section at a time, and the replacement for a retired name', () => {
  const [button] = lookup.get(['Button'], 'props').records;
  assert.equal(button.import, "import { Button } from '@/components';");
  assert.ok(button.props.find((p) => p.name === 'appearance').values.includes('primary'));
  assert.equal('usage' in button, false);

  const [card] = lookup.get(['Card']).records;
  assert.match(card.a11y, /^## Accessibility/);
  assert.match(card.usage, /^## Usage/);
  assert.equal(card.figma.sets[0].name, 'Container/Card');

  const [alert] = lookup.get(['Alert']).records;
  assert.equal(alert.status, 'not-here');
  assert.deepEqual(alert.use.map((u) => u.name), ['SectionMessage', 'Flag']);

  const [unknown] = lookup.get(['Nope']).records;
  assert.match(unknown.next, /ds_find/);
});

test('tokens returns steps with intent and leaves primitives out', () => {
  const { steps } = lookup.tokens('stack');
  assert.ok(steps.length > 0);
  assert.ok(steps.every((t) => t.tier !== 'primitive' && t.intent));
  const primitives = lookup.tokens('palette');
  assert.deepEqual(primitives.steps, []);
  assert.match(primitives.next, /primitives/);
});


/** A lookup over a tree whose index lacks a layer: its pages' topics, its pages, or its flows. */
function lookupWithout(tmp, { containers = false, patterns = false, flows = false } = {}) {
  const index = parseDsIndex(fs.readFileSync(path.join(REPO_ROOT, DS_INDEX), 'utf8'));
  const gone = [containers && 'design-system/agent-views/containers/', containers && 'design-system/agent-views/templates/', containers && 'design-system/src/components/containers/', patterns && 'design-system/agent-views/patterns/'].filter(Boolean);
  for (const [topic, rel] of Object.entries(index.topics)) if (gone.some((g) => rel.startsWith(g))) delete index.topics[topic];
  index.contextPages = index.contextPages.filter((p) => !(containers && p.kind === 'container') && !(patterns && p.kind === 'pattern'));
  if (patterns) for (const edge of Object.values(index.backEdges)) edge.governedBy = [];
  if (containers) for (const edge of Object.values(index.backEdges)) edge.usedIn = [];
  if (flows) index.flows = [];
  fs.mkdirSync(path.join(tmp, path.dirname(DS_INDEX)), { recursive: true });
  fs.writeFileSync(path.join(tmp, DS_INDEX), serializeDsIndex(index));
  return createLookup(tmp);
}

test('on the real index the orientation, the instructions and the tool descriptions are byte-identical to what they were', () => {
  assert.equal(lookup.guide().text, ORIENTATION_FIXTURE.orientation);
  assert.equal(ORIENTATION, ORIENTATION_FIXTURE.orientation);
  assert.equal(INSTRUCTIONS, ORIENTATION_FIXTURE.instructions);
  assert.equal(instructionsFor(lookup.features), ORIENTATION_FIXTURE.instructions);
  const tools = (list) => list.map(({ name, description, inputSchema }) => ({ name, description, inputSchema }));
  assert.deepEqual(tools(TOOLS), ORIENTATION_FIXTURE.tools);
  assert.deepEqual(tools(toolsFor(lookup.features, lookup.hasTopic)), ORIENTATION_FIXTURE.tools);
});

test('a tree without container pages, pattern pages or flows sends an orientation and tool descriptions that name none of them', () => {
  const tmp = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), 'ds-orientation-'));
  try {
    const bare = lookupWithout(tmp, { containers: true, patterns: true, flows: true });
    const text = [bare.guide().text, instructionsFor(bare.features), JSON.stringify(toolsFor(bare.features, bare.hasTopic))].join('\n');
    assert.doesNotMatch(text, /ds_guide\("(?:containers|templates|patterns|frame|flow)|<pattern>|Frame with the PLUS Sidebar|A screen starts from a container|"filter"|nearest Flow|"flow <name>"|"flows"/);
    assert.doesNotMatch(bare.guide().text, /^1\. Container|^\d\. Blocks/m);
    assert.match(bare.guide().text, /^Build in three stages:\n1\. Pieces/m, 'the stages are renumbered');
    assert.match(bare.guide().text, /^Hard rules:\n- Use the PLUS component if one exists; .* use ui-sdk directly, styled as PLUS with --ds-\* tokens/m);
    assert.match(bare.guide().text, /^1\. Pieces — .*\n2\. Polish — .*\n3\. Motion — /m);
    assert.match(bare.guide().text, /^PLUS design system: the React components and tokens every/);
    // A layer left in keeps its words: containers and Frame stay when only the patterns and flows go.
    const some = lookupWithout(tmp, { patterns: true, flows: true });
    assert.match(some.guide().text, /^1\. Container — .*\(a brief or component list returns the kit\), ds_guide\("containers"\)$/m);
    assert.doesNotMatch(some.guide().text, /Blocks|nearest Flow/);
    assert.match(some.guide().text, /^Hard rules:\n- Container, then pieces\.\n- Use the PLUS component if one exists; /m);
    const noFlows = lookupWithout(tmp, { flows: true });
    assert.doesNotMatch(noFlows.guide().text, /nearest Flow|flow <name>/);
    assert.match(noFlows.guide().text, /ds_guide\("patterns"\)/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('guide returns the orientation, a guideline and a rule section', () => {
  assert.equal(lookup.guide().text, ORIENTATION);
  assert.match(ORIENTATION, /Container, then blocks, then pieces/);
  // The barrel is named: a missing index into BARRELS renders as the word `undefined`.
  assert.doesNotMatch(ORIENTATION, /undefined/);
  assert.match(ORIENTATION, /^- @\/components: all components and containers/m);
  assert.equal(lookup.guide('layout').path, 'design-system/agent-views/containers/ContainersOverview.md');
  assert.equal(lookup.guide('layout formulas').path, 'design-system/agent-views/containers/ContainersOverview.md');
  assert.equal(lookup.guide('a11y').path, 'design-system/agent-views/foundations/Accessibility.md');
  assert.match(lookup.guide('no-raw-literal').text, /^## ds\/no-raw-literal/);
  assert.ok(lookup.guide('nope').topics.includes('layout'));
});

test('guide answers pattern, container and foundation topics and situation aliases, with brief form by default and full page on request', () => {
  for (const alias of ['filtering', 'filter', 'filters']) {
    const g = lookup.guide(alias);
    assert.equal(g.path, 'design-system/agent-views/patterns/Filtering.md', alias);
    assert.equal(g.brief, true, `${alias} is brief by default`);
    assert.match(g.text, /^# Filtering\n/, alias);
    assert.match(g.text, /^## Tiers$/m, alias);
    assert.match(g.text, /^## Usage$/m, alias);
    assert.match(g.text, /^## Sections$/m, alias);
    assert.doesNotMatch(g.text, /^## Best practices$/m, `${alias} brief omits full Best practices body`);
    assert.ok(Array.isArray(g.sections) && g.sections.includes('Best practices'), alias);
  }
  const fullFiltering = lookup.guide('filtering', { full: true });
  assert.equal(fullFiltering.brief, false);
  assert.match(fullFiltering.text, /^## Best practices$/m);
  assert.equal(lookup.guide('filtering --full').text, fullFiltering.text);

  for (const alias of ['layout', 'page', 'pages', 'containers', 'container', 'templates', 'template']) {
    const g = lookup.guide(alias);
    assert.equal(g.path, 'design-system/agent-views/containers/ContainersOverview.md', alias);
    assert.equal(g.brief, true, `${alias} is brief by default`);
    assert.match(g.text, /^## Which container for which job$/m, alias);
    assert.match(g.text, /^## Sections$/m, alias);
  }

  for (const alias of ['toolbar', 'view bar', 'view-bar', 'section']) {
    const g = lookup.guide(alias);
    assert.equal(g.path, 'design-system/src/components/containers/Section/index.md', alias);
    assert.equal(g.brief, true, `${alias} is brief by default`);
    assert.match(g.text, /^# Section\n/, alias);
    assert.match(g.text, /^## Sections$/m, alias);
  }

  const cases = [
    ['search', 'design-system/agent-views/patterns/Search.md'],
    ['empty', 'design-system/agent-views/patterns/Empty.md'],
    ['empty state', 'design-system/agent-views/patterns/Empty.md'],
    ['error', 'design-system/agent-views/patterns/Errors.md'],
    ['errors', 'design-system/agent-views/patterns/Errors.md'],
    ['error state', 'design-system/agent-views/patterns/Errors.md'],
    ['loading', 'design-system/agent-views/patterns/Loading.md'],
    ['notification', 'design-system/agent-views/patterns/Notifications.md'],
    ['notifications', 'design-system/agent-views/patterns/Notifications.md'],
    ['toast', 'design-system/agent-views/patterns/Notifications.md'],
    ['banner', 'design-system/agent-views/patterns/Notifications.md'],
    ['action', 'design-system/agent-views/patterns/CommonActions.md'],
    ['actions', 'design-system/agent-views/patterns/CommonActions.md'],
    ['bulk', 'design-system/agent-views/patterns/CommonActions.md'],
    ['row actions', 'design-system/agent-views/patterns/CommonActions.md'],
    ['common-actions', 'design-system/agent-views/patterns/CommonActions.md'],
    ['commonactions', 'design-system/agent-views/patterns/CommonActions.md'],
    ['nav', 'design-system/agent-views/patterns/Navigation.md'],
    ['sidebar', 'design-system/agent-views/patterns/Navigation.md'],
    ['navigation', 'design-system/agent-views/patterns/Navigation.md'],
    ['validation', 'design-system/agent-views/patterns/Forms.md'],
    ['forms', 'design-system/agent-views/patterns/Forms.md'],
    ['form', 'design-system/agent-views/patterns/Forms.md'],
    ['form-behavior', 'design-system/agent-views/patterns/Forms.md'],
    ['disabled', 'design-system/agent-views/patterns/Disabled.md'],
    ['unavailable', 'design-system/agent-views/patterns/Disabled.md'],
    ['readonly', 'design-system/agent-views/patterns/ReadOnly.md'],
    ['read-only', 'design-system/agent-views/patterns/ReadOnly.md'],
    ['read only', 'design-system/agent-views/patterns/ReadOnly.md'],
    ['overflow', 'design-system/agent-views/patterns/Overflow.md'],
    ['truncation', 'design-system/agent-views/patterns/Overflow.md'],
    ['indicator', 'design-system/agent-views/patterns/Indicators.md'],
    ['indicators', 'design-system/agent-views/patterns/Indicators.md'],
    ['badge', 'design-system/agent-views/patterns/Indicators.md'],
    ['tag', 'design-system/agent-views/patterns/Indicators.md'],
    ['status', 'design-system/agent-views/patterns/Indicators.md'],
    ['ai-suggestions', 'design-system/agent-views/ai/AiSuggestions.md'],
    ['ai-suggests-you-decide', 'design-system/agent-views/ai/AiSuggestions.md'],
    ['patterns', 'design-system/agent-views/patterns/PatternsOverview.md'],
    ['pattern', 'design-system/agent-views/patterns/PatternsOverview.md'],
    ['frame', 'design-system/src/components/containers/Frame/index.md'],
    ['card', 'design-system/src/components/containers/Card/index.md'],
    ['table', 'design-system/src/components/text-and-data-display/Table/index.md'],
    ['modal', 'design-system/src/components/containers/Modal/index.md'],
    ['panel', 'design-system/src/components/containers/Panel/index.md'],
    ['popup', 'design-system/src/components/containers/Popup/index.md'],
    ['foundations', 'design-system/agent-views/foundations/FoundationsOverview.md'],
    ['motion', 'design-system/agent-views/foundations/MotionPhysics.md'],
    ['transitions', 'design-system/agent-views/foundations/MotionTransitions.md'],
    ['choreography', 'design-system/agent-views/foundations/MotionChoreography.md'],
    ['sound', 'design-system/agent-views/foundations/SoundWhenToPlay.md'],
    ['elevation', 'design-system/agent-views/foundations/ElevationUsage.md'],
  ];
  for (const [topic, expectedPath] of cases) {
    assert.equal(lookup.guide(topic).path, expectedPath, topic);
  }
});

test('get includes Governed by: Filtering on SearchField, FilterButton, FilterMenu, PopupSelect, Select and Section', () => {
  const names = ['SearchField', 'FilterButton', 'FilterMenu', 'PopupSelect', 'Select', 'Section', 'Section'];
  const full = lookup.get(names);
  for (const r of full.records) {
    assert.match(r.text, /\*\*Governed by:\*\* Filtering \(`design-system\/agent-views\/patterns\/Filtering\.md`/, r.name);
    assert.match(r.text, /Quick filters \(1–3 categories, short lists\) use `FilterButton`, not `Select`\./, r.name);
  }
  const propsOnly = render('get', lookup.get(['SearchField'], 'props'));
  assert.match(propsOnly, /\*\*Governed by:\*\* Filtering/);
});

test('guide answers a foundation topic with no guideline file from its Storybook foundation page, as text', () => {
  const color = lookup.guide('color');
  assert.equal(color.path, 'design-system/agent-views/foundations/Colors.md');
  assert.match(color.text, /^# Color\n/);
  assert.match(color.text, /^## Data-viz color$/m);
  assert.match(color.text, /--chart-categorical-1/);
  assert.doesNotMatch(color.text, /<[A-Z][A-Za-z]*[\s/>]|import \{/);
  assert.equal(lookup.guide('colour').path, color.path);
  assert.equal(lookup.guide('colors').path, color.path);
  assert.ok(lookup.guide('nope').topics.includes('color'));
});

test('guide survives a guideline folder that is empty or missing', () => {
  const tmp = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), 'ds-guide-'));
  try {
    // The repo, linked entry by entry, with design-system/guidelines holding one empty folder.
    for (const e of fs.readdirSync(REPO_ROOT)) if (e !== 'design-system') fs.symlinkSync(path.join(REPO_ROOT, e), path.join(tmp, e));
    fs.mkdirSync(path.join(tmp, 'design-system/guidelines/foundations'), { recursive: true });
    for (const e of fs.readdirSync(path.join(REPO_ROOT, 'design-system'))) {
      if (e !== 'guidelines') fs.symlinkSync(path.join(REPO_ROOT, 'design-system', e), path.join(tmp, 'design-system', e));
    }
    const bare = createLookup(tmp, { buildIndex: true });
    assert.equal(bare.guide('color').path, 'design-system/agent-views/foundations/Colors.md');
    assert.ok(bare.guide('nope').topics.includes('typography'));
    assert.equal(bare.guide('data-visualization').text, null);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('a missing ds-index.json throws and names the generate command instead of rescanning', () => {
  const tmp = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), 'ds-no-index-'));
  try {
    assert.throws(
      () => createLookup(tmp),
      { message: 'design-system/agent-views/ds-index.json is missing. Run `node scripts/generate-ds-index.mjs`.' },
    );
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('check runs check:ds-usage in-process on code, with rule ids and fixes', () => {
  const r = lookup.check({ code: "import { Alert } from '@/components';\nexport const X = () => <div style={{ color: '#fff' }}><Alert /></div>;" });
  assert.deepEqual(
    r.findings.map((f) => f.rule),
    ['ds/no-unknown-component', 'ds/no-raw-literal'],
  );
  assert.ok(r.findings.every((f) => f.fix && f.see));
  assert.equal(lookup.check({ code: "import { Button } from '@/components';\nexport const X = () => <Button text=\"Save\" />;" }).failing, 0);
  assert.match(render('check', r), /ds\/no-raw-literal/);
});

test('get returns the generated doc byte for byte, for a component, a flat component and a pattern', () => {
  for (const [name, file] of [
    ['Dialog', 'design-system/src/components/messaging/Dialog/index.md'],
    ['Fieldset', 'design-system/src/components/forms-and-inputs/Fieldset.md'],
    ['Card', 'design-system/src/components/containers/Card/index.md'],
  ]) {
    const result = lookup.get([name]);
    assert.equal(render('get', result), fs.readFileSync(path.join(REPO_ROOT, file), 'utf8'), name);
    assert.equal(result.records[0].doc, file, name);
  }
});

test('a get section is that part of the same text', () => {
  const full = render('get', lookup.get(['Modal']));
  const a11y = render('get', lookup.get(['Modal'], 'a11y'));
  assert.match(a11y, /^# Modal\n\nimport \{ Modal \} from '@\/components';\n\n## Accessibility\n/);
  assert.ok(full.includes(a11y.slice(a11y.indexOf('## Accessibility'))));
  assert.doesNotMatch(full, /figma\.com|Next:/);
});

test('get --section behavior returns the ui-sdk components, states and events, and a component with nothing to say has no block', () => {
  const modal = render('get', lookup.get(['Modal'], 'behavior'));
  assert.match(modal, /^# Modal\n\nimport \{ Modal \} from '@\/components';\n\n[\s\S]*## Behavior\n\nui-sdk: `core`, `react\/dialog`\. Composes: `Dialog`\./);
  assert.match(modal, /\nStates: .*`open`/);
  assert.match(modal, /\nEvents: .*`onOpenChange`/);
  assert.match(modal, /node_modules\/@ui-sdk\/react\/docs\/components\/dialog\.md`\. Building on it: `docs\/engineering\/ui-sdk\.md`/);
  assert.doesNotMatch(modal, /## (Props|Usage)/);
  assert.match(render('get', lookup.get(['Heading'], 'behavior')), /## behavior\n\nNo ui-sdk component and nothing interactive of its own\./);
  assert.match(render('get', lookup.get(['StaticTable'], 'behavior')), /## Behavior\n\nui-sdk: `core`, `react\/scroll-area`\./);
  assert.match(render('get', lookup.get(['Skeleton'], 'behavior')), /## behavior\n\nNo ui-sdk component and nothing interactive of its own\./);
  assert.equal(lookup.get(['Modal'], 'behavior').records[0].behavior, sectionsOf(lookup.get(['Modal']).records[0].text, ['Behavior']));
});

test('component lookups expose capped container and pattern back-edges in every answer', () => {
  const full = lookup.get('SearchField').records[0];
  assert.match(full.text, /\*\*Used in:\*\*.*Section/);
  assert.match(full.text, /\*\*Governed by:\*\*.*Search/);
  assert.match(lookup.get('SearchField', 'props').records[0].text, /\*\*Used in:\*\*.*Section/);
  const line = render('find', lookup.find('SearchField')).split('\n')[0];
  assert.match(line, /Used in:.*Section/);
  assert.match(line, /Governed by:.*Search/);
  assert.match(line, /Governed by:.*Filtering/);
  assert.ok(line.length <= 160);
  for (const line of full.text.split('\n').filter((l) => /^\*\*(Used in|Governed by):/.test(l))) assert.ok(line.length <= 400);
});

test('a brief or three component names returns a screen kit in one answer', () => {
  for (const query of ['Build a student list screen with search and filters', 'Frame Sidebar Page PageHeader Section Table Panel']) {
    const result = lookup.find(query);
    assert.equal(result.kit.container.kind, 'container');
    assert.ok(result.kit.patterns.length);
    if (query.startsWith('Build')) assert.ok(result.kit.patterns.some((p) => p.name === 'Filtering'));
    assert.ok(result.kit.components.length >= 3);
    assert.ok(result.kit.tokenRoles.some((r) => r.role === 'stack' && r.steps.length));
    const text = render('find', result);
    for (const label of ['Container:', 'Patterns:', 'Components:', 'Token roles:']) assert.ok(text.includes(label), query);
    assert.match(result.next, /container/i);
  }
  assert.equal(lookup.find('SearchField FilterButton').kit, undefined);
});

test('a tree whose index has no container pages answers a brief with a kit that names no container', () => {
  const tmp = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), 'ds-no-containers-'));
  try {
    const index = parseDsIndex(fs.readFileSync(path.join(REPO_ROOT, DS_INDEX), 'utf8'));
    index.contextPages = index.contextPages.filter((p) => p.kind !== 'container');
    fs.mkdirSync(path.join(tmp, path.dirname(DS_INDEX)), { recursive: true });
    fs.writeFileSync(path.join(tmp, DS_INDEX), serializeDsIndex(index));
    const bare = createLookup(tmp);
    for (const query of ['Build a student list screen with search and filters', 'Frame Sidebar Page PageHeader Section Table Panel', 'a form in a modal']) {
      const result = bare.find(query);
      assert.ok(result.kit, query);
      assert.equal(result.kit.container, undefined, query);
      assert.ok(result.kit.components.length, query);
      assert.doesNotMatch(render('find', result), /^Container:/m, query);
      assert.doesNotMatch(result.next, /Start from that container/, query);
    }
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('a tree whose index has no pattern pages names no pattern a component is governed by', () => {
  const tmp = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), 'ds-no-patterns-'));
  try {
    assert.match(render('find', lookup.find('SearchField')), /Governed by: .*Filtering/, 'the real index names the Filtering pattern');
    const index = parseDsIndex(fs.readFileSync(path.join(REPO_ROOT, DS_INDEX), 'utf8'));
    index.contextPages = index.contextPages.filter((p) => p.kind !== 'pattern');
    for (const edge of Object.values(index.backEdges)) edge.governedBy = [];
    delete index.topics.forms;
    fs.mkdirSync(path.join(tmp, path.dirname(DS_INDEX)), { recursive: true });
    fs.writeFileSync(path.join(tmp, DS_INDEX), serializeDsIndex(index));
    const bare = createLookup(tmp);
    assert.doesNotMatch(render('find', bare.find('SearchField')), /Governed by/);
    assert.equal(bare.get('SearchField').records[0].governedBy, undefined);
    assert.ok(lookup.find('forms').results.some((r) => r.kind === 'guide' && r.name === 'forms'), 'the real index points a topic word at its guide');
    assert.ok(!bare.find('forms').results.some((r) => r.kind === 'guide'), 'a topic the index has no page for is not offered');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('a form brief on a tree with no pattern pages gets no ds_guide("forms") next step, and on the real index it does', () => {
  const tmp = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), 'ds-no-forms-'));
  try {
    for (const query of ['add availability form', 'a form to collect a reason']) {
      assert.match(lookup.find(query).next, /ds_guide\("forms"\) picks the form's host/, query);
      const bare = lookupWithout(tmp, { patterns: true });
      const result = bare.find(query);
      assert.ok(result.kit?.container, `${query}: still a kit with a container`);
      assert.doesNotMatch(result.next, /ds_guide\("forms"\)/, query);
      assert.match(result.next, /Start from that container/, query);
    }
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('a kit whose container is Frame names the Sidebar line it passes; a kit in another container does not', () => {
  for (const query of ['Build a student list screen with search and filters', 'add availability form']) {
    const result = lookup.find(query);
    assert.equal(result.kit.container.name, 'Frame', query);
    assert.match(result.kit.container.sidebar, /sidebar=\{<Sidebar user="tutor" activeId="home" \/>\}/, query);
    const text = render('find', result);
    const at = text.split('\n').findIndex((l) => l.startsWith('Container: Frame'));
    const sidebar = text.split('\n').slice(at).find((l) => l.trim().startsWith('Sidebar:'));
    assert.ok(sidebar, `${query}: no Sidebar line under the Container line`);
    assert.match(sidebar, /sidebar=\{<Sidebar user="tutor" activeId="home" \/>\}/);
  }
  const modal = lookup.find('create student form in a modal with name and grade');
  assert.equal(modal.kit.container.name, 'Modal');
  assert.equal(modal.kit.container.sidebar, undefined);
  assert.doesNotMatch(render('find', modal), /^\s*Sidebar: /m);
  assert.match(ORIENTATION, /sidebar=\{<Sidebar user activeId \/>\}/);
});

test('situation patterns lead their components and containers have their own result kind', () => {
  for (const [query, name] of [['narrow a list', 'Filtering'], ['nothing to show', 'Empty'], ['confirm before deleting', 'Common actions']]) {
    const first = lookup.find(query).results[0];
    assert.equal(first.kind, 'pattern', query);
    assert.equal(first.name, name, query);
  }
  assert.equal(lookup.find('Frame').results[0].kind, 'container');
});

test('a clean check names the container and pattern fit limit', () => {
  assert.match(lookup.check({ code: 'export const value = 1;', path: 'prototypes/a.js' }).next, /[Cc]ontainer.*pattern fit is not checked/);
});

test('a cold lookup reads only ds-index.json for find, get, tokens and guide, even when no source or guide files exist on disk', () => {
  const tmp = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), 'ds-only-index-'));
  try {
    fs.mkdirSync(path.join(tmp, 'design-system/agent-views'), { recursive: true });
    fs.copyFileSync(
      path.join(REPO_ROOT, 'design-system/agent-views/ds-index.json'),
      path.join(tmp, 'design-system/agent-views/ds-index.json'),
    );
    const read = new Set();
    const realRead = fs.readFileSync;
    fs.readFileSync = (file, ...rest) => {
      if (typeof file === 'string' && path.isAbsolute(file) && file.startsWith(tmp)) {
        read.add(path.relative(tmp, file).split(path.sep).join('/'));
      }
      return realRead(file, ...rest);
    };
    try {
      const cold = createLookup(tmp, { readPaths: false });
      assert.equal(cold.find('confirm before deleting').results[0].name, 'Common actions');
      assert.equal(cold.get(['Button', 'Card', 'Button.appearance', '--ds-text']).records[0].name, 'Button');
      assert.ok(cold.tokens('stack').steps.length > 0);
      assert.match(cold.guide('filtering').text, /^# Filtering\n/);
      assert.match(cold.guide('ds/no-raw-literal').text, /^## ds\/no-raw-literal/);
      assert.ok(cold.guide('nope').topics.includes('filtering'));
    } finally {
      fs.readFileSync = realRead;
    }
    assert.deepEqual([...read], ['design-system/agent-views/ds-index.json']);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('editing a docs page, component, guideline or rule doc without regenerating makes check:ds-index fail and name the regenerate command', async () => {
  const { run: checkDsIndex } = await import('../generate-ds-index.mjs');
  const linkTreeWithEdit = (srcDir, dstDir, parts, edit) => {
    const [head, ...tail] = parts;
    fs.mkdirSync(dstDir, { recursive: true });
    for (const e of fs.readdirSync(srcDir)) {
      const src = path.join(srcDir, e);
      const dst = path.join(dstDir, e);
      if (e !== head) fs.symlinkSync(src, dst);
      else if (tail.length) linkTreeWithEdit(src, dst, tail, edit);
      else fs.writeFileSync(dst, edit(fs.readFileSync(src, 'utf8')), 'utf8');
    }
  };
  for (const [rel, edit] of [
    ['design-system/src/components/buttons/Button/Button.mdx', (t) => `${t}\n\nUnregenerated docs edit for drift test.\n`],
    ['design-system/src/components/buttons/Button/Button.jsx', (t) => t.replace('Button: triggers an action.', 'Button: triggers an unregenerated action.')],
    ['design-system/guidelines/foundations/data-visualization.md', (t) => `${t}\n\nUnregenerated guideline edit for drift test.\n`],
    ['docs/engineering/ds-usage-rules.md', (t) => `${t}\n\nUnregenerated rule edit for drift test.\n`],
  ]) {
    const tmp = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), 'ds-index-drift-'));
    try {
      linkTreeWithEdit(REPO_ROOT, tmp, rel.split('/'), edit);
      const findings = checkDsIndex({ repoRoot: tmp });
      assert.equal(findings.length, 1, `expected drift finding for ${rel}`);
      assert.equal(findings[0].file, 'design-system/agent-views/ds-index.json');
      assert.match(findings[0].message, /generate-ds-index\.mjs|npm run regenerate/);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  }
});

test('a container answers under its name from @/components, as a container', () => {
  const answer = (n) => lookup.get([n]).records[0];
  for (const name of ['Frame', 'Page', 'Section', 'Card', 'Modal', 'Panel']) {
    const a = answer(name);
    assert.equal(a.status, 'exists', name);
    assert.equal(a.kind, 'container', name);
    assert.equal(a.import, `import { ${name} } from '@/components';`);
  }
  const table = answer('Table');
  assert.equal(table.status, 'exists');
  assert.equal(table.kind, 'component');
  assert.equal(table.import, "import { Table } from '@/components';");
  assert.equal(answer('Section').status, 'exists');
  assert.equal(answer('Card').status, 'exists');
  assert.equal(answer('Popup').status, 'exists');
  assert.ok(lookup.find('Section').results.some((r) => r.name === 'Section' && r.kind === 'container'));
});

test('the check accepts container imports from @/components', () => {
  const rules = (code) => lookup.check({ code, path: 'prototypes/a.jsx' }).findings.map((f) => f.rule);
  assert.ok(!rules("import { Section } from '@/components';\nexport const X = () => <Section title=\"a\" />;").includes('ds/unknown-component'));
});

test('the orientation names component tokens, never pattern tokens', () => {
  assert.match(ORIENTATION, /semantic or component tokens/);
  assert.doesNotMatch(ORIENTATION, /pattern (or|and) component tokens|pattern tokens/);
});

test('"form" is a weak guide word: a bare "form" guide resolves to Forms, but "fill out a form" gets no guide row until a cue joins it', () => {
  assert.equal(lookup.guide('form').path, 'design-system/agent-views/patterns/Forms.md');
  assert.equal(lookup.find('fill out a form').results.some((r) => r.kind === 'guide'), false);
  assert.equal(lookup.find('form guidelines').results.some((r) => r.kind === 'guide' && /forms/.test(r.name)), true);
});

test('a goal brief returns a phase Flow as the worked example, pointing at its agent view', () => {
  const result = lookup.find('build a pre-session call off flow');
  assert.equal(result.kit.flow.name, 'Call off a session');
  assert.equal(result.kit.flow.phase, 'Pre-session');
  assert.equal(result.kit.flow.view, 'design-system/agent-views/flows/Pre-session/Call off a session.md');
  assert.equal(result.kit.flow.next, 'ds_guide("flow call-off-a-session")');
  assert.match(render('find', result), /^Worked example: the Call off a session flow \(Pre-session\) is built from /m);
});

test('a brief no flow is built like returns the kit as before and names no flow', () => {
  for (const query of ['build a settings page with toggles for notifications', 'build a dashboard with charts of weekly attendance']) {
    const result = lookup.find(query);
    assert.ok(result.kit, query);
    assert.equal(result.kit.flow, undefined, query);
    assert.doesNotMatch(render('find', result), /Worked example|\bflow\b/, query);
  }
});

test('guide returns a phase Flow and a Screen by name, lists both, and disambiguates shared Screen names by area', () => {
  const view = lookup.guide('flow call-off-a-session');
  assert.equal(view.path, 'design-system/agent-views/flows/Pre-session/Call off a session.md');
  assert.equal(view.text, fs.readFileSync(path.join(REPO_ROOT, view.path), 'utf8'));
  assert.equal(lookup.guide('flow write-a-reflection').topic, 'flow write-a-reflection');
  assert.match(lookup.guide('flows').text, /Call off a session → ds_guide\("flow call-off-a-session"\)/);
  const unknown = lookup.guide('flow checkout');
  assert.equal(unknown.status, 'unknown');
  assert.equal(unknown.text, null);
  assert.match(unknown.next, /^"checkout" is not a PLUS flow\. The flows that exist: /);
  assert.match(render('guide', unknown), /is not a PLUS flow/);
  assert.equal(lookup.guide('flow layout').topic, lookup.guide('layout').topic, 'a guideline asked for in words is still reached');

  const screen = lookup.guide('screen toolkit/sessions/overview');
  assert.equal(screen.path, 'design-system/agent-views/flows/Screens/Toolkit/Sessions/Overview.md');
  assert.equal(screen.text, fs.readFileSync(path.join(REPO_ROOT, screen.path), 'utf8'));
  assert.match(lookup.guide('screens').text, /Toolkit\/Sessions\/Overview → ds_guide\("screen toolkit\/sessions\/overview"\)/);
  const ambiguous = lookup.guide('screen sessions/overview');
  assert.equal(ambiguous.status, 'unknown');
  assert.match(ambiguous.next, /ambiguous.*Admin\/Sessions\/Overview.*Toolkit\/Sessions\/Overview/i);
  assert.equal(lookup.guide('screen Screens/Toolkit/Sessions/Overview').path, screen.path, 'the shelf path with its Screens/ prefix resolves');
  assert.equal(lookup.guide('screen toolkit/students').path, lookup.guide('screen toolkit/students/overview').path, 'a folder with one page resolves to it');
  assert.match(lookup.guide('screen home').text, /Home\/Overview → .*Home\/Profile → /, 'an area with two pages lists them');
  for (const asked of ['login/before-you-start', 'Login/Before you start', 'before-you-start']) assert.match(lookup.guide(`screen ${asked}`).path, /Login\/Before you start\.md$/, `${asked}: a name in words, as printed or as written`);
  const tab = lookup.guide('screen admin/tutors');
  assert.equal(tab.status, undefined);
  assert.match(tab.text, /Admin\/Tutors\/Detail → ds_guide\("screen admin\/tutors\/detail"\).*Admin\/Tutors\/Overview/, 'a tab folder lists its pages');
  assert.equal(lookup.guide('screen nowhere/gadget').status, 'unknown');
  const byPath = lookup.guide('flow Flows/Pre-session/Call-off Request/Call off a session');
  assert.equal(byPath.topic, 'flow call-off-a-session', 'a Flows/<Phase>/<Scenario>/<Flow> path resolves');
  assert.equal(lookup.guide('flow Call-off Request/Call off a session').topic, 'flow call-off-a-session');
});

test('Screens live in the index\'s flows list, so a copy that empties the list drops both shelves', () => {
  const index = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'design-system/agent-views/ds-index.json'), 'utf8'));
  assert.equal('screens' in index, false);
  assert.ok(index.flows.some((record) => record.type === 'screen'));
  assert.ok(index.flows.some((record) => record.type === 'flow'));
});

test('the hosted lookup, which opens no files, answers flows from the index', () => {
  const hosted = createLookup(REPO_ROOT, { readPaths: false });
  assert.match(hosted.guide('flow call-off-a-session').text, /^# Call off a session$/m);
  assert.equal(hosted.find('build a pre-session call off flow').kit.flow.name, 'Call off a session');
});

test('a misspelled name is answered with the name it was a slip from, as the call that reads it', () => {
  const miss = lookup.find('Buton');
  assert.deepEqual(miss.results, []);
  assert.equal(miss.near[0].name, 'Button');
  assert.match(miss.next, /^Nothing matches "Buton"\. Nearest: ds_get\("Button"\)/);
  assert.match(lookup.find('Filterng').next, /Nearest: ds_guide\("filtering"\)/);
  assert.match(lookup.find('stak').next, /Nearest: ds_tokens\("stack"\)\.$/);
  // Two swapped letters are one slip, and one spelling is offered once: the component, ahead of its token role.
  assert.equal(lookup.find('Tabel').near[0].name, 'Table');
  assert.deepEqual(miss.near.map((n) => n.name.toLowerCase()), [...new Set(miss.near.map((n) => n.name.toLowerCase()))]);
  // A word near no name, a real name, a word with results of its own, and a brief get no spelling hint.
  for (const word of ['title', 'filter', 'date', 'label']) assert.equal(lookup.find(word).near, undefined, word);
  assert.match(lookup.find('xyzzyq').next, /Try one plain word/);
  assert.equal(lookup.find('Button').near, undefined);
  assert.equal(lookup.find('review queue with filters').near, undefined);
});

test('get on a misspelled name, prop or value names the nearest one', () => {
  const next = (name) => lookup.get([name]).records[0].next;
  assert.match(next('Buton'), /"Buton" is not a PLUS name\. Nearest: ds_get\("Button"\)/);
  assert.equal(next('Button.apearance'), 'Button has no prop "apearance". Nearest: ds_get("Button.appearance").');
  assert.equal(next('Button.appearance=primry'), 'Button.appearance takes no "primry". Nearest: primary.');
  assert.match(next('Buton.appearance'), /"Buton" is not a PLUS name\. Nearest: ds_get\("Button"\)/);
  assert.match(next('Zorblat'), /Call ds_find\("Zorblat"\) for what exists\.$/);
});

test('the server still starts when its lookup cannot load, and sends the whole text', async () => {
  const { createServer } = await import('./ds-mcp-server.mjs');
  const server = createServer(undefined, { lookup: () => { throw new Error('no index'); } });
  assert.ok(server, 'a broken lookup is reported per call, not at start');
});

// ── Phase Flows, found by goal ──────────────────────────────────────────────

const GOAL_BRIEFS = [
  ['write a reflection after a session', 'Write a reflection'],
  ['sign up for a weekly slot', 'Sign up for a weekly slot'],
  ['log in to the app', 'Log in'],
  ['retry a failed recording upload', 'Retry a recording upload that failed'],
  ['export the tutor list as a CSV', 'Export the tutor list'],
  ['take back a call-off', 'Take back a call-off'],
  ['remind tutors who owe reflections', 'Remind tutors who owe work'],
];

test('ds_find with a plain goal names the phase Flow it states, local and hosted alike', () => {
  const hosted = createLookup(REPO_ROOT, { readPaths: false });
  for (const [goal, name] of GOAL_BRIEFS) {
    for (const l of [lookup, hosted]) {
      const found = l.find(goal);
      assert.equal(found.flow?.name, name, `"${goal}"`);
      assert.match(found.flow.next, /^ds_guide\("flow /);
      assert.match(render('find', found), new RegExp(`Flow: ${name.replace(/[()]/g, '\\$&')}`));
    }
  }
});

test('ds_find names a phase Flow from its story line too', () => {
  const found = lookup.find('As a tutor, I want to take back a call-off so that my session returns to the calendar');
  assert.equal(found.flow?.name, 'Take back a call-off');
});

test('ds_find gives no Flow to a brief that only shares words with one', () => {
  for (const brief of ['a page listing students in my groups with their status', 'build a roster page of students']) {
    const found = lookup.find(brief);
    assert.equal(found.flow, undefined, `"${brief}" got the ${found.flow?.name} Flow`);
    assert.equal(found.kit?.flow, undefined, `"${brief}" got the ${found.kit?.flow?.name} worked example`);
  }
  assert.equal(lookup.find('Button').flow, undefined);
});

test('featuresOf counts phase Flows, not Screens, as the index having Flows', () => {
  assert.equal(featuresOf({ flows: [{ type: 'screen', name: 'Sessions' }] }).flows, false);
  assert.equal(featuresOf({ flows: [{ type: 'screen', name: 'Sessions' }, { type: 'flow', name: 'Log in' }] }).flows, true);
  assert.equal(featuresOf({}).flows, false);
});

test('a lookup built not to read paths answers a Flow from its record, never from disk', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-lookup-hosted-'));
  try {
    const index = parseDsIndex(fs.readFileSync(path.join(REPO_ROOT, DS_INDEX), 'utf8'));
    const flow = index.flows.find((record) => record.type === 'flow' && record.name === 'Log in');
    const { text, ...bare } = flow;
    index.flows = index.flows.map((record) => (record === flow ? bare : record));
    fs.mkdirSync(path.join(root, path.dirname(DS_INDEX)), { recursive: true });
    fs.writeFileSync(path.join(root, DS_INDEX), serializeDsIndex(index));
    fs.mkdirSync(path.join(root, path.dirname(flow.view)), { recursive: true });
    fs.writeFileSync(path.join(root, flow.view), 'ON DISK\n');
    assert.match(createLookup(root).guide('flow log in').text, /ON DISK/, 'a local lookup reads the view');
    const hosted = createLookup(root, { readPaths: false }).guide('flow log in').text;
    assert.doesNotMatch(hosted, /ON DISK/);
    assert.match(hosted, /^# /m);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("guide ui-sdk serves PLUS's rules, then ui-sdk's own skill, at the installed version, short enough to be read whole", () => {
  const { version } = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'node_modules/@ui-sdk/core/package.json'), 'utf8'));
  const answer = lookup.guide('ui-sdk');
  const text = render('guide', answer);
  assert.equal(answer.version, version);
  assert.ok(text.slice(0, 200).includes(`ui-sdk ${version}`), 'the version opens the answer');
  const places = ['## Pick the path', '## What PLUS does differently', '# What a person needs to do', "# ui-sdk's own skill", 'ui-sdk is a library of UI behaviors'].map((s) => text.indexOf(s));
  assert.ok(places.every((at, i) => at > (places[i - 1] ?? -1)), `in order: ${places}`);
  // Claude Code cuts a shell answer at 30,000 characters, the tightest limit known here.
  assert.ok(text.length < 24_000, `${text.length} characters`);
});

test("guide opens each of the skill's files by name, and a name it lacks lists them", () => {
  const { names } = lookup.guide('ui-sdk');
  const shipped = fs.readdirSync(path.join(REPO_ROOT, 'node_modules/@ui-sdk/core/skills/ui-sdk/references')).map((f) => f.replace(/\.md$/, ''));
  assert.deepEqual(names, [...shipped.sort(), 'updating', 'kept']);
  const opening = lookup.guide('ui-sdk').text.slice(0, 1000);
  for (const name of names) {
    assert.ok(opening.includes(`ds_guide("ui-sdk ${name}")`), `the first answer names ${name} at the top`);
    assert.match(lookup.guide(`ui-sdk ${name}`).text, /^#+ /m, name);
  }
  assert.equal(lookup.guide('ui-sdk', { section: 'testing' }).topic, 'ui-sdk testing');
  assert.equal(lookup.guide('ui-sdk references/testing.md').topic, 'ui-sdk testing');
  assert.doesNotMatch(lookup.guide('ui-sdk').text, /<!--/, 'no marker of ours shows');
  const miss = lookup.guide('ui-sdk nope');
  assert.equal(miss.status, 'unknown');
  assert.match(miss.next, /ds_guide\("ui-sdk testing"\)/);
  assert.ok(lookup.guide('nope').topics.includes('ui-sdk'));
  assert.ok(lookup.find('ui-sdk').results.some((r) => r.kind === 'guide' && r.name === 'ui-sdk'));
});

test('without ui-sdk installed, guide ui-sdk still serves the rules and says what to run; without the rules, nothing names it', () => {
  const tmp = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), 'ds-ui-sdk-'));
  try {
    const bare = lookupWithout(tmp, {});
    assert.equal(bare.features.uiSdk, false);
    assert.doesNotMatch([bare.guide().text, JSON.stringify(toolsFor(bare.features, bare.hasTopic))].join('\n'), /ds_guide\("ui-sdk"\)|"ui-sdk"|ui-sdk\.md/);
    fs.cpSync(path.join(REPO_ROOT, 'docs/engineering/ui-sdk.md'), path.join(tmp, 'docs/engineering/ui-sdk.md'));
    const answer = createLookup(tmp).guide('ui-sdk');
    assert.equal(answer.version, null);
    assert.match(answer.text, /npm ci/);
    assert.match(answer.text, /## What PLUS does differently/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
