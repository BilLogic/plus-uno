import { check, expect } from './lib.mjs';

await check('A note that failed to save says nothing once the student is closed, or on opening them again', {}, async (t) => {
    await t.open('Iris Calloway');
    await t.noteField.pressSequentially('Iris likes maps', { delay: 20 });
    await t.wait(1000);
    await t.settle(0, 'fail');
    await t.popup.getByText('Didn’t save').waitFor();
    await t.close();
    await t.wait(500);
    const onPage = await t.page.getByText(/didn.t save|couldn.t save/i).count();
    const resent = (await t.saves()).length > 1;
    await t.open('Iris Calloway');
    const inPopup = await t.popup.getByText(/didn.t save|couldn.t save/i).count();
    expect(onPage || inPopup || resent, 'The note never saved. The page says nothing, it was not sent again, and the reopened note looks saved');
});
