// Shared by every check here. Each check prints "holds" or "fails" for each try.
// node behavior/after-session/scripts/01-typing-keeps-every-letter.mjs [tries]
// CHROMIUM: a browser to use when Playwright's own isn't installed. TOGETHER: tries to run at once (1).
// ONLY: run just the cases with these words in their name.
// STORYBOOK: a running or static Storybook. HARNESS: the page in ../harness, for the checks that need it.
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
export const STORYBOOK = process.env.STORYBOOK ?? 'http://localhost:6006';
export const HARNESS = process.env.HARNESS ?? 'http://localhost:6007';
export const REFLECTION = 'screens-toolkit-reflections-detail--';
export const REFLECTIONS = 'screens-toolkit-reflections-overview--';
export const REPORT = 'screens-toolkit-reflections-report-what-happened--';
export const NO_SHOW = 'screens-toolkit-reflections-no-show--';
export const FEEDBACK = 'screens-toolkit-feedback-overview--';

/** Where focus is, as a person would name it, or "nothing" when it fell to the page body. */
export const focusOf = (page) => page.evaluate(() => {
    const el = document.activeElement;
    if (!el || el === document.body) return 'nothing';
    const name = el.getAttribute('aria-label') || el.innerText || el.value || '';
    return `${el.localName} "${name.replace(/\s+/g, ' ').trim().slice(0, 60)}"`;
});

/** Runs each case `tries` times. A case returns what a person would notice and whether it holds. */
export const check = async (cases, { person = false, tries = Number(process.argv[2] ?? 1) } = {}) => {
    const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
    const together = Number(process.env.TOGETHER ?? 1);
    let failed = 0;
    for (const [name, run] of Object.entries(cases)) {
        if (process.env.ONLY && !name.includes(process.env.ONLY)) continue;
        const seen = new Map();
        let fails = 0;
        const once = async () => {
            const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
            // The agent bridge refuses to ask when a program drives the browser.
            if (person) await context.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));
            const page = await context.newPage();
            page.setDefaultTimeout(5000);
            const goto = async (url) => {
                await page.goto(url, { timeout: 60000 }); // a dev server's first load is slow
                await page.locator('#storybook-root h1, #root h1').first().waitFor({ timeout: 20000 });
                await page.evaluate(() => document.fonts.ready);
                await page.waitForTimeout(900);
            };
            // A story replays its own test on load, so a check waits until that is over.
            const story = async (id) => {
                await goto(`${STORYBOOK}/iframe.html?id=${id}&viewMode=story`);
                await page.waitForFunction(() => ['completed', 'finished', 'errored'].includes(window.__STORYBOOK_PREVIEW__?.currentRender?.phase), null, { timeout: 30000 });
                await page.waitForTimeout(400);
            };
            const { holds, saw } = await run({ page, story, goto, button: (n, o) => page.getByRole('button', { name: n, ...o }), wait: (ms) => page.waitForTimeout(ms) });
            if (!holds) fails += 1;
            seen.set(saw, (seen.get(saw) ?? 0) + 1);
            await context.close();
        };
        let left = tries;
        await Promise.all(Array.from({ length: together }, async () => {
            while (left > 0) { left -= 1; await once(); }
        }));
        failed += fails ? 1 : 0;
        console.log(`${fails ? 'fails' : 'holds'} ${fails}/${tries}  ${name}  [${[...seen.keys()].join(' | ')}]`);
    }
    await browser.close();
    process.exit(failed ? 1 : 0);
};
