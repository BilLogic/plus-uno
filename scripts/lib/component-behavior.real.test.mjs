/**
 * Real components, not strings: the source of four components and the
 * behavior the parser reads from it and its helpers, against what a person
 * reading that source finds. Each expectation is written from the imports and
 * the `useAgentLayer` call in the file named beside it.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { REPO_ROOT } from './corpus.mjs';
import { behaviorOf } from './component-behavior.mjs';
import { helperSources } from './component-helpers.mjs';

const SRC = path.join(REPO_ROOT, 'design-system/src');
const read = (p) => (fs.existsSync(p) && fs.statSync(p).isFile() ? fs.readFileSync(p, 'utf8') : null);

const behavior = (file) => {
  const jsx = path.join(SRC, file);
  const source = read(jsx);
  const helpers = helperSources({ jsx, source, root: REPO_ROOT, read });
  return behaviorOf(source, [], helpers.map((h) => h.source));
};

test('TextField: three input parts of its own, and core, react/field, react/label and react/scroll-area through useInlineEdit, FieldFrame and FieldBox in @/lib/field', () => {
  // TextField.jsx imports react/input, react/number-input, react/password-input, FieldFrame, whose file imports react/field and react/label, FieldBox, whose ScrollRegion imports react/scroll-area, and useInlineEdit, whose file imports isComposing from @ui-sdk/core.
  assert.deepEqual(behavior('components/forms-and-inputs/TextField/TextField.jsx').parts, ['core', 'react/field', 'react/input', 'react/label', 'react/number-input', 'react/password-input', 'react/scroll-area']);
});

test('StaticTable: core and react/scroll-area through TableParts, its focus recovery and its scroll region', () => {
  // StaticTable.jsx imports TableBase from ../Table/TableParts; TableParts.jsx imports useFocusRecovery and ScrollRegion from @/lib, which import core and react/scroll-area. tableBehavior.js is not imported by it.
  const b = behavior('components/text-and-data-display/StaticTable/StaticTable.jsx');
  assert.deepEqual(b.parts, ['core', 'react/scroll-area']);
  assert.deepEqual(b.agent, []);
});

test('DynamicTable: core through ../Table/tableBehavior, react/menu through TableBulkActions, react/scroll-area through TableParts, and the primitive it imports for usePart', () => {
  // DynamicTable.jsx imports usePart, usePrimitive from react/primitive and dynamicTable from ../Table/tableBehavior, which imports @ui-sdk/core. It also imports ../Table/TableBulkActions, which takes ButtonItem from @/lib/menu, whose MenuGroup.jsx imports react/menu (and only mergeProps from react/primitive).
  assert.deepEqual(behavior('components/text-and-data-display/DynamicTable/DynamicTable.jsx').parts, ['core', 'react/menu', 'react/primitive', 'react/scroll-area']);
});

test('Tree: react/tree and core/tree through lib/menu/TreeRows, and the tree-items agent layer', () => {
  // Tree.jsx imports react/tree; TreeRows.jsx imports react/tree and core/tree. The call is useAgentLayer({ name: 'tree-items', state: { items, checkable, disabled, loading, failed } }) and has no actions.
  const b = behavior('components/text-and-data-display/Tree/Tree.jsx');
  assert.deepEqual(b.parts, ['core/tree', 'react/tree']);
  assert.deepEqual(b.agent, [{ name: 'tree-items', state: ['items', 'checkable', 'disabled', 'loading', 'failed'] }]);
});

test('Suggestion: an agent layer and no part; lib/agentLayer is not a part', () => {
  // Suggestion.jsx imports useAgentLayer from @/lib/agentLayer and no @ui-sdk module. The call has name 'suggestion', state type/text/disabled and the action accept.
  const b = behavior('components/ai/Suggestion/Suggestion.jsx');
  assert.deepEqual(b.parts, []);
  assert.deepEqual(b.agent, [{ name: 'suggestion', state: ['type', 'text', 'disabled'], actions: ['accept'] }]);
});
