import { failure, focused, logOf, act, actOn, snapshot } from '../lib.mjs';

await failure('05', 'A selected row that leaves the table keeps the bulk bar up for good', async ({ scene }) => {
    const p = await scene(({ h, C, useState }) => () => {
        const [names, setNames] = useState(['Ava', 'Ben', 'Cam', 'Dee']);
        window.scene.setNames = setNames;
        return h(C.DynamicTable, { label: 'Tutors', isSelectable: true, bulkActions: [{ label: 'Message' }], head: { cells: [{ key: 'n', content: 'Name', isSortable: true }] }, rows: names.map((n) => ({ key: n, cells: [{ content: n }] })) });
    });
    await p.getByRole('checkbox', { name: 'Select row 1' }).click();
    await p.evaluate(() => window.scene.setNames(['Ben', 'Cam', 'Dee']));
    await p.waitForTimeout(500);
    // The only way out the table offers: select all, then clear all.
    const all = p.getByRole('checkbox', { name: 'Select all rows' });
    if (await p.locator('.plus-table-bulk-actions').count()) { await all.click(); await all.click(); }
    const bar = p.locator('.plus-table-bulk-actions__count');
    if (!(await bar.count())) return null;
    return `with no row checked the bar still says "${await bar.innerText()}", and ${await p.getByRole('button', { name: /^Name/ }).count()} sort buttons are left`;
});
