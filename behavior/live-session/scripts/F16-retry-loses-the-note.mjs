import { check, expect } from './lib.mjs';

await check('After Try again saves the note by keyboard, focus is on the pop-up, not the note', {}, async (t) => {
    await t.open('Iris Calloway');
    await t.noteField.pressSequentially('one', { delay: 20 });
    await t.wait(1000);
    await t.settle(0, 'fail');
    await t.button('Try again').focus();
    await t.page.keyboard.press('Enter');
    await t.wait(100);
    await t.settle(1);
    await t.wait(500);
    expect((await t.focused()).startsWith('textarea'), `Focus is on ${await t.focused()}`);
});
