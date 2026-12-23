import { button, calls, callOff, expect, flags, FILL_IN, MONDAY, row, wait } from '../scripts/lib.mjs';

export const title = 'Sessions says it is done at once, whatever the save does';

const FAIL = { ms: 600, fail: true };

export const checks = {
    'a take that fails does not say "You\'re on"': async (open) => {
        const page = await open('sessions', { probe: { replies: { onTakeSession: FAIL } } });
        await button(page, FILL_IN).click();
        await wait(page, 1300);
        expect(!/You're on/.test(await flags(page)), `1.3 s later it still reads "${await flags(page)}"`);
    },
    'a sign-up that fails does not say "You\'re signed up"': async (open) => {
        const page = await open('sessions', { probe: { replies: { onSignUp: FAIL } } });
        await button(page, /^Sign up, Westview/).click();
        await wait(page, 500);
        await button(page, 'Sign up').click();
        await wait(page, 1300);
        expect(!/signed up/.test(await flags(page)), `it still reads "${await flags(page)}"`);
    },
    'a call-off that fails does not say "approved", and keeps the reason': async (open) => {
        const page = await open('sessions', { probe: { props: { range: 'next' }, replies: { onCallOff: FAIL } } });
        await callOff(page);
        await wait(page, 1300);
        expect(!/Called off/.test(await row(page, 'Mon, Nov 23')), `the row reads "${await row(page, 'Mon, Nov 23')}", and the Modal is gone`);
    },
    'a withdrawal that fails does not put the tutor back on': async (open) => {
        const page = await open('sessions', { probe: { props: { range: 'next' }, replies: { onWithdrawCallOff: FAIL } } });
        await callOff(page);
        await button(page, MONDAY).click();
        await wait(page, 300);
        await page.getByRole('menuitem', { name: 'Withdraw call-off' }).click();
        await wait(page, 1300);
        expect(/Called off/.test(await row(page, 'Mon, Nov 23')), `the row reads "${await row(page, 'Mon, Nov 23')}"`);
    },
    'while a notice\'s Take fill-in saves, a second press does nothing': async (open) => {
        const page = await open('home-notice', { probe: { replies: { onNoticeAction: { ms: 1500 } } } });
        const take = page.locator('[data-testid="home-notice"]').getByText('Take fill-in');
        await take.click();
        await wait(page, 400);
        await take.click();
        const sent = await calls(page, 'onNoticeAction');
        expect(sent.length === 1, `it was sent ${sent.length} times`);
    },
};
