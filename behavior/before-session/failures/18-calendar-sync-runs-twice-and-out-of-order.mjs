import { button, calls, expect, wait } from '../scripts/lib.mjs';

export const title = 'Calendar sync runs twice on a double-click, and a late reply replaces the newer one';

const opened = async (open, calendar) => {
    const page = await open('sessions', { probe: { calendar } });
    await button(page, 'Calendar sync').click();
    await wait(page, 500);
    return page;
};

export const checks = {
    'a double-click on Use iCal hands the link over once': async (open) => {
        const page = await opened(open, { appleMs: 800, appleOpens: true });
        await page.locator('[data-calendar="apple"]').dblclick({ delay: 30 });
        await wait(page, 1000);
        const handed = await calls(page, 'openApple');
        expect(handed.length === 1, `it was handed over ${handed.length} times`);
    },
    'the message is about the calendar chosen last': async (open) => {
        const page = await opened(open, { copyMs: [900, 50], appleMs: 100 });
        await page.locator('[data-calendar="google"]').click();
        await page.locator('[data-calendar="apple"]').click();
        await wait(page, 1500);
        const text = (await page.locator('[data-testid="calendar-sync-message"]').innerText()).replace(/\s+/g, ' ');
        expect(/Apple/.test(text), `Use iCal was pressed last; the message says "${text}"`);
    },
};
