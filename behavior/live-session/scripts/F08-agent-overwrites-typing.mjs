import { check, expect } from './lib.mjs';

await check('An agent replaces the note a tutor is in the middle of typing', {}, async (t) => {
    await t.open('Iris Calloway');
    await t.noteField.pressSequentially('He solved it by', { delay: 40 });
    await t.page.evaluate(() => { window.answer = window.agent.act({ steps: [{ ref: 'Today’s note', action: 'setValue', args: ['Agent summary.'] }] }); });
    await t.wait(300);
    if (await t.page.getByRole('alertdialog').count()) return;
    await t.page.keyboard.type(' himself', { delay: 40 });
    await t.wait(1000);
    const note = await t.noteField.inputValue();
    expect(note.includes('He solved it by'), `The tutor's words are gone. The note is “${note}”, and it was sent`);
});
