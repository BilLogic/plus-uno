import { expect, open, run, test } from '../lib.mjs';

test('Remind messages only tutors still in the filtered list', async () => {
    const p = await open({ s: 'tutors' });
    for (const n of [1, 2, 3]) await p.getByRole('checkbox', { name: `Select row ${n}`, exact: true }).click();
    await p.getByPlaceholder('Search tutor name').fill('Liam');
    await p.settle();
    const shown = await p.locator('[data-drill-row]').evaluateAll((rows) => rows.map((r) => r.dataset.drillRow));
    const bulk = p.btn('Remind');
    if (await bulk.count()) await bulk.click();
    await p.settle(300);
    const sent = (await p.log('onRemindSelected')).flatMap((e) => e.args[0]);
    const unseen = sent.filter((id) => !shown.includes(id));
    expect(!unseen.length, `the list shows ${shown.join(', ')}; it messaged ${unseen.join(', ')}`);
});
test('a tutor who was removed is no longer selected', async () => {
    const p = await open({ s: 'tutors' });
    await p.getByRole('checkbox', { name: 'Select row 1', exact: true }).click();
    await p.btn('Ben Carter').first().click();
    await p.settle(900);
    await p.btn('More actions').click();
    await p.getByRole('menuitem', { name: 'Remove from PLUS' }).click();
    await p.settle();
    await p.btn('Remove tutor').click();
    await p.settle(1000);
    const bulk = p.btn('Remind');
    if (await bulk.count()) await bulk.click();
    await p.settle(300);
    expect(!(await p.log('onRemindSelected')).length, `it reminded someone who has left: ${await p.locator('.plus-flag').first().textContent().catch(() => '')}`);
});
await run();
