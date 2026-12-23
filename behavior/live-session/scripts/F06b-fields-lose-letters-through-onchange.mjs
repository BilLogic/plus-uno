import { check, expect } from './lib.mjs';

await check('A controlled Text area loses letters through onChange and keeps them through onValueChange', { view: 'fields', props: {} }, async (t) => {
    const text = 'Iris kept going today and added three fractions';
    const type = async (name) => {
        const field = t.page.getByLabel(name, { exact: true });
        await field.pressSequentially(text);
        await t.wait(100);
        return field.inputValue();
    };
    const kept = await type('Area onValueChange');
    if (kept !== text) throw new Error('Even onValueChange loses letters here: this machine is too busy to tell');
    const got = await type('Area onChange');
    expect(got === text, `Through onChange it holds “${got}”`);
});
