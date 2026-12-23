import { expect, open, run, test } from '../lib.mjs';

const select = async (count = 2) => { const p = await open({ s: 'sessions', n: 20, type: 'one-time' }); for (let n = 1; n <= count; n += 1) await p.getByRole('checkbox', { name: `Select row ${n}`, exact: true }).click(); await p.settle(300); return p; };
test('a double press on the bulk Excused leaves the sort alone', async () => {
    const p = await select();
    await p.btn('Excused, 2').dblclick();
    await p.settle(600);
    expect(await p.getByRole('columnheader', { name: /^Session/ }).getAttribute('aria-sort') === 'ascending', 'the second press landed on the Tutor header and sorted the table by it');
});
test('a double press on the Modal’s Unexcused opens nothing behind it', async () => {
    const p = await select();
    await p.btn('Unexcused, 2').click();
    await p.settle();
    await p.getByRole('alertdialog').getByRole('button', { name: /^Unexcused/ }).dblclick();
    await p.settle(700);
    expect(!(await p.getByRole('complementary', { name: 'Decide a call-off' }).count()), 'the second press landed on a row and opened its Panel');
});
await run();
