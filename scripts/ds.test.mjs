/**
 * The two adapters of the design-system lookup, each spawned as its user
 * starts it: the `ds` command from a shell, and the MCP server over stdio
 * through the SDK's own client. What they answer is `lib/ds-lookup.test.mjs`'s
 * subject; these hold the wiring.
 *
 * Run: npm run test:scripts
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import test from 'node:test';

import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

import { REPO_ROOT } from './lib/corpus.mjs';
import { usageFor } from './ds.mjs';
import { createLookup } from './lib/ds-lookup.mjs';

test('the ds command answers find with Card and its import', () => {
  const out = execFileSync(process.execPath, [path.join(REPO_ROOT, 'scripts/ds.mjs'), 'find', 'card'], { encoding: 'utf8' });
  assert.match(out, /^container\s+Card\s+→ ds_guide\("card"\)/m);
  const json = JSON.parse(execFileSync(process.execPath, [path.join(REPO_ROOT, 'scripts/ds.mjs'), 'find', 'card', '--json'], { encoding: 'utf8' }));
  assert.equal(json.results[0].name, 'Card');
  assert.equal(json.results[0].import, "import { Card } from '@/components';");
});

test('the MCP server lists exactly the five tools, in order, and answers ds_find', async () => {
  const client = new Client({ name: 'ds-test', version: '0.0.0' });
  await client.connect(new StdioClientTransport({ command: process.execPath, args: [path.join(REPO_ROOT, 'scripts/ds-mcp.mjs')], cwd: REPO_ROOT, stderr: 'pipe' }));
  try {
    const { tools } = await client.listTools();
    assert.deepEqual(tools.map((t) => t.name), ['ds_find', 'ds_get', 'ds_tokens', 'ds_guide', 'ds_check']);
    assert.match(client.getInstructions(), /start.*ds_find.*ds_check/is);
    const result = await client.callTool({ name: 'ds_find', arguments: { query: 'card' } });
    assert.match(result.content[0].text, /Card/);
  } finally {
    await client.close();
  }
});

test('the ds command checks code passed with --code and exits 1 on an escape', () => {
  const run = (code) => {
    try {
      return { status: 0, out: execFileSync(process.execPath, [path.join(REPO_ROOT, 'scripts/ds.mjs'), 'check', '--code', code, '--path', 'f.jsx'], { encoding: 'utf8', stdio: 'pipe' }) };
    } catch (e) {
      return { status: e.status, out: `${e.stdout}${e.stderr}` };
    }
  };
  const bad = run('export default () => <button onClick={() => {}}>Save</button>;');
  assert.equal(bad.status, 1);
  assert.match(bad.out, /ds\/no-raw-control/);
  const good = run("import { Button } from '@/components';\nexport default () => <Button text=\"Save\" />;");
  assert.equal(good.status, 0, good.out);
  assert.doesNotMatch(good.out, /Pass code/);
});

test('the usage names Flows only when the index has them', () => {
  const real = usageFor(createLookup(REPO_ROOT).features);
  assert.match(real, /guide \[topic \| rule id \| flow <name> \| screen <area>\[\/<tab>\]\/<page>\]/);
  assert.match(real, /"flows" and "screens" list both shelves/);
  const without = usageFor({ flows: false });
  assert.doesNotMatch(without, /flow/i);
  assert.match(without, /guide \[topic \| rule id\]/);
});
