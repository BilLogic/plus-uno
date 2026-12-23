// Opens every story in containers, navigation and messaging in the built Storybook, runs its play steps, and lists crashes, warnings, repeated ids and failed plays.
// STORYBOOK=http://localhost:4400 node sweep-stories.mjs [part] [of]
import { launch } from './lib/harness.mjs';
const base = process.env.STORYBOOK ?? 'http://localhost:4400';
const [part, of] = [Number(process.argv[2] ?? 0), Number(process.argv[3] ?? 1)];
const { entries } = await (await fetch(`${base}/index.json`)).json();
const stories = Object.values(entries).filter((e) => e.type === 'story' && /components\/(containers|navigation|messaging)\//.test(e.importPath)).filter((_, i) => i % of === part);
// Fonts and icons are blocked by name, not by a route: a route turns the browser's cache off, and every story would load the whole bundle again.
const browser = await launch({ args: ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost'] });
const found = []; const total = stories.length; let done = 0; let runnerOnly = 0;
const next = async () => {
    // One context a worker, so the bundle is cached; each story is a page of its own.
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    while (stories.length) {
        const { id } = stories.shift();
        const page = await context.newPage();
        const said = [];
        // A story that hangs is named and left behind, so it can't stop the rest.
        const limit = (work) => Promise.race([work, new Promise((_, stop) => { setTimeout(() => stop(new Error('did not finish in 20 seconds')), 20000); })]);
        page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/ERR_FAILED|net::|Failed to load resource/.test(m.text())) said.push(`${m.type()}: ${m.text().slice(0, 300)}`); });
        // Its play steps need the test runner's spies, so here only its first render counts.
        let needsRunner = () => {}; const skipped = new Promise((done) => { needsRunner = () => done('runner'); });
        page.on('pageerror', (e) => { if (/implicit action arg/.test(e.message)) { needsRunner(); return; } said.push(`crash: ${e.message.slice(0, 300)}`); });
        try { await limit((async () => {
            await page.goto(`${base}/iframe.html?id=${id}&viewMode=story`);
            const ended = await Promise.race([skipped, page.waitForFunction(() => { const phase = window.__STORYBOOK_PREVIEW__?.currentRender?.phase; return ['completed', 'finished', 'afterEach', 'errored', 'aborted'].includes(phase); }, null, { timeout: 18000 })]);
            if (ended === 'runner') { runnerOnly += 1; return; }
            const { phase, ids, error } = await page.evaluate(() => { const seen = {}; document.querySelectorAll('#storybook-root [id], body > [id]').forEach((el) => { seen[el.id] = (seen[el.id] ?? 0) + 1; }); return { phase: window.__STORYBOOK_PREVIEW__.currentRender.phase, ids: Object.keys(seen).filter((k) => seen[k] > 1 && !k.startsWith('storybook')), error: document.querySelector('#error-message')?.textContent?.slice(0, 300) }; });
            if (phase === 'errored') said.push(`play failed: ${error}`);
            if (ids.length) said.push(`repeated ids: ${ids.slice(0, 5).join(', ')}`);
        })()); } catch (e) { said.push(`sweep: ${e.message.slice(0, 160)}`); }
        if (said.length) { found.push(id); console.log(`${id}\n   ${[...new Set(said)].join('\n   ')}`); }
        done += 1; if (done % 25 === 0) console.log(`# ${done} of ${total}`);
        page.close().catch(() => {});
    }
    await context.close();
};
await Promise.all([next(), next()]);
await browser.close();
console.log(`${total} stories, ${found.length} with something to say, ${runnerOnly} whose play steps need the test runner`);
