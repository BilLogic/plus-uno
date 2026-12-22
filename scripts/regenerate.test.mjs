import { test } from 'node:test';
import assert from 'node:assert/strict';

import { GENERATED } from './checks.registry.mjs';

const at = (generator) => GENERATED.findIndex((record) => record.generator === `scripts/${generator}`);

/** Each generator is a record, and each runs after the one before it. */
function inOrder(...generators) {
  for (const generator of generators) assert.ok(at(generator) >= 0, `${generator} has a record`);
  for (let i = 1; i < generators.length; i++) assert.ok(at(generators[i - 1]) < at(generators[i]), `${generators[i - 1]} runs before ${generators[i]}`);
}

test('regenerate runs flow parts before flow views and ds-index', () => {
  inOrder('generate-flow-parts.mjs', 'generate-flow-views.mjs', 'generate-ds-index.mjs');
});

test('regenerate runs every generator a check reads, each after the inputs it builds from', () => {
  for (const tokens of ['generate-color-tokens.mjs', 'generate-design-tokens.mjs', 'generate-all-tokens.js']) {
    inOrder(tokens, 'export-kit-art.mjs');
    inOrder(tokens, 'generate-token-registry.mjs');
    inOrder(tokens, 'generate-ds-stylesheet.mjs');
  }
  inOrder('generate-component-docs.mjs', 'generate-knowledge-components.js', 'generate-ds-stylesheet.mjs');
  inOrder('generate-cheat-sheet.js', 'generate-docs-agent-files.mjs', 'generate-ds-index.mjs');
  assert.ok(at('generate-check-scripts.mjs') >= 0);
  assert.ok(at('generate-index.mjs') >= 0);
});
