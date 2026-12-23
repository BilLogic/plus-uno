import { check, expect, pressTwice } from './lib.mjs';

await check('A double press on Notes and goals opens the student and shuts them again', {}, async (t) => {
    await pressTwice(t.page, t.row('Iris Calloway'));
    await t.wait(700);
    expect(await t.page.getByRole('dialog').count() === 1, 'The second press landed on the Blanket and closed the pop-up');
});
