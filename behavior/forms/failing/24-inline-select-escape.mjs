import { field, is, log, need, popups, wait } from '../lib.mjs';

export const title = "One Escape closes a Select's list and leaves its inline edit open";
export default async (open) => {
    const page = await open('case=inlineSelect');
    await page.getByRole('button', { name: /Algebra/ }).click();
    await wait(page, 300);
    if (!(await popups(page)).length) await field(page).click();
    await wait(page, 300);
    need((await popups(page)).length === 1, 'the list is open');
    await page.keyboard.press('Escape');
    await wait(page, 400);
    is((await log(page)).filter((x) => x[0] === 'cancel').length, 0, 'edits cancelled by the Escape that closed the list');
};
