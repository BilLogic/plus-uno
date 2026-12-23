import { is, need, popups, wait } from '../lib.mjs';

export const title = "A field's popup closes when the field is disabled";
export default async (open) => {
    const seen = [];
    for (const c of ['TreeSelect', 'ColorPicker']) {
        const page = await open(`c=${c}`);
        await page.locator('[role=combobox], button:not(#before)').first().click();
        await wait(page, 400);
        need((await popups(page)).length === 1, `${c} opened`);
        await page.evaluate(() => window.setProps({ disabled: true }));
        await wait(page, 500);
        if ((await popups(page)).length) seen.push(c);
    }
    is(seen, [], 'popups left open over a disabled field');
};
