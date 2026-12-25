import assert from 'node:assert/strict';
import test from 'node:test';

import { importsIn, plan } from './changed-stories.mjs';

const src = (file) => `design-system/src/${file}`;
const STORIES = [
  'components/tags/Tag/Tag.stories.jsx',
  'components/tags/TagInput/TagInput.stories.jsx',
  'components/containers/Page/Page.stories.jsx',
  'dataviz/comparison/BarChart/BarChart.stories.jsx',
  'screens/admin/tutors/Tutors.stories.jsx',
  'screens/admin/sessions/Sessions.stories.jsx',
  'screens/home/home/Home.stories.jsx',
  'storybook-docs/patterns/Forms.stories.jsx',
].map(src);

test('a component runs its own stories and not a neighbor whose name starts the same', () => {
  assert.deepEqual(plan([src('components/tags/Tag/Tag.scss')], STORIES), {
    run: [src('components/tags/Tag/Tag.stories.jsx')],
    uncovered: [],
  });
});

test('a flow runs the screens that show it', () => {
  assert.deepEqual(plan([src('flows/admin/tutors/TutorsPage.jsx')], STORIES).run, [
    src('screens/admin/tutors/Tutors.stories.jsx'),
  ]);
  assert.deepEqual(plan([src('flows/home/HomePage.jsx')], STORIES).run, [src('screens/home/home/Home.stories.jsx')]);
});

test('a file every story leans on is named as uncovered', () => {
  const wide = [
    src('lib/onePress.js'),
    src('tokens/color.css'),
    src('dataviz/PlusChart.jsx'),
    src('flows/shared/agentReview.js'),
    src('components/_internal/Thing/Thing.jsx'),
    '.storybook/preview.jsx',
  ];
  assert.deepEqual(plan(wide, STORIES), { run: [], uncovered: wide });
});

test('a component with no stories is uncovered too', () => {
  const file = src('components/tags/NewTag/NewTag.jsx');
  assert.deepEqual(plan([file], STORIES).uncovered, [file]);
});

test('unit tests, prose and files outside the design system ask for no stories', () => {
  assert.deepEqual(plan([src('components/tags/Tag/Tag.test.jsx'), 'docs/a.md', 'scripts/b.mjs'], STORIES), {
    run: [],
    uncovered: [],
  });
});

test('a changed story runs itself; a deleted one asks for nothing to run', () => {
  assert.deepEqual(plan([src('storybook-docs/patterns/Forms.stories.jsx')], STORIES).run, [
    src('storybook-docs/patterns/Forms.stories.jsx'),
  ]);
  assert.deepEqual(plan([src('components/tags/Gone/Gone.stories.jsx')], STORIES).run, []);
});

test('a story kept elsewhere runs when it imports the flow that changed', () => {
  // #4503 re-sorted the tutor list, and only the batch ran the One press stories that press its rows.
  const press = src('components/containers/OnePressSends.stories.jsx');
  const importsOf = (story) =>
    story === press ? importsIn(press, "import TutorsFlow from '@/flows/admin/tutors/TutorsFlow.jsx';") : [];
  const run = (file) => plan([src(file)], [...STORIES, press], importsOf).run;

  assert.deepEqual(run('flows/admin/tutors/useTutorsSession.js'), [press, src('screens/admin/tutors/Tutors.stories.jsx')]);
  assert.deepEqual(run('flows/admin/sessions/SessionsPage.jsx'), [src('screens/admin/sessions/Sessions.stories.jsx')]);
});

test('imports are read by alias, by relative path and across lines, and packages are left out', () => {
  const text = `import {
    A,
  } from '@/flows/home/HomePage.jsx';
  import B from '../tags/Tag/Tag.jsx';
  import { fn } from 'storybook/test';`;
  assert.deepEqual(importsIn(src('components/containers/X.stories.jsx'), text), [
    src('flows/home/HomePage.jsx'),
    src('components/tags/Tag/Tag.jsx'),
  ]);
});
