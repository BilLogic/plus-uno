import { focus, need, ok, wait } from '../lib.mjs';

export const title = 'Tab from an open PopupSelect with search goes straight on';
export default async (open) => {
    const page = await open('c=PopupSelect');
    await page.getByRole('button', { name: /First/ }).click();
    await wait(page, 400);
    need(/combobox/.test(await focus(page)), 'the search box has focus');
    await page.keyboard.press('Tab');
    await wait(page, 20);
    ok(await focus(page) !== 'BODY', 'right after Tab, nothing on the page has focus');
};
