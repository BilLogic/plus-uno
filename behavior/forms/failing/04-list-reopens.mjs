import { field, is, need, popups, wait } from '../lib.mjs';

export const title = 'A list does not open by itself when its field is turned back on';
export default async (open) => {
    const seen = [];
    for (const c of ['Select', 'TimePicker', 'DatePicker']) {
        const page = await open(`c=${c}`);
        await field(page).click();
        await wait(page, 400);
        need((await popups(page)).length === 1, `${c} opened`);
        await page.evaluate(() => window.setProps({ disabled: true }));
        await wait(page, 400);
        need((await popups(page)).length === 0, `${c} closed when disabled`);
        await page.evaluate(() => window.setProps({ disabled: false }));
        await wait(page, 400);
        if ((await popups(page)).length) seen.push(c);
    }
    is(seen, [], 'lists that opened with nobody pressing');
};
