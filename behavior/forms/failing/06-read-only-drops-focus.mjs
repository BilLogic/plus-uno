import { field, focus, is, wait } from '../lib.mjs';

export const title = 'A focused field keeps focus when it turns read-only';
export default async (open) => {
    const seen = [];
    for (const c of ['Select', 'SelectMulti', 'TimePicker']) {
        const page = await open(`c=${c}`);
        await field(page).focus();
        await wait(page, 100);
        await page.evaluate(() => window.setProps({ readOnly: true }));
        await wait(page, 300);
        if (await focus(page) === 'BODY') seen.push(c);
    }
    is(seen, [], 'fields that dropped focus to the page');
};
