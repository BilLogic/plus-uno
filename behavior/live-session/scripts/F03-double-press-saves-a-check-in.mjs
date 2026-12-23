import { check, expect, pressTwice } from './lib.mjs';

await check('A double press on Next saves the goal check-in before its last step is seen', {}, async (t) => {
    await t.open('Tobias Kerr');
    await t.button('Start goal check-in').click();
    await t.wait(300);
    await pressTwice(t.page, t.button('Next'));
    await t.wait(400);
    expect((await t.saves()).length === 0, 'The second press landed on Finish goal check-in, and the goals were sent');
});
