import { expect, open, run, test } from '../lib.mjs';

test('an excused call-off is still recorded when the person leaves before its Flag ends', async () => {
    const p = await open({ s: 'sessions' });
    await p.btn('Decide Amelia Blue').click();
    await p.settle();
    await p.btn('Excuse, next').click();
    await p.settle(600);
    await p.evaluate(() => window.__leave());
    // Past the Flag's own 8 seconds.
    await p.settle(9500);
    const sent = await p.log('onDecide');
    expect(sent.length === 1, `the Flag said "Excused Amelia Blue"; ${sent.length} decisions were reported`);
});
await run();
