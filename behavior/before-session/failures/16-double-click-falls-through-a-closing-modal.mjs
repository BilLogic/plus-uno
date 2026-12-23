import { button, callOff, expect, focus, wait } from '../scripts/lib.mjs';

export const title = 'The second click of a double-click goes through a closing Modal to the page';

export const checks = {
    'Sign up, double-clicked, leaves focus on the Flag': async (open) => {
        const page = await open('sessions', { probe: { props: { defaultFormat: 'calendar', view: 'all' } } });
        await button(page, /^Sign up, Westview/).first().click();
        await wait(page, 500);
        await button(page, 'Sign up').dblclick({ delay: 30 });
        await wait(page, 700);
        const now = await focus(page);
        expect(/View in schedule/.test(now), `one click leaves focus on View in schedule; two leave it on ${now}`);
    },
    'Call off session, double-clicked, does not sort the table behind it': async (open) => {
        const page = await open('sessions', { width: 1366, height: 768, probe: { props: { range: 'next' } } });
        await callOff(page, { clicks: 2 });
        const now = await focus(page);
        expect(/More actions/.test(now), `focus is on ${now}`);
    },
};
