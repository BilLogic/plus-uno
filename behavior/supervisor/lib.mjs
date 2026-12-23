/**
 * What every script here shares: a headless Chromium on the bench, real keys, presses and touches, and what a person or
 * agent would notice afterwards. A script passes `test(name, options, fn)`; `fn` throws when the behavior is wrong, so a
 * script exits 1 today and 0 once fixed. `RUNS=10 node tests/x.mjs` repeats it and prints the count.
 */
import { execFileSync } from 'node:child_process';
import { createReadStream, existsSync, statSync } from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, '../..');
const dist = path.join(here, '.bench-dist');
const { chromium } = createRequire(import.meta.url)('playwright');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' };

/** Builds the bench once; delete `.bench-dist` after a product change to build it again. */
export const build = () => {
    if (existsSync(path.join(dist, 'index.html'))) return;
    execFileSync('npx', ['vite', 'build', '--config', path.join(here, 'bench/vite.config.mjs')], { cwd: root, stdio: 'ignore' });
};

const serve = async () => {
    build();
    const server = http.createServer((req, res) => {
        const file = path.join(dist, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
        if (!file.startsWith(dist) || !existsSync(file) || statSync(file).isDirectory()) { res.writeHead(404).end(); return; }
        res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' });
        createReadStream(file).pipe(res);
    });
    await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
    return server;
};

let shared;
const start = async () => {
    if (shared) return shared;
    const server = await serve();
    const executablePath = existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined;
    const browser = await chromium.launch({ executablePath });
    shared = { server, browser, url: `http://127.0.0.1:${server.address().port}/index.html` };
    return shared;
};
export const stop = async () => { if (shared) { await shared.browser.close(); shared.server.close(); shared = null; } };

/** Every console error and warning seen, across the run. */
export const consoleSeen = new Map();
const noise = /fonts\.g|jsdelivr|net::ERR|Failed to load resource|Download the React DevTools/;

/** The page with the helpers the scripts read by. `person: true` says somebody is there, so a marked agent step asks. */
export const open = async (query, { width = 1440, height = 900, touch = false, mobile = touch, person = false, reduced = false } = {}) => {
    const { browser, url } = await start();
    const context = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: mobile, reducedMotion: reduced ? 'reduce' : 'no-preference' });
    if (person) await context.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));
    const page = await context.newPage();
    page.setDefaultTimeout(4000);
    page.errors = [];
    page.on('pageerror', (e) => { page.errors.push(`crash: ${e.message}`); consoleSeen.set(`crash: ${e.message.slice(0, 300)}`, (consoleSeen.get(`crash: ${e.message.slice(0, 300)}`) ?? 0) + 1); });
    page.on('console', (m) => {
        if (!['error', 'warning'].includes(m.type()) || noise.test(m.text())) return;
        const text = `${m.type()}: ${m.text().slice(0, 300)}`;
        page.errors.push(text);
        consoleSeen.set(text, (consoleSeen.get(text) ?? 0) + 1);
    });
    const to = `${url}?${new URLSearchParams(query)}`;
    await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
    await page.goto(to);
    await page.waitForSelector('h1', { timeout: 15000 });
    await page.waitForTimeout(400);
    return Object.assign(page, {
        btn: (name, exact = true) => page.getByRole('button', { name, exact }),
        log: (name) => page.evaluate((n) => window.__log.filter((e) => !n || e.name === n), name),
        snapshot: () => page.evaluate(() => window.agent.snapshot()),
        act: (steps) => page.evaluate((s) => window.agent.act({ steps: s }).then((r) => r, (e) => ({ error: String(e) })), steps),
        settle: (ms = 500) => page.waitForTimeout(ms),
        /** Where focus is, as a person would say it: role and name, or "the page" when it is lost. */
        focus: () => page.evaluate(() => {
            const el = document.activeElement;
            if (!el || el === document.body || el === document.documentElement) return 'the page';
            const label = el.getAttribute('aria-label') || (el.getAttribute('aria-labelledby') || '').split(' ').filter(Boolean).map((i) => document.getElementById(i)?.textContent).join(' ') || el.labels?.[0]?.textContent || el.textContent || '';
            return `${el.getAttribute('role') || el.tagName.toLowerCase()} "${label.trim().replace(/\s+/g, ' ').slice(0, 80)}"`;
        }),
        /** Tab until focus is on something matching, as a keyboard user would; throws when it never comes. */
        tabTo: async (match, { max = 150, key = 'Tab' } = {}) => {
            for (let i = 0; i < max; i += 1) {
                const now = await page.focus();
                if (match.test(now)) return i;
                await page.keyboard.press(key);
            }
            throw new Error(`the keyboard never reached ${match} in ${max} presses`);
        },
        said: () => page.evaluate(() => [...document.querySelectorAll('[aria-live], [role=status], [role=alert], output')].map((e) => e.textContent.trim()).filter(Boolean)),
    });
};

/** A wrong behavior, kept apart from a script that could not run: only this counts as a failure. */
class Wrong extends Error {}
export const expect = (ok, message) => { if (!ok) throw new Wrong(message); };

const tests = [];
export const test = (name, fn) => tests.push({ name, fn });

/** Runs the file's tests `RUNS` times each (1 unless set). FAIL: the behavior is wrong. BROKE: the script could not tell. */
export const run = async () => {
    const runs = Number(process.env.RUNS ?? 1);
    let bad = 0;
    for (const { name, fn } of tests) {
        let wrong = 0;
        let broke = 0;
        let why = '';
        for (let i = 0; i < runs; i += 1) {
            try { await fn(); } catch (error) {
                if (error instanceof Wrong) wrong += 1; else broke += 1;
                why = error.message.split('\n')[0];
            }
            // Pages a test left open would slow the next one.
            if (shared) for (const context of shared.browser.contexts()) await context.close();
        }
        if (wrong || broke) bad += 1;
        const count = runs > 1 ? `  (wrong ${wrong}, broke ${broke}, of ${runs})` : '';
        console.log(`${broke ? 'BROKE' : wrong ? 'FAIL ' : 'pass '} ${name}${count}${why ? `\n        ${why}` : ''}`);
    }
    if (process.env.CONSOLE) for (const [text, count] of consoleSeen) console.log(`console ×${count}  ${text}`);
    await stop();
    process.exit(bad ? 1 : 0);
};
