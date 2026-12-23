import { check, expect } from './lib.mjs';

await check('A roster change that sends late closes the next student and throws away what was typed there', {}, async (t) => {
    await t.open('Iris Calloway');
    await t.more('Report a roster change');
    await t.page.getByRole('radio', { name: 'Left the school' }).click();
    await t.button('Send to Sam R.').click();
    await t.close();
    await t.wait(400);
    await t.open('Mateo Brandt');
    await t.more('Report a roster change');
    await t.page.getByRole('radio', { name: 'Something else' }).click();
    await t.page.getByRole('textbox', { name: /Anything to add/ }).fill('Mateo switched to the late bus');
    await t.settle(0);
    await t.wait(700);
    expect(await t.page.getByRole('dialog').count() === 1, `Mateo's report closed when Iris's sent. Focus is on ${await t.focused()}`);
    expect(await t.page.getByRole('textbox', { name: /Anything to add/ }).inputValue() === 'Mateo switched to the late bus', 'What was typed about Mateo is gone');
});
