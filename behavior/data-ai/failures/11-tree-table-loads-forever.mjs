import { failure, focused, logOf, act, actOn, snapshot } from '../lib.mjs';

await failure('11', 'A Tree table row the page opens says Loading for good', async ({ scene }) => {
    const p = await scene(({ h, C, log, useState }) => () => {
        const [expanded, setExpanded] = useState(['r']);
        return h(C.TreeTable, { label: 'Schools', expanded, onExpandedChange: setExpanded, head: { cells: [{ key: 'n', content: 'Name' }] }, items: [{ id: 'r', cells: [{ content: 'Roosevelt' }], hasChildren: true }], loadChildren: async () => { log('load'); return [{ id: 'c', cells: [{ content: 'Room 9' }] }]; } });
    });
    await p.waitForTimeout(1500);
    return (await p.getByText('Room 9').count()) ? null : `after 1.5 s it says "${await p.locator('.plus-tree-table-message').innerText()}", and loadChildren ran ${(await logOf(p)).length} times`;
});
