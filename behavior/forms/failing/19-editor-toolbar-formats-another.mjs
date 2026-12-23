import { is, log, wait } from '../lib.mjs';

export const title = 'A toolbar button formats its own editor';
export default async (open) => {
    const page = await open('case=editors');
    await page.getByRole('textbox', { name: 'First' }).click();
    await page.keyboard.press('Control+A');
    await page.getByRole('button', { name: 'Bold' }).nth(1).click();
    await wait(page, 300);
    is((await log(page)).filter((x) => x[0] === 'first').length, 0, 'changes to the first editor from the second one\'s Bold');
};
