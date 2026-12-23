import { execFileSync } from 'node:child_process';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../..');
const benchDir = process.env.BENCH_DIR ?? path.join(os.tmpdir(), 'small-parts-bench');
/* A built Storybook, for the probes that drive stories. */
const storybookDir = process.env.STORYBOOK_DIR ?? path.join(root, 'dist/storybook');

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.woff2': 'font/woff2' };
const serve = (dir) => new Promise((done) => {
    const server = createServer((req, res) => {
        const file = path.join(dir, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
        if (!file.startsWith(dir) || !existsSync(file) || !statSync(file).isFile()) { res.writeHead(404).end(); return; }
        res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' });
        createReadStream(file).pipe(res);
    }).listen(0, '127.0.0.1', () => done({ server, url: `http://127.0.0.1:${server.address().port}` }));
});

/* Every change a live region makes, so "announced once" can be counted. */
const listen = () => {
    window.heard = [];
    const LIVE = '[aria-live]:not([aria-live="off"]), [role="status"], [role="alert"], [role="log"]';
    const last = new WeakMap();
    new MutationObserver((list) => {
        const regions = new Set(list.map(({ target }) => (target.nodeType === 1 ? target : target.parentElement)?.closest?.(LIVE)).filter(Boolean));
        regions.forEach((el) => {
            const text = el.textContent.trim();
            if (text !== (last.get(el) ?? '')) { last.set(el, text); if (text) window.heard.push(text); }
        });
    }).observe(document, { subtree: true, childList: true, characterData: true });
};

export const build = () => execFileSync('npx', ['vite', 'build', '-c', path.join(here, '../bench/vite.config.js'), '--logLevel', 'error'], { cwd: root, env: { ...process.env, BENCH_OUT: benchDir }, stdio: 'inherit' });

export const start = async ({ rebuild = false } = {}) => {
    if (rebuild || !existsSync(path.join(benchDir, 'index.html'))) build();
    const bench = await serve(benchDir);
    const stories = existsSync(path.join(storybookDir, 'iframe.html')) ? await serve(storybookDir) : null;
    const installed = '/opt/pw-browsers/chromium';
    const browser = await chromium.launch(process.env.CHROMIUM || existsSync(installed) ? { executablePath: process.env.CHROMIUM ?? installed } : {});

    /* `at` is `bench:<query>` or `story:<id>`. */
    const open = async (at, { viewport = { width: 1280, height: 900 }, touch = false, zoom = 1 } = {}) => {
        const context = await browser.newContext({
            viewport: { width: Math.round(viewport.width / zoom), height: Math.round(viewport.height / zoom) }, deviceScaleFactor: zoom, hasTouch: touch, isMobile: touch, reducedMotion: 'reduce',
        });
        const page = await context.newPage();
        page.setDefaultTimeout(2500);
        const noise = [];
        page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) noise.push(`${m.type()}: ${m.text().slice(0, 400)}`); });
        page.on('pageerror', (e) => noise.push(`uncaught: ${e.message.slice(0, 400)}`));
        // Web fonts and the like: a page must not wait for the network.
        await page.route((url) => !['127.0.0.1', ''].includes(url.hostname), (route) => route.abort());
        await page.addInitScript(listen);
        const [kind, rest] = [at.slice(0, at.indexOf(':')), at.slice(at.indexOf(':') + 1)];
        if (kind === 'story' && !stories) throw new Error('No Storybook build: set STORYBOOK_DIR');
        await page.goto(kind === 'story' ? `${stories.url}/iframe.html?id=${rest}&viewMode=story` : `${bench.url}/?${rest}`, { timeout: 20000, waitUntil: 'domcontentloaded' });
        await page.waitForSelector(kind === 'story' ? '#storybook-root > *' : '#root > *', { timeout: 15000, state: 'attached' });
        const t = {
            page, context, noise,
            key: async (...keys) => { for (const k of keys) await page.keyboard.press(k); },
            wait: (ms) => page.waitForTimeout(ms),
            log: () => page.evaluate(() => window.bench.log.slice()),
            clear: () => page.evaluate(() => { window.bench.log.length = 0; window.heard.length = 0; }),
            set: (next) => page.evaluate((n) => window.bench.set(n), next),
            heard: () => page.evaluate(() => window.heard.slice()),
            /* What has focus: its name, or `body` when nothing does. */
            focus: () => page.evaluate(() => {
                const el = document.activeElement;
                if (!el || el === document.body) return 'body';
                const shown = el.cloneNode(true);
                shown.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
                return (el.getAttribute('aria-label') || shown.textContent || el.id || el.tagName).trim().replace(/\s+/g, ' ').slice(0, 80);
            }),
            seesFocus: () => page.evaluate(() => {
                const el = document.activeElement;
                const s = getComputedStyle(el);
                return el.checkVisibility({ visibilityProperty: true }) && ((s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0) || s.boxShadow !== 'none');
            }),
            snapshot: () => page.evaluate(() => window.agent.snapshot()),
            act: (...steps) => page.evaluate(async (s) => { const r = await window.agent.act({ steps: s }); return { ok: r.ok, error: r.error?.message }; }, steps),
            button: (name) => page.getByRole('button', { name, exact: typeof name === 'string' }),
        };
        return t;
    };
    const stop = async () => { await browser.close(); bench.server.close(); stories?.server.close(); };
    return { open, stop };
};

export const same = (got, want, what) => { if (JSON.stringify(got) !== JSON.stringify(want)) throw new Error(`${what}: wanted ${JSON.stringify(want)}, got ${JSON.stringify(got)}`); };
export const ok = (value, what) => { if (!value) throw new Error(what); };
