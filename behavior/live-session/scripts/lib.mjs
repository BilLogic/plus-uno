/**
 * Drives the bench in one headless Chromium with real keys, pointer and touch.
 *
 *   npx vite build --config behavior/live-session/bench/vite.config.mjs
 *   node behavior/live-session/scripts/F01-late-report-closes-next-student.mjs [--times 10]
 *
 * A script exits 1 while its failure is there and 0 once it is fixed.
 */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const here = path.dirname(fileURLToPath(import.meta.url));
const dist = process.env.BENCH_OUT ?? path.join(here, '../bench/dist');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.json': 'application/json' };

export const serve = (dir = dist) => new Promise((resolve) => {
    if (!fs.existsSync(path.join(dir, 'index.html'))) throw new Error(`Build the bench first: npx vite build --config behavior/live-session/bench/vite.config.mjs (looked in ${dir})`);
    const server = http.createServer((req, res) => {
        const file = path.join(dir, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
        if (!file.startsWith(dir) || !fs.existsSync(file)) { res.writeHead(404).end(); return; }
        res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' });
        fs.createReadStream(file).pipe(res);
    }).listen(0, '127.0.0.1', () => resolve({ url: `http://127.0.0.1:${server.address().port}`, close: () => server.close() }));
});

/** A preinstalled browser when the cloud container has one, else Playwright's own. */
export const launch = () => chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});

/** What has focus, as a person would say it. */
export const focused = (page) => page.evaluate(() => {
    const el = document.activeElement;
    if (!el || el === document.body) return 'the page body (lost)';
    const name = el.getAttribute('aria-label') ?? (el.labels?.[0]?.textContent || el.textContent || '').trim().slice(0, 80);
    return `${el.getAttribute('role') ?? el.tagName.toLowerCase()} “${name}”`;
});

export const WORK = { initialStage: 'work-with-students' };

/** Two presses of the mouse in one place, `gap` ms apart, as a fast or unsure hand makes them. */
export const pressTwice = async (page, target, gap = 150) => {
    await target.scrollIntoViewIfNeeded();
    const box = await target.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    for (const clickCount of [1, 2]) {
        await page.mouse.down({ clickCount });
        await page.waitForTimeout(40);
        await page.mouse.up({ clickCount });
        if (clickCount === 1) await page.waitForTimeout(gap);
    }
};

/** Slows the computer, then types at a steady pace whether or not the page keeps up, as a person does. */
export const typeOnSlowComputer = async ({ page, context }, text, { slower, gap }) => {
    const cdp = await context.newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: slower });
    const sent = [];
    for (const key of text) {
        sent.push(cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', text: key, unmodifiedText: key, key }), cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key }));
        await new Promise((resolve) => { setTimeout(resolve, gap); });
    }
    await Promise.all(sent);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    await page.waitForTimeout(500);
};

/** A room of `n`, for the screens' real amounts. */
export const roomOf = (n) => Array.from({ length: n }, (_, i) => ({ id: `s${i}`, name: `Student ${i} Ray`, firstName: `Student${i}`, initials: 'SR', goalStatus: 'To set' }));

/** The things a tutor does on this screen, by the names they see. */
const helpers = (page) => {
    const row = (name) => page.getByRole('button', { name: `Notes and goals, ${name}` });
    const popup = page.getByRole('dialog').filter({ has: page.getByRole('button', { name: /^Close/ }) });
    return {
        row, popup,
        button: (name) => page.getByRole('button', { name, exact: true }),
        wait: (ms) => page.waitForTimeout(ms),
        noteField: page.getByRole('textbox', { name: 'Today’s note' }),
        open: async (name) => { await row(name).click(); await page.getByRole('textbox', { name: 'Today’s note' }).waitFor(); await page.waitForTimeout(350); },
        close: async () => { await page.getByRole('button', { name: 'Close', exact: true }).click(); await popup.waitFor({ state: 'detached' }); },
        more: async (item) => { await popup.getByRole('button', { name: 'More', exact: true }).click(); await page.getByRole('menuitem', { name: item }).click(); },
        calls: () => page.evaluate(() => window.bench.log()),
        /** The saves sent so far, without the plain callbacks. */
        saves: async () => (await page.evaluate(() => window.bench.log())).filter((c) => ['note', 'name', 'report', 'goal'].includes(c.kind)),
        /** Answers the nth save, `ok` or `fail`. */
        settle: (index, how = 'ok') => page.evaluate(([i, h]) => window.bench.calls.filter((c) => c.ok)[i][h](), [index, how]),
        set: (props) => page.evaluate((p) => window.bench.set(p), props),
        focused: () => focused(page),
        snapshot: () => page.evaluate(() => window.agent.snapshot()),
    };
};

/** Opens the bench on one view. `messages` keeps every console error and warning. */
export const openBench = async (browser, base, { view = 'session', props = view === 'session' ? WORK : {}, width = 1280, height = 800, touch = false, auto, person } = {}) => {
    const context = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch });
    const page = await context.newPage();
    page.setDefaultTimeout(5000);
    const messages = [];
    page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) messages.push(`${m.type()}: ${m.text().slice(0, 400)}`); });
    page.on('pageerror', (e) => messages.push(`crash: ${e.message}`));
    const query = new URLSearchParams({ view, props: JSON.stringify(props), ...(auto != null && { auto }), ...(person && { person }) });
    await page.goto(`${base}/?${query}`);
    await page.locator('h1').first().waitFor();
    await page.waitForTimeout(300);
    return { page, context, messages, ...helpers(page) };
};

/** What the person would have noticed was wrong. Thrown by `expect`, so a broken script never counts as the failure. */
export class Failure extends Error {}
export const expect = (ok, message) => { if (!ok) throw new Failure(message); };

/** Runs one check `--times` n (once by default) and says how often it failed. */
export const check = async (title, options, body) => {
    const at = process.argv.indexOf('--times');
    const times = at > 0 ? Number(process.argv[at + 1]) : 1;
    const server = await serve();
    const browser = await launch();
    let failed = 0;
    let broken = 0;
    let said = '';
    for (let i = 0; i < times; i += 1) {
        const bench = await openBench(browser, server.url, options);
        try {
            await body(bench);
        } catch (error) {
            if (error instanceof Failure) { failed += 1; said = error.message; } else { broken += 1; said = `script error: ${error.message}`; }
        }
        await bench.context.close();
    }
    await browser.close();
    server.close();
    let verdict = 'PASSES';
    if (broken) verdict = 'BROKEN SCRIPT';
    else if (failed) verdict = 'FAILS';
    console.log(`${verdict} ${failed}/${times}  ${title}${said ? `\n    ${said}` : ''}`);
    process.exitCode = broken ? 2 : Number(failed > 0);
};
