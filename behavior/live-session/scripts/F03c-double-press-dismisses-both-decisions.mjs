import { check, expect, pressTwice } from './lib.mjs';

await check('A double press on Dismiss also dismisses the decision below, unread', {}, async (t) => {
    await t.page.evaluate(() => window.bench.set({ outcomes: window.bench.outcomes }));
    await t.wait(300);
    await pressTwice(t.page, t.button('Dismiss').first());
    await t.wait(500);
    expect(await t.button('Dismiss').count() === 1, 'Both decisions are gone after one double press');
});
