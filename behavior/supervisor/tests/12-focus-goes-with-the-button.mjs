import { expect, open, run, test } from '../lib.mjs';

/** Presses a control with Enter, then says where focus went. */
const press = async (p, control) => { await control.focus(); await p.keyboard.press('Enter'); await p.settle(700); const at = await p.focus(); expect(at !== 'the page', 'focus is nowhere: the next Tab starts from the top'); };
const search = (p, text) => p.getByRole('searchbox').or(p.getByPlaceholder(/^Search/)).first().fill(text);

for (const [name, s] of [['Tutors', 'tutors'], ['Sessions', 'sessions'], ['Coaching', 'coaching']]) {
    test(`Reset filters, ${name}`, async () => { const p = await open({ s }); await search(p, 'zzz'); await p.settle(); await press(p, p.btn('Reset filters').last()); });
}
test('See automated, Sessions', async () => { const p = await open({ s: 'sessions', n: 0 }); await press(p, p.btn('See automated')); });
test('See all tutors, Coaching', async () => {
    const p = await open({ s: 'coaching' });
    for (const id of await p.locator('[data-recording-id]').evaluateAll((e) => e.map((x) => x.dataset.recordingId))) await p.evaluate((i) => window.__drop(i), id);
    await p.settle();
    await press(p, p.btn('See all tutors'));
});
test('Try again on call-offs, Home', async () => { const p = await open({ s: 'home', callOffs: 'failed' }); await press(p, p.btn('Try again')); });
test('Undo from the Decided view, Sessions', async () => {
    const p = await open({ s: 'sessions' });
    await p.btn('Decide Amelia Blue').click();
    await p.settle();
    await p.btn('Excuse, next').click();
    await p.settle(300);
    await p.getByRole('button', { name: /^View/ }).click();
    await p.getByRole('option', { name: 'Decided' }).click();
    await p.settle(400);
    await press(p, p.btn('Undo'));
});
test('Edit on a tutor’s record', async () => { const p = await open({ s: 'tutors', screen: 'record' }); await press(p, p.btn('Edit')); });
for (const name of ['Save and update', 'Cancel']) {
    test(`${name} on a tutor’s record`, async () => { const p = await open({ s: 'tutors', screen: 'record' }); await p.btn('Edit').click(); await press(p, p.btn(name)); });
}
await run();
