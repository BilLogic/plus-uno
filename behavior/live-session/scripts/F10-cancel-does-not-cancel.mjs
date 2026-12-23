import { check, expect } from './lib.mjs';

await check('Cancel while a preferred name saves does not stop it, or say so', {}, async (t) => {
    await t.open('Iris Calloway');
    await t.more('Edit preferred name');
    await t.wait(100);
    await t.page.keyboard.type('Izzy', { delay: 40 });
    await t.page.keyboard.press('Enter');
    await t.wait(100);
    const cancel = t.button('Cancel');
    if (await cancel.isDisabled() || await cancel.getAttribute('aria-disabled') === 'true') return;
    await cancel.click();
    await t.noteField.click();
    await t.settle(0);
    await t.wait(700);
    expect(await t.page.getByText('Izzy Calloway').count() === 0, 'Cancel was pressed, and the student is Izzy everywhere anyway');
});
