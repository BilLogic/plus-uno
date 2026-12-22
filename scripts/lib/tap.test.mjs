import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';

import { failuresOnly } from './tap.mjs';

const RUNNER = pathToFileURL(path.resolve(import.meta.dirname, '../harness-runner.mjs')).href;

/** Real TAP from a real run of `source`. */
const runSuite = (t, source) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tap-'));
  t.after(() => fs.rmSync(dir, { recursive: true }));
  const file = path.join(dir, 'a.test.mjs');
  fs.writeFileSync(file, `import test from 'node:test';\nimport assert from 'node:assert/strict';\n${source}`);
  const { NODE_TEST_CONTEXT, ...env } = process.env;
  return spawnSync(process.execPath, ['--test', '--test-reporter=tap', file], { encoding: 'utf8', env }).stdout;
};

test('a red suite keeps the failing test, its reason and the counts, and drops the green ones', (t) => {
  const cut = failuresOnly(runSuite(t, `
    for (let i = 0; i < 40; i += 1) test('green ' + i, () => {});
    test('the outer one', async (t) => { await t.test('the broken one', () => assert.equal(1, 2, 'one is not two')); });
  `));
  assert.match(cut, /not ok \d+ - the broken one/);
  assert.match(cut, /one is not two/);
  assert.match(cut, /not ok \d+ - the outer one/);
  assert.match(cut, /^# fail 2$/m); // node counts the parent as well
  assert.doesNotMatch(cut, /green/);
});

test('a file that crashes keeps the reason, which node prints only as a comment', (t) => {
  const cut = failuresOnly(runSuite(t, "test('green', () => {});\nawait import('./nope-missing.mjs');"));
  assert.match(cut, /not ok \d+ - .*a\.test\.mjs/);
  assert.match(cut, /Cannot find module .*nope-missing\.mjs/);
  assert.doesNotMatch(cut, /ok \d+ - green/);
});

test('a failure that quotes TAP keeps its own diagnostic', (t) => {
  const cut = failuresOnly(runSuite(t, `test('quotes', () => { throw new Error("first\\n  failureType: 'subtestsFailed'\\nTHE REASON"); });`));
  assert.match(cut, /THE REASON/);
});

test('output that names no failing test is kept whole, so a crash is never hidden', () => {
  for (const text of ['src/a.ts(3,1): error TS2304', 'TAP version 13\nok 1 - fine\nSegmentation fault']) {
    assert.equal(failuresOnly(text), text);
  }
});

test('a report larger than a pipe holds arrives whole', () => {
  const code = `import { exitDrained } from ${JSON.stringify(RUNNER)};
    console.error('x'.repeat(2_000_000)); console.error('THE END'); await exitDrained(3);`;
  const run = spawnSync('sh', ['-c', '"$0" --input-type=module -e "$1" 2>&1 | (sleep 1; cat); ', process.execPath, code], { encoding: 'utf8', maxBuffer: 8e6 });
  assert.match(run.stdout, /THE END\n$/);
  assert.equal(run.stdout.length, 2_000_009);
});
