import { button, callOff, expect, row, wait } from '../scripts/lib.mjs';

export const title = 'The Calendar shows a called-off session as if it were on';

export const checks = {
    'the block says it is called off': async (open) => {
        const page = await open('sessions', { probe: { props: { range: 'next' } } });
        await callOff(page);
        await page.getByRole('radio', { name: 'Calendar' }).click();
        await button(page, 'Next week').click();
        await wait(page, 300);
        const block = page.locator('[data-row-id="westview-k-8-okafor-nov-23"]');
        const text = (await block.innerText().catch(() => '')).replace(/\s+/g, ' ');
        expect(!text || /called off/i.test(text), `the list says "Called off · Auto"; the Calendar, the default view, says "${text}"`);
    },
};
