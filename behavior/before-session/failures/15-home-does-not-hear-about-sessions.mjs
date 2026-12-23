import { button, callOff, expect, NEXT_FILL_IN, nav, wait } from '../scripts/lib.mjs';

export const title = 'Home does not hear what the tutor did in Sessions';

const homeAfter = async (page) => {
    await nav(page, 'Home').click();
    await page.getByRole('heading', { level: 1, name: /^Good/ }).waitFor();
    await wait(page, 800);
    return (await page.locator('[data-testid="next-5-days"]').innerText()).replace(/\s+/g, ' ');
};
const toSessions = async (page) => {
    await nav(page, 'Sessions').click();
    await page.getByRole('heading', { level: 1, name: 'Sessions' }).waitFor();
    await wait(page, 800);
    await page.getByRole('radio', { name: 'List' }).click();
};

export const checks = {
    'a fill-in taken for Wednesday shows on Wednesday': async (open) => {
        const page = await open('app');
        await toSessions(page);
        await button(page, NEXT_FILL_IN).click();
        await wait(page, 300);
        const days = await homeAfter(page);
        expect(!/Wed 25 — Free/.test(days), `Next 5 days reads "${days}"`);
    },
    'a session called off for Monday no longer shows as on': async (open) => {
        const page = await open('app');
        await toSessions(page);
        await button(page, /^Show/).click();
        await page.getByRole('option', { name: 'Next week' }).click();
        await wait(page, 300);
        await callOff(page);
        const days = await homeAfter(page);
        expect(!/Mon 23 1:45 PM Okafor/.test(days), `Next 5 days reads "${days}"`);
    },
};
