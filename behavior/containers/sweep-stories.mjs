// Opens every story in containers, navigation and messaging in the built Storybook, runs its play steps, and lists crashes, warnings, repeated ids and failed plays.
// STORYBOOK=http://localhost:4400 node sweep-stories.mjs [part] [of]
import { launch } from './lib/harness.mjs';
const base = process.env.STORYBOOK ?? 'http://localhost:4400';
const [part, of] = [Number(process.argv[2] ?? 0), Number(process.argv[3] ?? 1)];
const { entries } = await (await fetch(`${base}/index.json`)).json();
const stories = Object.values(entries).filter((e) => e.type === 'story' && /components\/(containers|navigation|messaging)\//.test(e.importPath)).filter((_, i) => i % of === part);
const browser = await launch();
const found = [];
const next = async () => {
    // One context a worker, so the bundle is cached; each story is a page of its own.
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    while (stories.length) {
        const { id } = stories.shift();
        const page = await context.newPage();
        const said = [];
        await page.route((url) => url.hostname !== 'localhost', (route) => route.abort());
        page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/ERR_FAILED|net::|Failed to load resource/.test(m.text())) said.push(`${m.type()}: ${m.text().slice(0, 300)}`); });
        page.on('pageerror', (e) => said.push(`crash: ${e.message.slice(0, 300)}`));
        try {
            await page.goto(`${base}/iframe.html?id=${id}&viewMode=story`);
            await page.waitForFunction(() => { const phase = window.__STORYBOOK_PREVIEW__?.currentRender?.phase; return ['completed', 'finished', 'afterEach', 'errored', 'aborted'].includes(phase); }, null, { timeout: 25000 });
            const { phase, ids, error } = await page.evaluate(() => { const seen = {}; document.querySelectorAll('#storybook-root [id], body > [id]').forEach((el) => { seen[el.id] = (seen[el.id] ?? 0) + 1; }); return { phase: window.__STORYBOOK_PREVIEW__.currentRender.phase, ids: Object.keys(seen).filter((k) => seen[k] > 1 && !k.startsWith('storybook')), error: document.querySelector('#error-message')?.textContent?.slice(0, 300) }; });
            if (phase === 'errored') said.push(`play failed: ${error}`);
            if (ids.length) said.push(`repeated ids: ${ids.slice(0, 5).join(', ')}`);
        } catch (e) { said.push(`sweep: ${e.message.slice(0, 160)}`); }
        if (said.length) { found.push(id); console.log(`${id}\n   ${[...new Set(said)].join('\n   ')}`); }
        await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); }).catch(() => {});
        await page.close();
    }
    await context.close();
};
const total = stories.length;
await Promise.all([next(), next()]);
await browser.close();
console.log(`${total} stories, ${found.length} with something to say`);
