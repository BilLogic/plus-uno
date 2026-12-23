import { act, button, expect, focus, MONDAY, row, wait } from '../scripts/lib.mjs';

export const title = 'When an agent switches the Schedule\'s format, the person in it loses focus';

export const checks = {
    'while typing in Search sessions': async (open) => {
        const page = await open('sessions');
        await page.getByPlaceholder('Search sessions').focus();
        await page.keyboard.type('west');
        await act(page, { ref: 'Schedule format', action: 'setValue', args: ['calendar'] });
        await wait(page, 400);
        const now = await focus(page);
        expect(!/page body/.test(now), `focus is on ${now}, so the next letters go nowhere`);
    },
    'with a row\'s More actions open': async (open) => {
        const page = await open('sessions', { probe: { props: { range: 'next' } } });
        await button(page, MONDAY).click();
        await wait(page, 300);
        await act(page, { ref: 'Schedule format', action: 'setValue', args: ['calendar'] });
        await wait(page, 400);
        const now = await focus(page);
        expect(!/page body/.test(now), `the menu closed and focus is on ${now}`);
    },
};
