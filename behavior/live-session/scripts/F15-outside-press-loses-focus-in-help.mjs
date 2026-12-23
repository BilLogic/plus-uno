import { check, expect } from './lib.mjs';

await check('A press outside Need help? does not return focus to More', {}, async (t) => {
    await t.button('More').click();
    await t.page.getByRole('menuitem', { name: 'Request lead tutor' }).click();
    await t.page.getByRole('dialog', { name: 'Need help?' }).waitFor();
    await t.wait(300);
    await t.page.mouse.click(700, 700);
    await t.wait(400);
    expect(await t.focused() === 'button “More”', `Focus is on ${(await t.focused()).slice(0, 40)}…`);
});
