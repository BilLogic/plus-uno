import { check, expect } from './lib.mjs';

await check('Closing a student sends a second note save beside the first, so the older one can land last', {}, async (t) => {
    await t.open('Iris Calloway');
    await t.noteField.pressSequentially('Needs help', { delay: 20 });
    await t.wait(1000);
    await t.noteField.pressSequentially(' with fractions', { delay: 20 });
    await t.close();
    await t.wait(300);
    const open = (await t.saves()).filter((save) => save.kind === 'note' && !save.settled).map((save) => save.args[1]);
    expect(open.length === 1, `Both are on their way at once: “${open.join('” and “')}”. Whichever lands last is the note`);
});
