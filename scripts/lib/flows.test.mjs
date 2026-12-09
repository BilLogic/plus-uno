/**
 * The flow model and its agent views, on a fixture tree: the Screens a flow
 * has and in what order, what each is built from, the patterns a step
 * declares, and what is reported when the source is not the shape expected.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { buildFlows, flowArtifacts, flowIndexEntries, flowProblems, nearestFlow, purposeOf, renderFlowView } from './flows.mjs';

const DIR = 'design-system/src/flows/area/demo';
const PATTERNS = ['Forms', 'Errors', 'AI suggests, you decide'];

const FILES = {
  [`${DIR}/Demo.stories.jsx`]: `import DemoFlow from './DemoFlow.jsx';

/**
 * Area › Demo: a two-Screen walk for the tests. Answers live in memory.
 *
 * Run: npx vitest run something
 */
export default { title: 'Flows/Area/Demo', component: DemoFlow };

export const WholeFlow = {};
`,
  [`${DIR}/DemoFlow.jsx`]: `import { Button } from '@/components';
import { Frame, Page } from '@/templates';
import { STEPS } from './steps.js';

export const FLOW_PATTERNS = ['Errors'];
const DemoFlow = () => <Frame><Page><Button text="Next" /></Page></Frame>;
export default DemoFlow;
`,
  [`${DIR}/steps.js`]: `import OneStep from './OneStep.jsx';
export const STEPS = [OneStep];
`,
  [`${DIR}/OneStep.jsx`]: `import { TextField } from '@/components';
import { helper } from './helper.js';
import Row from './Row.jsx';
const OneStep = { id: 'one', patterns: ['Forms', 'AI suggests, you decide'], Screen: () => <TextField label="x" /> };
export default OneStep;
`,
  [`${DIR}/Row.jsx`]: `import { Table } from '@/templates';
export default () => <Table />;
`,
  [`${DIR}/helper.js`]: `export const helper = 1;\n`,
  [`${DIR}/OneStep.fixtures.js`]: `import { Avatar } from '@/components';\nexport const f = Avatar;\n`,
  [`${DIR}/One.stories.jsx`]: `import DemoFlow from './DemoFlow.jsx';
export default { title: 'Flows/Area/Demo/One', component: DemoFlow, args: { initialScreen: 'one' } };
export const Default = {};
export const Invalid = {};
`,
  // Not a step, so it follows the steps whatever its name sorts as; it declares nothing.
  [`${DIR}/Another.stories.jsx`]: `import DemoFlow from './DemoFlow.jsx';
export default { title: 'Flows/Area/Demo/Another', component: DemoFlow, args: { initialScreen: 'another' } };
export const Default = {};
`,
  [`${DIR}/AnotherConfirmation.jsx`]: `import { Modal } from '@/templates';
import { Button } from '@/components';
export default () => <Modal><Button text="ok" /></Modal>;
`,
  // A stub: draws nothing yet.
  [`${DIR}/Stub.stories.jsx`]: `import DemoFlow from './DemoFlow.jsx';
export default { title: 'Flows/Area/Demo/Stub', component: DemoFlow, args: { initialScreen: 'stub' } };
export const Default = {};
`,
  [`${DIR}/StubStep.jsx`]: `const StubScreen = () => null;
export default { id: 'stub', patterns: [], Screen: StubScreen };
`,
};

function fixture(t, files = FILES) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'flows-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  for (const [rel, src] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    fs.writeFileSync(path.join(root, rel), src);
  }
  return root;
}

const build = (t, files) => buildFlows(fixture(t, files), { patternNames: PATTERNS });
const screenNamed = (flow, name) => flow.screens.find((s) => s.name === name);

test('a flow is found by its whole-flow story, with its area, name and purpose', (t) => {
  const [flow] = build(t);
  assert.equal(flow.name, 'Demo');
  assert.equal(flow.area, 'Area');
  assert.equal(flow.title, 'Flows/Area/Demo');
  assert.equal(flow.source, DIR);
  assert.equal(flow.purpose, 'Area › Demo: a two-Screen walk for the tests. Answers live in memory.');
  assert.deepEqual(flow.problems, []);
});

test('Screens run in steps order, then the rest', (t) => {
  const [flow] = build(t);
  assert.deepEqual(flow.screens.map((s) => s.name), ['One', 'Another', 'Stub']);
  assert.deepEqual(screenNamed(flow, 'One').states, ['Default', 'Invalid']);
  assert.equal(screenNamed(flow, 'One').id, 'one');
});

test('a Screen lists its own components and the templates with the Flow frame\'s', (t) => {
  const [flow] = build(t);
  const one = screenNamed(flow, 'One');
  const another = screenNamed(flow, 'Another');
  // Own file and a local import of it; never a fixtures or play file, nor the Flow frame's components.
  assert.deepEqual(one.templates, ['Frame', 'Page', 'Table']);
  assert.deepEqual(one.components, ['TextField']);
  assert.deepEqual(another.templates, ['Frame', 'Modal', 'Page']);
  assert.deepEqual(another.components, ['Button']);
  assert.equal(one.source, `${DIR}/OneStep.jsx`);
  assert.deepEqual(flow.frame, { file: `${DIR}/DemoFlow.jsx`, templates: ['Frame', 'Page'], components: ['Button'] });
});

test('patterns are what a step declares, never inferred', (t) => {
  const [flow] = build(t);
  assert.deepEqual(screenNamed(flow, 'One').patterns, ['Forms', 'AI suggests, you decide']);
  assert.equal(screenNamed(flow, 'Another').patterns, null, 'nothing declared is null, not an empty list');
  assert.deepEqual(screenNamed(flow, 'Stub').patterns, [], 'a declared empty list is kept');
  assert.deepEqual(flow.patterns, ['Errors']);
});

test('a pattern that is not a pattern here is a problem naming the file that declares it', (t) => {
  const files = { ...FILES, [`${DIR}/OneStep.jsx`]: FILES[`${DIR}/OneStep.jsx`].replace("'Forms'", "'Formz'") };
  const [flow] = build(t, files);
  assert.deepEqual(flow.problems.map((p) => p.file), [`${DIR}/OneStep.jsx`]);
  assert.match(flow.problems[0].message, /"Formz"/);
  const flowLevel = build(t, { ...FILES, [`${DIR}/DemoFlow.jsx`]: FILES[`${DIR}/DemoFlow.jsx`].replace("'Errors'", "'Oops'") })[0];
  assert.deepEqual(flowLevel.problems.map((p) => p.file), [`${DIR}/DemoFlow.jsx`]);
});

test('a Screen story with no matching source file is a problem naming the story file', (t) => {
  const files = { ...FILES };
  delete files[`${DIR}/AnotherConfirmation.jsx`];
  const [flow] = build(t, files);
  assert.deepEqual(flow.problems.map((p) => p.file), [`${DIR}/Another.stories.jsx`]);
  assert.match(flow.problems[0].message, /no \.jsx file/);
  assert.equal(screenNamed(flow, 'Another').source, null);
});

test('a Screen story with several matching source files is a problem naming the story file, not a first match', (t) => {
  const [flow] = build(t, { ...FILES, [`${DIR}/AnotherHelper.jsx`]: 'export default () => null;\n' });
  assert.deepEqual(flow.problems.map((p) => p.file), [`${DIR}/Another.stories.jsx`]);
  assert.match(flow.problems[0].message, /2 files start with "Another"/);
  assert.equal(screenNamed(flow, 'Another').source, null);
});

test('a Screen the Flow component draws itself has the Flow file as its source, when the Flow names its id', (t) => {
  const files = { ...FILES };
  delete files[`${DIR}/AnotherConfirmation.jsx`];
  files[`${DIR}/DemoFlow.jsx`] = files[`${DIR}/DemoFlow.jsx`].replace('const DemoFlow', "export const SCREENS = ['one', 'another'];\nconst DemoFlow");
  const [flow] = build(t, files);
  assert.deepEqual(flow.problems, []);
  const another = screenNamed(flow, 'Another');
  assert.equal(another.source, `${DIR}/DemoFlow.jsx`);
  assert.equal(another.inFlowFile, true);
  assert.deepEqual(another.components, []);
  assert.deepEqual(another.templates, ['Frame', 'Page']);
  assert.match(renderFlowView(flow), /### 2\. Another[\s\S]*?- \*\*Source:\*\* `design-system\/src\/flows\/area\/demo\/DemoFlow\.jsx` \(the Flow component draws this Screen\)[\s\S]*?- \*\*Components:\*\* the Flow frame's, above/);
});

test('a Screen story that names no screen id is the Flow\'s opening Screen, drawn by the Flow component', (t) => {
  const files = { ...FILES };
  delete files[`${DIR}/AnotherConfirmation.jsx`];
  files[`${DIR}/Another.stories.jsx`] = files[`${DIR}/Another.stories.jsx`].replace(", args: { initialScreen: 'another' }", '');
  const [flow] = build(t, files);
  assert.deepEqual(flow.problems, []);
  assert.equal(screenNamed(flow, 'Another').source, `${DIR}/DemoFlow.jsx`);
});

test('what a Flow draws through a file shared by its area counts as the Flow frame\'s; another flow\'s files do not', (t) => {
  const [flow] = build(t, {
    ...FILES,
    [`${DIR}/DemoFlow.jsx`]: `import { Button } from '@/components';
import Shell from '../Shell.jsx';
import Other from '../other/OtherFlow.jsx';
const DemoFlow = () => <Shell><Button text="Next" /><Other /></Shell>;
export default DemoFlow;
`,
    'design-system/src/flows/area/Shell.jsx': `import { FooterActions } from '@/components';
import { Frame, Page } from '@/templates';
export default ({ children }) => <Frame><Page>{children}<FooterActions /></Page></Frame>;
`,
    'design-system/src/flows/area/other/OtherFlow.jsx': `import { Table } from '@/templates';
export default () => <Table />;
`,
  });
  assert.deepEqual(flow.frame.templates, ['Frame', 'Page']);
  assert.deepEqual(flow.frame.components, ['Button', 'FooterActions']);
  assert.match(renderFlowView(flow), /main template `Frame`/);
});

test('what a Flow draws through a file in flows/shared/ counts as the Flow frame\'s', (t) => {
  const [flow] = build(t, {
    ...FILES,
    [`${DIR}/DemoFlow.jsx`]: `import { Button } from '@/components';
import FlowShell from '../../shared/FlowShell.jsx';
const DemoFlow = () => <FlowShell><Button text="Next" /></FlowShell>;
export default DemoFlow;
`,
    'design-system/src/flows/shared/FlowShell.jsx': `import { FooterActions } from '@/components';
import { Frame, Page } from '@/templates';
export default ({ children }) => <Frame><Page>{children}<FooterActions /></Page></Frame>;
`,
  });
  assert.deepEqual(flow.frame.templates, ['Frame', 'Page']);
  assert.deepEqual(flow.frame.components, ['Button', 'FooterActions']);
  assert.match(renderFlowView(flow), /main template `Frame`/);
});

test('a Flow whose frame draws another Flow\'s frame is a journey; one that only borrows its data is not', (t) => {
  const WALK = 'design-system/src/flows/area/walk';
  const NOTE = 'design-system/src/flows/area/note';
  const flows = build(t, {
    ...FILES,
    [`${NOTE}/Note.stories.jsx`]: `import NoteFlow from './NoteFlow.jsx';
export default { title: 'Flows/Area/Note', component: NoteFlow };
export const WholeFlow = {};
`,
    [`${NOTE}/NoteFlow.jsx`]: `import { Page } from '@/templates';
import { PATTERNS } from './fixtures.js';
export default () => <Page>{PATTERNS.length}</Page>;
`,
    [`${NOTE}/fixtures.js`]: `import { FLOW_PATTERNS as PATTERNS } from '../demo/DemoFlow.jsx';
export { PATTERNS };
`,
    [`${WALK}/Walk.stories.jsx`]: `import WalkFlow from './WalkFlow.jsx';
export default { title: 'Flows/Area/Walk', component: WalkFlow };
export const WholeFlow = {};
`,
    [`${WALK}/WalkFlow.jsx`]: `import Steps from './Steps.jsx';
const WalkFlow = () => <Steps />;
export default WalkFlow;
`,
    // Through a file of its own, as a journey that keeps its views in one place does.
    [`${WALK}/Steps.jsx`]: `import DemoFlow from '../demo/DemoFlow.jsx';
export default () => <DemoFlow />;
`,
  });
  assert.deepEqual(flows.map((f) => [f.name, f.journey]), [['Demo', false], ['Note', false], ['Walk', true]]);
  assert.deepEqual(flowIndexEntries(flows).map((e) => e.journey), [false, false, true]);
});

test('a Screen that draws nothing yet reads as not built', (t) => {
  const [flow] = build(t);
  assert.equal(screenNamed(flow, 'Stub').built, false);
  assert.equal(screenNamed(flow, 'One').built, true);
  assert.match(renderFlowView(flow), /### 2\. Another[\s\S]*### 3\. Stub[\s\S]*- \*\*Components:\*\* Body not built yet/);
});

test('namespace imports and re-exports are read', (t) => {
  const [flow] = build(t, {
    ...FILES,
    [`${DIR}/OneStep.jsx`]: `import * as C from '@/components';
import { Row } from './index.js';
export default { id: 'one', Screen: () => <C.Select><Row /></C.Select> };
`,
    [`${DIR}/index.js`]: `export { default as Row } from './Row.jsx';\n`,
  });
  const one = screenNamed(flow, 'One');
  assert.deepEqual(one.components, ['Select']);
  assert.deepEqual(one.templates, ['Frame', 'Page', 'Table']);
});

test('no flows folder means no flows', (t) => {
  assert.deepEqual(buildFlows(fixture(t, {}), { patternNames: PATTERNS }), []);
});

test('a docs page under Flows/<Area>/ is never indexed as a Flow', (t) => {
  const root = fixture(t, {
    ...FILES,
    [`${DIR}/Overview.mdx`]: "import { Meta } from '@storybook/addon-docs/blocks';\n<Meta title=\"Flows/Area/Overview\" />\n# Overview\n",
    [`${DIR}/KeyFlows.mdx`]: "import { Meta } from '@storybook/addon-docs/blocks';\n<Meta title=\"Flows/Area/Key flows\" />\n# Key flows\n",
    [`${DIR}/DocStory.stories.jsx`]: "export default { title: 'Flows/Area/DocStory', tags: ['autodocs'], parameters: { docs: { page: () => null } } };\nexport const Doc = {};\n",
  });
  const flows = buildFlows(root, { patternNames: PATTERNS });
  const titles = flows.map((f) => f.title);
  assert.deepEqual(titles, ['Flows/Area/Demo']);
  assert.equal(titles.includes('Flows/Area/Overview'), false);
  assert.equal(titles.includes('Flows/Area/Key flows'), false);
  assert.equal(titles.includes('Flows/Area/DocStory'), false);
});

test('the view leads with a summary, shows patterns with their guide pointer, and points each Screen at the Flow frame', (t) => {
  const [flow] = build(t);
  const view = renderFlowView(flow);
  assert.match(view, /^<!-- DO NOT EDIT BY HAND\. Generated by npm run generate:flow-views -->/);
  assert.match(view, /^# Demo$/m);
  assert.match(view, /\*\*Summary:\*\* main template `Frame`; patterns the Flow declares: Errors \(`ds guide errors`\); 3 Screens\./);
  assert.match(view, /\*\*Patterns:\*\* Forms \(`ds guide forms`\), AI suggests, you decide \(`ds guide ai-suggests-you-decide`\)/);
  assert.match(view, /\*\*Patterns:\*\* not declared/);
  assert.match(view, /\*\*Patterns:\*\* none \(declared\)/);
  assert.match(view, /\*\*Plus the Flow frame:\*\* `Button` \(see Flow frame above\)/);
  assert.doesNotMatch(view, /\bshell\b/i);
});

test('the index entry carries the purpose and each Screen\'s templates and declared patterns', (t) => {
  const entries = flowIndexEntries(build(t));
  assert.equal(entries[0].purpose, 'Area › Demo: a two-Screen walk for the tests. Answers live in memory.');
  assert.deepEqual(entries[0].patterns, ['Errors']);
  assert.deepEqual(entries[0].templates, ['Frame', 'Page']);
  assert.deepEqual(entries[0].components, ['Button']);
  assert.deepEqual(entries[0].screens[0], { name: 'One', id: 'one', templates: ['Frame', 'Page', 'Table'], components: ['TextField'], patterns: ['Forms', 'AI suggests, you decide'] });
  assert.equal(entries[0].view, 'design-system/agent-views/flows/Area/Demo.md');
});

test('artifacts are one view per flow and an index of them', (t) => {
  const artifacts = flowArtifacts(fixture(t), { patternNames: PATTERNS });
  assert.deepEqual(artifacts.map((a) => a.file), [
    'design-system/agent-views/flows/Area/Demo.md',
    'design-system/agent-views/flows/index.md',
  ]);
  assert.match(artifacts[1].content, /\[Demo\]\(Area\/Demo\.md\)/);
  assert.deepEqual(flowProblems(build(t)), []);
});

test('the purpose is the comment directly above the default export, whatever comments come before it', () => {
  const src = `/**\n * A wrapper that holds state.\n */\nconst Walk = () => null;\n\n/**\n * Area › Demo: one page\n * for the tests.\n *\n * Run: npx vitest\n */\nexport default { title: 'Flows/Area/Demo' };\n`;
  assert.equal(purposeOf(src), 'Area › Demo: one page for the tests.');
  assert.equal(purposeOf(`/** A wrapper. */\nconst Walk = () => null;\n\nexport default { title: 'Flows/Area/Demo' };\n`), null);
});

const entry = (name, purpose, parts, patterns = null) => ({ name, purpose, parts, patterns, screens: [] });
const SHELL = ['Frame', 'Page', 'Button'];
const FLOWS = [
  entry('Steps', 'A tutor answers a survey one step at a time.', [...SHELL, 'ProgressTracker', 'RadioGroup', 'TextArea', 'Fieldset'], ['Forms']),
  entry('List', 'A supervisor reads every tutor in a table.', [...SHELL, 'Table', 'DynamicTable', 'EmptyState', 'Tabs']),
  entry('Everything', 'A settings area with every kind of control.', [...SHELL, 'ProgressTracker', 'Table', 'Tabs', 'Avatar', 'Icon', 'Link', 'Modal', 'Tooltip', 'Toggle', 'Select', 'Card', 'Heading', 'StatusTag', 'FileUpload']),
];
const STEPS_KIT = { parts: ['Frame', 'ProgressTracker', 'RadioGroup', 'TextArea', 'Fieldset'], patterns: ['Forms'] };

test('the nearest flow is the one the brief words and the kit both point at', () => {
  const steps = nearestFlow({ brief: 'build a survey a tutor answers in steps', ...STEPS_KIT }, FLOWS);
  assert.equal(steps.flow.name, 'Steps');
  assert.deepEqual(steps.shares, ['Frame', 'ProgressTracker', 'RadioGroup', 'TextArea', 'Fieldset', 'Forms']);
  assert.equal(nearestFlow({ brief: 'build a table of tutors for a supervisor', parts: ['Page', 'Table', 'DynamicTable', 'EmptyState'], patterns: [] }, FLOWS).flow.name, 'List');
});

test('a brief that all but names a flow gets it on its words alone, and a flow answers to its area', () => {
  const far = { parts: ['Toggle', 'SettingRow', 'NotificationItem', 'Checkbox', 'Switch'], patterns: [] };
  assert.equal(nearestFlow({ brief: 'build a survey a tutor answers one step at a time', ...far }, FLOWS).flow.name, 'Steps');
  assert.equal(nearestFlow({ brief: 'build a survey', ...far }, FLOWS), null, 'one shared word is not a named flow');
  const table = { parts: ['Page', 'Table', 'DynamicTable', 'EmptyState'], patterns: [] };
  assert.equal(nearestFlow({ brief: 'build an admin page', ...table }, FLOWS), null);
  assert.equal(nearestFlow({ brief: 'build an admin page', ...table }, [FLOWS[0], { ...FLOWS[1], area: 'Admin' }, FLOWS[2]]).flow.name, 'List');
});

test('a flow must pass both readings: the right parts under other words, or a few right words over other parts, get no flow', () => {
  assert.equal(nearestFlow({ brief: 'build an invoice download screen', ...STEPS_KIT }, FLOWS), null);
  assert.equal(nearestFlow({ brief: 'build a page a tutor opens from the sidebar', parts: ['Toggle', 'SettingRow', 'NotificationItem', 'Checkbox', 'Switch'], patterns: [] }, FLOWS), null);
  assert.equal(nearestFlow({ brief: 'build a chart of what tutors did over a month', parts: ['Frame', 'Page', 'Button', 'LineChart', 'Banner'], patterns: ['Loading'] }, FLOWS), null);
  assert.equal(nearestFlow({ brief: 'build a table of tutors', parts: ['Table'], patterns: [] }, []), null);
});

test('a brief whose words are split between flows gets no flow, even when the kit matches', () => {
  const flows = [
    { ...entry('Survey', 'A tutor answers survey questions.', [...SHELL, 'ProgressTracker', 'RadioGroup', 'TextArea'], ['Forms']), area: 'Feedback' },
    { ...entry('Review', 'A supervisor evaluates student progress.', [...SHELL, 'Table', 'DynamicTable', 'EmptyState']), area: 'Admin' },
    entry('Other', 'Account settings.', [...SHELL]),
  ];
  const kit = { parts: ['Frame', 'ProgressTracker', 'RadioGroup', 'TextArea'], patterns: ['Forms'] };
  assert.equal(nearestFlow({ brief: 'a supervisor evaluates a student feedback survey', ...kit }, flows), null);
  assert.equal(nearestFlow({ brief: 'a tutor answers a feedback survey', ...kit }, flows)?.flow?.name, 'Survey');
});

test('a brief that reads about as well on a Flow and the journey that strings it in gets the Flow, not the journey', () => {
  const LOGIN = [...SHELL, 'TextField', 'Checkbox', 'Link'];
  const logIn = { ...entry('Log in', 'A tutor logs in with an email.', LOGIN, ['Forms']), area: 'Login', screens: [{ name: 'Password' }], journey: false };
  const journey = { ...entry('Journey', 'A tutor logs in with an email and a password, accepts the terms, or tries a demo.', [...LOGIN, 'Modal', 'Banner'], ['Forms']), area: 'Login', screens: [], journey: true };
  const kit = { parts: ['Frame', 'Page', 'TextField', 'Checkbox'], patterns: ['Forms'] };
  const brief = 'build a login page where a tutor enters an email and password';
  assert.equal(nearestFlow({ brief, ...kit }, [journey, logIn])?.flow.name, 'Log in');
  // Two Flows as specific as each other: the one that reads better keeps the brief, whatever their names.
  const logInByWords = { ...logIn, purpose: 'A tutor logs in with an email and a password.', screens: [] };
  const terms = { ...entry('Accept terms', 'A tutor sets a password and accepts the terms.', LOGIN, ['Forms']), area: 'Login', screens: [{ name: 'Email' }], journey: false };
  assert.equal(nearestFlow({ brief, ...kit }, [terms, journey, logInByWords])?.flow.name, 'Log in');
  // Read well ahead, the journey keeps the brief.
  assert.equal(nearestFlow({ brief: 'build a login page where a tutor enters a password, accepts the terms, or tries a demo', ...kit }, [journey, logIn])?.flow.name, 'Journey');
});

// The lookup's own pages, in small: the corpus a part's and a word's rarity is read from, which Flows never move.
const CORPUS = {
  pages: [
    ['Page', 'Section', 'Button', 'Heading'],
    ['Page', 'Table', 'DynamicTable', 'EmptyState', 'Button'],
    ['Page', 'Modal', 'Button', 'Banner'],
    ['Page', 'Section', 'TextField', 'Select', 'Fieldset'],
  ],
  docs: [
    'A table lists rows: a student, a tutor or a session per row, with filters and sorting.',
    'An avatar shows a student or a tutor by their picture or initials.',
    'A form collects answers, with a label on each field and an error under it.',
    'A modal confirms one decision before it is made.',
    'A tag names a status: a session that is due, a student who is absent.',
    'A button starts an action.',
  ],
};
const twoScreens = (extra = []) => ({
  name: 'Steps',
  area: 'Feedback',
  purpose: 'A tutor answers a survey one step at a time.',
  templates: ['Frame', 'Page'],
  components: ['Button'],
  patterns: null,
  screens: [
    { name: 'Questions', templates: ['Frame', 'Page'], components: ['ProgressTracker', 'RadioGroup', 'TextArea', 'Fieldset'], patterns: ['Forms'] },
    ...extra,
  ],
  get parts() { return [...new Set([...this.templates, ...this.components, ...this.screens.flatMap((s) => [...s.templates, ...s.components])])].sort(); },
});
const SURVEY = { brief: 'build a survey a tutor answers in steps', ...STEPS_KIT };
const others = FLOWS.slice(1);

test('a Flow that grows keeps its score for a brief it answered: a new Screen, or new parts, never lowers it', () => {
  const before = nearestFlow(SURVEY, [twoScreens(), ...others], CORPUS);
  assert.equal(before?.flow.name, 'Steps');
  const done = { name: 'Done', templates: ['Frame', 'Modal'], components: ['Banner', 'Avatar', 'Heading', 'Link', 'Tooltip'], patterns: null };
  const grown = nearestFlow(SURVEY, [twoScreens([done]), ...others], CORPUS);
  assert.equal(grown?.flow.name, 'Steps');
  assert.ok(grown.score >= before.score, `a new Screen lowered the score from ${before.score} to ${grown.score}`);

  const onePage = nearestFlow(SURVEY, FLOWS, CORPUS);
  const more = nearestFlow(SURVEY, [{ ...FLOWS[0], parts: [...FLOWS[0].parts, 'Avatar', 'Tooltip', 'Link', 'Heading', 'Banner'] }, ...others], CORPUS);
  assert.equal(more?.flow.name, 'Steps');
  assert.ok(more.score >= onePage.score, `new parts lowered the score from ${onePage.score} to ${more.score}`);
});

test('an unrelated Flow added beside the others changes no existing Flow\'s score', () => {
  const before = nearestFlow(SURVEY, FLOWS, CORPUS);
  const billing = { ...entry('Invoices', 'An admin pays invoices and downloads receipts.', [...SHELL, 'Table', 'Select', 'Modal']), area: 'Billing' };
  const after = nearestFlow(SURVEY, [...FLOWS, billing], CORPUS);
  assert.equal(after?.flow.name, 'Steps');
  assert.equal(after.score, before.score);
  assert.equal(after.wordShare, before.wordShare);
});

test('a student-roster brief gets no Flow that only shares the word student', () => {
  // Only Reflection says "student" here, the case where a weight read from the Flows made that one word decide.
  const flows = [
    { ...entry('Reflection', "The tutor's three-step reflection form for one past session: session information, students, wrap-up.", [...SHELL, 'ProgressTracker', 'RadioGroup', 'TextArea', 'Avatar', 'Table'], ['Forms']), area: 'Toolkit' },
    { ...entry('Report', 'The form a tutor sends a supervisor when a session did not happen.', [...SHELL, 'Checkbox', 'TextArea', 'Modal']), area: 'Toolkit' },
    { ...entry('Tutor', "The tutor's landing page after logging in: next session countdown, day timeline and the next five days.", [...SHELL, 'Card', 'Heading', 'StatusTag']), area: 'Home' },
    { ...entry('Lessons', "The tutor's training catalog: every lesson a supervisor assigned, with tabs for the ones to do and the ones done.", [...SHELL, 'Tabs', 'Card', 'ProgressBar', 'Table']), area: 'Training' },
  ];
  const kit = { parts: ['Frame', 'Page', 'Table', 'DynamicTable', 'Avatar', 'StatusTag', 'EmptyState'], patterns: [] };
  const got = nearestFlow({ brief: "build a student roster for a supervisor with each student's tutor and session times", ...kit }, flows, CORPUS);
  assert.equal(got, null, `got ${got?.flow.name}`);
});
