import { button, expect, wait } from '../scripts/lib.mjs';

export const title = 'With two sessions today, Open session opens the one that was not chosen';

export const checks = {
    'Open session opens the chosen session': async (open) => {
        const page = await open('app-two-sessions');
        await button(page, 'Alvarez').click();
        await wait(page, 200);
        const card = await page.locator('[data-testid="next-session-card"]').innerText();
        expect(/Alvarez\s+1:40/.test(card), `the script did not choose Alvarez: ${card}`);
        await button(page, 'Open session').click();
        await page.getByRole('heading', { level: 1, name: 'Get ready' }).waitFor();
        await wait(page, 1000);
        const text = await page.locator('#storybook-root').innerText();
        const opened = text.match(/(Ms\.|Mr\.)?\s?(Whitaker|Alvarez) · \d+:\d+ PM/)?.[0];
        expect(/Alvarez/.test(opened), `the card showed Alvarez, 1:40–2:40 PM; it opened "${opened}"`);
    },
};
