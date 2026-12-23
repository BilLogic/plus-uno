/** Builds the bench once, then runs every script (or those whose name starts with an argument), three at a time. `RUNS=10 node run-all.mjs 03 05` */
import { spawn } from 'node:child_process';
import { readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from './lib.mjs';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'tests');
const only = process.argv.slice(2);
const files = readdirSync(dir).filter((f) => f.endsWith('.mjs') && (!only.length || only.some((o) => f.startsWith(o)))).sort();
build();
const totals = { pass: 0, FAIL: 0, BROKE: 0 };
const next = async () => {
    const file = files.shift();
    if (!file) return;
    const out = await new Promise((ok) => {
        let text = '';
        const child = spawn('node', [path.join(dir, file)], { env: process.env });
        child.stdout.on('data', (d) => { text += d; });
        child.stderr.on('data', (d) => { text += d; });
        child.on('close', () => ok(text));
    });
    for (const line of out.split('\n')) { const kind = line.match(/^(pass|FAIL|BROKE)/)?.[1]; if (kind) totals[kind] += 1; }
    console.log(`\n${file}\n${out.trimEnd()}`);
    await next();
};
await Promise.all([next(), next(), next()]);
console.log(`\n${totals.FAIL} wrong, ${totals.pass} passed, ${totals.BROKE} could not run`);
process.exit(totals.FAIL || totals.BROKE ? 1 : 0);
