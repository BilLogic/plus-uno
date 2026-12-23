import { button, expect, wait } from '../scripts/lib.mjs';

export const title = 'Try again on Home shows the session before it loads, and even when it fails';

export const checks = {
    'a retry that fails says so': async (open) => {
        const page = await open('home', { probe: { props: { sessionsStatus: 'error' }, replies: { onRetry: { ms: 500, fail: true } } } });
        await button(page, 'Try again').click();
        await wait(page, 1200);
        const card = (await page.locator('[data-testid="next-session-card"]').innerText()).replace(/\s+/g, ' ');
        expect(/didn.t load/.test(card), `the host still says error; the card says "${card.slice(0, 90)}"`);
    },
};
