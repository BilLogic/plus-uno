import { button, expect, focus, wait } from '../scripts/lib.mjs';

export const title = 'Try again on Home loses focus when the card loads in between';

export const checks = {
    'focus reaches the loaded card': async (open) => {
        const page = await open('home', { probe: { props: { sessionsStatus: 'error' } } });
        await button(page, 'Try again').focus();
        await page.keyboard.press('Enter');
        await page.evaluate(() => window.setProps({ sessionsStatus: 'loading' }));
        await wait(page, 300);
        await page.evaluate(() => window.setProps({ sessionsStatus: 'ready' }));
        await wait(page, 400);
        const now = await focus(page);
        expect(!/page body/.test(now), `focus is on ${now}`);
    },
};
