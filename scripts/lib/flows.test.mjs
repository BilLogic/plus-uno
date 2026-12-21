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

import { REPO_ROOT } from './corpus.mjs';
import {
  buildFlows,
  buildShelfData,
  flowArtifacts,
  flowIndexEntries,
  flowProblems,
  nearestFlow,
  PHASE_FIT,
  phaseFlowFits,
  purposeOf,
  RETIRED_JOURNEYS,
  renderFlowsIndex,
  renderFlowView,
  renderPartView,
  renderPhaseFlowView,
  renderScreenView,
  titleOf,
} from './flows.mjs';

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
    'design-system/src/screens/area/Overview.mdx': "import { Meta } from '@storybook/addon-docs/blocks';\n<Meta title=\"Screens/Area/Overview\" />\n# Overview\n",
  });
  const flows = buildFlows(root, { patternNames: PATTERNS });
  const shelf = flows.find((f) => f.title === 'Screens/Area/Demo screen');
  assert.ok(shelf, flows.map((f) => f.title).join(', '));
  assert.equal(shelf.area, 'Area');
  assert.equal(shelf.name, 'Demo screen');
  assert.equal(shelf.source, DIR);
  assert.equal(shelf.frame.file, `${DIR}/DemoFlow.jsx`);
  assert.deepEqual(shelf.patterns, ['Errors', 'Forms', 'AI suggests, you decide']);
  assert.deepEqual(shelf.problems, []);
  assert.equal(flows.some((f) => f.title === 'Screens/Overview'), false);
  assert.equal(flows.some((f) => f.title === 'Screens/Area/Overview'), false);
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

test('renderPhaseFlowView produces user story, kind, role, ordered steps, done when, storybook title, and source file', () => {
  const flow = {
    name: 'Call off a session',
    phase: 'Pre-session',
    story: 'As a tutor, I want to call off a session I cannot attend so that Sam R. is notified.',
    kind: 'Happy path',
    role: 'Tutor',
    title: 'Flows/Pre-session/Call off a session',
    sourceFile: 'design-system/src/flows/pre-session/CallOffASession.stories.jsx',
    steps: [
      {
        number: 1,
        text: 'Open the row menu and choose Call off this session.',
        screen: 'Sessions',
        state: 'CallOffMenu',
        parts: ['Sessions list', 'Call off'],
      },
      {
        number: 2,
        text: 'Select reason and click Call off session.',
        screen: 'Sessions',
        state: 'CallOffForm',
        parts: ['Call off'],
      },
    ],
    doneWhen: 'Done when the call-off Flag appears.',
    walk: { screen: 'Toolkit/Sessions', state: 'CallOffForm' },
  };
  const view = renderPhaseFlowView(flow);
  assert.match(view, /^<!-- DO NOT EDIT BY HAND\. Generated by npm run generate:flow-views -->/);
  assert.match(view, /^# Call off a session$/m);
  assert.match(view, /As a tutor, I want to call off a session/);
  assert.match(view, /- \*\*Kind:\*\* Happy path/);
  assert.match(view, /- \*\*Role:\*\* Tutor/);
  assert.match(view, /- \*\*Storybook:\*\* `Flows\/Pre-session\/Call off a session`/);
  assert.match(view, /- \*\*Source:\*\* `design-system\/src\/flows\/pre-session\/CallOffASession\.stories\.jsx`/);
  assert.match(view, /## Steps/);
  assert.match(view, /1\. Open the row menu and choose Call off this session\.\n   - \*\*Screen:\*\* Sessions\n   - \*\*State:\*\* `CallOffMenu`\n   - \*\*Parts:\*\* Sessions list, Call off/);
  assert.match(view, /2\. Select reason and click Call off session\.\n   - \*\*Screen:\*\* Sessions\n   - \*\*State:\*\* `CallOffForm`\n   - \*\*Parts:\*\* Call off/);
  assert.match(view, /## Done when\n\nDone when the call-off Flag appears\./);
  assert.match(view, /## Walk\n\n- \*\*Screen:\*\* Toolkit\/Sessions\n- \*\*State:\*\* `CallOffForm`/);
});

test('renderScreenView produces purpose, states, parts, flows, and frame template/components summary', () => {
  const screen = {
    name: 'Sessions',
    area: 'Toolkit',
    purpose: 'Toolkit › Sessions: what is open to the tutor.',
    states: ['OpenToYouSchedule', 'Taken', 'SignedUp'],
    parts: [
      { name: 'Sessions list', purpose: 'The tables of sessions.' },
      { name: 'Call off', purpose: 'The modal to call off.' },
    ],
    flows: [
      { name: 'Call off a session', phase: 'Pre-session', kind: 'Happy path', steps: [1, 2] },
    ],
    frame: {
      templates: ['Card', 'Frame', 'Table'],
      components: ['Button', 'Icon'],
    },
  };
  const view = renderScreenView(screen);
  assert.match(view, /^<!-- DO NOT EDIT BY HAND\. Generated by npm run generate:flow-views -->/);
  assert.match(view, /^# Sessions$/m);
  assert.match(view, /A Screen in Toolkit: what one page in the app shows across all its states\./);
  assert.match(view, /\*\*Summary:\*\* .*3 states; 2 parts\./);
  assert.doesNotMatch(view, /patterns the Flow declares/);
  assert.doesNotMatch(view, /0 Screens/);
  assert.match(view, /## Purpose\n\nToolkit › Sessions: what is open to the tutor\./);
  assert.match(view, /## States\n\nOpenToYouSchedule, Taken, SignedUp/);
  assert.match(view, /## Parts\n\n- \*\*Sessions list:\*\* The tables of sessions\.\n- \*\*Call off:\*\* The modal to call off\./);
  assert.match(view, /## Flows\n\n- \[Call off a session\]\(\.\.\/\.\.\/Pre-session\/Call off a session\.md\) — Happy path; 2 steps/);
  assert.match(view, /## Screen frame\n\nWhat this Screen draws belongs to its canvas and its parts\.\n\n- \*\*Template:\*\* `Card`, `Frame`, `Table`\n- \*\*Components:\*\* `Button`, `Icon`/);
});

test('renderFlowsIndex lists Shared parts under each area when present', () => {
  const index = renderFlowsIndex({
    phaseFlows: [],
    shelfScreens: [
      { name: 'Log in', area: 'Login', parts: [{ name: 'Login card' }] },
    ],
    shelfParts: [
      { name: 'Login card', screenName: 'Log in', area: 'Login' },
      { name: 'Login page', screenName: 'Shared parts', area: 'Login' },
    ],
    legacyFlows: [],
  });
  assert.match(index, /### Login[\s\S]*- Shared parts[\s\S]*- \[Login page\]\(Screens\/Login\/Shared parts\/Login page\.md\)/);
});

test('renderFlowsIndex lists a folderless shared Part as a page of its area', () => {
  const index = renderFlowsIndex({
    phaseFlows: [],
    shelfScreens: [{ name: 'Log in', area: 'Login', parts: [] }],
    shelfParts: [{ name: 'Login page', screenName: 'Shared parts', area: 'Login', folderless: true }],
    legacyFlows: [],
  });
  assert.match(index, /- \[Login page\]\(Screens\/Login\/Login page\.md\)/);
  assert.doesNotMatch(index, /Shared parts/);
});

test('renderPartView produces description, source, story file, built from, where used, and states', () => {
  const part = {
    name: 'Calendar sync',
    screenName: 'Sessions',
    area: 'Toolkit',
    description: 'Calendar sync: one Modal in the page header.',
    source: 'design-system/src/screens/toolkit/sessions/CalendarSyncModal.jsx',
    storyFile: 'design-system/src/screens/toolkit/sessions/CalendarSyncModal.stories.jsx',
    builtFrom: {
      templates: ['Modal'],
      components: ['Button', 'Icon', 'Link'],
      patterns: ['Errors', 'Feedback and confirmation'],
    },
    whereUsed: ['Sessions'],
    states: ['Open', 'GCalCopied', 'ICalClicked'],
  };
  const view = renderPartView(part);
  assert.match(view, /^<!-- DO NOT EDIT BY HAND\. Generated by npm run generate:flow-views -->/);
  assert.match(view, /^# Calendar sync$/m);
  assert.match(view, /Calendar sync: one Modal in the page header\./);
  assert.match(view, /- \*\*Screen:\*\* Sessions/);
  assert.match(view, /- \*\*Story file:\*\* `design-system\/src\/screens\/toolkit\/sessions\/CalendarSyncModal\.stories\.jsx`/);
  assert.match(view, /- \*\*Source:\*\* `design-system\/src\/screens\/toolkit\/sessions\/CalendarSyncModal\.jsx`/);
  assert.match(view, /## Built from\n\n- \*\*Container[s]?:\*\* `Modal`\n- \*\*Components:\*\* `Button`, `Icon`, `Link`\n- \*\*Patterns:\*\* `Errors`, `Feedback and confirmation`/);
  assert.match(view, /## Where used\n\nSessions/);
  assert.match(view, /## States\n\nOpen, GCalCopied, ICalClicked/);
});

test('renderFlowsIndex lists phase flows, screens by area with nested parts, and legacy flows', () => {
  const index = renderFlowsIndex({
    phaseFlows: [
      { name: 'Call off a session', phase: 'Pre-session', steps: [1, 2, 3] },
    ],
    shelfScreens: [
      { name: 'Sessions', area: 'Toolkit', parts: [{ name: 'Call off' }] },
    ],
    shelfParts: [
      { name: 'Call off', screenName: 'Sessions', area: 'Toolkit' },
    ],
    legacyFlows: [
      { name: 'Coaching', area: 'Admin', screens: [] },
    ],
  });
  assert.match(index, /## Pre-session\n\n- \[Call off a session\]\(Pre-session\/Call off a session\.md\) — 3 steps/);
  assert.match(index, /## Screens\n\n### Toolkit\n\n- \[Sessions\]\(Screens\/Toolkit\/Sessions\.md\) — Toolkit; 1 part\n  - \[Call off\]\(Screens\/Toolkit\/Sessions\/Call off\.md\)/);
  assert.match(index, /## Legacy flows\n\n- \[Coaching\]\(Admin\/Coaching\.md\) — Admin; one page/);
});

test('a double-quoted title may hold an apostrophe: the Flow named "Check today\'s sessions" is read whole', async () => {
  const { titleOf: shelvesTitleOf } = await import('./flow-shelves.mjs');
  const src = `export default {\n    title: "Flows/Pre-session/Check today's sessions and fill-ins (Supervisor)",\n    tags: ['autodocs'],\n};\n`;
  assert.equal(titleOf(src), "Flows/Pre-session/Check today's sessions and fill-ins (Supervisor)");
  assert.equal(shelvesTitleOf(src), "Flows/Pre-session/Check today's sessions and fill-ins (Supervisor)");
  assert.equal(shelvesTitleOf("export default { title: 'Screens/Home/Home' };"), 'Screens/Home/Home');
});

test('a shelf Screen purpose prefers the Screen story docblock over the states story', (t) => {
  const root = fixture(t, {
    'design-system/src/flows/flow-parts.json': JSON.stringify({
      Toolkit: {
        SessionsTable: { name: 'Sessions table', description: 'The tables of sessions.' },
      },
    }),
    'design-system/src/screens/toolkit/sessions/SessionsScreen.stories.jsx': `import * as states from './Sessions.stories.jsx';
import { SESSIONS_PARTS, SESSIONS_PURPOSE, SESSIONS_STATES_PREFIX } from './sessionsScreen.js';

/**
 * Toolkit › Sessions: purpose from the Screen story.
 */
export default {
  title: 'Screens/Toolkit/Sessions',
  tags: ['autodocs'],
  parameters: { docs: { page: () => null } },
};
export const Sessions = {
  render: () => null,
};
`,
    'design-system/src/screens/toolkit/sessions/sessionsScreen.js': `import FLOW_PARTS_DATA from '@/flows/flow-parts.json';
import { purposeOf } from '@/storybook-docs/flow-parts/purposeOf.js';
import screenStoriesRaw from './SessionsScreen.stories.jsx?raw';

export const SESSIONS_PURPOSE = purposeOf(screenStoriesRaw);
export const SESSIONS_PARTS = [
  {
    name: FLOW_PARTS_DATA.Toolkit.SessionsTable.name,
    purpose: FLOW_PARTS_DATA.Toolkit.SessionsTable.description,
    docsId: 'screens-toolkit-sessions-sessions-table--docs',
  },
];
export const SESSIONS_STATES_PREFIX = 'screens-toolkit-sessions-states';
`,
    'design-system/src/screens/toolkit/sessions/Sessions.stories.jsx': `/**
 * Toolkit › Sessions: purpose from the states story (should lose).
 */
export default { title: 'Screens/Toolkit/Sessions/States' };
export const OpenToYouSchedule = {};
`,
    'design-system/src/screens/toolkit/sessions/SessionsTable.stories.jsx': `
export default { title: 'Screens/Toolkit/Sessions/Sessions table' };
export const OpenToYou = {};
`,
  });
  const { shelfScreens } = buildShelfData(root);
  const sessions = shelfScreens.find((s) => s.name === 'Sessions');
  assert.ok(sessions);
  assert.equal(sessions.purpose, 'Toolkit › Sessions: purpose from the Screen story.');
  assert.deepEqual(sessions.parts.map((p) => p.name), ['Sessions table']);
});

test('owned Part names resolve from FLOW_PARTS_DATA references in the Screen descriptor', (t) => {
  const root = fixture(t, {
    'design-system/src/flows/flow-parts.json': JSON.stringify({
      Toolkit: {
        FillInFlag: { name: 'Fill-in flag', description: 'Take a fill-in.' },
        CallOffModal: { name: 'Call-off modal', description: 'Call off a session.' },
      },
    }),
    'design-system/src/screens/toolkit/sessions/SessionsScreen.stories.jsx': `
/** Toolkit › Sessions: descriptor lookup. */
export default { title: 'Screens/Toolkit/Sessions', tags: ['autodocs'], parameters: { docs: { page: () => null } } };
export const Sessions = {};
`,
    'design-system/src/screens/toolkit/sessions/sessionsScreen.js': `import FLOW_PARTS_DATA from '@/flows/flow-parts.json';
export const SESSIONS_PARTS = [
  { name: FLOW_PARTS_DATA.Toolkit.FillInFlag.name, purpose: FLOW_PARTS_DATA.Toolkit.FillInFlag.description, docsId: 'a' },
  { name: FLOW_PARTS_DATA.Toolkit.CallOffModal.name, purpose: FLOW_PARTS_DATA.Toolkit.CallOffModal.description, docsId: 'b' },
];
export const SESSIONS_STATES_PREFIX = 'screens-toolkit-sessions-states';
`,
    'design-system/src/screens/toolkit/sessions/Sessions.stories.jsx': `
export default { title: 'Screens/Toolkit/Sessions/States' };
export const OpenToYouSchedule = {};
`,
  });
  const { shelfScreens } = buildShelfData(root);
  const sessions = shelfScreens.find((s) => s.name === 'Sessions');
  assert.ok(sessions);
  assert.deepEqual([...sessions.parts.map((p) => p.name)].sort(), ['Call-off modal', 'Fill-in flag']);
});

test('titleOf reads double-quoted story and Meta titles containing an apostrophe', () => {
  assert.equal(
    titleOf('export default {\n  title: "Flows/In-session/Switch to another of today\'s sessions",\n};\n'),
    "Flows/In-session/Switch to another of today's sessions",
  );
  assert.equal(
    titleOf('<Meta title="Flows/In-session/Fix a student\'s preferred name" />\n'),
    "Flows/In-session/Fix a student's preferred name",
  );
});




// ── The phase Flow reading: a bounded score, not a rank ────────────────────

const phaseEntry = (name, story, screens = [], area = 'Post-session') => ({ type: 'flow', name, phase: area, area, story, purpose: story, parts: [], patterns: [], screens: screens.map(([n, state]) => ({ name: n, state, parts: [], patterns: [] })) });
const PHASE_FLOWS = [
  phaseEntry('Write a reflection', 'As a tutor, I want to complete the three-step session reflection so that my supervisor sees how the session went.', [['Reflection', 'Step one']]),
  phaseEntry('Export the tutor list', 'As a supervisor, I want to export the current tutor view as a CSV so that I can share it.', [['Tutors', 'Selected']], 'Program Administration'),
  phaseEntry('See how the students in my groups are doing', 'As a lead tutor, I want to view and filter students across the groups I lead so that I can spot who needs help.', [['Students', 'Loaded']], 'Pre-session'),
  phaseEntry('Fix a student\'s preferred name', 'As a tutor, I want to edit a student\'s preferred name so that the roster is right.', [['Student modal', 'Editing']], 'In-session'),
  phaseEntry('Log in', 'As a tutor, I want to log in with Google so that I can reach Home.', [['Login', 'Default']], 'Onboarding'),
  phaseEntry('Log out', 'As a logged-in user, I want to open the Profile menu so that I can log out.', [['Profile menu', 'Open']], 'Onboarding'),
];

test('a phase Flow reads as a score from 0 to 1, whatever the length of the brief', () => {
  const long = `${'write a reflection '.repeat(40)} and export the tutor list for students in my groups to log in`;
  for (const brief of ['write a reflection after a session', long, '', 'zzz', 'log in log in log in']) {
    for (const fit of phaseFlowFits(brief, PHASE_FLOWS)) assert.ok(fit.fit >= 0 && fit.fit <= 1, `"${brief.slice(0, 30)}" read ${fit.fit} for ${fit.flow.name}`);
  }
  assert.ok(PHASE_FIT > 0 && PHASE_FIT < 1);
});

test('a plain goal reaches the phase Flow whose name or story it says, and a brief about the same things reaches none', () => {
  const pick = (brief) => {
    const [top] = phaseFlowFits(brief, PHASE_FLOWS);
    return top && top.fit >= PHASE_FIT ? top.flow.name : null;
  };
  assert.equal(pick('write a reflection after a session'), 'Write a reflection');
  assert.equal(pick('log in to the app'), 'Log in');
  assert.equal(pick('I want to export the current tutor view as a CSV'), 'Export the tutor list', 'the story reaches a Flow the name does not');
  assert.equal(pick('a page listing students in my groups with their status'), null, 'shares words with a Flow, not its goal');
  assert.equal(pick('build a roster page of students'), null);
  assert.equal(pick('design a students list with each student\'s site and tutor, plus a table of the tutors and an export button for the list'), null, 'a long brief that happens to hold a short name\'s words');
});

test('the retired journeys are one set, which names only journeys that exist', () => {
  assert.deepEqual([...RETIRED_JOURNEYS].sort(), ['App journey', 'Journey', 'Tutors journey']);
  const partsSource = fs.readFileSync(path.join(REPO_ROOT, 'scripts/lib/flow-parts.mjs'), 'utf8');
  assert.doesNotMatch(partsSource, /Tutors journey/, 'flow-parts reads the shared set, not a copy');
});

test('nearestFlow keeps two Flows of one name apart by area', () => {
  const same = (area, purpose, parts) => ({ name: 'Sessions', area, purpose, parts, patterns: [], screens: [] });
  const flows = [
    same('Admin', 'A supervisor reviews every tutor session in a table.', ['Frame', 'Table', 'FilterButton']),
    same('Toolkit', 'A tutor reads the fill-ins open to them in a calendar.', ['Frame', 'Calendar', 'StatusTag']),
  ];
  const toolkit = nearestFlow({ brief: 'build a calendar of fill-ins open to a tutor', parts: ['Frame', 'Calendar', 'StatusTag'], patterns: [] }, flows);
  assert.equal(toolkit?.flow.area, 'Toolkit');
  const admin = nearestFlow({ brief: 'build a table where a supervisor reviews every tutor session', parts: ['Frame', 'Table', 'FilterButton'], patterns: [] }, flows);
  assert.equal(admin?.flow.area, 'Admin');
});

test('a phase Flow whose folder is not its phase name finds its story through the folder', (t) => {
  const root = fixture(t, {
    'design-system/src/screens/toolkit/sessions/SessionsScreen.stories.jsx': "export default { title: 'Screens/Toolkit/Sessions', component: () => null };\nexport const Sessions = {};\n",
    'design-system/src/screens/toolkit/sessions/Sessions.stories.jsx': "export default { title: 'Screens/Toolkit/Sessions/States', component: () => null };\nexport const Open = { name: 'Open' };\n",
    'design-system/src/screens/toolkit/sessions/sessionsScreen.js': "export const SESSIONS_STATES_PREFIX = 'screens-toolkit-sessions-states';\n",
    'design-system/src/flows/ops/opsFlows.js': "export const PICK_UP = { name: 'Pick up a fill-in', story: 'As a tutor, I want to pick up a fill-in so that I can add sessions.', steps: [{ number: 1, screen: 'Sessions', state: 'Open', parts: [] }] };\n",
    // The phase is named by this story (a FlowPage), which the folder name "ops" does not say.
    'design-system/src/flows/ops/Other.stories.jsx': "import FlowPage from '@/storybook-docs/FlowPage.jsx';\nexport default { title: 'Flows/Program Administration/Other', component: FlowPage };\n",
    // A story whose title only the Flow reader can read, written as a template literal.
    'design-system/src/flows/ops/PickUp.stories.jsx': "export default { title: `Flows/Program Administration/Pick up a fill-in`, component: () => null };\n",
  });
  const { phaseFlows } = buildShelfData(root);
  const flow = phaseFlows.find((f) => f.name === 'Pick up a fill-in');
  assert.equal(flow?.phase, 'Program Administration');
  assert.equal(flow?.sourceFile, 'design-system/src/flows/ops/PickUp.stories.jsx');
});
