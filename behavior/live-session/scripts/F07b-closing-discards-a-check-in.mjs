import { check, expect } from './lib.mjs';

await check('Escape throws away a check-in’s new goals, unasked', {}, async (t) => {
    await t.open('Iris Calloway');
    await t.button('Start goal check-in').click();
    await t.wait(300);
    const goal = t.page.getByRole('spinbutton').or(t.page.getByRole('textbox')).first();
    await goal.fill('4');
    await t.button('Next').click();
    await t.wait(300);
    await t.page.keyboard.press('Escape');
    await t.wait(400);
    if (await t.page.getByRole('alertdialog').count()) return;
    await t.button('Start goal check-in').click();
    await t.wait(300);
    if (!/skills/i.test(await t.focused())) await t.page.getByRole('button', { name: /Progress/ }).first().click();
    const now = await goal.inputValue();
    expect(now === '4', `The student said 4. The check-in is back to ${now}`);
});
