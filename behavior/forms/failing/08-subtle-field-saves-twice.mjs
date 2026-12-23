import { is, log, wait } from '../lib.mjs';

export const title = 'A subtle TextArea sends one save for one edit';
export default async (open) => {
    const page = await open('case=slowSubtle&area=1');
    await page.locator('textarea').click();
    await page.keyboard.type(' hi');
    for (let i = 0; i < 3; i++) { await page.keyboard.press('Control+Enter'); await wait(page, 60); }
    await wait(page, 900);
    is((await log(page)).filter((x) => x[0] === 'save').length, 1, 'saves sent');
};
