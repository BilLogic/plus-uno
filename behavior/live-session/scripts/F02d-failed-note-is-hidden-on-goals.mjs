import { check, expect } from './lib.mjs';

await check('A note that fails while the tutor is on the Goals tab says nothing there', {}, async (t) => {
    await t.open('Iris Calloway');
    await t.noteField.pressSequentially('hello', { delay: 20 });
    await t.wait(1000);
    await t.page.getByRole('tab', { name: 'Goals' }).click();
    await t.settle(0, 'fail');
    await t.wait(500);
    expect(await t.page.getByText(/didn.t save|couldn.t save/i).count(), 'The note failed and nothing on the Goals tab says so');
});
