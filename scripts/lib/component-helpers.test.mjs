import { test } from 'node:test';
import assert from 'node:assert/strict';

import { helperSources } from './component-helpers.mjs';
import { behaviorOf } from './component-behavior.mjs';

const ROOT = '/r';
const SRC = `${ROOT}/design-system/src`;
const C = `${SRC}/components`;

/** An in-memory tree: path → text. */
const tree = (files) => (p) => files[p] ?? null;
const run = (jsx, name, files) => {
  const source = files[jsx];
  return helperSources({ jsx, name, source, root: ROOT, read: tree(files) }).map((h) => h.path.replace(`${SRC}/`, ''));
};

test('it follows a relative import into the component\'s own folder, then on from there', () => {
  const files = {
    [`${C}/ai/AiMessage/AiMessage.jsx`]: `import AiSources from './AiSources';`,
    [`${C}/ai/AiMessage/AiSources.jsx`]: `import { Collapsible } from '@ui-sdk/react/collapsible';\nimport { fmt } from './format';`,
    [`${C}/ai/AiMessage/format.js`]: `export const fmt = 1;`,
  };
  assert.deepEqual(run(`${C}/ai/AiMessage/AiMessage.jsx`, 'AiMessage', files), ['components/ai/AiMessage/AiSources.jsx', 'components/ai/AiMessage/format.js']);
});

test('it follows _internal files, by a relative path', () => {
  const files = {
    [`${C}/forms-and-inputs/Calendar/Calendar.jsx`]: `import CalendarGrid from '../_internal/Calendar';`,
    [`${C}/forms-and-inputs/_internal/Calendar.jsx`]: `import { Calendar } from '@ui-sdk/react/calendar';`,
  };
  assert.deepEqual(run(`${C}/forms-and-inputs/Calendar/Calendar.jsx`, 'Calendar', files), ['components/forms-and-inputs/_internal/Calendar.jsx']);
});

test('it follows @/lib and relative lib helpers, a folder through its index', () => {
  const files = {
    [`${C}/forms-and-inputs/InlineEdit/InlineEdit.jsx`]: `import { FieldLabel } from '@/lib/field';\nimport { devWarn } from '../../../lib/devWarn';`,
    [`${SRC}/lib/field/index.js`]: `export { FieldFrame, FieldLabel } from './FieldFrame';\nexport { default as FieldBox } from './FieldBox';`,
    [`${SRC}/lib/field/FieldFrame.jsx`]: `import { Field } from '@ui-sdk/react/field';`,
    [`${SRC}/lib/field/FieldBox.jsx`]: `import { Box } from '@ui-sdk/react/box';`,
    [`${SRC}/lib/devWarn.js`]: `export const devWarn = () => {};`,
  };
  // FieldBox is re-exported by the same index, but the component takes only FieldLabel.
  assert.deepEqual(run(`${C}/forms-and-inputs/InlineEdit/InlineEdit.jsx`, 'InlineEdit', files), ['lib/field/index.js', 'lib/field/FieldFrame.jsx', 'lib/devWarn.js']);
});

test('it never follows into another PLUS component, from the component or from a helper', () => {
  const files = {
    [`${C}/tags/Tag/Tag.jsx`]: `import CountTag from '../CountTag';\nimport Icon from '@/components/images-and-icons/Icon';\nimport { h } from '@/lib/h';`,
    [`${C}/tags/CountTag/CountTag.jsx`]: `import { X } from '@ui-sdk/react/x';`,
    [`${C}/images-and-icons/Icon/Icon.jsx`]: `import { Y } from '@ui-sdk/react/y';`,
    [`${SRC}/lib/h.js`]: `import Icon from '@/components/images-and-icons/Icon';`,
  };
  assert.deepEqual(run(`${C}/tags/Tag/Tag.jsx`, 'Tag', files), ['lib/h.js']);
});

test('lib/agentLayer is not followed', () => {
  const files = {
    [`${C}/navigation/Link/Link.jsx`]: `import { useAgentLayer } from '@/lib/agentLayer';`,
    [`${SRC}/lib/agentLayer.js`]: `import { usePart } from '@ui-sdk/react/primitive';`,
  };
  assert.deepEqual(run(`${C}/navigation/Link/Link.jsx`, 'Link', files), []);
});

test('a flat component has no folder of its own, so a sibling is another component', () => {
  const files = {
    [`${C}/tags/Flat.jsx`]: `import Other from './Other/Other';`,
    [`${C}/tags/Other/Other.jsx`]: `import { X } from '@ui-sdk/react/x';`,
  };
  assert.deepEqual(run(`${C}/tags/Flat.jsx`, 'Flat', files), []);
});

test('a cycle ends, and stylesheets and packages are not read', () => {
  const files = {
    [`${C}/g/A/A.jsx`]: `import './A.scss';\nimport p from 'prop-types';\nimport { b } from './b';`,
    [`${C}/g/A/b.js`]: `import { a } from './c';`,
    [`${C}/g/A/c.js`]: `import { b } from './b';`,
  };
  assert.deepEqual(run(`${C}/g/A/A.jsx`, 'A', files), ['components/g/A/b.js', 'components/g/A/c.js']);
});

test('behaviorOf counts react parts found in helpers, not core ones, and keeps its own core imports', () => {
  const helpers = [
    `import { Field } from '@ui-sdk/react/field';\nimport { announce } from '@ui-sdk/core';`,
    `import { Menu } from '@ui-sdk/react/menu';`,
  ];
  const b = behaviorOf(`import { createToaster } from '@ui-sdk/core/toast';`, [], helpers);
  assert.deepEqual(b.parts, ['core/toast', 'react/field', 'react/menu']);
});

test('a component that reaches ui-sdk only through lib/agentLayer has an agent layer and no part', () => {
  const source = `import { useAgentLayer } from '@/lib/agentLayer';\nconst A = () => useAgentLayer({ name: 'link', state: { href } }, <a />);`;
  const b = behaviorOf(source, [], []);
  assert.deepEqual(b.parts, []);
  assert.deepEqual(b.agent, [{ name: 'link', state: ['href'] }]);
});
