import { button, callOff, expect, FILL_IN, row, wait } from '../scripts/lib.mjs';

export const title = 'A fill-in given back and taken again is still called off';

export const checks = {
    'a fill-in just taken reads as on': async (open) => {
        const page = await open('sessions');
        await button(page, FILL_IN).click();
        await wait(page, 400);
        await callOff(page, { row: /^More actions, Lincoln Middle, Fri, Nov 20/ });
        await button(page, 'Undo').click();
        await wait(page, 1200);
        await button(page, FILL_IN).click();
        await wait(page, 800);
        const text = await row(page, 'Ms. Park');
        expect(!/Called off/.test(text), `the Flag says "You're on Lincoln Middle", the row says "${text}"`);
    },
};
