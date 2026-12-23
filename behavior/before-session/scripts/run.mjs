/**
 * Runs the failure scripts against the shipped screens. Each check says what
 * should happen; it fails today and passes once the cause is fixed.
 *   node behavior/before-session/scripts/run.mjs [number…] [--times 10] [--build]
 *   node behavior/before-session/scripts/run.mjs --walks    what should hold, and does
 * Exit code: 0 when every check holds, 1 when a failure shows, 2 when a script itself broke.
 */
import { readdirSync } from 'node:fs';
import path from 'node:path';
import { ROOT, Failure, build, launch, open, serve } from './lib.mjs';

const args = process.argv.slice(2);
const at = args.indexOf('--times');
const times = at < 0 ? 1 : Number(args[at + 1]);
const wanted = args.filter((arg, i) => /^\d+$/.test(arg) && (at < 0 || i !== at + 1)).map((n) => n.padStart(2, '0'));
const folder = path.join(ROOT, 'behavior/before-session', args.includes('--walks') ? 'walks' : 'failures');

build();
const server = await serve();
const browser = await launch();
const jobs = [];
for (const file of readdirSync(folder).sort()) {
    if (wanted.length && !wanted.includes(file.slice(0, 2))) continue;
    const { title, checks } = await import(path.join(folder, file));
    for (const [name, check] of Object.entries(checks)) jobs.push({ number: file.slice(0, 2), title, name, check, failed: 0, broke: 0, said: '' });
}
const queue = jobs.flatMap((job) => Array.from({ length: times }, () => job));
await Promise.all(Array.from({ length: 6 }, async () => {
    while (queue.length) {
        const job = queue.shift();
        const pages = [];
        try {
            await job.check(async (...rest) => {
                const page = await open(browser, server.url, ...rest);
                pages.push(page);
                return page;
            });
        } catch (error) {
            if (error instanceof Failure) job.failed += 1;
            else job.broke += 1;
            job.said = error.message.split('\n')[0];
        }
        await Promise.all(pages.map((page) => page.context().close()));
    }
}));
await browser.close();
server.close();

let last = '';
jobs.forEach(({ number, title, name, failed, broke, said }) => {
    if (number !== last) console.log(`\n${/^\d/.test(number) ? `${number} ` : ''}${title}`);
    last = number;
    const state = broke ? `SCRIPT BROKE ${broke}/${times}` : failed ? `fails ${failed}/${times}` : 'holds';
    console.log(`   ${state}: ${name}${said ? `\n      ${said}` : ''}`);
});
process.exit(jobs.some((j) => j.broke) ? 2 : Number(jobs.some((j) => j.failed)));
