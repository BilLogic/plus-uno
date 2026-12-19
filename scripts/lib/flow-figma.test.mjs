/**
 * Tests for the Figma node check (scripts/lib/flow-figma.mjs): fails a record with no node, stays quiet on a
 * complete set and on an exempt record, and holds the real repo to zero findings.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { run, EXEMPT_FILE } from './flow-figma.mjs';
import { REPO_ROOT } from './corpus.mjs';

const fixture = ({ flowNode = "figmaNode: '1:2'," , screenNode = 'figmaNode="1:3"', partNode = 'figmaNode="1:4"', exempt = [] } = {}) => {
  const files = {
    'design-system/src/flows/pre-session/preSessionFlows.js': `
      export const A_FLOW = {
        name: 'A flow',
        ${flowNode}
        scenario: 'Call-off Request',
        path: null,
        steps: [{ number: 1, text: 'x', screen: 'Toolkit/Sessions/Overview', state: 'S', parts: [] }],
      };`,
    'design-system/src/flows/pre-session/AFlow.stories.jsx': `
      export default { title: 'Flows/Pre-session/Call-off Request/A flow' };
      const x = <FlowPage />;`,
    'design-system/src/screens/toolkit/sessions/SessionsScreen.stories.jsx': `
      export default { title: 'Screens/Toolkit/Sessions/Overview' };
      const x = <ScreenPage ${screenNode} name="Sessions" />;`,
    'design-system/src/screens/toolkit/sessions/SessionsTable.stories.jsx': `
      export default { title: 'Screens/Toolkit/Sessions/Sessions table' };
      const x = <PartPage ${partNode} part="SessionsTable" />;`,
    [EXEMPT_FILE]: JSON.stringify(exempt),
  };
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'flow-figma-'));
  for (const [rel, content] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    fs.writeFileSync(path.join(root, rel), content);
  }
  return root;
};

const messages = (root) => run({ repoRoot: root }).map((f) => f.message);

test('a complete set is quiet', () => {
  assert.deepEqual(messages(fixture()), []);
});

test('a Flow with no node fails', () => {
  assert.ok(messages(fixture({ flowNode: '' })).some((m) => /Flow .*A flow.* no Figma node/.test(m)));
});

test('a Screen with no node fails', () => {
  assert.ok(messages(fixture({ screenNode: '' })).some((m) => /Screen .* no Figma node/.test(m)));
});

test('a Part with no node fails', () => {
  assert.ok(messages(fixture({ partNode: '' })).some((m) => /Part .*Sessions table.* no Figma node/.test(m)));
});

test('a malformed node fails', () => {
  assert.ok(messages(fixture({ partNode: 'figmaNode="abc"' })).some((m) => /not an id/.test(m)));
});

test('an exempt record with a reason is quiet; without a reason, or naming nothing, it fails', () => {
  const entry = { kind: 'Part', title: 'Screens/Toolkit/Sessions/Sessions table', reason: 'Not drawn yet.' };
  assert.deepEqual(messages(fixture({ partNode: '', exempt: [entry] })), []);
  assert.ok(messages(fixture({ partNode: '', exempt: [{ ...entry, reason: '' }] })).some((m) => /no reason/.test(m)));
  assert.ok(messages(fixture({ exempt: [{ ...entry, title: 'Screens/Nope' }] })).some((m) => /names no record/.test(m)));
  assert.ok(messages(fixture({ exempt: [entry] })).some((m) => /also exempt/.test(m)));
});

test('the real repo has every node', () => {
  assert.deepEqual(run({ repoRoot: REPO_ROOT }), []);
});
