import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';

import { a11yFailures, axePath, axeScript } from './docs-a11y.mjs';

const hit = (rule, impact, target) => ({ rule, impact, target, help: 'help' });

test('a serious finding fails, once per rule, with a count', () => {
  const out = a11yFailures([{ page: 'a--docs', mode: 'light', found: [hit('color-contrast', 'serious', '.x'), hit('color-contrast', 'serious', '.y')] }]);
  assert.deepEqual(out, ['a--docs (light): color-contrast, help: .x and 1 more']);
});

test('moderate findings are not counted, and the scan leaves out Storybook\'s JSON editor', () => {
  assert.match(axeScript(), /\.rejt-tree/);
  const found = [hit('landmark-unique', 'moderate', 'main')];
  assert.deepEqual(a11yFailures([{ page: 'a--docs', mode: 'dark', found }]), []);
});

// GitHub's harness job installs nothing at the root, so there is no addon to resolve there.
const installed = fs.existsSync(new URL('../node_modules/@storybook/addon-a11y', import.meta.url));

test('the axe script resolves from the accessibility addon', { skip: !installed && 'no root node_modules' }, () => {
  assert.ok(fs.existsSync(axePath()));
});

test('a Don\'t card is left out, and an accepted page keeps its other rules', () => {
  assert.match(axeScript(), /data-verdict="dont"/);
  const found = [hit('color-contrast', 'serious', '.x'), hit('label', 'serious', 'input')];
  assert.deepEqual(a11yFailures([{ page: 'foundations-visual-color--docs (Usage tab)', mode: 'light', found }]), [
    'foundations-visual-color--docs (Usage tab) (light): label, help: input',
  ]);
});
