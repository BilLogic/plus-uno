/**
 * The flow views' drift check, seen both ways on a fixture tree: quiet on
 * fresh generated files, and naming the file when a flow changes under it.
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
/** Area › Demo: a one-screen walk. */
export default { title: 'Flows/Area/Demo', component: DemoFlow };
export const WholeFlow = {};
`,
  [`${DIR}/DemoFlow.jsx`]: `import { Button } from '@/components';
import { Frame } from '@/templates';
export default () => <Frame><Button text="Go" /></Frame>;
`,
  [`${DIR}/One.stories.jsx`]: `import DemoFlow from './DemoFlow.jsx';
export default { title: 'Flows/Area/Demo/One', component: DemoFlow, args: { initialScreen: 'one' } };
export const Default = {};
`,
  [`${DIR}/OneStep.jsx`]: `import { TextField } from '@/components';
export default () => <TextField label="x" />;
`,
};

const VIEW = 'design-system/agent-views/flows/Area/Demo.md';

function fixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'flow-views-'));
  for (const [rel, text] of Object.entries(FILES)) {
    fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    fs.writeFileSync(path.join(root, rel), text);
  }
  return root;
}

const opts = (repoRoot) => ({ repoRoot, governedBy: () => [] });

test('before the views are written, the check names every one as stale', () => {
  const root = fixture();
  const files = run(opts(root)).map((f) => f.file);
  assert.deepEqual(files, [VIEW, 'design-system/agent-views/flows/index.md']);
});

test('after writing, the check is quiet', () => {
  const root = fixture();
  write(opts(root));
  assert.deepEqual(run(opts(root)), []);
  assert.match(summary(opts(root)), /1 flow, 1 screen/);
});

test('a flow that changes under its view makes the view stale, and regenerating clears it', () => {
  const root = fixture();
  write(opts(root));
  fs.writeFileSync(path.join(root, DIR, 'OneStep.jsx'), `import { TextField, Select } from '@/components';
export default () => <><TextField label="x" /><Select /></>;
`);
  const found = run(opts(root));
  assert.deepEqual(found.map((f) => f.file), [VIEW]);
  assert.match(found[0].message, /Stale generated view.*generate-flow-views/);
  write(opts(root));
  assert.deepEqual(run(opts(root)), []);
  assert.match(fs.readFileSync(path.join(root, VIEW), 'utf8'), /`Select`/);
});

test('a hand edit to a view is drift', () => {
  const root = fixture();
  write(opts(root));
  fs.appendFileSync(path.join(root, VIEW), 'A line by hand.\n');
  assert.deepEqual(run(opts(root)).map((f) => f.file), [VIEW]);
});

test('a view whose flow is gone is named, and regenerating removes it', () => {
  const root = fixture();
  write(opts(root));
  for (const f of Object.keys(FILES)) fs.rmSync(path.join(root, f));
  const files = run(opts(root)).map((f) => f.file);
  assert.ok(files.includes(VIEW));
  write(opts(root));
  assert.equal(fs.existsSync(path.join(root, VIEW)), false);
  assert.deepEqual(run(opts(root)), []);
});

test('a file in the views folder that is not generated is left alone', () => {
  const root = fixture();
  write(opts(root));
  const note = path.join(root, 'design-system/agent-views/flows/NOTES.md');
  fs.writeFileSync(note, 'hand-kept\n');
  assert.deepEqual(run(opts(root)), []);
  write(opts(root));
  assert.equal(fs.existsSync(note), true);
});

test('the lookup index lists the Reflection flow with its screens, so the existence rule covers flows', async () => {
  const { buildDsIndex } = await import('./lib/ds-lookup.mjs');
  const { REPO_ROOT } = await import('./lib/corpus.mjs');
  const reflection = buildDsIndex(REPO_ROOT).flows.find((f) => f.title === 'Flows/Toolkit/Reflection');
  assert.ok(reflection, 'Reflection is in the index');
  assert.equal(reflection.view, 'design-system/agent-views/flows/Toolkit/Reflection.md');
  assert.deepEqual(reflection.screens.map((s) => s.id), ['session-information', 'students', 'wrap-up', 'submitted']);
});
