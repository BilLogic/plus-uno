import { field, focus, ok, popups, wait } from '../lib.mjs';

export const title = "Escape on a tag's options button closes the list";
export default async (open) => {
    const page = await open('c=TagInput');
    await field(page).click();
    await wait(page, 300);
    await page.getByRole('button', { name: /Options for/ }).focus();
    await wait(page, 100);
    for (let i = 0; i < 3; i++) { await page.keyboard.press('Escape'); await wait(page, 350); }
    ok(!(await popups(page)).length || !/Options for/.test(await focus(page)), 'three Escapes did nothing');
};
