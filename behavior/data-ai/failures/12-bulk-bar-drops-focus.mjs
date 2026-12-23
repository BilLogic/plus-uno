import { failure, focused, logOf, act, actOn, snapshot } from '../lib.mjs';

await failure('12', 'Focus is lost when the bulk bar comes or goes', async ({ scene }) => {
    const make = () => scene(({ h, C, useState }) => () => {
        const [selected, setSelected] = useState([]);
        window.scene.select = setSelected;
        return h(C.DynamicTable, { label: 'Tutors', isSelectable: true, selectedRowKeys: selected, onSelectionChange: setSelected, bulkActions: [{ label: 'Message', onClick: () => setSelected([]) }], head: { cells: [{ key: 'n', content: 'Name', isSortable: true }] }, rows: ['Ava', 'Ben'].map((n) => ({ key: n, cells: [{ content: n }] })) });
    });
    const wrong = [];
    let p = await make();
    await p.getByRole('checkbox', { name: 'Select row 1' }).click();
    await p.getByRole('button', { name: 'Message' }).focus();
    await p.keyboard.press('Enter');
    await p.waitForTimeout(500);
    if ((await focused(p)).startsWith('nothing')) wrong.push('after a bulk action that clears the selection');
    p = await make();
    await p.getByRole('button', { name: /^Name/ }).focus();
    await actOn(p, 'DynamicTable', 'Tutors', 'setSelected', ['Ava']);
    await p.waitForTimeout(500);
    if ((await focused(p)).startsWith('nothing')) wrong.push('from a sort button, when an agent selects a row');
    return wrong.length ? `focus is on nothing ${wrong.join(', and ')}` : null;
});
