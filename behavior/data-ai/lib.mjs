/* Shared by every script: builds the harness once, serves it (and a Storybook build, if there is one), opens Chromium. */
import { createRequire } from 'node:module';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
const here = path.dirname(fileURLToPath(import.meta.url));
const OUT = process.env.HARNESS_OUT ?? path.join(os.tmpdir(), 'plus-behavior-data-ai');
// A cloud session has its own Chromium; elsewhere Playwright finds the one it installed.
const INSTALLED = '/opt/pw-browsers/chromium';
export const STORYBOOK = process.env.STORYBOOK_DIR;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };

export const buildHarness = async () => {
    if (fs.existsSync(path.join(OUT, 'index.html')) && !process.env.REBUILD) return;
    const { build } = await import('vite');
    const { default: config } = await import('./harness/vite.config.mjs');
    await build({ configFile: false, ...config, build: { ...config.build, outDir: OUT } });
};

const serve = (dir) => new Promise((resolve) => {
    const server = http.createServer((req, res) => {
        const file = path.join(dir, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
        if (!file.startsWith(dir) || !fs.existsSync(file)) { res.writeHead(404).end(); return; }
        res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' });
        fs.createReadStream(file).pipe(res);
    }).listen(0, '127.0.0.1', () => resolve({ url: `http://127.0.0.1:${server.address().port}`, close: () => server.close() }));
});

/** Opens a browser with helpers. `noise` collects every console error, warning and page error. */
export const open = async () => {
    await buildHarness();
    const site = await serve(OUT);
    const book = STORYBOOK ? await serve(path.resolve(STORYBOOK)) : null;
    const browser = await chromium.launch(fs.existsSync(INSTALLED) ? { executablePath: INSTALLED } : {});
    const newPage = async (context = {}) => {
        const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, ...context });
        const page = await ctx.newPage();
        page.setDefaultTimeout(8000);
        page.noise = [];
        page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) page.noise.push(`${m.type()}: ${m.text()}`); });
        page.on('response', (r) => { if (r.status() >= 400) page.noise.push(`http ${r.status()}: ${r.url().replace(/^http:..127[^/]*/, '')}`); });
        page.on('pageerror', (e) => page.noise.push(`pageerror: ${e.message}`));
        // Everything a live region says, in order.
        await ctx.addInitScript(() => {
            window.heard = [];
            const last = new WeakMap();
            const read = () => document.querySelectorAll('[aria-live]:not([aria-live="off"]), [role="status"], [role="alert"]').forEach((el) => {
                if (el.closest('[aria-hidden="true"], [inert]')) return;
                const text = el.textContent.trim();
                if (text === (last.get(el) ?? '')) return;
                last.set(el, text);
                if (text) window.heard.push(text);
            });
            new MutationObserver(read).observe(document, { subtree: true, childList: true, characterData: true });
        });
        return page;
    };
    return {
        browser, devices, newPage,
        /** A page showing `scene`, a function `({ h, C, D, log, useState, … }) => Component`. */
        scene: async (scene, { context, strict } = {}) => {
            const page = await newPage(context);
            await page.goto(`${site.url}/index.html`);
            await page.waitForFunction(() => window.ready);
            await page.evaluate(([source, opts]) => window.mount(source, opts), [scene.toString(), { strict }]);
            await page.waitForTimeout(150);
            return page;
        },
        story: async (id, { context } = {}) => {
            if (!book) throw new Error('Set STORYBOOK_DIR to a Storybook build.');
            const page = await newPage(context);
            await page.goto(`${book.url}/iframe.html?id=${id}&viewMode=story`);
            await page.waitForFunction(() => document.body.classList.contains('sb-show-main') && document.querySelector('#storybook-root')?.childElementCount > 0);
            return page;
        },
        close: async () => { await browser.close(); site.close(); book?.close(); },
    };
};

/** What has focus, in words. */
export const focused = (page) => page.evaluate(() => {
    const el = document.activeElement;
    if (!el || el === document.body) return 'nothing (body)';
    return `${el.tagName.toLowerCase()}${el.getAttribute('role') ? `[${el.getAttribute('role')}]` : ''} "${(el.getAttribute('aria-label') ?? el.textContent ?? '').trim().slice(0, 60)}"`;
});
export const logOf = (page) => page.evaluate(() => window.log);
export const snapshot = (page) => page.evaluate(() => window.agent.snapshot());
export const act = (page, ref, action, ...args) => page.evaluate(
    ([r, a, s]) => window.agent.act({ steps: [{ ref: r, action: a, args: s }] }).then((x) => x, (e) => ({ threw: e.message })), [ref, action, args],
);

/**
 * One failure's script. Runs `attempt` several times, each on a fresh page. It resolves to
 * `null` when the behavior is right, or to what went wrong. Exits 1 while the failure stands.
 */
export const failure = async (id, title, attempt, { tries = Number(process.env.TRIES ?? 3) } = {}) => {
    const kit = await open();
    const seen = [];
    try {
        for (let i = 0; i < tries; i += 1) {
            try {
                seen.push(await attempt(kit));
            } catch (error) {
                console.log(`BROKEN  ${id}  ${title}\n       The script itself stopped: ${error.message.split('\n')[0]}`);
                process.exitCode = 2;
                return;
            }
            await Promise.all(kit.browser.contexts().map((c) => c.close()));
        }
    } finally {
        await kit.close();
    }
    const bad = seen.filter((s) => s !== null);
    console.log(`${bad.length ? 'FAILS' : 'passes'}  ${id}  ${title}  (${bad.length} of ${tries})`);
    [...new Set(bad)].forEach((s) => console.log(`       ${s}`));
    process.exitCode = bad.length ? 1 : 0;
};

/** An agent's step on the one component of that type and label. */
export const actOn = async (page, component, label, action, ...args) => {
    const hits = (await snapshot(page)).filter((c) => c.component === component && (label === null || c.label === label));
    if (hits.length !== 1) throw new Error(`${hits.length} components are ${component} "${label}"`);
    return act(page, hits[0].ref, action, ...args);
};

/** A sweep: runs each probe on its own page and prints what it saw. `node sweeps/x.mjs [part of a name]` runs some. */
export const sweep = (probes) => async () => {
    const kit = await open();
    const only = process.argv[2];
    await Promise.all([0, 1, 2].map(async (lane) => {
        for (const [name, run] of Object.entries(probes).filter(([n]) => !only || n.includes(only)).filter((_, i) => i % 3 === lane)) {
            const pages = [];
            const scene = async (...a) => { const p = await kit.scene(...a); pages.push(p); return p; };
            let out;
            try { out = JSON.stringify(await run(scene, kit)); } catch (e) { out = `THREW ${e.message.slice(0, 700)}`; }
            const noise = [...new Set(pages.flatMap((p) => p.noise))].map((s) => `\n   ! ${s.slice(0, 300)}`).join('');
            console.log(`## ${name}\n   ${out}${noise}`);
            await Promise.all(pages.map((p) => p.context().close()));
        }
    }));
    await kit.close();
};
