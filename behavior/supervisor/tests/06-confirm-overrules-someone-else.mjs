import { expect, open, run, test } from '../lib.mjs';

test('Unexcused, 2 leaves alone a call-off somebody else has just decided', async () => {
    const p = await open({ s: 'sessions', n: 6, type: 'one-time' });
    for (const n of [1, 2]) await p.getByRole('checkbox', { name: `Select row ${n}`, exact: true }).click();
    await p.settle(300);
    await p.btn('Unexcused, 2').click();
    await p.settle();
    // Another supervisor decides the first one: it leaves the queue.
    await p.evaluate(() => window.__drop('many-1'));
    await p.settle(400);
    await p.getByRole('alertdialog').getByRole('button', { name: /^Unexcused/ }).click();
    await p.settle();
    const sent = (await p.log('onDecide')).map((e) => e.args[0].id);
    expect(!sent.includes('many-1'), `it was marked Unexcused all the same: ${sent.join(', ')}`);
});
await run();
