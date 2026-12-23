import { check, expect } from './lib.mjs';

await check('Enter held a moment too long on Notes and goals types blank lines into the note, and saves them', {}, async (t) => {
    await t.row('Iris Calloway').focus();
    await t.page.keyboard.down('Enter');
    await t.wait(500);
    for (let i = 0; i < 4; i += 1) { await t.page.keyboard.down('Enter'); await t.wait(33); }
    await t.page.keyboard.up('Enter');
    await t.wait(1200);
    const lines = (await t.noteField.inputValue()).length;
    expect(lines === 0, `${lines} blank lines are in the note, and ${(await t.saves()).length} save was sent`);
});
