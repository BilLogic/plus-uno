// Shared by every script here: a page of the lab in a real Chromium, and what a person would notice on it.
import { createRequire } from 'module';
import { spawn } from 'child_process';
import { existsSync } from 'fs';
import { dirname, resolve } from 'path';
import { fileURLToPath } from 'url';

const require = createRequire(import.meta.url);
let playwright;
try { playwright = require('playwright'); } catch { playwright = require('/opt/node22/lib/node_modules/playwright'); }
const here = dirname(fileURLToPath(import.meta.url));
const PORT = process.env.LAB_PORT ?? 4391;
export const BASE = `http://localhost:${PORT}/`;

const isUp = () => fetch(BASE).then((r) => r.ok, () => false);
/** Uses the lab server that is up, else starts one and stops it at the end. */
export const startServer = async () => {
    if (await isUp()) return () => {};
    const server = spawn('npx', ['vite', '--config', resolve(here, '../lab/vite.config.js')], { cwd: resolve(here, '../../..'), stdio: 'ignore', detached: true });
    for (let i = 0; i < 240 && !(await isUp()); i += 1) await new Promise((r) => { setTimeout(r, 250); });
    return () => { try { process.kill(-server.pid); } catch { /* gone */ } };
};

/** Records everything put in a live region, in order. Runs before the page's own scripts. */
const listen = () => {
    window.heard = [];
    const LIVE = '[aria-live="polite"],[aria-live="assertive"],[role="status"],[role="alert"],[role="log"]';
    const say = (node) => {
        const el = node.nodeType === 1 ? node : node.parentElement;
        const live = el?.closest?.(LIVE);
        const inside = !live && el?.querySelectorAll ? [...el.querySelectorAll(LIVE)] : [];
        for (const each of live ? [live] : inside) {
            const text = each.textContent.trim().replace(/\s+/g, ' ');
            if (text) window.heard.push(text);
        }
    };
    new MutationObserver((list) => list.forEach((m) => { if (m.type === 'characterData') say(m.target); else m.addedNodes.forEach(say); }))
        .observe(document, { subtree: true, childList: true, characterData: true });
};

// The cloud container's own Chromium when it is there, else the one Playwright installed.
const CHROMIUM = '/opt/pw-browsers/chromium';
export const launch = (options = {}) => playwright.chromium.launch({ ...(existsSync(CHROMIUM) ? { executablePath: CHROMIUM } : {}), ...options });

export const openPage = async (browser, name, { width = 1280, height = 800, touch = false, zoom = 1, query = '', reduced = false } = {}) => {
    const context = await browser.newContext({ viewport: { width: Math.round(width / zoom), height: Math.round(height / zoom) }, deviceScaleFactor: zoom, hasTouch: touch, isMobile: touch, reducedMotion: reduced ? 'reduce' : 'no-preference' });
    const page = await context.newPage();
    page.setDefaultTimeout(4000);
    // Fonts and icons come from the network, which a test does not need.
    await page.route((url) => url.hostname !== 'localhost', (route) => route.abort());
    page.said = [];
    page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/ERR_FAILED|net::/.test(m.text())) page.said.push(`${m.type()}: ${m.text().slice(0, 400)}`); });
    page.on('pageerror', (e) => page.said.push(`crash: ${e.message.slice(0, 400)}`));
    await page.addInitScript(listen);
    // The first load on a new server builds the page, which takes longer than any step after it.
    await page.goto(`${BASE}?page=${name}${query}`, { timeout: 90000 });
    await page.getByRole('heading', { name: /Lab|Sessions/, level: 1 }).first().waitFor({ timeout: 60000 });
    await page.waitForTimeout(150);
    return Object.assign(page, {
        /** Where focus is: "button Save", or "body" when it is lost. */
        at: () => page.evaluate(() => {
            const el = document.activeElement;
            if (!el || el === document.body) return 'body';
            const by = el.getAttribute('aria-labelledby')?.split(' ').map((id) => document.getElementById(id)?.textContent).join(' ');
            const label = el.getAttribute('aria-label') || by || el.labels?.[0]?.textContent || el.textContent;
            return `${el.getAttribute('role') || el.tagName.toLowerCase()} ${label.trim().replace(/[\s\u200b]+/g, ' ').slice(0, 60)}`;
        }),
        ran: () => page.evaluate(() => [...window.ran]),
        clear: () => page.evaluate(() => { window.ran.length = 0; window.heard.length = 0; }),
        heard: () => page.evaluate(() => [...window.heard]),
        press: async (...keys) => { for (const key of keys) { await page.keyboard.press(key); await page.waitForTimeout(60); } },
        rest: (ms = 500) => page.waitForTimeout(ms),
        btn: (label) => page.getByRole('button', { name: label, exact: true }),
        /** The layers on screen, by name, oldest first. */
        layers: () => page.evaluate(() => [...document.querySelectorAll('[role="dialog"],[role="alertdialog"],[role="menu"],[role="listbox"],[role="tooltip"],.plus-panel-overlay,.plus-frame__panel,.plus-frame__sidebar--raised')]
            .filter((el) => el.checkVisibility({ visibilityProperty: true }) && !el.hasAttribute('data-ending-style') && !el.closest('[data-ending-style]') && !el.closest('[data-closed]') && el.getAttribute('aria-hidden') !== 'true')
            .map((el) => {
                const by = el.getAttribute('aria-labelledby')?.split(' ').map((id) => document.getElementById(id)?.textContent).join(' ');
                return `${el.getAttribute('role') ?? 'sidebar'} ${(el.getAttribute('aria-label') || by || el.textContent).trim().replace(/[\s\u200b]+/g, ' ').slice(0, 30)}`;
            })),
        /** Two elements with one id. */
        repeatedIds: () => page.evaluate(() => { const seen = {}; document.querySelectorAll('[id]').forEach((el) => { seen[el.id] = (seen[el.id] ?? 0) + 1; }); return Object.keys(seen).filter((id) => seen[id] > 1); }),
        act: (...steps) => page.evaluate((all) => window.agent.act({ steps: all }), steps),
        snap: () => page.evaluate(() => window.agent.snapshot()),
        set: (props) => page.evaluate((next) => window.set(next), props),
    });
};

/** Runs `check(page)` in `tries` fresh pages, prints what it saw, and exits 1 when any fails: `check` returns null when right, else what went wrong. */
export const failing = async (title, name, check, { tries = Number(process.env.TRIES ?? 3), ...options } = {}) => {
    const stop = await startServer();
    const browser = await launch();
    const wrong = [];
    try {
        for (let i = 0; i < tries; i += 1) {
            const page = await openPage(browser, name, options);
            const said = await check(page);
            if (said) wrong.push(said);
            await page.context().close();
        }
    } finally { await browser.close(); stop(); }
    if (wrong.length) { console.log(`FAIL ${title}\n  ${wrong.length} of ${tries}: ${wrong[0]}`); process.exitCode = 1; } else console.log(`PASS ${title}`);
};
