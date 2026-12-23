import { expect, open, run, test } from '../lib.mjs';

test('Export in Coaching says what it exported', async () => {
    const p = await open({ s: 'coaching' });
    await p.getByRole('button', { name: /^Scope/ }).click();
    await p.getByRole('option', { name: /^All tutors/ }).click();
    await p.settle(400);
    await p.btn('More actions').click();
    await p.getByRole('menuitem', { name: 'Export as CSV' }).click();
    await p.settle(500);
    const said = await p.locator('.plus-flag').first().textContent();
    expect(!/Your scope/.test(said), `the list shows all tutors; the Flag says "${said}"`);
});
await run();
