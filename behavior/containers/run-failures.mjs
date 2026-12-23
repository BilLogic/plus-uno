// Runs every failing script, three at a time. TRIES=10 node run-failures.mjs
import { spawn } from 'child_process';
import { readdirSync } from 'fs';
import { dirname, resolve } from 'path';
import { fileURLToPath } from 'url';
import { startServer } from './lib/harness.mjs';
const here = resolve(dirname(fileURLToPath(import.meta.url)), 'failures');
const files = readdirSync(here).filter((file) => file.endsWith('.mjs')).sort(); const said = {};
const stop = await startServer();
const work = async () => { while (files.length) { const file = files.shift(); said[file] = await new Promise((done) => { let out = ''; const run = spawn('node', [resolve(here, file)]); run.stdout.on('data', (d) => { out += d; }); run.stderr.on('data', (d) => { out += d; }); run.on('close', () => done(out)); }); } };
await Promise.all([work(), work(), work()]); stop();
Object.keys(said).sort().forEach((file) => process.stdout.write(said[file]));
