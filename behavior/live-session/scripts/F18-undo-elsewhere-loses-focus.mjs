import { check, expect } from './lib.mjs';

await check('Undo pressed after switching sessions leaves focus on nothing', { auto: 30 }, async (t) => {
    await t.open('Iris Calloway');
    await t.more('Edit preferred name');
    await t.wait(100);
    await t.page.keyboard.type('Izzy', { delay: 40 });
    await t.page.keyboard.press('Enter');
    await t.wait(700);
    await t.page.getByRole('button', { name: /^Switch session/ }).click();
    await t.page.getByRole('menuitem', { name: /Okafor/ }).click();
    await t.wait(500);
    if (!await t.button('Undo').count()) return;
    await t.button('Undo').focus();
    await t.page.keyboard.press('Enter');
    await t.wait(500);
    expect(!(await t.focused()).includes('lost'), 'The Flag went and focus is on nothing');
});
