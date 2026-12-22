/**
 * The flow views' drift check, seen both ways on a fixture tree: quiet on
 * fresh generated files, and naming the file when a flow changes under it or
 * its source is not the shape the generator reads.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { run, summary, write } from './generate-flow-views.mjs';

const DIR = 'design-system/src/flows/area/demo';
const FILES = {
  [`${DIR}/Demo.stories.jsx`]: `import DemoFlow from './DemoFlow.jsx';
/** Area › Demo: a one-Screen walk. */
export default { title: 'Flows/Area/Demo', component: DemoFlow };
export const WholeFlow = {};
`,
  [`${DIR}/DemoFlow.jsx`]: `import { Button } from '@/components';
import { Frame } from '@/components';
export default () => <Frame><Button text="Go" /></Frame>;
`,
  [`${DIR}/One.stories.jsx`]: `import DemoFlow from './DemoFlow.jsx';
export default { title: 'Flows/Area/Demo/One', component: DemoFlow, args: { initialScreen: 'one' } };
export const Default = {};
`,
  [`${DIR}/OneStep.jsx`]: `import { TextField } from '@/components';
export default { id: 'one', patterns: ['Forms'], Screen: () => <TextField label="x" /> };
`,
};

const VIEW = 'design-system/agent-views/flows/Area/Demo.md';

function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'flow-views-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  for (const [rel, src] of Object.entries(FILES)) {
    fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    fs.writeFileSync(path.join(root, rel), src);
  }
  return root;
}

const opts = (repoRoot) => ({ repoRoot, patternNames: ['Forms'] });

test('before the views are written, the check names every one as missing', (t) => {
  const files = run(opts(fixture(t))).map((f) => f.file);
  assert.deepEqual(files, [VIEW, 'design-system/agent-views/flows/index.md']);
});

test('after writing, the check is quiet', (t) => {
  const root = fixture(t);
  assert.deepEqual(write(opts(root)).problems, []);
  assert.deepEqual(run(opts(root)), []);
  assert.match(summary(opts(root)), /1 flow, 1 Screen/);
});

test('a flow that changes under its view makes the view stale, and regenerating clears it', (t) => {
  const root = fixture(t);
  write(opts(root));
  fs.writeFileSync(path.join(root, DIR, 'OneStep.jsx'), `import { TextField, Select } from '@/components';
export default { id: 'one', patterns: ['Forms'], Screen: () => <><TextField label="x" /><Select /></> };
`);
  const found = run(opts(root));
  assert.deepEqual(found.map((f) => f.file), [VIEW]);
  assert.match(found[0].message, /Stale generated view.*generate-flow-views/);
  write(opts(root));
  assert.deepEqual(run(opts(root)), []);
  assert.match(fs.readFileSync(path.join(root, VIEW), 'utf8'), /`Select`/);
});

test('a hand edit to a view is drift', (t) => {
  const root = fixture(t);
  write(opts(root));
  fs.appendFileSync(path.join(root, VIEW), 'A line by hand.\n');
  assert.deepEqual(run(opts(root)).map((f) => f.file), [VIEW]);
});

test('a source the generator cannot read is a finding even when the views are fresh, and clears when fixed', (t) => {
  const root = fixture(t);
  write(opts(root));
  fs.writeFileSync(path.join(root, DIR, 'OneStep.jsx'), FILES[`${DIR}/OneStep.jsx`].replace("'Forms'", "'Formz'"));
  const unknown = run(opts(root));
  assert.ok(unknown.some((f) => f.file === `${DIR}/OneStep.jsx` && /"Formz"/.test(f.message)));
  fs.rmSync(path.join(root, DIR, 'OneStep.jsx'));
  const missing = run(opts(root));
  assert.ok(missing.some((f) => f.file === `${DIR}/One.stories.jsx` && /no \.jsx file/.test(f.message)));
  fs.writeFileSync(path.join(root, DIR, 'OneStep.jsx'), FILES[`${DIR}/OneStep.jsx`]);
  assert.deepEqual(run(opts(root)), []);
});

test('a view whose flow is gone is named, and regenerating removes it', (t) => {
  const root = fixture(t);
  write(opts(root));
  for (const f of Object.keys(FILES)) fs.rmSync(path.join(root, f));
  const files = run(opts(root)).map((f) => f.file);
  assert.ok(files.includes(VIEW));
  write(opts(root));
  assert.equal(fs.existsSync(path.join(root, VIEW)), false);
  assert.deepEqual(run(opts(root)), []);
});

test('a file in the views folder that is not generated is left alone', (t) => {
  const root = fixture(t);
  write(opts(root));
  const note = path.join(root, 'design-system/agent-views/flows/NOTES.md');
  fs.writeFileSync(note, 'hand-kept\n');
  assert.deepEqual(run(opts(root)), []);
  write(opts(root));
  assert.equal(fs.existsSync(note), true);
});

test('the lookup index lists the flows, each pointing at a view that exists', async () => {
  const { buildDsIndex } = await import('./lib/ds-lookup.mjs');
  const { REPO_ROOT } = await import('./lib/corpus.mjs');
  const { flows: records } = buildDsIndex(REPO_ROOT);
  assert.ok(Array.isArray(records) && records.length > 0, 'flows is in the index');
  // The list also holds the Screens, told apart by `type`.
  const flows = records.filter((record) => record.type !== 'screen');
  assert.ok(flows.length > 0 && flows.length < records.length, 'the list holds Flows and Screens');
  for (const flow of flows) {
    assert.ok(fs.existsSync(path.join(REPO_ROOT, flow.view)), `${flow.view} exists`);
    // A one-page flow has no Screens; its containers are the flow's own.
    assert.ok(flow.containers.length > 0, `${flow.name} lists the containers it starts from`);
    assert.ok(flow.screens.every((s) => Array.isArray(s.containers)), `${flow.name} lists each Screen's containers`);
  }
});
