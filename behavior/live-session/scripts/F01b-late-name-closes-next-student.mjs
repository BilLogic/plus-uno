import { check, expect } from './lib.mjs';

await check('A preferred name that saves late closes the next student', {}, async (t) => {
    await t.open('Iris Calloway');
    await t.more('Edit preferred name');
    await t.wait(100);
    await t.page.keyboard.type('Izzy', { delay: 40 });
    await t.page.keyboard.press('Enter');
    await t.wait(100);
    await t.close();
    await t.wait(400);
    await t.open('Mateo Brandt');
    await t.settle(0);
    await t.wait(700);
    expect(await t.page.getByRole('dialog').count() === 1, `Mateo closed when Iris's name saved. Focus is on ${await t.focused()}`);
});
