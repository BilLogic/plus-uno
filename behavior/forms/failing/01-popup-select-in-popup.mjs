import { is, popups, wait } from '../lib.mjs';

export const title = 'A PopupSelect with search opens inside a Popup';
export default async (open) => {
    const page = await open('c=PopupSelect&wrap=popup');
    await page.getByRole('button', { name: 'Open popup' }).click();
    await wait(page, 400);
    await page.locator('[data-host] button').first().click();
    await wait(page, 500);
    is((await popups(page)).length, 2, 'popups showing: the host and the list');
};
