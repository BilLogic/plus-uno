import { failure, focused, logOf, act, actOn, snapshot } from '../lib.mjs';

await failure('06', 'A Tree table row that failed to load says it is empty and never tries again', async ({ scene }) => {
    const p = await scene(({ h, C, log }) => () => h(C.TreeTable, { label: 'Schools', head: { cells: [{ key: 'n', content: 'Name' }] }, items: [{ id: 'r', cells: [{ content: 'Roosevelt' }], hasChildren: true }], loadChildren: async () => { log('load'); throw new Error('offline'); } }));
    const row = p.getByRole('row', { name: /Roosevelt/ });
    await row.focus();
    await p.keyboard.press('ArrowRight');
    await p.waitForTimeout(500);
    const said = await p.locator('.plus-tree-table-message').innerText().catch(() => '');
    for (const key of ['ArrowLeft', 'ArrowRight']) { await p.keyboard.press(key); await p.waitForTimeout(400); }
    const loads = (await logOf(p)).length;
    const wrong = [said === 'Nothing in here yet' && `it says "${said}"`, loads < 2 && 'closing and opening it does not load again'].filter(Boolean);
    return wrong.length ? wrong.join(', and ') : null;
});
