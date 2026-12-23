import { button, expect, MONDAY, row, wait } from '../scripts/lib.mjs';

export const title = 'After Withdraw, the supervisor\'s decision never shows';

const SENT = { mode: 'calloff', reason: 'illness', sentAt: '2026-11-23T05:00:00' };

export const checks = {
    'a decision recorded as the tutor withdraws shows in the row': async (open) => {
        const page = await open('sessions', { probe: { props: { range: 'next', callOffs: { 'westview-k-8-okafor-nov-23': SENT } } } });
        await button(page, MONDAY).click();
        await wait(page, 300);
        await page.getByRole('menuitem', { name: 'Withdraw call-off' }).click();
        await wait(page, 300);
        await page.evaluate((sent) => window.setProps({ callOffs: { 'westview-k-8-okafor-nov-23': { ...sent, decision: { outcome: 'unexcused', at: '2026-11-23T05:30:00' } } } }), SENT);
        await wait(page, 400);
        const text = await row(page, 'Mon, Nov 23');
        expect(/Unexcused/.test(text), `the host says Unexcused; the row says "${text}"`);
    },
};
