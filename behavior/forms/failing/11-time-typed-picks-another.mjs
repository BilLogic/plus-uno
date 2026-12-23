import { field, is, wait } from '../lib.mjs';

export const title = 'Typing a time and pressing Enter picks that time';
export default async (open) => {
    const got = {};
    for (const typed of ['2:30', '2:30 AM', '2:30 PM']) {
        const page = await open('case=time');
        await field(page).click();
        await page.keyboard.type(typed);
        await wait(page, 150);
        await page.keyboard.press('Enter');
        await wait(page, 300);
        got[typed] = /^0?2:30/.test(await field(page).inputValue()) || await field(page).inputValue();
    }
    is(got, { '2:30': true, '2:30 AM': true, '2:30 PM': true }, 'typed, then what the field holds when it is another time');
};
