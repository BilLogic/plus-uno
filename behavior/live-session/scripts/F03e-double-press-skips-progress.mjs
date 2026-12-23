import { check, expect, pressTwice } from './lib.mjs';

await check('A double press on Start goal check-in skips the first question', {}, async (t) => {
    await t.open('Tobias Kerr');
    await pressTwice(t.page, t.button('Start goal check-in'));
    await t.wait(500);
    expect(/progress/i.test(await t.focused()), `The check-in opened on ${await t.focused()}`);
});
