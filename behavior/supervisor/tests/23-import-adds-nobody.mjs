import { expect, open, run, test } from '../lib.mjs';

test('after an import, the added tutors are in the list', async () => {
    const p = await open({ s: 'tutors' });
    const total = async () => (await p.getByText(/^1–\d+ of \d+$/).first().textContent()).match(/of (\d+)/)[1];
    const before = await total();
    await p.btn('Add tutors').click();
    await p.getByRole('tab', { name: 'Multiple tutors' }).click();
    await p.settle(400);
    await p.locator('input[type=file]').first().setInputFiles({ name: 'tutors.csv', mimeType: 'text/csv', buffer: Buffer.from('first,last') });
    await p.settle(800);
    await p.getByRole('button', { name: /^Import \d+ tutors/ }).click();
    await p.settle(700);
    const after = await total();
    expect(after !== before, `the Flag says "21 tutors added"; the list had ${before} and has ${after}`);
});
await run();
