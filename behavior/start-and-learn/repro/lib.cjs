/** Shared driver for the stress scripts. STRESS_URL is a Storybook build that holds Stress.stories.jsx; CHROMIUM, if set, is the browser to use. */
const { chromium } = require('playwright');

const BASE = process.env.STRESS_URL || 'http://localhost:4310';
const S = 'stress-start-and-learn--';

/** Notes everything a screen reader would be told, by watching live regions. */
const watch = () => {
    window.heard = [];
    const live = '[aria-live]:not([aria-live=off]),[role=status],[role=alert],output';
    const said = new WeakMap();
    const note = (el) => {
        const text = (el.textContent || '').trim();
        if (said.get(el) === text) return;
        said.set(el, text);
        if (text) window.heard.push(text.slice(0, 160));
    };
    new MutationObserver((all) => {
        const hit = new Set();
        for (const m of all) {
            const from = m.target.nodeType === 1 ? m.target : m.target.parentElement;
            const up = from?.closest?.(live);
            if (up) hit.add(up);
            m.addedNodes.forEach((n) => { if (n.nodeType === 1) { if (n.matches(live)) hit.add(n); n.querySelectorAll(live).forEach((e) => hit.add(e)); } });
        }
        hit.forEach(note);
    }).observe(document, { subtree: true, childList: true, characterData: true });
};

/** One browser for a script; `page(story, options)` opens a story and waits for it to draw. */
const session = async () => {
    const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
    const problems = [];
    const page = async (story, { width = 1280, height = 800, touch = false, person = true, reduced = false, ready = '#storybook-root h1' } = {}) => {
        const context = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch, reducedMotion: reduced ? 'reduce' : 'no-preference' });
        await context.addInitScript(watch);
        // The bridge refuses to ask when a program drives the browser; this script is the person.
        if (person) await context.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));
        const p = await context.newPage();
        p.setDefaultTimeout(5000);
        p.setDefaultNavigationTimeout(30000);
        p.on('console', (m) => { if (['error', 'warning'].includes(m.type())) problems.push(`${story}: ${m.type()}: ${m.text().slice(0, 300)}`); });
        p.on('pageerror', (e) => problems.push(`${story}: thrown: ${e.message.slice(0, 300)}`));
        await p.goto(`${BASE}/iframe.html?id=${story.includes('--') ? story : S + story}&viewMode=story`);
        await p.waitForSelector(ready, { timeout: 20000 });
        await p.waitForTimeout(700);
        return p;
    };
    return { page, problems, close: () => browser.close() };
};

/** What has focus, in words. */
const focus = (p) => p.evaluate(() => {
    const e = document.activeElement;
    if (!e || e === document.body) return 'nothing (page body)';
    return `${e.tagName.toLowerCase()}${e.getAttribute('role') ? `[${e.getAttribute('role')}]` : ''}: ${(e.getAttribute('aria-label') || e.innerText || e.value || e.name || '').trim().replace(/\s+/g, ' ').slice(0, 60)}`;
});
const text = (p, sel = '#storybook-root') => p.evaluate((s) => (document.querySelector(s)?.innerText || '').replace(/\s+/g, ' '), sel);
const h = (p) => p.evaluate(() => [...document.querySelectorAll('#storybook-root h1, #storybook-root h2')].map((x) => x.textContent).join(' | '));
const log = (p) => p.evaluate(() => window.stress?.log.map((l) => l.join(':')));
const heard = (p) => p.evaluate(() => window.heard.splice(0));
const btn = (p, name, exact = true) => p.getByRole('button', { name, exact });
const wait = (p, ms = 450) => p.waitForTimeout(ms);
const FEEDBACK = { whatYouDidWell: 'You kept the question open.', tryNextTime: 'Let the student choose.', forExample: '“Which one first?”' };
const answerAi = (p, n = 0, ok = true) => p.evaluate(([i, good, fb]) => { const c = window.stress.calls[i]; good ? c.resolve(fb) : c.reject(new Error('offline')); }, [n, ok, FEEDBACK]);

/** Opens the current module and answers everything up to Reflect, as a tutor would. */
const toReflect = async (p) => {
    const next = async (name = 'Next') => { await btn(p, name).click(); await wait(p, 600); };
    await btn(p, 'Continue module').click(); await wait(p, 600); await next('Start module');
    for (let i = 0; i < 4; i += 1) await next();
    await p.getByText('Right away', { exact: true }).click(); await wait(p, 200); await next();
    await p.getByText('Needs motivation', { exact: true }).last().click(); await p.getByText('Needs content help', { exact: true }).last().click(); await wait(p, 200); await next();
    const options = p.locator('[role=radiogroup] label');
    for (let i = 0; i < await options.count() && await btn(p, 'Next').isDisabled(); i += 1) { await options.nth(i).click(); await wait(p, 200); }
    await next(); await next();
};

/** Runs a check up to `times` times and prints PASS or FAIL with the count. Exit code 1 when it fails. */
const check = async (name, times, run) => {
    let failed = 0; let last = '';
    const s = await session();
    for (let i = 0; i < times; i += 1) {
        // eslint-disable-next-line no-await-in-loop
        const got = await run(s).catch((e) => `script stopped: ${e.message.split('\n')[0]}`);
        if (got) { failed += 1; last = got; }
    }
    await s.close();
    console.log(`${failed ? 'FAIL' : 'PASS'} ${name}${failed ? ` (${failed} of ${times}): ${last}` : ''}`);
    if (failed) process.exitCode = 1;
};

module.exports = { S, session, focus, text, h, log, heard, btn, wait, answerAi, toReflect, check, FEEDBACK };
