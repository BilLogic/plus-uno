import { check, expect } from './lib.mjs';

await check('With two students of one name, Undo puts focus on the wrong one', { auto: 30 }, async (t) => {
    const lena = (id) => ({ id, name: 'Lena Ray', firstName: 'Lena', initials: 'LR', goalStatus: 'To set' });
    await t.set({ roster: [lena('a'), lena('b')] });
    await t.wait(300);
    await t.row('Lena Ray').nth(1).click();
    await t.wait(400);
    await t.more('Edit preferred name');
    await t.wait(100);
    await t.page.keyboard.type('Leni', { delay: 40 });
    await t.page.keyboard.press('Enter');
    await t.wait(700);
    await t.button('Undo').click();
    await t.wait(400);
    const at = await t.page.evaluate(() => [...document.querySelectorAll('button[aria-label="Notes and goals, Lena Ray"]')].indexOf(document.activeElement));
    expect(at === 1, `The second Lena was changed, and focus is on row ${at + 1}`);
});
