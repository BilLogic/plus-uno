/**
 * Tests for scripts/lib/flow-parts.mjs:
 * Computes flow-local Parts data (Built from, Where used, states, props).
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import {
  buildFlowParts,
  readableDefault,
  partBuiltFrom,
  partWhereUsed,
  resolveComponentFile,
  screenImportsComponent,
  screenReachesPart,
} from './flow-parts.mjs';

test('buildFlowParts discovers Login flow Parts and computes Built from, Where used, and states', () => {
  const repoRoot = process.cwd();
  const data = buildFlowParts(repoRoot);

  assert.ok(data.Login, 'has Login flow entry');
  const { LoginCard, LoginPage } = data.Login;

  assert.ok(LoginCard, 'LoginCard is discovered');
  assert.equal(LoginCard.name, 'Login card');
  assert.deepEqual(LoginCard.builtFrom.components, ['Button', 'Link', 'SectionMessage', 'Separator']);
  assert.deepEqual(LoginCard.builtFrom.containers, ['Card']);
  assert.deepEqual(LoginCard.builtFrom.patterns, []);
  assert.deepEqual(LoginCard.whereUsed, ['Overview']);
  assert.ok(Array.isArray(LoginCard.states));
  assert.equal(LoginCard.states.length, 7);

  assert.ok(LoginPage, 'LoginPage is discovered');
  assert.equal(LoginPage.name, 'Login page');
  assert.deepEqual(LoginPage.builtFrom.components, ['Heading', 'Link', 'Logo']);
  assert.deepEqual(LoginPage.builtFrom.containers, ['Page']);
  assert.deepEqual(LoginPage.builtFrom.patterns, []);
  assert.deepEqual(LoginPage.whereUsed, ['Before you start', 'Overview', 'Try a demo']);
  assert.deepEqual(LoginPage.states, []);
});

test('partBuiltFrom extracts components and containers drawn as JSX in source', () => {
  const src = `
    import React from 'react';
    import { Button, Link } from '@/components';
    import { Card } from '@/components';
    import Unused from './Unused.jsx';

    export default () => (
      <Card>
        <Button text="Click" />
      </Card>
    );
  `;
  const built = partBuiltFrom(src);
  assert.deepEqual(built.components, ['Button']);
  assert.deepEqual(built.containers, ['Card']);
});

test('buildFlowParts discovers a second Flow and Part on a fixture tree with no Login-specific code', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'flow-parts-fixture-'));
  try {
    const dir = 'design-system/src/flows/area/checkout';
    const files = {
      [`${dir}/Checkout.stories.jsx`]: `
        import CheckoutFlow from './CheckoutFlow.jsx';
        export default { title: 'Flows/Area/Checkout', component: CheckoutFlow };
        export const WholeFlow = {};
      `,
      [`${dir}/CheckoutFlow.jsx`]: `
        import React from 'react';
        import { Frame } from '@/components';
        export default () => <Frame />;
      `,
      [`${dir}/Review.stories.jsx`]: `
        import CheckoutFlow from './CheckoutFlow.jsx';
        export default { title: 'Flows/Area/Checkout/Review', component: CheckoutFlow, args: { initialScreen: 'review' } };
        export const Default = {};
      `,
      [`${dir}/ReviewStep.jsx`]: `
        import React from 'react';
        import CheckoutSummary from './CheckoutSummary.jsx';
        export default { id: 'review', Screen: () => <CheckoutSummary /> };
      `,
      [`${dir}/CheckoutSummary.jsx`]: `
        import React from 'react';
        import { Button } from '@/components';
        import { Card } from '@/components';
        export const PART_PATTERNS = ['Forms'];
        export default function CheckoutSummary() {
          return <Card><Button text="Confirm" /></Card>;
        }
      `,
      [`${dir}/CheckoutSummary.stories.jsx`]: `
        import React from 'react';
        import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
        import CheckoutSummary from './CheckoutSummary.jsx';
        export default {
          title: 'Flows/Area/Checkout/Parts/Checkout summary',
          component: CheckoutSummary,
          excludeStories: ['ANATOMY', 'RULES'],
        };
        export const ANATOMY = [];
        export const RULES = [];
        export const PartPageStory = { render: () => <PartPage part="CheckoutSummary" /> };
        export const Default = { name: 'Default', render: () => <CheckoutSummary /> };
        export const Processing = { name: 'Processing state', render: () => <CheckoutSummary /> };
      `,
    };

    for (const [rel, src] of Object.entries(files)) {
      const full = path.join(root, rel);
      fs.mkdirSync(path.dirname(full), { recursive: true });
      fs.writeFileSync(full, src);
    }

    const data = buildFlowParts(root);
    assert.ok(data.Checkout || data['Area/Checkout'], 'discovers Checkout flow');
    const flowData = data.Checkout || data['Area/Checkout'];
    const part = flowData.CheckoutSummary;
    assert.ok(part, 'discovers CheckoutSummary part');
    assert.equal(part.name, 'Checkout summary');
    assert.equal(part.componentName, 'CheckoutSummary');
    assert.deepEqual(part.whereUsed, ['Review']);
    assert.deepEqual(part.builtFrom.components, ['Button']);
    assert.deepEqual(part.builtFrom.containers, ['Card']);
    assert.deepEqual(part.builtFrom.patterns, ['Forms']);
    assert.deepEqual(part.states, ['Default', 'Processing']);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('resolveComponentFile resolves a Core component from @/components barrel', () => {
  const repoRoot = process.cwd();
  const buttonFile = resolveComponentFile(repoRoot, 'Button');
  assert.equal(buttonFile, 'design-system/src/components/buttons/Button/Button.jsx');

  const missing = resolveComponentFile(repoRoot, 'NonExistentComponent123');
  assert.equal(missing, null);
});

test('screenImportsComponent checks if screen source imports a Core component', () => {
  const repoRoot = process.cwd();
  const importsButton = screenImportsComponent(
    repoRoot,
    'design-system/src/flows/login/LoginCard.jsx',
    'Button',
    'design-system/src/flows/login',
  );
  assert.equal(importsButton, true);

  const importsAvatar = screenImportsComponent(
    repoRoot,
    'design-system/src/flows/login/LoginCard.jsx',
    'Avatar',
    'design-system/src/flows/login',
  );
  assert.equal(importsAvatar, false);
});

test('buildFlowParts marks Core Part with isCore and lists its own component name in builtFrom.components', () => {
  const repoRoot = process.cwd();
  const data = buildFlowParts(repoRoot);

  assert.ok(data.Toolkit, 'has Toolkit flow entry');
  const { AiNoteCleanup, AiQuestionBlock } = data.Toolkit;

  assert.ok(AiNoteCleanup, 'AiNoteCleanup is discovered');
  assert.equal(AiNoteCleanup.isCore, true);
  assert.deepEqual(AiNoteCleanup.builtFrom.components, ['AiNoteCleanup']);
  assert.deepEqual(AiNoteCleanup.builtFrom.containers, []);

  assert.ok(AiQuestionBlock, 'AiQuestionBlock is discovered');
  assert.equal(AiQuestionBlock.isCore, true);
  assert.deepEqual(AiQuestionBlock.builtFrom.components, ['AiQuestionBlock']);
  assert.deepEqual(AiQuestionBlock.builtFrom.containers, []);
});

test('buildFlowParts computes Flow-local Part without isCore and with imported components in builtFrom', () => {
  const repoRoot = process.cwd();
  const data = buildFlowParts(repoRoot);

  assert.ok(data.Toolkit, 'has Toolkit flow entry');
  const { ReflectionDueCard } = data.Toolkit;

  assert.ok(ReflectionDueCard, 'ReflectionDueCard is discovered');
  assert.equal(ReflectionDueCard.isCore, undefined);
  assert.deepEqual(ReflectionDueCard.builtFrom.components, ['Button', 'ProgressBar']);
  assert.deepEqual(ReflectionDueCard.builtFrom.containers, ['Card']);
});


test('where a Part is used leaves out the retired journeys, by name and by story title', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'flow-parts-retired-'));
  try {
    const dir = 'design-system/src/flows/area/checkout';
    const write = (rel, src) => {
      fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
      fs.writeFileSync(path.join(root, rel), src);
    };
    write(`${dir}/Summary.jsx`, 'export default () => null;\n');
    for (const f of ['Review', 'Whole', 'Titled']) write(`${dir}/${f}.jsx`, "import Summary from './Summary.jsx';\nexport default () => <Summary />;\n");
    const sibling = (name, title, file) => ({ name, title, source: dir, screens: [], frame: { file: `${dir}/${file}.jsx` } });
    const siblings = [
      sibling('Review', 'Flows/Area/Review', 'Review'),
      sibling('App journey', 'Flows/Area/App journey', 'Whole'),
      sibling('Checkout', 'Flows/Area/Tutors journey', 'Titled'),
    ];
    assert.deepEqual(partWhereUsed(root, { source: dir, screens: [] }, `${dir}/Summary.jsx`, siblings), ['Review']);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('a Part table shows a written default only when a reader can use it, never a name from the code', () => {
  for (const literal of ["'open'", '3', '-1', 'false', 'true', 'null', '[]', '{}', '() => {}']) assert.equal(readableDefault(literal), literal);
  for (const name of ['SESSIONS_DEFAULT_NOW', 'SUPERVISOR.name', 'HOME_NOTICES.fillin', 'defaultCopy']) assert.equal(readableDefault(name), null);
});
