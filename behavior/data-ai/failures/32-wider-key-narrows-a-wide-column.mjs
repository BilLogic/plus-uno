import { failure } from '../lib.mjs';

await failure('32', 'The key that widens a column narrows a wide one', async ({ scene }) => {
    const p = await scene(({ h, C }) => () => h(C.DynamicTable, { label: 'Students', head: { cells: [{ key: 'n', content: 'Name', isResizable: true }, { key: 'm', content: 'Minutes' }] }, rows: ['Ava', 'Ben'].map((n) => ({ key: n, cells: [{ content: n }, { content: '5' }] })) }));
    const width = () => p.locator('th').first().evaluate((e) => Math.round(e.getBoundingClientRect().width));
    const handle = p.locator('[role=separator]').first();
    const before = await width();
    const heard = `${await handle.getAttribute('aria-valuenow')} of at most ${await handle.getAttribute('aria-valuemax')}`;
    await handle.focus();
    await p.keyboard.press('ArrowRight');
    await p.waitForTimeout(300);
    const after = await width();
    return after >= before ? null : `Right arrow took the column from ${before} to ${after} px; the handle reads ${heard}`;
});
