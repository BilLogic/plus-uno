import { check, expect } from './lib.mjs';

await check('A walk-in prompt that is answered elsewhere takes focus with it', {}, async (t) => {
    await t.page.evaluate(() => window.bench.set({ walkIns: [window.bench.walkIn] }));
    await t.wait(300);
    await t.button('Not sure').focus();
    await t.set({ walkIns: [] });
    await t.wait(500);
    expect(!(await t.focused()).includes('lost'), 'The prompt went and focus is on nothing');
});
