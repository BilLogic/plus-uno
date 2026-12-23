import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

export const ROOT = path.resolve(here, '../../..');
const BUILD = path.resolve(here, '../build');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };

/** Builds the probe Storybook when it is missing or `--build` is given. In development mode, so ui-sdk and React warn. */
export const build = (force = process.argv.includes('--build')) => {
    if (!force && existsSync(path.join(BUILD, 'iframe.html'))) return;
    const { status, stdout, stderr } = spawnSync('npx', ['storybook', 'build', '--config-dir', 'behavior/before-session/.storybook', '-o', BUILD, '--disable-telemetry'], { cwd: ROOT, env: { ...process.env, NODE_ENV: 'development' }, encoding: 'utf8' });
    if (status) throw new Error(`Storybook did not build\n${stdout}\n${stderr}`);
};

export const serve = async () => {
    const server = createServer(async (req, res) => {
        const file = path.join(BUILD, decodeURIComponent(new URL(req.url, 'http://x').pathname));
        try {
            if (!file.startsWith(BUILD) || !(await stat(file)).isFile()) throw new Error('missing');
            res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' });
            res.end(await readFile(file));
        } catch {
            res.writeHead(404).end();
        }
    });
    await new Promise((resolve) => { server.listen(0, '127.0.0.1', resolve); });
    return { url: `http://127.0.0.1:${server.address().port}`, close: () => server.close() };
};

/** A Chromium that does not say a program drives it, so an agent's question can reach "a person". */
export const launch = () => chromium.launch({
    // This container's Chromium; anywhere else, the one Playwright installed.
    ...(existsSync('/opt/pw-browsers/chromium') && !existsSync(chromium.executablePath()) ? { executablePath: '/opt/pw-browsers/chromium' } : {}),
    args: ['--disable-blink-features=AutomationControlled'],
});

/**
 * Opens one probe story.
 * @param {{ width?, height?, touch?, probe?, reduced? }} options `probe` is what the story reads from `window.probe`
 */
export const open = async (browser, url, story, { prefix = 'probe', width = 1440, height = 900, touch = false, probe = {}, reduced = false } = {}) => {
    const context = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch, reducedMotion: reduced ? 'reduce' : 'no-preference', permissions: ['clipboard-read', 'clipboard-write'] });
    const page = await context.newPage();
    page.setDefaultTimeout(5000);
    page.logs = [];
    page.on('console', (m) => ['error', 'warning'].includes(m.type()) && page.logs.push(`${m.type()}: ${m.text()}`));
    page.on('pageerror', (e) => page.logs.push(`pageerror: ${e.message}`));
    await page.addInitScript((p) => { window.probe = p; }, probe);
    await page.goto(`${url}/iframe.html?viewMode=story&id=${prefix}--${story}`);
    await page.locator('#storybook-root button').first().waitFor({ timeout: 10000 });
    await page.waitForTimeout(400);
    return page;
};

/** What has focus, as a person would say it: role, then name. */
export const focus = (page) => page.evaluate(() => {
    const el = document.activeElement;
    if (!el || el === document.body) return 'the page body (nothing)';
    const labelled = el.getAttribute('aria-labelledby')?.split(' ').map((id) => document.getElementById(id)?.textContent).join(' ');
    return `${el.getAttribute('role') ?? el.tagName.toLowerCase()} "${(el.getAttribute('aria-label') ?? labelled ?? el.textContent).trim().slice(0, 90)}"`;
});

export const calls = (page, name) => page.evaluate((n) => window.calls.filter((c) => !n || c.name === n), name);
export const flags = async (page) => (await page.locator('[data-testid="take-fill-in-flags"]').innerText().catch(() => '')).replace(/\s+/g, ' ').trim();
export const wait = (page, ms) => page.waitForTimeout(ms);
export const button = (page, name) => page.getByRole('button', { name, exact: typeof name === 'string' });

export const FILL_IN = 'Take session, Lincoln Middle, Fri, Nov 20';
export const NEXT_FILL_IN = 'Take session, Roosevelt Middle, Wed, Nov 25';
export const MONDAY = 'More actions, Westview K-8, Mon, Nov 23';

/** A row of the Schedule's list, as text. */
export const row = async (page, text) => (await page.locator('[data-testid="sessions-schedule"] tbody tr', { hasText: text }).first().innerText()).replace(/\s+/g, ' ').trim();

/** An area in the Sidebar. */
export const nav = (page, name) => page.getByRole('navigation', { name: 'Main' }).getByRole('button', { name }).first();

/** Calls a session off from its row, with a reason. */
export const callOff = async (page, { row: label = MONDAY, beforeSend, clicks = 1 } = {}) => {
    await button(page, label).click();
    await wait(page, 300);
    await page.getByRole('menuitem', { name: 'Call off this session' }).click();
    await wait(page, 500);
    await page.getByRole('combobox', { name: /Reason/ }).click();
    await wait(page, 250);
    await page.getByRole('option', { name: 'Illness' }).click();
    await wait(page, 200);
    await beforeSend?.();
    await wait(page, 200);
    const send = page.getByRole('dialog').getByRole('button', { name: 'Call off session' });
    // Gone or off counts as "not sent": the check says what the person saw.
    if (!(await send.isEnabled({ timeout: 1000 }).catch(() => false))) return;
    await send.click({ clickCount: clicks, delay: 30 });
    await wait(page, 700);
};

/** One step from an agent. Resolves with what the agent hears. */
export const act = (page, step) => page.evaluate((s) => window.agent.act({ steps: [s] }), step);
/** Presses Allow if the agent's step asks a person, then resolves with what the agent hears. */
export const allow = async (page, reply) => {
    await button(page, 'Allow').click({ timeout: 2500 }).catch(() => {});
    return reply;
};

export const expect = (ok, message) => { if (!ok) throw new Failure(message); };
/** What the person got instead of what they should get. Anything else thrown is a broken script. */
export class Failure extends Error {}
