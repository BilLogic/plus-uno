import { field, focus, ok, wait } from '../lib.mjs';

export const title = 'Tab leaves an open TagInput';
export default async (open) => {
    const page = await open('case=tagsInput');
    await field(page).click();
    await wait(page, 300);
    for (let i = 0; i < 10; i++) { await page.keyboard.press('Tab'); await wait(page, 60); }
    ok(!/combobox/.test(await focus(page)), 'ten Tabs later the entry still has focus');
};
