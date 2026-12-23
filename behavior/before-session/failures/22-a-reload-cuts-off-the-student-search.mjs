import { expect, focus, wait } from '../scripts/lib.mjs';

export const title = 'When the Students list reloads, typing in its search is cut off';

export const checks = {
    'letters typed while it reloads are kept, and so is focus': async (open) => {
        const page = await open('students');
        await page.getByPlaceholder('Search students').focus();
        await page.keyboard.type('ki');
        await page.evaluate(() => window.setProps({ isLoading: true }));
        await wait(page, 200);
        await page.keyboard.type('era');
        await page.evaluate(() => window.setProps({ isLoading: false }));
        await wait(page, 300);
        const value = await page.getByPlaceholder('Search students').inputValue();
        expect(value === 'kiera' && !/page body/.test(await focus(page)), `"kiera" was typed; the field holds "${value}" and focus is on ${await focus(page)}`);
    },
};
