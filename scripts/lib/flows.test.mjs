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

test('a Screen on the area shelf is indexed, its code read from the flow folder its component lives in', (t) => {
  const root = fixture(t, {
    ...FILES,
    'design-system/src/screens/area/demo/DemoScreen.stories.jsx': "import DemoFlow from '@/flows/area/demo/DemoFlow.jsx';\n\n/** Area › Demo screen: the page on its shelf. */\nexport default { title: 'Screens/Area/Demo screen', component: DemoFlow, tags: ['autodocs'], parameters: { docs: { page: () => null } } };\nexport const Doc = {};\n",
    'design-system/src/screens/Overview.mdx': "import { Meta } from '@storybook/addon-docs/blocks';\n<Meta title=\"Screens/Overview\" />\n# Overview\n",
  });
  const flows = buildFlows(root, { patternNames: PATTERNS });
  const shelf = flows.find((f) => f.title === 'Screens/Area/Demo screen');
  assert.ok(shelf, flows.map((f) => f.title).join(', '));
  assert.equal(shelf.area, 'Area');
  assert.equal(shelf.name, 'Demo screen');
  assert.equal(shelf.source, DIR);
  assert.equal(shelf.frame.file, `${DIR}/DemoFlow.jsx`);
  assert.deepEqual(shelf.problems, []);
  assert.equal(flows.some((f) => f.title === 'Screens/Overview'), false);
});

test('a Flow on its phase shelf is indexed even though its story is a docs page; an area docs page still is not', (t) => {
  const root = fixture(t, {
    ...FILES,
    'design-system/src/flows/pre-session/CallOff.stories.jsx': "import DemoFlow from '@/flows/area/demo/DemoFlow.jsx';\nexport default { title: 'Flows/Pre-session/Call off a session', component: DemoFlow, tags: ['autodocs'], parameters: { docs: { page: () => null } } };\nexport const Walk = {};\n",
    [`${DIR}/DocStory.stories.jsx`]: "export default { title: 'Flows/Area/DocStory', tags: ['autodocs'], parameters: { docs: { page: () => null } } };\nexport const Doc = {};\n",
  });
  const flows = buildFlows(root, { patternNames: PATTERNS });
  const phase = flows.find((f) => f.title === 'Flows/Pre-session/Call off a session');
  assert.ok(phase, flows.map((f) => f.title).join(', '));
  assert.equal(phase.area, 'Pre-session');
  assert.equal(phase.source, DIR);
  assert.deepEqual(phase.problems, []);
  assert.equal(flows.some((f) => f.title === 'Flows/Area/DocStory'), false);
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
  assert.deepEqual(entries[0].screens[0], { name: 'One', id: 'one', templates: ['Frame', 'Page', 'Table'], patterns: ['Forms', 'AI suggests, you decide'] });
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

test('a flow that answers the brief only through what it is built from is no worked example', () => {
  const flows = [
    entry('Wizard', 'A tutor answers questions one step at a time.', [...SHELL, 'ProgressTracker', 'Toggle', 'TextArea'], ['Notifications']),
    entry('List', 'A supervisor reads every tutor in a table.', [...SHELL, 'Table', 'DynamicTable', 'EmptyState']),
    entry('Sign in', 'A visitor signs in with an account.', [...SHELL, 'TextField', 'Card']),
  ];
  const kit = { parts: ['Toggle', 'ProgressTracker', 'TextArea'], patterns: ['Notifications'] };
  // "toggles" and "notifications" are the Wizard's parts, which the kit already counts; nothing it says about itself answers.
  assert.equal(nearestFlow({ brief: 'build a settings area with toggles for notifications', ...kit }, flows), null);
  // One word of its own purpose is enough to stand.
  assert.equal(nearestFlow({ brief: 'build a tutor settings area with toggles for notifications', ...kit }, flows)?.flow?.name, 'Wizard');
});
