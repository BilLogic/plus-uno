import { field, log, need, ok, wait } from '../lib.mjs';

export const title = 'Pressing the second of two tags with the same text picks the second';
export default async (open) => {
    const page = await open('case=tagTwins');
    await field(page).click();
    await wait(page, 300);
    await page.getByRole('option').nth(1).click();
    await wait(page, 200);
    need((await log(page)).length === 1, 'one change');
    ok(/"b"/.test(JSON.stringify((await log(page))[0][1])), `pressed "b", got ${JSON.stringify((await log(page))[0][1])}`);
};
