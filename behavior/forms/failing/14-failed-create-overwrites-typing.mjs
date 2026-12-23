import { field, ok, wait } from '../lib.mjs';

export const title = 'A tag that fails to save does not replace what is being typed';
export default async (open) => {
    const page = await open('case=tagCreate&fail=1');
    await field(page).click();
    await page.keyboard.type('Ratios');
    await page.keyboard.press('Enter');
    await wait(page, 200);
    await page.keyboard.type('Graph');
    await wait(page, 1000);
    ok((await field(page).inputValue()).includes('Graph'), `typed "Graph", the field holds "${await field(page).inputValue()}"`);
};
