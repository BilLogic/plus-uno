import { button, expect, wait } from '../scripts/lib.mjs';

export const title = 'The earlier of two sessions reads "in -75 min"';

export const checks = {
    'a session that ended does not count down': async (open) => {
        const page = await open('two-sessions');
        await button(page, 'Alvarez').click();
        await wait(page, 200);
        const text = await page.locator('[data-testid="countdown"]').innerText();
        expect(!/-\d/.test(text), `at 2:55 PM the 1:40–2:40 PM session reads "${text}"`);
    },
};
