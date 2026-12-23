// Shared by the sweeps and the failing scripts. Serves the pages (built on first use) and, when SB_DIR is set, a built Storybook.
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
let playwright;
try { playwright = require('playwright'); } catch { playwright = require(path.join(execFileSync('npm', ['root', '-g']).toString().trim(), 'playwright')); }
export const { chromium } = playwright;

const here = path.dirname(fileURLToPath(import.meta.url));
const PAGES = process.env.PAGES_OUT || path.join(os.tmpdir(), 'plus-forms-pages');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.woff2': 'font/woff2' };

const newest = (dir) => Math.max(...fs.readdirSync(dir).map((f) => fs.statSync(path.join(dir, f)).mtimeMs));
const build = () => {
    const out = path.join(PAGES, 'index.html');
    if (fs.existsSync(out) && fs.statSync(out).mtimeMs > newest(path.join(here, 'pages')) && !process.env.REBUILD) return;
    execFileSync('npx', ['vite', 'build', '-c', path.join(here, 'pages/vite.config.mjs')], { cwd: path.join(here, '../..'), env: { ...process.env, PAGES_OUT: PAGES }, stdio: 'pipe' });
};
const serve = (dir) => new Promise((resolve) => {
    const server = http.createServer((req, res) => {
        const file = path.join(dir, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
        if (!file.startsWith(dir) || !fs.existsSync(file)) { res.writeHead(404); res.end(); return; }
        res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' });
        fs.createReadStream(file).pipe(res);
    }).listen(0, '127.0.0.1', () => resolve(server));
});

export async function start() {
    build();
    const pages = await serve(PAGES);
    const stories = process.env.SB_DIR ? await serve(process.env.SB_DIR) : null;
    const browser = await chromium.launch({ executablePath: process.env.CHROME || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined) });
    const base = `http://127.0.0.1:${pages.address().port}/`;
    const open = async (query, options = {}) => {
        const context = await browser.newContext({ viewport: { width: 1000, height: 800 }, ...options });
        await context.grantPermissions(['clipboard-read', 'clipboard-write']);
        const page = await context.newPage();
        page.setDefaultTimeout(5000);
        page.noise = [];
        page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) page.noise.push(`${m.type()}: ${m.text()}`); });
        page.on('pageerror', (e) => page.noise.push(`uncaught: ${e.message}`));
        await page.goto(query.startsWith('story:') ? `http://127.0.0.1:${stories.address().port}/iframe.html?viewMode=story&id=${query.slice(6)}` : `${base}?${query}`);
        await page.waitForFunction(() => document.querySelector('#root, #storybook-root')?.childElementCount > 0);
        await page.waitForTimeout(150);
        return page;
    };
    return { open, browser, base, stop: async () => { await browser.close(); pages.close(); stories?.close(); } };
}

/** What has focus, in words. */
export const focus = (page) => page.evaluate(() => {
    const el = document.activeElement;
    if (!el || el === document.body) return 'BODY';
    const by = (el.getAttribute('aria-labelledby') ?? '').split(' ').map((i) => document.getElementById(i)?.textContent).filter(Boolean).join(' ');
    return `${el.getAttribute('role') ?? el.tagName.toLowerCase()}:${(el.getAttribute('aria-label') ?? (by || el.labels?.[0]?.textContent || el.textContent || el.placeholder || '')).trim().slice(0, 50)}`;
});
/** Popups showing now: surfaces in the top layer or floating lists, not closing ones. */
export const popups = (page) => page.evaluate(() => [...document.querySelectorAll('.plus-listbox--floating, .plus-popup, .plus-modal, .plus-dialog, [role="dialog"], .plus-dropdown-menu')]
    .filter((n) => !n.inert && !n.closest('[inert]') && n.getAttribute('aria-hidden') !== 'true' && n.checkVisibility() && !n.hasAttribute('data-ending-style'))
    .map((n) => n.getAttribute('aria-label') ?? n.className.toString().split(' ').slice(0, 2).join('.')));
export const log = (page) => page.evaluate(() => window.log);
export const wait = (page, ms = 350) => page.waitForTimeout(ms);
/** A check that did not hold. Anything else thrown means the script itself broke, and run.mjs says which. */
export class Failed extends Error {}
export const is = (actual, expected, what) => { if (JSON.stringify(actual) !== JSON.stringify(expected)) throw new Failed(`${what}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`); };
export const ok = (value, what) => { if (!value) throw new Failed(what); };
/** A step the check depends on: if this is false the script is broken, not the component. */
export const need = (value, what) => { if (!value) throw new Error(`setup: ${what}`); };
/** Two presses at one spot, `gap` ms apart, as a double-click. */
export const doublePress = async (page, target, gap = 120) => { const b = await target.boundingBox(); await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.down(); await page.mouse.up(); await page.waitForTimeout(gap); await page.mouse.down({ clickCount: 2 }); await page.mouse.up({ clickCount: 2 }); await page.waitForTimeout(400); };
/** Holds a key: one press, then repeats. */
export const hold = async (page, key, times) => { for (let i = 0; i < times; i++) { await page.keyboard.down(key); await page.waitForTimeout(30); } await page.keyboard.up(key); };
export const agent = (page, ...steps) => page.evaluate((s) => window.agent.act({ steps: s }).then((r) => ({ ok: r.ok, message: r.error?.message ?? null })), steps);
export const field = (page) => page.getByRole('combobox').first();
/** Runs `fn` over `list`, `n` at a time. */
export const pool = async (list, n, fn) => { const queue = [...list.entries()]; const out = []; await Promise.all(Array.from({ length: n }, async () => { while (queue.length) { const [i, x] = queue.shift(); out[i] = await fn(x).catch((e) => ({ error: e.message.split('\n')[0], of: x })); } })); return out; };
