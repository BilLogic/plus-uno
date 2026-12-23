import { check, expect } from './lib.mjs';

await check('One press beside the pop-up throws away a filled-in roster report, unasked', {}, async (t) => {
    await t.open('Iris Calloway');
    await t.more('Report a roster change');
    await t.page.getByRole('radio', { name: 'Moved to another class' }).click();
    await t.page.getByRole('textbox', { name: 'Which class now?' }).fill('Mr. Osei, room 4');
    await t.page.getByRole('textbox', { name: /Anything to add/ }).fill('Her counselor told me today');
    await t.page.mouse.click(4, 500);
    await t.wait(600);
    if (await t.page.getByRole('textbox', { name: /Anything to add/ }).count() || await t.page.getByRole('alertdialog').count()) return;
    await t.open('Iris Calloway');
    await t.more('Report a roster change');
    await t.wait(300);
    const kept = await t.page.getByRole('textbox', { name: /Anything to add/ }).inputValue();
    expect(kept !== '', 'The report closed without asking, and it is empty when opened again');
});
