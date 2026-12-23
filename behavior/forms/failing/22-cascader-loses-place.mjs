import { field, focus, is, need, wait } from '../lib.mjs';

export const title = 'A redraw above an open Cascader keeps the column someone is in';
export default async (open) => {
    const page = await open('case=cascaderTick');
    await field(page).click();
    await wait(page, 400);
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowRight');
    await wait(page, 100);
    const before = await focus(page);
    need(/option/.test(before), 'a row has focus');
    await page.evaluate(() => window.tick());
    await wait(page, 300);
    is(await focus(page), before, 'focus after the page drew again');
};
