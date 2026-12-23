import { field, hold, is, log, wait } from '../lib.mjs';

export const title = 'Holding Backspace to clear typed text stops at the text';
export default async (open) => {
    const seen = {};
    for (const name of ['tagsMulti', 'tagsInput']) {
        const page = await open(`case=${name}`);
        await field(page).click();
        await page.keyboard.type('abc');
        await hold(page, 'Backspace', 12);
        await wait(page, 200);
        seen[name] = (await log(page)).length;
    }
    is(seen, { tagsMulti: 0, tagsInput: 0 }, 'tags removed');
};
