import { check, expect } from './lib.mjs';

await check('A roster change that fails after the student is closed says nothing', {}, async (t) => {
    await t.open('Iris Calloway');
    await t.more('Report a roster change');
    await t.page.getByRole('radio', { name: 'Left the school' }).click();
    await t.button('Send to Sam R.').click();
    await t.close();
    await t.settle(0, 'fail');
    await t.wait(600);
    expect(await t.page.getByText(/wasn.t sent|couldn.t send/i).count(), 'Sam R. never got the report and the page says nothing');
});
