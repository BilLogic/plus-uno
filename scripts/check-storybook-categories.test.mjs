import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import {
  COMPONENT_CATEGORIES,
  MIN_FILES,
  SITE_SECTIONS,
  docsTitle,
  folderOf,
  isSentenceCase,
  partStateFindings,
  run,
  sortEntriesWithNoPage,
  visibleStoryExports,
  screenShelfOrderFindings,
  flatAreasOf,
  shelfNames,
  wrappedPageFindings,
} from './check-storybook-categories.mjs';

test('sentence case allows a capitalized first word and acronyms, and refuses Title Case', () => {
  for (const ok of ['Text field', 'AI label', 'Declared API', 'Label & caption', '_Field', 'Date time picker']) {
    assert.equal(isSentenceCase(ok), true, ok);
  }
  for (const bad of ['Text Field', 'Date And Time', 'Button Group']) {
    assert.equal(isSentenceCase(bad), false, bad);
  }
});

test('a category folder is its name in kebab case', () => {
  assert.equal(folderOf('Progress and loading'), 'progress-and-loading');
  assert.equal(COMPONENT_CATEGORIES[0], 'Containers');
});

/** A throwaway repo with the given files, tracked, so `git ls-files` sees them. */
function fixture(files, extraSources = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'sb-categories-'));
  const taxonomy = {
    componentGroups: { 'Forms and inputs': [], Tags: [] },
    aiComponents: ['AI message'],
    rootSources: {
      'Components/Containers': ['design-system/src/components/containers/Frame', 'design-system/src/storybook-docs/containers/'],
      Patterns: ['design-system/src/storybook-docs/patterns/'],
      Flows: ['design-system/src/flows/'],
      ...extraSources,
    },
    storySortOrder: [
      'Get started',
      'Foundations',
      'Components',
      ['Forms and inputs', [], 'Tags', []],
      'Patterns',
      'AI UI',
      'Data visualizations',
      'Screens',
      'Flows',
      ['Overview', 'Application', [], 'Onboarding', [], 'Pre-session', [], 'In-session', [], 'Post-session', [], 'Program Administration', []],
      '*',
    ],
  };
  const all = {
    'storybook.taxonomy.json': JSON.stringify(taxonomy),
    'design-system/src/components/_internal/.keep': '',
    ...files,
  };
  for (let i = 0; i < MIN_FILES; i++) {
    all[`design-system/src/components/forms-and-inputs/F${i}.stories.jsx`] =
      `export default {\n    title: 'Components/Forms and inputs/Field ${i}',\n};\n`;
  }
  for (const [rel, src] of Object.entries(all)) {
    fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    fs.writeFileSync(path.join(root, rel), src);
  }
  execFileSync('git', ['init', '-q'], { cwd: root });
  execFileSync('git', ['add', '-A'], { cwd: root });
  return root;
}

const SCREEN_SORT = ['Overview', 'Home', ['*'], 'Login', ['*'], 'Training', ['Lessons', ['*']], 'Toolkit', ['Reflections', ['*']], 'Admin', ['Tutors', ['*']]];
const story = (title) => `export default {\n    title: '${title}',\n};\n`;
const NO_PAGE = 'but the sidebar has no such page or folder';
/** The findings of a fixture. Its sort names every category and phase and its pages fill only a few, so rule 16 is read by its own test. */
const messages = (root) => run({ repoRoot: root }).map((f) => f.message).filter((m) => !m.includes(NO_PAGE));

test('a fixture with only good titles is green', () => {
  assert.deepEqual(messages(fixture({})), []);
});

test('a tracked link to a folder is skipped, and so is one that leads nowhere', () => {
  const root = fixture({});
  fs.symlinkSync('design-system', path.join(root, 'linked'), 'junction');
  fs.symlinkSync('not-installed', path.join(root, 'dangling'), 'junction');
  execFileSync('git', ['add', '-A'], { cwd: root });
  assert.deepEqual(messages(root), []);
});

test('a story in another category\'s folder is green only when its folder is a listed source of its own category', () => {
  const files = { 'design-system/src/components/forms-and-inputs/Chip.stories.jsx': story('Components/Tags/Chip') };
  const unlisted = messages(fixture(files));
  assert.ok(unlisted.some((m) => m.includes('Chip.stories.jsx') && m.includes('lives in forms-and-inputs/')), unlisted.join('\n'));
  const listed = messages(fixture(files, { 'Components/Tags': ['design-system/src/components/forms-and-inputs/Chip.'] }));
  assert.deepEqual(listed, []);
});

test('a folder that is no category stays only while a rootSources entry lists it', () => {
  const files = { 'design-system/src/components/old-home/Part/Part.jsx': '' };
  const unlisted = messages(fixture(files));
  assert.ok(unlisted.some((m) => m.includes('old-home/') && m.includes('is not a category folder')), unlisted.join('\n'));
  assert.deepEqual(messages(fixture(files, { 'Components/Tags': ['design-system/src/components/old-home/Part/'] })), []);
});

test('a retired group, a wrong folder, Title Case and a retired path each go red', () => {
  const retired = ['design-system', 'src', 'components', 'actions', 'Button'].join('/');
  const root = fixture({
    'design-system/src/components/tags/Tag.stories.jsx': story('Components/Status and loading/Tag'),
    'design-system/src/components/tags/Count.stories.jsx': story('Components/Forms and inputs/Count'),
    'design-system/src/components/forms-and-inputs/Text.stories.jsx': story('Components/Forms and inputs/Text Field'),
    'design-system/src/components/status-and-loading/Old.jsx': '',
    'docs/note.md': `see ${retired}/Button.jsx`,
  });
  const found = messages(root);
  assert.ok(found.some((m) => m.includes('Tag.stories.jsx') && m.includes('outside every component category')));
  assert.ok(found.some((m) => m.includes('Count.stories.jsx') && m.includes('lives in tags/')));
  assert.ok(found.some((m) => m.includes('"Text Field" is not sentence case')));
  assert.ok(found.some((m) => m.includes('status-and-loading/  is not a category folder')));
  assert.ok(found.some((m) => m.startsWith('docs/note.md') && m.includes('retired folder')));
});

test('groups out of the listed order go red', () => {
  const root = fixture({});
  const file = path.join(root, 'storybook.taxonomy.json');
  fs.writeFileSync(
    file,
    JSON.stringify({
      componentGroups: { Tags: [], 'Forms and inputs': [] },
      storySortOrder: ['Components', ['Tags', [], 'Forms and inputs', []]],
    }),
  );
  assert.ok(messages(root).some((m) => m.includes("out of the listed order")));
});

test('a collapsed corpus is refused rather than passed', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'sb-categories-empty-'));
  fs.mkdirSync(path.join(root, 'design-system/src/components'), { recursive: true });
  fs.writeFileSync(path.join(root, 'storybook.taxonomy.json'), '{}');
  execFileSync('git', ['init', '-q'], { cwd: root });
  assert.match(messages(root)[0], /expected at least/);
});

test('an _internal story may name any category; a titleless story goes red', () => {
  const root = fixture({
    'design-system/src/components/_internal/Navbar.stories.jsx': story('Components/Tags/Navbar'),
    'design-system/src/components/tags/Empty.stories.jsx': 'export default {};\n',
  });
  const found = messages(root);
  assert.ok(!found.some((m) => m.includes('Navbar.stories.jsx')));
  assert.ok(found.some((m) => m.includes('Empty.stories.jsx') && m.includes('no `title:`')));
});

test('a shared lib story is checked: a valid title passes, a title outside every category goes red', () => {
  const root = fixture({
    'design-system/src/lib/field/FieldBox.stories.jsx': story('Components/Forms and inputs/_FieldBox'),
    'design-system/src/lib/menu/Bad.stories.jsx': story('Widgets/Bad'),
  });
  const found = messages(root);
  assert.ok(!found.some((m) => m.includes('FieldBox.stories.jsx')));
  assert.ok(found.some((m) => m.includes('lib/menu/Bad.stories.jsx') && m.includes('outside every component category')));
});

test('a group that is not a listed category, and a sort that disagrees, go red', () => {
  const root = fixture({});
  fs.writeFileSync(
    path.join(root, 'storybook.taxonomy.json'),
    JSON.stringify({
      componentGroups: { 'Forms and inputs': [], Actions: [], Tags: [] },
      storySortOrder: [...SITE_SECTIONS.slice(0, 3), ['Forms and inputs', [], 'Tags', []], ...SITE_SECTIONS.slice(3)],
    }),
  );
  const found = messages(root);
  assert.ok(found.some((m) => m.includes('"Actions" is not a listed category')));
  assert.ok(found.some((m) => m.includes('storySortOrder lists different Components groups')));
});

test('a retired folder is matched by repo path or alias, with no trailing path needed', () => {
  const alias = ['@', 'components', 'status-and-loading'].join('/');
  const own = ['src', 'components', 'overlays', 'Tooltip'].join('/');
  const root = fixture({
    'docs/a.md': `import X from '${alias}';`,
    'docs/b.md': `${own} is a prototype's own folder`,
  });
  const found = messages(root);
  assert.ok(found.some((m) => m.startsWith('docs/a.md')));
  assert.ok(!found.some((m) => m.startsWith('docs/b.md')));
});

test('a docs title is read from a story default export or an MDX Meta', () => {
  assert.equal(docsTitle(story('Patterns/Frame')), 'Patterns/Frame');
  assert.equal(docsTitle('<Meta\n  title="Get started/About"\n/>'), 'Get started/About');
  assert.equal(docsTitle('<Meta of={Stories} />'), null);
});

test('the sidebar roots lead with the site sections, in order', () => {
  const root = fixture({});
  fs.writeFileSync(
    path.join(root, 'storybook.taxonomy.json'),
    JSON.stringify({
      componentGroups: { 'Forms and inputs': [], Tags: [] },
      storySortOrder: ['Getting started', 'Components', ['Forms and inputs', [], 'Tags', []], 'Patterns'],
    }),
  );
  assert.ok(messages(root).some((m) => m.includes('roots must lead with')));
});

test('a docs page under a root the sidebar does not list goes red', () => {
  const root = fixture({
    'design-system/src/storybook-docs/Intro.mdx': '<Meta title="Getting started/Introduction" />\n',
    'design-system/src/components/containers/Frame.stories.jsx': story('Foundations/Patterns/Frame'),
    'design-system/src/storybook-docs/patterns/Filtering.stories.jsx': story('Patterns/Filtering'),
  });
  const found = messages(root);
  assert.ok(found.some((m) => m.includes('Intro.mdx') && m.includes('"Getting started"')));
  assert.ok(!found.some((m) => m.includes('Filtering.stories.jsx')));
});

test('a component story under Patterns goes red: components are titled under their category', () => {
  const root = fixture({
    'design-system/src/components/text-and-data-display/Panel.stories.jsx': story('Patterns/Panel'),
  });
  assert.ok(messages(root).some((m) => m.includes('Panel.stories.jsx')));
});

test('an AI component sits in components/ai/ under AI UI, and only one the taxonomy names', () => {
  const root = fixture({
    'design-system/src/components/ai/AiMessage.stories.jsx': story('AI UI/Components/AI message'),
    'design-system/src/components/tags/AiMessageCopy.stories.jsx': story('AI UI/Components/AI message'),
    'design-system/src/components/ai/Tag.stories.jsx': story('AI UI/Components/Tag'),
  });
  const found = messages(root);
  assert.ok(!found.some((m) => m.includes('AiMessage.stories.jsx')));
  assert.ok(found.some((m) => m.includes('AiMessageCopy.stories.jsx') && m.includes('components/ai/')));
  assert.ok(found.some((m) => m.includes('Tag.stories.jsx')));
});

test('the roots run Components, Patterns and AI UI, then Data visualizations, Screens and Flows, with no Containers, Templates or Tools root', () => {
  assert.deepEqual(SITE_SECTIONS, [
    'Get started', 'Foundations', 'Components', 'Patterns', 'AI UI', 'Data visualizations', 'Screens', 'Flows',
  ]);
  assert.ok(!SITE_SECTIONS.includes('Containers'));
  assert.ok(!SITE_SECTIONS.includes('Templates'));
  assert.ok(!SITE_SECTIONS.includes('Tools'));
});

/** A fixture whose taxonomy also declares the Containers category, with Frame under it and Tag under Tags. */
function fixtureWithContainers(files) {
  const root = fixture(files);
  const file = path.join(root, 'storybook.taxonomy.json');
  const taxonomy = JSON.parse(fs.readFileSync(file, 'utf8'));
  taxonomy.componentGroups = { Containers: ['Frame'], 'Forms and inputs': [], Tags: [] };
  taxonomy.storySortOrder = taxonomy.storySortOrder.map((entry) => (Array.isArray(entry) && entry.includes('Forms and inputs') ? ['Containers', ['Frame', []], 'Forms and inputs', [], 'Tags', []] : entry));
  fs.writeFileSync(file, JSON.stringify(taxonomy));
  execFileSync('git', ['add', '-A'], { cwd: root });
  return root;
}

test('a container page and a pattern page in their own roots are green', () => {
  const root = fixtureWithContainers({
    'design-system/src/components/containers/Frame/Frame.stories.jsx': story('Components/Containers/Frame'),
    'design-system/src/storybook-docs/containers/Overview.mdx': '<Meta title="Components/Containers/Overview" />\n',
    'design-system/src/storybook-docs/patterns/Overview.mdx': '<Meta title="Patterns/Overview" />\n',
  });
  assert.deepEqual(messages(root), []);
});

test('a page that is also the folder of another story is red, except on a container page', () => {
  const root = fixtureWithContainers({
    'design-system/src/components/containers/Frame/Frame.stories.jsx': story('Components/Containers/Frame'),
    'design-system/src/components/containers/Frame/Wide.stories.jsx': story('Components/Containers/Frame/Wide'),
    'design-system/src/components/tags/Tag/Tag.stories.jsx': story('Components/Tags/Tag'),
    'design-system/src/components/tags/Tag/Big.stories.jsx': story('Components/Tags/Tag/Big'),
  });
  const found = messages(root).filter((m) => m.includes('also the folder'));
  assert.equal(found.length, 1, found.join('\n'));
  assert.ok(found[0].includes('Tag.stories.jsx'));
});

test('a container page titled under Patterns, or a pattern page under Containers, goes red', () => {
  const root = fixture({
    'design-system/src/components/containers/Frame/Frame.stories.jsx': story('Patterns/Frame'),
    'design-system/src/storybook-docs/patterns/Filtering.mdx': '<Meta title="Components/Containers/Filtering" />\n',
  });
  const found = messages(root);
  assert.ok(found.some((m) => m.includes('Frame.stories.jsx') && m.includes('belongs under "Components/Containers"')));
  assert.ok(found.some((m) => m.includes('Filtering.mdx') && m.includes('belongs under "Patterns"')));
});

test('a page under a root with no source folder listed for it goes red', () => {
  const root = fixture({
    'design-system/src/somewhere/Loose.mdx': '<Meta title="Components/Containers/Loose" />\n',
  });
  assert.ok(messages(root).some((m) => m.includes('Loose.mdx') && m.includes('not under a source folder listed for "Components/Containers"')));
});

test('a page in a container source folder titled outside Containers goes red', () => {
  const root = fixture({
    'design-system/src/storybook-docs/containers/Stray.mdx': '<Meta title="Foundations/Stray" />\n',
  });
  assert.ok(messages(root).some((m) => m.includes('Stray.mdx') && m.includes('belongs under "Components/Containers"')));
});

test('a sidebar sort that keeps a Templates root in the new order goes red', () => {
  const root = fixture({});
  fs.writeFileSync(
    path.join(root, 'storybook.taxonomy.json'),
    JSON.stringify({
      componentGroups: { 'Forms and inputs': [], Tags: [] },
      storySortOrder: ['Get started', 'Foundations', 'Components', ['Forms and inputs', [], 'Tags', []], 'Templates', 'Patterns', 'AI UI', 'Data visualizations', 'Screens', 'Flows'],
    }),
  );
  assert.ok(messages(root).some((m) => m.includes('roots must lead with')));
});

test('a sidebar sort in the old order, with Templates after Patterns and Flows before Screens, goes red', () => {
  const root = fixture({});
  fs.writeFileSync(
    path.join(root, 'storybook.taxonomy.json'),
    JSON.stringify({
      componentGroups: { 'Forms and inputs': [], Tags: [] },
      storySortOrder: ['Get started', 'Foundations', 'Components', ['Forms and inputs', [], 'Tags', []], 'Patterns', 'Templates', 'AI UI', 'Data visualizations', 'Flows', 'Screens'],
    }),
  );
  assert.ok(messages(root).some((m) => m.includes('roots must lead with')));
});

test('the real Containers category leads Components: the overview and seven container pages, no Overlays folder', () => {
  const tax = JSON.parse(fs.readFileSync(new URL('../storybook.taxonomy.json', import.meta.url), 'utf8'));
  const components = tax.storySortOrder[tax.storySortOrder.indexOf('Components') + 1];
  assert.equal(components[components.indexOf('Overview') + 1], 'Containers');
  const order = components[components.indexOf('Containers') + 1];
  assert.deepEqual(order.filter((x) => typeof x === 'string'), [
    'Overview', 'Frame', 'Page', 'Section', 'Card', 'Modal', 'Panel', 'Popup',
  ]);
  assert.ok(!order.includes('Overlays'));
  assert.ok(!order.includes('Page templates'));
});

test('the diagram kit is a Foundations page, not a Containers source', () => {
  const tax = JSON.parse(fs.readFileSync(new URL('../storybook.taxonomy.json', import.meta.url), 'utf8'));
  assert.ok(!tax.rootSources['Components/Containers'].some((dir) => dir.includes('/illustrations')));
  const mdx = fs.readFileSync(new URL('../design-system/src/storybook-docs/illustrations/IllustrationKit.mdx', import.meta.url), 'utf8');
  assert.equal(docsTitle(mdx), 'Foundations/Brand/Diagram kit');
});

/** Lists the Foundations › Expression › Motion pages in the fixture's sidebar sort. */
function listMotion(root, entries) {
  const file = path.join(root, 'storybook.taxonomy.json');
  const taxonomy = JSON.parse(fs.readFileSync(file, 'utf8'));
  taxonomy.storySortOrder.splice(2, 0, 'Foundations', ['Expression', ['Motion', entries]]);
  taxonomy.storySortOrder.splice(1, 1);
  fs.writeFileSync(file, JSON.stringify(taxonomy));
}
const motionPage = (name) => `<Meta title="Foundations/Expression/Motion/${name}" />\n`;
const motionFiles = (...names) =>
  Object.fromEntries(names.map((n) => [`design-system/src/styles/Motion${n.replace(/ /g, '')}.mdx`, motionPage(n)]));

test('Foundations › Expression › Motion pages that the sort lists, Library among them, are green', () => {
  const root = fixture(motionFiles('Physics', 'Library'));
  listMotion(root, ['Physics', 'Library']);
  assert.deepEqual(messages(root), []);
});

test('a Foundations › Expression › Motion page the sort does not list goes red', () => {
  const root = fixture(motionFiles('Physics', 'Library', 'Durations and easings'));
  listMotion(root, ['Physics', 'Library']);
  assert.match(messages(root).join('\n'), /Durations and easings/);
});

test('a Foundations › Expression › Motion entry in the sort with no page, Library included, goes red', () => {
  const root = fixture(motionFiles('Physics'));
  listMotion(root, ['Physics', 'Library']);
  assert.match(messages(root).join('\n'), /Library/);
});

test('a Foundations › Expression › Motion list without Library goes red', () => {
  const root = fixture(motionFiles('Physics'));
  listMotion(root, ['Physics']);
  assert.match(messages(root).join('\n'), /Library/);
});

// ── Foundations › Expression › Sound ──

const soundFiles = (...names) =>
  Object.fromEntries(names.map((n) => [`design-system/src/styles/Sound${n.replace(/ /g, '')}.mdx`, `<Meta title="Foundations/Expression/Sound/${n}" />\n`]));
function listSound(root, entries) {
  const file = path.join(root, 'storybook.taxonomy.json');
  const taxonomy = JSON.parse(fs.readFileSync(file, 'utf8'));
  taxonomy.storySortOrder.splice(2, 0, 'Foundations', ['Expression', ['Sound', entries]]);
  taxonomy.storySortOrder.splice(1, 1);
  fs.writeFileSync(file, JSON.stringify(taxonomy));
}

test('Foundations › Expression › Sound pages that the sort lists are green', () => {
  const root = fixture(soundFiles('Overview', 'With motion'));
  listSound(root, ['Overview', 'With motion']);
  assert.deepEqual(messages(root), []);
});

test('a Foundations › Expression › Sound page the sort does not list goes red', () => {
  const root = fixture(soundFiles('Overview', 'Extra'));
  listSound(root, ['Overview']);
  assert.match(messages(root).join('\n'), /a Foundations › Expression › Sound page the sidebar sort does not list/);
});

test('a Foundations › Expression › Sound entry in the sort with no page goes red', () => {
  const root = fixture(soundFiles('Overview'));
  listSound(root, ['Overview', 'Sounds']);
  assert.match(messages(root).join('\n'), /Foundations > Expression > Sound lists "Sounds", but no page is titled Foundations\/Expression\/Sound\/Sounds/);
});

test('a component page titled as the folder of its sub-pages goes red; Name/Name is green', () => {
  const bad = fixture({
    'design-system/src/components/forms-and-inputs/Radio.stories.jsx': story('Components/Forms and inputs/Radio'),
    'design-system/src/components/forms-and-inputs/RadioGroup.stories.jsx': story('Components/Forms and inputs/Radio/Radio group'),
  });
  assert.ok(messages(bad).some((m) => m.includes('Radio.stories.jsx') && m.includes('"Docs" entry')));
  const good = fixture({
    'design-system/src/components/forms-and-inputs/Radio.stories.jsx': story('Components/Forms and inputs/Radio/Radio'),
    'design-system/src/components/forms-and-inputs/RadioGroup.stories.jsx': story('Components/Forms and inputs/Radio/Radio group'),
  });
  assert.ok(!messages(good).some((m) => m.includes('"Docs" entry')));
});

test('a same-name single-child wrapper folder goes red even when !dev sub-stories exist', () => {
  const soloWrapper = fixture({
    'design-system/src/components/forms-and-inputs/DatePicker/DatePicker.mdx':
      "import * as DatePickerStories from './DatePicker.stories.jsx';\n<Meta of={DatePickerStories} />\n",
    'design-system/src/components/forms-and-inputs/DatePicker/DatePicker.stories.jsx':
      "export default {\n    title: 'Components/Forms and inputs/Date time picker/Date picker/Date picker',\n    tags: ['!dev', '!autodocs'],\n};\n",
    'design-system/src/components/forms-and-inputs/DatePickerBehavior.stories.jsx':
      "export default {\n    title: 'Components/Forms and inputs/Date time picker/Date picker/Behavior',\n    tags: ['!dev', '!autodocs'],\n};\n",
  });
  assert.ok(messages(soloWrapper).some((m) => m.includes('DatePicker.stories.jsx') && m.includes('wrapper')));

  const flat = fixture({
    'design-system/src/components/forms-and-inputs/DatePicker/DatePicker.mdx':
      "import * as DatePickerStories from './DatePicker.stories.jsx';\n<Meta of={DatePickerStories} />\n",
    'design-system/src/components/forms-and-inputs/DatePicker/DatePicker.stories.jsx':
      "export default {\n    title: 'Components/Forms and inputs/Date time picker/Date picker',\n    tags: ['!dev', '!autodocs'],\n};\n",
  });
  assert.ok(!messages(flat).some((m) => m.includes('wrapper')));
});

test('a Screen folder that repeats its parent goes red, a component folder still is a wrapper', () => {
  const screen = fixture({
    'design-system/src/screens/home/home/HomeScreen.stories.jsx':
      "export default {\n    title: 'Screens/Home/Home',\n    tags: ['autodocs'],\n};\n",
    'design-system/src/screens/home/home/TodayCard.stories.jsx':
      "export default {\n    title: 'Screens/Home/Today card',\n    tags: ['autodocs'],\n};\n",
  });
  assert.ok(messages(screen).some((m) => m.includes('repeats its parent')));

  const componentWrapper = fixture({
    'design-system/src/components/forms-and-inputs/Button/Button.mdx':
      "import * as ButtonStories from './Button.stories.jsx';\n<Meta of={ButtonStories} />\n",
    'design-system/src/components/forms-and-inputs/Button/Button.stories.jsx':
      "export default {\n    title: 'Components/Forms and inputs/Button/Button',\n    tags: ['!dev', '!autodocs'],\n};\n",
  });
  assert.ok(messages(componentWrapper).some((m) => m.includes('Button.stories.jsx') && m.includes('wrapper')));
});

/** Findings are the same on a plain tree, a tracked one, and a tracked one beside a second copy of itself under `.claude/worktrees`. */
function sameAcrossCopies(root, read) {
  const key = (found) => JSON.stringify(found, null, 1).split('\n').sort().join('\n');
  const plain = key(read());
  execFileSync('git', ['-C', root, 'init', '-q']);
  execFileSync('git', ['-C', root, 'add', '-A']);
  assert.equal(key(read()), plain, 'tracked');
  fs.cpSync(path.join(root, 'design-system'), path.join(root, '.claude/worktrees/other/design-system'), { recursive: true });
  assert.equal(key(read()), plain, 'beside a worktree copy');
  return plain;
}

test('a fixture root reads the same beside a second copy of the tree', () => {
  const root = fixture({ 'design-system/src/components/tags/Tag.stories.jsx': story('Components/Status and loading/Tag') });
  const key = (found) => JSON.stringify(found.map((f) => f.message));
  const tracked = key(run({ repoRoot: root }));
  assert.match(tracked, /outside every component category/);
  fs.cpSync(path.join(root, 'design-system'), path.join(root, '.claude/worktrees/other/design-system'), { recursive: true });
  assert.equal(key(run({ repoRoot: root })), tracked);
});

/** The fixture's taxonomy, rewritten by `edit`. */
function editTaxonomy(root, edit) {
  const file = path.join(root, 'storybook.taxonomy.json');
  const taxonomy = JSON.parse(fs.readFileSync(file, 'utf8'));
  edit(taxonomy);
  fs.writeFileSync(file, JSON.stringify(taxonomy));
}
const phaseFlowPage = '<Meta title="Flows/Pre-session/Standard Scheduling/Check my schedule" />\n';
const screenPage = '<Meta title="Screens/Toolkit/Reflections/Detail" />\n';

test('a page under Flows, from the flows source folder, is green', () => {
  const root = fixture({ 'design-system/src/flows/pre-session/check-my-schedule/CheckMySchedule.mdx': phaseFlowPage });
  assert.deepEqual(messages(root), []);
});

test('a page under a root the sidebar sort does not list goes red', () => {
  const root = fixture({ 'design-system/src/flows/pre-session/check-my-schedule/CheckMySchedule.mdx': phaseFlowPage });
  editTaxonomy(root, (t) => {
    t.storySortOrder = t.storySortOrder.filter((e) => e !== 'Flows');
  });
  assert.ok(messages(root).some((m) => m.includes('CheckMySchedule.mdx') && m.includes('which the sidebar sort does not list')));
});

test('a Flows page outside the flows source folder, and a flows-folder page outside Flows, go red', () => {
  const root = fixture({
    'design-system/src/somewhere/Loose.mdx': phaseFlowPage,
    'design-system/src/flows/Stray.mdx': '<Meta title="Components/Containers/Stray" />\n',
  });
  const found = messages(root);
  assert.ok(found.some((m) => m.includes('Loose.mdx') && m.includes('not under a source folder listed for "Flows"')));
  assert.ok(found.some((m) => m.includes('Stray.mdx') && m.includes('belongs under "Flows"')));
});

test('a Flow title outside the six blueprint phases goes red', () => {
  const root = fixture({
    'design-system/src/flows/toolkit/reflection/Reflection.mdx': '<Meta title="Flows/Toolkit/Reflection" />\n',
  });
  const found = messages(root);
  assert.ok(found.some((m) => m.includes('Reflection.mdx') && m.includes('Flows/<Phase>/<Scenario>/<Flow>')));
});

test('a Flow page directly in a phase folder goes red, and one in a scenario folder stays green', () => {
  const root = fixture({
    'design-system/src/flows/pre-session/CheckMySchedule.mdx': '<Meta title="Flows/Pre-session/Check my schedule" />\n',
    'design-system/src/flows/pre-session/CallOff.mdx': '<Meta title="Flows/Pre-session/Call-off Request/Call off a session" />\n',
  });
  const found = messages(root);
  assert.ok(found.some((m) => m.includes('CheckMySchedule.mdx') && m.includes('directly in the Pre-session folder')));
  assert.ok(!found.some((m) => m.includes('CallOff.mdx')));
});

test('a Screen title outside the five app areas goes red', () => {
  const root = fixture({
    'design-system/src/screens/support/inbox/Inbox.mdx': '<Meta title="Screens/Support/Inbox" />\n',
  });
  editTaxonomy(root, (t) => {
    t.rootSources.Screens = ['design-system/src/screens/'];
    t.storySortOrder.splice(t.storySortOrder.indexOf('Screens') + 1, 0, SCREEN_SORT);
  });
  const found = messages(root);
  assert.ok(found.some((m) => m.includes('Inbox.mdx') && m.includes('Screens/<Area>/<Screen>')));
});

test('valid Screen shelf titles are green', () => {
  const root = fixture({
    'design-system/src/screens/toolkit/reflection/Reflection.mdx': screenPage,
    'design-system/src/screens/toolkit/reflection/AiQuestionBlock.mdx': '<Meta title="Screens/Toolkit/Reflections/AI question block" />\n',
    'design-system/src/screens/login/log-in/LoginPage.mdx': '<Meta title="Screens/Login/Login page" />\n',
    'design-system/src/screens/toolkit/reflection/SharedBanner.mdx': '<Meta title="Screens/Toolkit/Shared parts/Banner" />\n',
  });
  editTaxonomy(root, (t) => {
    t.rootSources.Screens = ['design-system/src/screens/'];
    t.storySortOrder.splice(t.storySortOrder.indexOf('Screens') + 1, 0, SCREEN_SORT);
  });
  assert.deepEqual(messages(root), []);
});

test('an area with no tab folders holds pages only, never a subfolder', () => {
  const root = fixture({
    'design-system/src/screens/login/log-in/LoginPage.mdx': '<Meta title="Screens/Login/Shared parts/Login page" />\n',
    'design-system/src/screens/home/Banner.mdx': '<Meta title="Screens/Home/Banners/Notice" />\n',
  });
  editTaxonomy(root, (t) => {
    t.rootSources.Screens = ['design-system/src/screens/'];
    t.storySortOrder.splice(t.storySortOrder.indexOf('Screens') + 1, 0, SCREEN_SORT);
  });
  const found = messages(root);
  assert.ok(found.some((m) => m.includes('LoginPage.mdx') && m.includes('holds pages only')), 'Login subfolder');
  assert.ok(found.some((m) => m.includes('Banner.mdx') && m.includes('holds pages only')), 'Home subfolder');
});

test('the flat areas come from the sort, not a fixed list', () => {
  assert.deepEqual(flatAreasOf({ storySortOrder: ['Screens', SCREEN_SORT] }), ['Home', 'Login']);
  assert.deepEqual(flatAreasOf({ storySortOrder: ['Screens', ['Home', ['Tab', ['*']], 'Login', ['*']]] }), ['Login']);
});

test('the shelf order check fails a repeated parent, a tab that does not open on Overview, and a Part listed before a Screen', () => {
  const pages = [
    { rel: 'design-system/src/screens/home/HomeScreen.stories.jsx', title: 'Screens/Home/Home' },
    { rel: 'design-system/src/screens/toolkit/sessions/SessionsScreen.stories.jsx', title: 'Screens/Toolkit/Sessions/Detail' },
    { rel: 'design-system/src/screens/toolkit/sessions/Table.stories.jsx', title: 'Screens/Toolkit/Sessions/Sessions table' },
  ];
  const sort = [
    'Home', ['Home'],
    'Toolkit', ['Sessions', ['Sessions table', 'Detail']],
  ];
  const found = screenShelfOrderFindings(pages, sort);
  assert.ok(found.some((m) => m.includes('repeats its parent')), 'repeated parent');
  assert.ok(found.some((m) => m.includes('not Overview')), 'tab opens on Overview');
  assert.ok(found.some((m) => m.includes('before the Screen')), 'part before screen');
});

test('the real taxonomy lists the Flows root, its source folder, and no Specs root', () => {
  const tax = JSON.parse(fs.readFileSync(new URL('../storybook.taxonomy.json', import.meta.url), 'utf8'));
  assert.ok(tax.storySortOrder.includes('Flows'));
  assert.deepEqual(tax.rootSources.Flows, ['design-system/src/flows/']);
  assert.ok(tax.titlePrefixes.includes('Flows/'));
  assert.ok(!tax.storySortOrder.includes('Specs'));
  assert.ok(!('specTypeOrder' in tax));
});

test('shelf names come from the taxonomy: Screen areas, and Flow phases without the legacy area names', () => {
  const tax = JSON.parse(fs.readFileSync(new URL('../storybook.taxonomy.json', import.meta.url), 'utf8'));
  const { phases, areas } = shelfNames(tax);
  assert.deepEqual(areas, ['Home', 'Login', 'Training', 'Toolkit', 'Admin', 'Research']);
  assert.deepEqual(phases, ['Application', 'Onboarding', 'Pre-session', 'In-session', 'Post-session', 'Program Administration']);
});

test('a Flow title under an app area goes red', () => {
  const root = fixture({
    'design-system/src/flows/login/Overview.mdx': '<Meta title="Flows/Login/Overview" />\n',
    'design-system/src/flows/login/Other.mdx': '<Meta title="Flows/Login/Other" />\n',
    'design-system/src/flows/app/App.mdx': '<Meta title="Flows/App/App journey" />\n',
  });
  const found = messages(root);
  assert.ok(found.some((m) => m.includes('Overview.mdx') && m.includes('outside the Flow shelf phases')));
  assert.ok(found.some((m) => m.includes('Other.mdx') && m.includes('outside the Flow shelf phases')));
  assert.ok(found.some((m) => m.includes('App.mdx') && m.includes('Flows/<Phase>/<Scenario>/<Flow>')));
});

const PART_PAGES = [
  { rel: 'screens/toolkit/sessions/SessionsScreen.stories.jsx', title: 'Screens/Toolkit/Sessions/Overview' },
  { rel: 'screens/toolkit/sessions/Sessions.stories.jsx', title: 'Screens/Toolkit/Sessions/Overview' },
  { rel: 'screens/toolkit/sessions/StudentTable.stories.jsx', title: 'Screens/Toolkit/Sessions/Student table' },
];
const readFrom = (parts) => (rel) => parts[rel] ?? '';

test('a Part with a state story left in the sidebar goes red, and hidden states stay quiet', () => {
  const bad = partStateFindings(PART_PAGES, readFrom({
    'screens/toolkit/sessions/StudentTable.stories.jsx':
      "export default { title: 'Screens/Toolkit/Sessions/Student table', tags: ['autodocs'] };\n" +
      "export const PartPageStory = { tags: ['!dev'] };\nexport const Done = {\n    args: {},\n};\n",
  }));
  assert.equal(bad.length, 1);
  assert.ok(bad[0].includes('StudentTable.stories.jsx') && bad[0].includes('Part') && bad[0].includes('Done'));

  const good = partStateFindings(PART_PAGES, readFrom({
    'screens/toolkit/sessions/StudentTable.stories.jsx':
      "const TEST = ['!dev'];\nexport default { title: 'Screens/Toolkit/Sessions/Student table', tags: ['autodocs'], excludeStories: ['ANATOMY'] };\n" +
      "export const ANATOMY = [];\nexport const PartPageStory = { tags: ['!dev'] };\nexport const Done = {\n    tags: ['!dev'],\n};\n" +
      "const fit = (w) => ({});\nexport const FitAt1280 = { ...fit(1280), tags: TEST };\n",
    'screens/toolkit/sessions/Sessions.stories.jsx': "export default { title: 'Screens/Toolkit/Sessions/Overview', tags: ['!dev', '!autodocs'] };\nexport const Empty = {};\n",
  }));
  assert.deepEqual(good, []);
});

test('a tag list the indexer cannot read statically leaves the story visible', () => {
  const src = "const TEST = ['!dev'];\nexport default { title: 'x' };\nexport const Spread = {\n    tags: [...TEST, 'a'],\n};\nconst fit = () => ({ tags: [...TEST] });\nexport const Called = fit();\nexport const Named = {\n    tags: TEST,\n};\n";
  assert.deepEqual(visibleStoryExports(src), ['Spread', 'Called']);
});

test('a Screen states file with no !dev goes red; a meta-level !dev hides every state', () => {
  const states = "export default { title: 'Screens/Toolkit/Sessions/Overview', tags: ['!autodocs'] };\nexport const Empty = {};\n";
  const bad = partStateFindings(PART_PAGES.slice(0, 2), readFrom({ 'screens/toolkit/sessions/Sessions.stories.jsx': states }));
  assert.ok(bad.some((m) => m.includes('Screen') && m.includes('Empty')));
  assert.deepEqual(visibleStoryExports(states.replace("['!autodocs']", "['!dev', '!autodocs']")), []);
});

/** The fixture with its taxonomy's component groups replaced, and the file re-added so git sees it. */
function fixtureWithGroups(files, componentGroups, extra = {}) {
  const root = fixture(files);
  const file = path.join(root, 'storybook.taxonomy.json');
  fs.writeFileSync(file, JSON.stringify({ ...JSON.parse(fs.readFileSync(file, 'utf8')), componentGroups, ...extra }));
  execFileSync('git', ['add', '-A'], { cwd: root });
  return root;
}
const GROUPS = { 'Forms and inputs': [], Tags: ['Tag'] };

test('a component declared under its category, with a story, is green', () => {
  const root = fixtureWithGroups(
    { 'design-system/src/components/tags/Tag/Tag.stories.jsx': story('Components/Tags/Tag') },
    GROUPS,
  );
  assert.deepEqual(messages(root), []);
});

test('a component story with no category, or an unknown one, goes red', () => {
  const root = fixture({
    'design-system/src/components/tags/Bare.stories.jsx': story('Components/Bare'),
    'design-system/src/components/tags/Odd.stories.jsx': story('Components/Gadgets/Odd'),
  });
  const found = messages(root);
  assert.ok(found.some((m) => m.includes('Bare.stories.jsx') && m.includes('outside every component category')));
  assert.ok(found.some((m) => m.includes('Odd.stories.jsx') && m.includes('outside every component category')));
});

test('a component folder with a story but no componentGroups entry goes red', () => {
  const root = fixtureWithGroups(
    { 'design-system/src/components/tags/Badge/Badge.stories.jsx': story('Components/Tags/Badge') },
    GROUPS,
  );
  const found = messages(root);
  assert.ok(found.some((m) => m.includes('components/tags/Badge/') && m.includes('not listed under "Tags"')));
  assert.ok(found.some((m) => m.includes('Tags lists "Tag"') && m.includes('no story')));
});

test('a componentGroups entry with no story goes red', () => {
  const root = fixtureWithGroups({}, { 'Forms and inputs': ['Ghost'], Tags: [] });
  assert.ok(messages(root).some((m) => m.includes('Forms and inputs lists "Ghost"') && m.includes('no story')));
});

test('a part kept in its parent folder counts as a story for its own entry', () => {
  const root = fixtureWithGroups(
    {
      'design-system/src/components/tags/Tag/Tag.stories.jsx': story('Components/Tags/Tag'),
      'design-system/src/components/tags/Tag/TagGroup.stories.jsx': story('Components/Tags/Tag group'),
    },
    { 'Forms and inputs': [], Tags: ['Tag', 'Tag group'] },
  );
  assert.deepEqual(messages(root), []);
});

test('a component page titled as a chart, a pattern or an AI part goes red; Waterfall beside Waterfall chart does not', () => {
  const root = fixtureWithGroups(
    {
      'design-system/src/components/tags/Bar/Bar.stories.jsx': story('Components/Tags/Bar chart'),
      'design-system/src/components/tags/Wizard/Wizard.stories.jsx': story('Components/Tags/Wizard'),
      'design-system/src/components/tags/Waterfall/Waterfall.stories.jsx': story('Components/Tags/Waterfall'),
      'design-system/src/components/tags/Suggest/Suggest.stories.jsx': story('Components/Tags/AI message'),
      'design-system/src/storybook-docs/charts/Bar.mdx': "{/* */}\nexport default { title: 'Data visualizations/Bar chart' };\n",
      'design-system/src/storybook-docs/charts/Waterfall.stories.jsx': story('Data visualizations/Waterfall chart'),
      'design-system/src/storybook-docs/patterns/Wizard.stories.jsx': story('Patterns/Wizard'),
      'design-system/src/components/ai/AiMessage.stories.jsx': story('AI UI/Components/AI message'),
    },
    { 'Forms and inputs': [], Tags: ['Bar chart', 'Wizard', 'Waterfall', 'AI message'] },
  );
  const clash = messages(root).filter((m) => m.includes('the name of'));
  assert.ok(clash.some((m) => m.includes('Bar.stories.jsx') && m.includes('a chart')), clash.join('\n'));
  assert.ok(clash.some((m) => m.includes('Wizard.stories.jsx') && m.includes('a pattern')));
  assert.ok(clash.some((m) => m.includes('Suggest.stories.jsx') && m.includes('an AI UI component')));
  assert.ok(!clash.some((m) => m.includes('Waterfall.stories.jsx')));
});

test('a name in the sidebar sort that no visible page has is red, and a hidden story does not count as one', () => {
  const order = ['Components', ['Tags', ['Tag', 'Moved tag', '*'], 'Forms and inputs'], 'Flows', '*'];
  const titles = new Set(['Components/Tags/Tag', 'Components/Forms and inputs/Field']);
  assert.deepEqual(sortEntriesWithNoPage(order, titles), ['Components/Tags/Moved tag']);

  const hidden = fixture({
    'design-system/src/components/tags/Chip.stories.jsx': "export default {\n    title: 'Components/Tags/Chip',\n    tags: ['!dev', '!autodocs'],\n};\n",
  });
  const found = (root) => run({ repoRoot: root }).map((f) => f.message).filter((m) => m.includes(NO_PAGE));
  assert.ok(found(hidden).some((m) => m.includes('"Components/Tags"')), found(hidden).join('\n'));
  const shown = fixture({ 'design-system/src/components/tags/Chip.stories.jsx': story('Components/Tags/Chip') });
  assert.deepEqual(found(shown), []);
});

test('a story titled beneath a docs page is red, hidden or not; one titled beside it is green', () => {
  const page = { rel: 'a.mdx', title: 'Patterns/Forms' };
  const story = (title) => ({ rel: 'a.stories.jsx', title });
  assert.deepEqual(wrappedPageFindings({ pages: [page, story('Patterns/Forms examples'), story('Patterns/Forms')] }), []);
  // A page attached to its stories is one sidebar entry whatever sits beneath it.
  assert.deepEqual(wrappedPageFindings({ pages: [{ ...page, storiesFile: 'b.stories.jsx' }, story('Patterns/Forms/Examples')] }), []);
  const [message] = wrappedPageFindings({ pages: [page, story('Patterns/Forms/Examples')] });
  assert.match(message, /makes "Patterns\/Forms" a folder/);
  assert.match(message, /Title it "Patterns\/Forms examples"/);
});
