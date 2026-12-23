import { expect, open, run, test } from '../lib.mjs';

/** Still a Panel that explains, or a message anywhere that does. */
const told = async (p) => p.getByText(/already|someone else|no longer|was decided|isn.t here|gone/i).count();
test('a call-off somebody else decides while its Panel is open says so', async () => {
    const p = await open({ s: 'sessions' });
    await p.btn('Decide Amelia Blue').click();
    await p.settle();
    await p.evaluate(() => window.__drop('amelia-blue'));
    await p.settle(700);
    expect(await told(p), 'the Panel closed and nothing on the page says why');
});
test('a recording somebody else decides while its Panel is open says so', async () => {
    const p = await open({ s: 'coaching' });
    const row = p.locator('[data-recording-id]').nth(1);
    const id = await row.getAttribute('data-recording-id');
    await row.click();
    await p.settle();
    await p.evaluate((i) => window.__drop(i), id);
    await p.settle(700);
    expect(await told(p), 'the Panel closed and nothing on the page says why');
});
await run();
