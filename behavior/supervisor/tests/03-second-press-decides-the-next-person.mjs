import { expect, open, run, test } from '../lib.mjs';

test('a double press on "Excuse, next" excuses one call-off', async () => {
    const p = await open({ s: 'sessions' });
    await p.btn('Decide Amelia Blue').click();
    await p.settle();
    await p.btn('Excuse, next').dblclick();
    await p.settle(600);
    const flags = await p.locator('.plus-flag').allTextContents();
    expect(flags.length === 1, `it excused ${flags.length}: ${flags.join(' | ')}`);
});
test('a double press on "Approve and next" approves one weekly change', async () => {
    const p = await open({ s: 'sessions', n: 4, type: 'weekly' });
    await p.getByRole('button', { name: /^Decide / }).first().click();
    await p.settle();
    await p.btn('Approve and next').dblclick();
    await p.settle(600);
    const sent = await p.log('onDecide');
    expect(sent.length === 1, `it approved ${sent.map((e) => e.args[0].name).join(' and ')}, with no Undo`);
});
test('a double tap at 375 excuses one call-off', async () => {
    const p = await open({ s: 'sessions' }, { width: 375, height: 740, touch: true });
    await p.btn('Decide Amelia Blue').tap();
    await p.settle();
    const at = await p.btn('Excuse, next').boundingBox();
    for (let i = 0; i < 2; i += 1) { await p.touchscreen.tap(at.x + 20, at.y + 10); await p.settle(120); }
    await p.settle(600);
    expect(await p.locator('.plus-flag').count() === 1, 'it excused two people');
});
await run();
