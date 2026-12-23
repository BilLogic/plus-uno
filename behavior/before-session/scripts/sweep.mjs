/**
 * Opens every shipped story in scope (not the docs pages that only frame other stories), lets its own play finish, and lists what
 * the console said and whether the play failed.
 *   node behavior/before-session/scripts/sweep.mjs [pattern]
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { ROOT, build, launch, serve } from './lib.mjs';

build();
const { entries } = JSON.parse(readFileSync(path.join(ROOT, 'behavior/before-session/build/index.json'), 'utf8'));
const ids = Object.values(entries).filter((e) => e.type === 'story' && !e.id.startsWith('probe') && !/part-page-story|overview--(home|sessions|students)$/.test(e.id)).map((e) => e.id);
const server = await serve();
const browser = await launch();
const said = new Map();
const broken = [];
const only = process.argv[2];
const queue = ids.filter((id) => !only || new RegExp(only).test(id));
const count = queue.length;
await Promise.all(Array.from({ length: 5 }, async () => {
    while (queue.length) {
        const id = queue.shift();
        const began = Date.now();
        const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, permissions: ['clipboard-read', 'clipboard-write'] });
        const page = await context.newPage();
        const hear = (text) => {
            // Fonts, icons and favicons come from the network, which a test run does not reach.
            if (/Failed to load resource|net::ERR/.test(text)) return;
            const key = text.replace(/http:\/\/127[^\s)]*/g, '').replace(/\s+/g, ' ').slice(0, 260);
            said.set(key, [...(said.get(key) ?? []), id]);
        };
        page.on('console', (m) => ['error', 'warning'].includes(m.type()) && hear(`${m.type()}: ${m.text()}`));
        page.on('pageerror', (e) => hear(`page error: ${e.message}`));
        await page.addInitScript(() => {
            const timer = setInterval(() => {
                const channel = window.__STORYBOOK_ADDONS_CHANNEL__;
                if (!channel) return;
                clearInterval(timer);
                channel.on('storyRenderPhaseChanged', ({ newPhase }) => { if (['played', 'completed', 'finished'].includes(newPhase)) window.finished = 'success'; if (['errored', 'aborted'].includes(newPhase)) window.threw ??= newPhase; });
                channel.on('playFunctionThrewException', (e) => { window.threw = e.message; });
            }, 1);
        });
        await page.goto(`${server.url}/iframe.html?viewMode=story&id=${id}`, { waitUntil: 'commit' });
        await page.waitForFunction(() => window.finished || window.threw, null, { timeout: 15000 }).catch(() => {});
        const { finished, threw } = await page.evaluate(() => ({ finished: window.finished, threw: window.threw }));
        if (threw || !finished) broken.push(`${id}: ${(threw ?? 'did not finish in 15 s').split('\n')[0].slice(0, 200)}`);
        await context.close();
        if (process.env.TIMES) console.log(`${Date.now() - began} ms ${id}`);
    }
}));
await browser.close();
server.close();
console.log(`${count} stories, ${broken.length} whose play did not pass`);
broken.forEach((line) => console.log(`  ${line}`));
console.log(`${said.size} different console lines`);
said.forEach((from, text) => console.log(`  ${from.length}× ${text}\n      first: ${from[0]}`));
