// The pointer sweep, mutation-tested: each rule is proven by a router that
// breaks it, not by the committed router passing.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { frontmatter } from './lib/corpus.mjs';
import { REPO_ROOT, sweep, pointersIn, triggersIn } from './check-pointers.mjs';

/** A throwaway repo: a router plus whatever files the test says exist. */
function repo(router, files = {}) {
  const root = mkdtempSync(path.join(tmpdir(), 'pointers-'));
  for (const [rel, body] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    writeFileSync(path.join(root, rel), body);
  }
  writeFileSync(path.join(root, 'AGENTS.md'), router);
  return { root, done: () => rmSync(root, { recursive: true, force: true }) };
}

test('a pointer to a file that exists resolves', () => {
  const r = repo('Load `docs/a.md` first.', { 'docs/a.md': '# A' });
  try { assert.deepEqual(sweep(r.root).failures, []); } finally { r.done(); }
});

test('a pointer to a missing file fails and names it', () => {
  const r = repo('Load `docs/gone.md` first.', { 'docs/here.md': '# H' });
  try {
    const { failures } = sweep(r.root);
    assert.equal(failures.length, 1);
    assert.match(failures[0], /docs\/gone\.md/);
    assert.match(failures[0], /does not resolve/);
  } finally { r.done(); }
});

test('a section pointer checks the heading, case-insensitively, and stops where the sentence resumes', () => {
  const r = repo('See `docs/t.md` § Non-negotiable rules is the law (ratified).', { 'docs/t.md': '# T\n\n## Non-Negotiable Rules\n' });
  try { assert.deepEqual(sweep(r.root).failures, []); } finally { r.done(); }
});

test('a section pointer to a renamed heading fails', () => {
  const r = repo('See `docs/t.md` § Imports.', { 'docs/t.md': '# T\n\n## Exports\n' });
  try {
    const { failures } = sweep(r.root);
    assert.equal(failures.length, 1);
    assert.match(failures[0], /§ Imports/);
  } finally { r.done(); }
});

// ── Where a pointer ends ──────────────────────────────────────────────────
// The heading runs until the sentence resumes. Each shape below is one the
// harness actually writes, and each was read past before #725.

test('a pointer inside a parenthetical ends at the closing paren', () => {
  const r = repo('The values: (see `docs/t.md` § Two vocabularies). **Only** live rows count.', {
    'docs/t.md': '# T\n\n## Two vocabularies\n',
  });
  try { assert.deepEqual(sweep(r.root).failures, []); } finally { r.done(); }
});

test('an aside after the heading is not part of it', () => {
  const r = repo('See `docs/foo.md` § Some Heading (with an aside).', {
    'docs/foo.md': '# F\n\n## Some Heading\n',
  });
  try { assert.deepEqual(sweep(r.root).failures, []); } finally { r.done(); }
});

test('a pointer ends at the sentence that follows it', () => {
  const r = repo('The probe in `docs/t.md` § Streamed text. Then the next sentence.', {
    'docs/t.md': '# T\n\n## Streamed text\n',
  });
  try { assert.deepEqual(sweep(r.root).failures, []); } finally { r.done(); }
});

test('a pointer ends where an arrow hands over to the instruction', () => {
  const r = repo('Past the rule in `docs/t.md` § Writing style → 3-bullet summary first.', {
    'docs/t.md': '# T\n\n## Writing style\n',
  });
  try { assert.deepEqual(sweep(r.root).failures, []); } finally { r.done(); }
});

test('a clause that resumes after a comma is not part of the heading', () => {
  const r = repo('Hygiene in `docs/t.md` § Agent duties in the workspace, integrity elsewhere.', {
    'docs/t.md': '# T\n\n## Agent duties in the workspace\n',
  });
  try { assert.deepEqual(sweep(r.root).failures, []); } finally { r.done(); }
});

test('a heading that really does carry a comma still resolves', () => {
  const r = repo('Routing table: `docs/t.md` § Two sources, one time axis (ADR-021).', {
    'docs/t.md': '# T\n\n## Two sources, one time axis\n',
  });
  try { assert.deepEqual(sweep(r.root).failures, []); } finally { r.done(); }
});

test('a comma-bearing heading renamed PAST the comma fails', () => {
  // The counterpart of the test above, and the reason it is not enough on its
  // own: the tail after the comma is exactly what a rename edits, so a sweep
  // that checked the stub would pass this and say nothing.
  const r = repo('Routing table: `docs/t.md` § Two sources, one time axis (ADR-021).', {
    'docs/t.md': '# T\n\n## Two sources of truth, one axis\n',
  });
  try {
    const { failures } = sweep(r.root);
    assert.equal(failures.length, 1);
    assert.match(failures[0], /§ Two sources, one time axis/);
  } finally { r.done(); }
});

test('a heading stub too short to name the section is rejected', () => {
  const r = repo('See `docs/t.md` § Two.', { 'docs/t.md': '# T\n\n## Two vocabularies\n' });
  try {
    const { failures } = sweep(r.root);
    assert.equal(failures.length, 1);
    assert.match(failures[0], /§ Two /);
  } finally { r.done(); }
});

test('a citation may drop the heading\'s trailing aside', () => {
  const r = repo('Routing table: `docs/t.md` § Two sources, one time axis.', {
    'docs/t.md': '# T\n\n## Two sources, one time axis (ADR-021)\n',
  });
  try { assert.deepEqual(sweep(r.root).failures, []); } finally { r.done(); }
});

test('a citation may drop a dash gloss too, but not the name in front of it', () => {
  const heading = '# T\n\n## Two vocabularies — the blueprint speaks service-blueprint\n';
  const named = repo('Route by frame words: `docs/t.md` § Two vocabularies.', { 'docs/t.md': heading });
  try { assert.deepEqual(sweep(named.root).failures, []); } finally { named.done(); }

  const stub = repo('Route by frame words: `docs/t.md` § Two.', { 'docs/t.md': heading });
  try { assert.equal(sweep(stub.root).failures.length, 1); } finally { stub.done(); }
});

// ── What the sweep reads ──────────────────────────────────────────────────

test('a dangling § citation in an agent file fails', () => {
  const r = repo('# Router', {
    'agents/reviewers/auditor.md': 'Load `docs/t.md` § Imports.',
    'docs/t.md': '# T\n\n## Exports\n',
  });
  try {
    const { failures } = sweep(r.root);
    assert.equal(failures.length, 1);
    assert.match(failures[0], /^agents\/reviewers\/auditor\.md: /);
    assert.match(failures[0], /§ Imports/);
  } finally { r.done(); }
});

test('an installed dependency is not an agent file', () => {
  const r = repo('# Router', {
    'agents/uno-bot/node_modules/ws/README.md': 'See `docs/gone.md` for more.',
  });
  try { assert.deepEqual(sweep(r.root).failures, []); } finally { r.done(); }
});

test('the generated harness bundle is not swept', () => {
  const r = repo('# Router', {
    'agents/uno-bot/harness-bundle.md': 'See `docs/gone.md` for more.',
  });
  try { assert.deepEqual(sweep(r.root).failures, []); } finally { r.done(); }
});

test('a bare filename names a shape, not a place, and is skipped', () => {
  const r = repo('A skill loads its own `SKILL.md` and `references/method.md`.', { 'docs/x.md': '' });
  try { assert.deepEqual(pointersIn('`SKILL.md` and `references/method.md`', r.root), []); } finally { r.done(); }
});

test('a conditional pointer ("when `path` exists") is not required to resolve', () => {
  const r = repo('When `.cursor/hooks/briefings/gate.json` exists, follow it.', { '.cursor/keep': '' });
  try { assert.deepEqual(sweep(r.root).failures, []); } finally { r.done(); }
});

test('a Progressive loading trigger that leads with filler fails', () => {
  const router = '## Progressive loading\n\n| Trigger | Load |\n|---|---|\n| Any DS task | `docs/a.md` |\n| Building UI | `docs/a.md` |\n';
  const r = repo(router, { 'docs/a.md': '' });
  try {
    const { failures, triggers } = sweep(r.root);
    assert.equal(triggers, 2);
    assert.equal(failures.length, 1);
    assert.match(failures[0], /"Any DS task" leads with "any"/);
  } finally { r.done(); }
});

test('triggers are read only from the Progressive loading table', () => {
  assert.deepEqual(triggersIn('## Other\n\n| Any x | y |\n'), []);
});

test('the committed router passes', () => {
  const { failures } = sweep();
  assert.deepEqual(failures, [], failures.join('\n'));
});

// ── Cross-links between container and pattern pages ─────────────────────────
// A pattern page points at the exact rule another page owns:
// `?path=/docs/<page id>--docs#<rule slug>`. Moving the page or renaming the
// rule leaves a link that opens the wrong place, so both halves are checked.

const SECTION_PAGE = `import { Meta } from '@storybook/addon-docs/blocks';
import * as SectionStories from './Section.stories.jsx';

<Meta of={SectionStories} />

## Best practices

### Order the end of the bar: format switch, Search, filters, More, Primary.

### Drop the Filter icon while a filter side shows.
`;
const SECTION_STORIES = "export default { title: 'Components/Containers/Section' };\n";
const pattern = (href) => `import { Meta } from '@storybook/addon-docs/blocks';

<Meta title="Patterns/Filtering" />

Where the filters sit: <a target="_top" href="./?path=/docs/${href}">Section</a>.
`;
const crossRepo = (href) => repo('# Router\n', {
  'design-system/src/components/containers/Section/Section.mdx': SECTION_PAGE,
  'design-system/src/components/containers/Section/Section.stories.jsx': SECTION_STORIES,
  'design-system/src/storybook-docs/patterns/Filtering/Filtering.mdx': pattern(href),
});

test('a cross-link to a rule another page owns resolves, by page id and rule slug', () => {
  const r = crossRepo('components-containers-section--docs#order-the-end-of-the-bar-format-switch-search-filters-more-primary');
  try {
    const { failures, crossLinks } = sweep(r.root);
    assert.deepEqual(failures, []);
    assert.equal(crossLinks, 1);
  } finally { r.done(); }
});

test('a cross-link to a page titled by its Meta resolves too', () => {
  const r = crossRepo('patterns-filtering--docs');
  try { assert.deepEqual(sweep(r.root).failures, []); } finally { r.done(); }
});

test('a cross-link to a container or pattern page that does not exist fails and names it', () => {
  const r = crossRepo('components-containers-sections--docs#order-the-end-of-the-bar-format-switch-search-filters-more-primary');
  try {
    const { failures } = sweep(r.root);
    assert.equal(failures.length, 1);
    assert.match(failures[0], /Filtering\.mdx/);
    assert.match(failures[0], /components-containers-sections--docs/);
    assert.match(failures[0], /no page/);
  } finally { r.done(); }
});

test('a cross-link to a rule that was renamed fails and names the anchor', () => {
  const r = crossRepo('components-containers-section--docs#order-the-right-side');
  try {
    const { failures } = sweep(r.root);
    assert.equal(failures.length, 1);
    assert.match(failures[0], /#order-the-right-side/);
    assert.match(failures[0], /no heading/);
  } finally { r.done(); }
});

test('a link outside the Containers and Patterns roots is left to check:storybook-links', () => {
  const r = crossRepo('components-forms-and-inputs-filter-menu--docs');
  try { assert.deepEqual(sweep(r.root).failures, []); } finally { r.done(); }
});

test('#2513: router, engineering docs, and skills point at @plus-uno/cli, ds-mcp, and check:ds-usage without stale rules', () => {
  const read = (rel) => readFileSync(path.join(REPO_ROOT, rel), 'utf8');

  const agents = read('AGENTS.md');
  assert.match(agents, /\| Building or changing a screen[^\n]*`design-system\/guidelines\/overview\.md`/);
  const overview = read('design-system/guidelines/overview.md');
  assert.match(overview, /Verifying a component's API, or writing a story's code[^\n]*ds-mcp\.md[^\n]*storybook-mcp\.md/);
  assert.ok(
    frontmatter(agents).body.length < 18_000,
    `expected dieted AGENTS.md body < 18,000 chars, got ${frontmatter(agents).body.length}`,
  );

  const setup = read('docs/engineering/setup.md');
  assert.match(setup, /npm run ds/);
  assert.match(setup, /@plus-uno\/cli/);
  assert.match(setup, /npm run regenerate[^\n]*agent copies/);

  const coding = read('docs/engineering/coding.md');
  assert.match(coding, /check:ds-usage/);
  assert.match(coding, /docs\/engineering\/ds-usage-rules\.md/);
  assert.doesNotMatch(coding, /forms-and-inputs\/index\.js/);

  const synthesize = read('skills/uno-synthesize/SKILL.md');
  assert.match(synthesize, /docs\/connectors\/overview\.md/);
  assert.doesNotMatch(synthesize, /Only Notion and Figma have MCP/);

  const discovery = read('skills/uno-research/references/component-discovery.md');
  assert.match(discovery, /ds_find/);
  assert.match(discovery, /ds_get/);
  assert.match(discovery, /docs\/connectors\/ds-mcp\.md/);

  for (const rel of [
    'skills/uno-maintain/references/production-checklist.md',
    'skills/uno-maintain/references/staleness-sweep.md',
    'skills/uno-maintain/references/ds-fix.md',
  ]) {
    assert.doesNotMatch(read(rel), /forms-and-inputs\/index\.js/, rel);
  }
  assert.match(read('skills/uno-maintain/references/production-checklist.md'), /check:ds-usage/);

  const sbReview = read('skills/uno-review/references/storybook.md');
  assert.match(sbReview, /design-system\/guidelines\/documentation-ia\.md/);
  assert.match(sbReview, /docs\/connectors\/storybook-mcp\.md/);
  assert.doesNotMatch(sbReview, /\bvariant\b|\bdismissable\b|Components\/Buttons\/Button/);

  const sbDocs = read('skills/uno-review/references/storybook-component-docs.md');
  assert.match(sbDocs, /design-system\/agent-views\/components\/index\.md/);
  assert.match(sbDocs, /storybook\.taxonomy\.json/);
  assert.match(sbDocs, /Harness/);
  assert.match(sbDocs, /Components\/Containers/);
  assert.match(sbDocs, /Patterns/);
  assert.doesNotMatch(sbDocs, /\|\s*Forms and inputs\s*\|/);
});

