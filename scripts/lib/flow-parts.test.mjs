/**
 * Tests for scripts/lib/flow-parts.mjs:
 * Computes flow-local Parts data (Built from, Where used, states, props).
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { buildFlowParts, parsePropTypes, partBuiltFrom, partWhereUsed } from './flow-parts.mjs';

test('buildFlowParts discovers Login flow Parts and computes Built from, Where used, states, and props', () => {
  const repoRoot = process.cwd();
  const data = buildFlowParts(repoRoot);

  assert.ok(data.Login, 'has Login flow entry');
  const { LoginCard, LoginShell } = data.Login;

  assert.ok(LoginCard, 'LoginCard is discovered');
  assert.equal(LoginCard.name, 'Log in card');
  assert.deepEqual(LoginCard.builtFrom.components, ['Button', 'Link', 'SectionMessage']);
  assert.deepEqual(LoginCard.builtFrom.templates, ['Card']);
  assert.ok(LoginCard.builtFrom.patterns.includes('Notifications'));
  assert.deepEqual(LoginCard.whereUsed, ['Log in']);
  assert.ok(Array.isArray(LoginCard.states));
  assert.ok(Array.isArray(LoginCard.props));
  const noticeProp = LoginCard.props.find((p) => p.name === 'notice');
  assert.ok(noticeProp, 'has notice prop');
  assert.equal(noticeProp.required, false);

  assert.ok(LoginShell, 'LoginShell is discovered');
  assert.equal(LoginShell.name, 'Login shell');
  assert.deepEqual(LoginShell.builtFrom.components, ['Heading', 'Link', 'Logo']);
  assert.deepEqual(LoginShell.builtFrom.templates, ['Page']);
  assert.deepEqual(LoginShell.whereUsed, ['Before you start', 'Log in', 'Try a demo']);
  assert.deepEqual(LoginShell.states, []);
  assert.ok(Array.isArray(LoginShell.props));
  const titleProp = LoginShell.props.find((p) => p.name === 'title');
  assert.ok(titleProp, 'has title prop');
});

test('partBuiltFrom extracts components and templates drawn as JSX in source', () => {
  const src = `
    import React from 'react';
    import { Button, Link } from '@/components';
    import { Card } from '@/templates';
    import Unused from './Unused.jsx';

    export default () => (
      <Card>
        <Button text="Click" />
      </Card>
    );
  `;
  const built = partBuiltFrom(src);
  assert.deepEqual(built.components, ['Button']);
  assert.deepEqual(built.templates, ['Card']);
});

test('parsePropTypes parses prop names, types, requirements and JSDoc descriptions', () => {
  const src = `
    Component.propTypes = {
      /** The title of the modal. */
      title: PropTypes.string.isRequired,
      /** Optional theme mode. */
      theme: PropTypes.oneOf(['light', 'dark']),
      /** Click callback. */
      onClick: PropTypes.func,
    };
  `;
  const props = parsePropTypes(src);
  assert.equal(props.length, 3);
  assert.deepEqual(props[0], {
    name: 'title',
    type: 'string',
    required: true,
    defaultValue: null,
    description: 'The title of the modal.',
  });
  assert.deepEqual(props[1], {
    name: 'theme',
    type: "oneOf(['light', 'dark'])",
    required: false,
    defaultValue: null,
    description: 'Optional theme mode.',
  });
});
