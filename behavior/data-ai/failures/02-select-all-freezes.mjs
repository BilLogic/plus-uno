import { failure, focused, logOf, act, actOn, snapshot } from '../lib.mjs';

// Four times the rows should take about four times as long. A ratio, so a slow machine does not decide it.
await failure('02', 'Select all freezes the page on a long table', async ({ scene }) => {
    const time = async (n) => {
        const p = await scene(`({ h, C }) => () => h(C.DynamicTable, { label: 'Students', isSelectable: true, head: { cells: [{ key: 'n', content: 'Name' }] }, rows: Array.from({ length: ${n} }, (_, i) => ({ key: 'r' + i, cells: [{ content: 'Student ' + i }] })) })`);
        await p.waitForTimeout(500);
        return p.evaluate(async () => {
            const start = performance.now();
            document.querySelector('thead [role=checkbox]').click();
            await new Promise((done) => { requestAnimationFrame(() => setTimeout(done)); });
            return performance.now() - start;
        });
    };
    const small = await time(75);
    const large = await time(300);
    return large / small < 8 ? null : `75 rows take ${Math.round(small)} ms and 300 take ${Math.round(large)} ms: ${Math.round(large / small)} times as long for 4 times the rows`;
});
