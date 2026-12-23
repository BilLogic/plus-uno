import { button, expect, FILL_IN, row, wait } from '../scripts/lib.mjs';

export const title = 'The page crashes when the refreshed list no longer holds a fill-in the tutor took';

/** The host's list after a take: the row is no longer open to anyone. */
const refresh = (page, id) => page.evaluate((gone) => {
    const data = window.SESSIONS_PAGE.open;
    data.open = data.open.filter((r) => r.id !== gone);
    data.all = data.all.filter((r) => r.id !== gone);
    window.setProps({});
}, id);

const stands = async (page) => {
    await wait(page, 500);
    expect(await page.getByRole('heading', { level: 1, name: 'Sessions' }).isVisible(), `the page is gone: ${page.logs.find((l) => /TypeError/.test(l))?.match(/TypeError: [^\n]*/)?.[0]}`);
};

export const checks = {
    'after taking a fill-in': async (open) => {
        const page = await open('sessions');
        await button(page, FILL_IN).click();
        await wait(page, 300);
        await refresh(page, 'lincoln-middle-park-nov-20');
        await stands(page);
    },
    'after signing up for a weekly slot': async (open) => {
        const page = await open('sessions');
        await button(page, /^Sign up, Westview/).click();
        await wait(page, 500);
        await button(page, 'Sign up').click();
        await wait(page, 500);
        await refresh(page, 'westview-k-8-adeyemi-tuesdays');
        await stands(page);
    },
};
