import { failure, focused, logOf, act, actOn, snapshot } from '../lib.mjs';

await failure('24', 'A chart leaves out a name written in angle brackets', async ({ scene }) => {
    const p = await scene(({ h, D }) => () => h('div', { style: { width: 700 } }, h(D.BarChart, { categories: ['<Fractions>', 'Area'], series: [{ name: 'Hours', data: [3, 2] }] })));
    await p.waitForTimeout(1500);
    const drawn = await p.locator('.highcharts-xaxis-labels text').allTextContents();
    const heard = await p.locator('.highcharts-point[aria-label]').first().getAttribute('aria-label');
    return drawn.join().includes('Fractions') && heard.includes('Fractions') ? null : `the label is "${drawn[0]}" and the bar is heard as "${heard}"`;
});
