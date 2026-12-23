import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { run } from './check-ui-sdk-modules.mjs';
import { uiSdkModules } from './lib/ui-sdk-modules.mjs';

const config = (include) =>
  `export default { test: { projects: [{ optimizeDeps: { include: ${include} }, test: { name: 'storybook' } }] } };\n`;

function withTree(t, files) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ui-sdk-modules-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  for (const [rel, text] of Object.entries(files)) {
    const abs = path.join(root, rel);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, text, 'utf8');
  }
  return root;
}

test('fails on an import the config does not list, once per module, where it is first imported', (t) => {
  const root = withTree(t, {
    'vite.config.js': config("['@ui-sdk/react/menu', /* '@ui-sdk/core/dialog' */]"),
    'design-system/src/components/A.jsx': "import { Menu } from '@ui-sdk/react/menu';\nimport { Dialog } from '@ui-sdk/core/dialog';\n",
    'design-system/src/components/B.jsx': "import { Dialog } from '@ui-sdk/core/dialog';\n",
  });
  const findings = run({ repoRoot: root });
  assert.equal(findings.length, 1);
  assert.equal(findings[0].file, 'design-system/src/components/A.jsx');
  assert.equal(findings[0].line, 2);
  assert.match(findings[0].message, /@ui-sdk\/core\/dialog/);
});

test('passes when every import is listed, and leaves other packages and other folders alone', (t) => {
  const root = withTree(t, {
    'vite.config.js': config("['@ui-sdk/react/menu']"),
    'design-system/src/components/A.jsx': "import { Menu } from '@ui-sdk/react/menu';\nimport { motion } from 'motion/react';\n",
    'scripts/a.mjs': "import '@ui-sdk/react/calendar';\n",
  });
  assert.deepEqual(run({ repoRoot: root }), []);
});

test('passes on an import nobody listed when the config reads the list from the source', (t) => {
  const root = withTree(t, {
    'vite.config.js': config('[...uiSdkModules(dirname)]'),
    'design-system/src/components/A.jsx': "import { Dialog } from '@ui-sdk/core/dialog';\n",
  });
  assert.deepEqual(run({ repoRoot: root }), []);
});

test('fails when the config has no list', (t) => {
  const root = withTree(t, { 'vite.config.js': 'export default {};\n' });
  assert.equal(run({ repoRoot: root })[0].file, 'vite.config.js');
});

test('the list reads every way of importing a module, once each and sorted, and no plain mention', (t) => {
  const root = withTree(t, {
    'design-system/src/a.js': "export * from '@ui-sdk/react/tree';\nconst load = () => import(\n  \"@ui-sdk/core\"\n);\n",
    'design-system/src/b.mdx': "import { Menu } from '@ui-sdk/react/menu';\n\nBuilt on `@ui-sdk/react/tooltip`.\n",
    'design-system/src/table.jsx': "export const rows = [{ pkg: '@ui-sdk/react' }];\n",
    '.storybook/preview.jsx': "import '@ui-sdk/react/menu';\n",
  });
  assert.deepEqual(uiSdkModules(root), ['@ui-sdk/core', '@ui-sdk/react/menu', '@ui-sdk/react/tree']);
});
