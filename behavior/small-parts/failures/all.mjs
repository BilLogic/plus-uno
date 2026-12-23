/* Runs every failure script, three at a time: node behavior/small-parts/failures/all.mjs [--times=10] */
import { spawn } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { start } from '../lib/harness.mjs';

const here = fileURLToPath(new URL('.', import.meta.url));
const queue = readdirSync(here).filter((f) => /^\d/.test(f)).sort();
await (await start({ rebuild: process.argv.includes('--rebuild') })).stop();
const args = process.argv.slice(2).filter((a) => a !== '--rebuild');
const out = [];
const work = async () => {
    for (let f = queue.shift(); f; f = queue.shift()) {
        await new Promise((done) => {
            const child = spawn('node', [here + f, ...args]); let text = '';
            child.stdout.on('data', (d) => { text += d; }); child.stderr.on('data', (d) => { text += d; });
            child.on('close', (code) => { out.push([f, code, text]); done(); });
        });
    }
};
await Promise.all([work(), work(), work()]);
out.sort().forEach(([, , text]) => console.log(text));
const failing = out.filter(([, code]) => code).length;
console.log(`${failing} of ${out.length} failures still happen`);
process.exitCode = failing ? 1 : 0;
