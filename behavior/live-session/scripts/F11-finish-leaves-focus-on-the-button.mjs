import { check, expect } from './lib.mjs';

await check('Finish with the plan missing does not move to the field to fix', {}, async (t) => {
    await t.open('Wren Haddad');
    await t.button('Start goal check-in').click();
    for (const _step of [1, 2]) { await t.wait(300); await t.button('Next').click(); }
    await t.wait(300);
    await t.button('Finish goal check-in').click();
    await t.wait(400);
    expect((await t.focused()).startsWith('combobox'), `Focus stays on ${await t.focused()}`);
});
