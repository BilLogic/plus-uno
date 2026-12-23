import { failure, focused, logOf, act, actOn, snapshot } from '../lib.mjs';

await failure('25', 'A column with the key 0 says it is sorted and is not', async ({ scene }) => {
    const p = await scene(({ h, C }) => () => h(C.DynamicTable, { label: 'T', head: { cells: [{ key: 0, content: 'Name', isSortable: true }] }, rows: ['Cam', 'Ava', 'Ben'].map((n) => ({ key: n, cells: [{ content: n }] })) }));
    await p.getByRole('button', { name: /^Name/ }).click();
    await p.waitForTimeout(500);
    const names = (await p.locator('tbody tr').allInnerTexts()).map((x) => x.trim());
    return names.join() === 'Ava,Ben,Cam' ? null : `aria-sort is "${await p.locator('th').first().getAttribute('aria-sort')}" and the rows are ${names.join(', ')}`;
});
