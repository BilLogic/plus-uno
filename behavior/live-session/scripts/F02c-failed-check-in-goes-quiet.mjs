import { check, expect } from './lib.mjs';

await check('A goal check-in that fails after it is closed says nothing', {}, async (t) => {
    await t.open('Tobias Kerr');
    await t.button('Start goal check-in').click();
    await t.wait(300);
    await t.button('Next').click();
    await t.wait(300);
    await t.button('Finish goal check-in').click();
    await t.button('Close check-in').click();
    await t.settle(0, 'fail');
    await t.wait(600);
    expect(await t.page.getByText(/didn.t save|couldn.t save/i).count(), 'The check-in never saved and the pop-up says nothing');
});
