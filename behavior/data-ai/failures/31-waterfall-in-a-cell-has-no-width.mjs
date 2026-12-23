import { failure } from '../lib.mjs';

await failure('31', 'A Waterfall inside a table cell is zero pixels wide', async ({ scene }) => {
    const p = await scene(({ h, C }) => () => h('div', { style: { width: 700 } }, h(C.StaticTable, { headers: ['Answer', 'Who'], rows: [[h(C.Waterfall, { label: 'Answer steps', items: [{ value: 'plan', label: 'Plan the answer', start: 0, duration: 5 }] }), 'Maya']] })));
    await p.waitForTimeout(500);
    const [trace, cell] = await Promise.all(['.plus-waterfall', 'td'].map((s) => p.locator(s).first().evaluate((e) => Math.round(e.getBoundingClientRect().width))));
    return trace > 40 ? null : `the trace is ${trace} px wide in a ${cell} px cell`;
});
