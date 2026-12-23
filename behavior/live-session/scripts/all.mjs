/** Runs every failing script, two at a time, `--times` n each, and prints one line per script. */
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const flags = process.argv.slice(2).filter((arg, i, all) => arg === '--times' || all[i - 1] === '--times');
const only = process.argv.slice(2).find((arg) => arg.startsWith('F'));
const queue = fs.readdirSync(here).filter((file) => /^F\d/.test(file) && (!only || file.startsWith(only))).sort();
const run = (file) => new Promise((resolve) => {
    let said = '';
    const child = spawn(process.execPath, [path.join(here, file), ...flags]);
    child.stdout.on('data', (data) => { said += data; });
    child.stderr.on('data', (data) => { said += data; });
    child.on('close', (code) => { console.log(`${file.split('-')[0].padEnd(5)}${said.trim()}`); resolve(code); });
});
await Promise.all([1, 2].map(async () => { while (queue.length) await run(queue.shift()); }));
