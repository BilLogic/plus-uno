import { field, is, log, wait } from '../lib.mjs';

export const title = 'Keys still work in a TreeSelect after its focused row goes';
export default async (open) => {
    const page = await open('c=TreeSelect');
    await field(page).click();
    await wait(page, 400);
    await page.keyboard.press('ArrowDown');
    await page.evaluate(() => window.setProps({ options: [{ value: 'only', label: 'Only one' }] }));
    await wait(page, 300);
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Home');
    await page.keyboard.press('Enter');
    await wait(page, 200);
    is((await log(page)).map((x) => x[1]), ['only'], 'picked by key');
};
