import { check, expect } from './lib.mjs';

await check('An agent told to press Undo presses Dismiss flag, and the chance to undo is gone', { auto: 30 }, async (t) => {
    await t.open('Iris Calloway');
    await t.more('Edit preferred name');
    await t.wait(100);
    await t.page.keyboard.type('Izzy', { delay: 40 });
    await t.page.keyboard.press('Enter');
    await t.wait(800);
    await t.page.evaluate(() => { window.agent.act({ steps: [{ ref: 'Undo', action: 'press' }] }).then((answer) => { window.answer = answer; }); });
    await t.wait(800);
    if (await t.page.getByRole('alertdialog').count()) return;
    const answer = await t.page.evaluate(() => window.answer);
    expect(!answer?.ok, `It answered: ${answer?.steps?.[0]?.result} The student is still Izzy, and Undo is ${await t.button('Undo').count() ? 'still there' : 'gone'}`);
});
