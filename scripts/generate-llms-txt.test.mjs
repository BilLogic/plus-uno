// The llms.txt generator and check over stub facts: it writes the files the deploy serves,
// passes on what it wrote, and fails on a removed twin. The real repo is check:llms-txt's to report.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { run, write } from './generate-llms-txt.mjs';

const out = () => fs.mkdtempSync(path.join(os.tmpdir(), 'llms-'));

const ANSWERS = {
  Button: { name: 'Button', status: 'exists', kind: 'component', import: "import { Button } from '@/components';", group: 'actions', source: 'design-system/src/components/Button.jsx', summary: 'A click target.', props: [], aliases: [], aliasOf: null },
};
const inputs = {
  facts: { barrels: { '@/components': new Set(['Button']) }, lookup: (name) => ANSWERS[name], manifests: { tokens: { tokens: [] } } },
  patterns: new Map([['Forms', '# Forms\n\nHow forms work.\n']]),
};

test('write puts the index at the root and beside the Storybook, twins under the Storybook', () => {
  const dist = out();
  write(undefined, dist, inputs);
  assert.ok(fs.existsSync(path.join(dist, 'llms.txt')));
  assert.ok(fs.existsSync(path.join(dist, 'storybook/llms.txt')));
  assert.ok(fs.existsSync(path.join(dist, 'storybook/llms/components/Button.md')));
  assert.deepEqual(run({ ...inputs, dir: path.join(dist, 'storybook') }), []);
});

test('a removed twin in the written output fails the check by name', () => {
  const dist = out();
  write(undefined, dist, inputs);
  fs.rmSync(path.join(dist, 'storybook/llms/components/Button.md'));
  const findings = run({ ...inputs, dir: path.join(dist, 'storybook') });
  assert.equal(findings.length, 1);
  assert.match(findings[0].message, /Button has no twin/);
});

test('a missing index in the written output fails', () => {
  const dist = out();
  write(undefined, dist, inputs);
  fs.rmSync(path.join(dist, 'storybook/llms.txt'));
  assert.match(run({ ...inputs, dir: path.join(dist, 'storybook') }).map((f) => f.message).join('\n'), /llms\.txt is missing/);
});
