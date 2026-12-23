import { button, expect, focus, wait } from '../scripts/lib.mjs';

export const title = 'Dismissing a notice on Home loses focus';

export const checks = {
    'focus stays near the notice': async (open) => {
        const page = await open('home-notice');
        await page.locator('[data-testid="home-notice"]').getByRole('button', { name: /dismiss|close/i }).focus();
        await page.keyboard.press('Enter');
        // The message takes about a second to leave.
        await wait(page, 1500);
        const now = await focus(page);
        expect(!/page body/.test(now), `focus is on ${now}`);
    },
};
