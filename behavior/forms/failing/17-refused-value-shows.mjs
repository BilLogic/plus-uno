import { is, log, need, wait } from '../lib.mjs';

export const title = 'A field shows the value its page holds, not one the page refused';
export default async (open) => {
    const page = await open('case=refuse');
    const date = page.getByRole('combobox', { name: 'Date', exact: true }).first();
    const before = await date.inputValue();
    await date.click();
    await date.fill('10/30/2026');
    await page.keyboard.press('Enter');
    await wait(page, 300);
    need((await log(page)).length, 'the page was asked');
    await page.getByRole('button', { name: 'Draw again' }).click();
    await wait(page, 300);
    is(await date.inputValue(), before, 'the date on screen, with the page still holding October 21');
};
