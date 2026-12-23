/* Runs every failure's script, four at a time. `node behavior/data-ai/run.mjs [part of a file name]`. Exits 1 while any still fails. */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildHarness } from './lib.mjs';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'failures');
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.mjs') && (!process.argv[2] || f.includes(process.argv[2]))).sort();
await buildHarness();
const out = {};
const queue = [...files];
await Promise.all(Array.from({ length: 4 }, async () => {
    for (let f = queue.shift(); f; f = queue.shift()) {
        out[f] = await new Promise((resolve) => {
            let text = '';
            const child = spawn(process.execPath, [path.join(dir, f)], { env: { ...process.env, REBUILD: '' } });
            child.stdout.on('data', (d) => { text += d; });
            child.stderr.on('data', (d) => { text += d; });
            child.on('close', (code) => resolve({ text, code }));
        });
    }
}));
files.forEach((f) => process.stdout.write(out[f].text));
const failing = files.filter((f) => out[f].code === 1).length;
const broken = files.filter((f) => out[f].code > 1).length;
console.log(`\n${failing} of ${files.length} still fail${broken ? `, and ${broken} scripts broke` : ''}.`);
process.exitCode = failing || broken ? 1 : 0;
