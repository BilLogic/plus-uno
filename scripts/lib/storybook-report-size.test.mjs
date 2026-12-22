/**
 * Tests for the reporter that keeps the Storybook gate's JSON report small,
 * with no Vitest run: the hook is driven with the shape Vitest hands it.
 *
 * Run: npm run test:scripts
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import ReportSize, { dropReports } from './storybook-report-size.mjs';

const storyMeta = () => ({
  storyId: 'flows-example--default',
  componentName: 'Example',
  reports: [{ type: 'a11y', version: 1, status: 'passed', result: { passes: [{ id: 'region', nodes: ['<main>'] }] } }],
});

test('the attached reports are dropped and the rest of meta is kept', () => {
  const meta = storyMeta();
  assert.equal(dropReports(meta), meta);
  assert.deepEqual(meta, { storyId: 'flows-example--default', componentName: 'Example' });
});

test('the rendered agent check\'s report is kept, for the gate to read', () => {
  const agent = { type: 'agent-names', version: 1, status: 'warning', result: { unnamed: ['tabs c3'] } };
  const meta = storyMeta();
  meta.reports.push(agent);
  dropReports(meta);
  assert.deepEqual(meta.reports, [agent]);
});

test('a test with no meta, or no reports, is left alone', () => {
  assert.equal(dropReports(undefined), undefined);
  assert.deepEqual(dropReports({ storyId: 'a--b' }), { storyId: 'a--b' });
});

test('the reporter empties the object the JSON reporter serializes later', () => {
  const task = { meta: storyMeta() };
  const testCase = { meta: () => task.meta };
  new ReportSize().onTestCaseResult(testCase);
  assert.equal('reports' in task.meta, false);
  assert.equal(JSON.stringify(task).includes('<main>'), false);
});

test('the reporter does not throw on a test case without meta', () => {
  assert.doesNotThrow(() => new ReportSize().onTestCaseResult({}));
});

test('the gate runs Vitest with this reporter', () => {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const gate = fs.readFileSync(path.join(here, '..', 'check-storybook.mjs'), 'utf8');
  assert.match(gate, /--reporter=\.\/scripts\/lib\/storybook-report-size\.mjs/);
});
