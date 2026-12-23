import { check, expect } from './lib.mjs';

await check('A check-in that saves late ends the one started after it', {}, async (t) => {
    await t.open('Tobias Kerr');
    await t.button('Start goal check-in').click();
    await t.wait(300);
    await t.button('Next').click();
    await t.wait(300);
    await t.button('Finish goal check-in').click();
    await t.button('Close check-in').click();
    await t.wait(300);
    await t.button('Start goal check-in').click();
    await t.wait(300);
    await t.settle(0);
    await t.wait(500);
    expect(await t.button('Close check-in').count() === 1, `The open check-in ended by itself. Focus is on ${await t.focused()}`);
});
