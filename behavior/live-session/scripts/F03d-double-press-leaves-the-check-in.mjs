import { check, expect, pressTwice } from './lib.mjs';

await check('A double press on Back leaves the check-in and drops its answers', {}, async (t) => {
    await t.open('Iris Calloway');
    await t.button('Start goal check-in').click();
    await t.wait(300);
    await t.button('Next').click();
    await t.wait(300);
    await pressTwice(t.page, t.button('Back'));
    await t.wait(400);
    expect(await t.button('Close check-in').count() === 1, `The check-in closed. Focus is on ${await t.focused()}`);
});
