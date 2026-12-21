import { test } from 'node:test';
import assert from 'node:assert/strict';

import { behaviorOf } from './component-behavior.mjs';
import { buildComponentsManifest } from './agent-manifests.mjs';
import { componentFacts, renderComponent, sectionsOf, SECTION_TITLES } from './component-render.mjs';

const props = (...rows) => rows.map(([name, type]) => ({ name, type }));

test('a named, multi-line ui-sdk import is a part', () => {
  const source = `import React from 'react';
import {
  Tabs as SdkTabs,
  TabsList,
} from '@ui-sdk/react/tabs';
import { Icon } from '../Icon';
`;
  assert.deepEqual(behaviorOf(source, []).parts, ['react/tabs']);
});

test('a namespace import is a part, and core imports count too', () => {
  const source = `import * as Sdk from '@ui-sdk/react/navigation-menu';
import { announce } from '@ui-sdk/core';
import { createToaster } from '@ui-sdk/core/toast';
`;
  assert.deepEqual(behaviorOf(source, []).parts, ['core', 'core/toast', 'react/navigation-menu']);
});

test('a commented-out import is not a part', () => {
  const source = `// import { Tabs } from '@ui-sdk/react/tabs';\n/* import { X } from '@ui-sdk/react/x'; */\nexport const A = () => null;\n`;
  assert.deepEqual(behaviorOf(source, []).parts, []);
});

test('a component with no ui-sdk part has none, and no invented layer', () => {
  const source = `import React from 'react';\nimport PropTypes from 'prop-types';\nexport const Heading = () => <h1 />;\n`;
  assert.deepEqual(behaviorOf(source, []), { parts: [], uses: [], agent: [], states: [], events: [] });
});

test('PLUS components it imports are listed as candidates, whatever the path style', () => {
  const source = `import CountTag from '../CountTag';
import { Dialog as Base, Button } from '@/components';
import Icon from '@/components/images-and-icons/Icon';
import Blanket from './Blanket';
import { useThing } from '@/lib/thing';
`;
  assert.deepEqual(behaviorOf(source, []).uses, ['Blanket', 'Button', 'CountTag', 'Dialog', 'Icon']);
});

test('the manifest keeps only imports that are PLUS components, never itself', () => {
  const wrapped = (name, source) => ({ name, group: 'g', source: `s/${name}.jsx`, props: [], doc: { behavior: behaviorOf(source, []) } });
  const manifest = buildComponentsManifest({
    exports: ['Inner', 'Outer'],
    components: [
      wrapped('Inner', `import { Part } from '@ui-sdk/react/part';\nimport Inner from './Inner';`),
      wrapped('Outer', `import Inner from '../Inner';\nimport Blanket from './Blanket';\nimport Outer from './Outer';`),
    ],
    version: '0',
  });
  const [inner, outer] = manifest.components;
  assert.deepEqual(outer.behavior.uses, ['Inner']);
  assert.deepEqual(outer.behavior.parts, []);
  assert.deepEqual(inner.behavior.uses, []);
});

test('an inline agent layer gives its name, state keys and action keys', () => {
  const source = `export const Pagination = () => {
  return useAgentLayer(
    {
      name: 'pagination',
      state: {
        page: currentPage, // the current one, 1-based
        pageCount: totalPages,
      },
      actions: {
        setPage: goTo,
        next: () => goTo(currentPage + 1, 'a,b'),
        previous() { goTo(currentPage - 1); },
      },
    },
    <nav />,
  );
};`;
  assert.deepEqual(behaviorOf(source, []).agent, [
    { name: 'pagination', state: ['page', 'pageCount'], actions: ['setPage', 'next', 'previous'] },
  ]);
});

test('state and actions named by a variable are read from its declaration, a useMemo too', () => {
  const source = `const agentState = useMemo(() => ({ open, value: selected }), [open, selected]);
const agentActions = { clear: () => {}, ...extra };
const FieldInput = (p) => useAgentLayer({ name: 'tree-select', state: agentState, actions: agentActions }, <input />);
`;
  assert.deepEqual(behaviorOf(source, []).agent, [
    { name: 'tree-select', state: ['open', 'value'], actions: ['clear', '…'] },
  ]);
});

test('state that the source does not declare is left out, not guessed', () => {
  const source = `const Wrap = ({ name = 'tag', state, actions, children }) => useAgentLayer({ name, state, actions }, children);`;
  assert.deepEqual(behaviorOf(source, []).agent, [{ name: 'tag' }]);
});

test('an unbalanced agent argument is left out', () => {
  assert.deepEqual(behaviorOf(`useAgentLayer({ name: 'x', state: { a: 1 `, []).agent, []);
});

test('two calls with one name merge their keys', () => {
  const source = `useAgentLayer({ name: 'x', state: { a: 1 } }, <a />);\nuseAgentLayer({ name: 'x', state: { a: 1, b: 2 }, actions: { go } }, <b />);`;
  assert.deepEqual(behaviorOf(source, []).agent, [{ name: 'x', state: ['a', 'b'], actions: ['go'] }]);
});

test('states are boolean props named for a state; events are on… props', () => {
  const declared = props(
    ['disabled', 'bool'], ['defaultOpen', 'bool'], ['isLoading', 'bool'], ['striped', 'bool'],
    ['value', 'string'], ['size', 'enum'], ['onValueChange', 'func'], ['onClick', 'func'], ['online', 'bool'],
  );
  const b = behaviorOf('', declared);
  assert.deepEqual(b.states, ['disabled', 'defaultOpen', 'isLoading']);
  assert.deepEqual(b.events, ['onValueChange', 'onClick']);
});

const render = (behavior) => {
  const manifest = { components: [{ name: 'X', kind: 'component', group: 'g', source: 'a/X/X.jsx', props: [], behavior }] };
  return renderComponent(componentFacts(manifest, 'X'), null);
};

test('the page says it plainly when there is no ui-sdk part', () => {
  const text = render({ parts: [], uses: [], agent: [], states: [], events: [] });
  assert.equal(sectionsOf(text, SECTION_TITLES.behavior), '## Behavior\n\nNo ui-sdk part.');
});

test('the page lists parts, composed components, agent layer, states and events', () => {
  const text = render({
    parts: ['react/tabs'], uses: ['CountTag'],
    agent: [{ name: 'pagination', state: ['page'], actions: ['next'] }],
    states: ['disabled'], events: ['onValueChange'],
  });
  assert.equal(sectionsOf(text, SECTION_TITLES.behavior), [
    '## Behavior',
    '',
    'ui-sdk: `react/tabs`. Composes: `CountTag`.',
    'Agent layer `pagination`: state `page`; actions `next`.',
    'States: `disabled`.',
    'Events: `onValueChange`.',
  ].join('\n'));
});

test('an agent layer with no part is not read as "No ui-sdk part."', () => {
  const text = render({ parts: [], uses: [], agent: [{ name: 'link', state: ['href'] }], states: [], events: [] });
  assert.equal(sectionsOf(text, SECTION_TITLES.behavior), '## Behavior\n\nNo ui-sdk part, agent layer only.\nAgent layer `link`: state `href`.');
  const wrapped = render({ parts: [], uses: ['Icon'], agent: [{ name: 'link' }], states: [], events: [] });
  assert.match(sectionsOf(wrapped, SECTION_TITLES.behavior), /^## Behavior\n\nNo ui-sdk part of its own, agent layer only\. Composes: `Icon`\.\n/);
});

test('a wrapper with no part of its own says what it composes', () => {
  const text = render({ parts: [], uses: ['Tag'], agent: [], states: [], events: [] });
  assert.match(sectionsOf(text, SECTION_TITLES.behavior), /No ui-sdk part of its own\. Composes: `Tag`\./);
});

test('a record with no behavior has no section', () => {
  const manifest = { components: [{ name: 'X', kind: 'component', group: 'g', source: 'a/X/X.jsx', props: [] }] };
  assert.equal(sectionsOf(renderComponent(componentFacts(manifest, 'X'), null), SECTION_TITLES.behavior), null);
});
