import { button, calls, callOff, expect, flags, row, wait } from '../scripts/lib.mjs';

export const title = 'An open Modal does not hear that the slot filled or the school canceled';

export const checks = {
    'a slot that fills while its Modal is open cannot be signed up for': async (open) => {
        const page = await open('sessions');
        await button(page, /^Sign up, Westview/).click();
        await wait(page, 500);
        await page.evaluate(() => {
            const data = window.SESSIONS_PAGE.open;
            const isIt = (r) => r.id === 'westview-k-8-adeyemi-tuesdays';
            data.open = data.open.filter((r) => !isIt(r));
            data.all = data.all.map((r) => (isIt(r) ? { ...r, full: true, tutors: '5 of 5', alreadyFull: true } : r));
            window.setProps({});
        });
        await wait(page, 300);
        const modal = page.getByRole('alertdialog');
        // A Modal that closed, or whose button changed, has heard.
        const says = await modal.count() ? (await modal.innerText()).match(/Tutors\s+(.*)/)?.[1] : 'nothing';
        if (await button(page, 'Sign up').count()) await button(page, 'Sign up').click();
        await wait(page, 500);
        expect(!(await calls(page, 'onSignUp')).length, `the Modal still said "${says}", signed the tutor up, and reads "${await flags(page)}"`);
    },
    'a session the school cancels while its Modal is open is not called off': async (open) => {
        const page = await open('sessions', { probe: { props: { range: 'next' } } });
        await callOff(page, {
            beforeSend: () => page.evaluate(() => {
                const { mine } = window.SESSIONS_PAGE.open;
                Object.keys(mine).forEach((range) => {
                    mine[range] = mine[range].map((week) => ({ ...week, rows: week.rows.map((r) => (r.id === 'westview-k-8-okafor-nov-23' ? { ...r, canceled: 'No need to call off. It does not count against you.' } : r)) }));
                });
                window.setProps({});
            }),
        });
        expect(!(await calls(page, 'onCallOff')).length, `the call-off was sent, and the row reads "${await row(page, 'Mon, Nov 23')}"`);
    },
};
