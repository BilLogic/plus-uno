import { is, wait } from '../lib.mjs';

export const title = 'A null value draws an empty field';
export default async (open) => {
    const seen = [];
    for (const c of ['RichTextEditor', 'ColorPicker', 'ChoiceGrid', 'OneTimeCode', 'SearchField']) {
        const page = await open(`c=${c}`);
        await page.evaluate(() => window.setValue(null));
        await wait(page, 300);
        if (await page.evaluate(() => window.crashed)) seen.push(c);
    }
    is(seen, [], 'components that took the page down');
};
