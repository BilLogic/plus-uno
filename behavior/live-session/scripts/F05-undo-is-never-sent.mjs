import { check, expect } from './lib.mjs';

await check('Undo on a saved preferred name changes this screen only', { auto: 30 }, async (t) => {
    await t.open('Iris Calloway');
    await t.more('Edit preferred name');
    await t.wait(100);
    await t.page.keyboard.type('Izzy', { delay: 40 });
    await t.page.keyboard.press('Enter');
    await t.wait(700);
    await t.button('Undo').click();
    await t.wait(500);
    const names = (await t.saves()).filter((save) => save.kind === 'name');
    expect(names.length > 1, `The row says Iris again. The only name ever sent is “${names.at(-1).args[1]}”`);
});
