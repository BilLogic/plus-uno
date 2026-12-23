import { expect, open, run, test } from '../lib.mjs';

test('records open in the Sidebar are still there after a reload', async () => {
    const p = await open({ s: 'app', area: 'tutors' });
    await p.btn('Ben Carter').first().click();
    await p.settle(900);
    await p.reload();
    await p.waitForSelector('h1');
    await p.settle();
    const nav = p.getByRole('navigation', { name: 'Main' });
    expect(await nav.getByRole('button', { name: 'Ben Carter', exact: true }).count(), 'Ben Carter’s tab is gone');
});
await run();
