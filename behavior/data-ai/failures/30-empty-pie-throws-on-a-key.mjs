import { failure } from '../lib.mjs';

await failure('30', 'An arrow key on an empty Pie or Donut chart throws', async ({ scene }) => {
    const found = [];
    for (const chart of ['PieChart', 'DonutChart']) {
        const p = await scene(`({ h, D }) => () => h(D.${chart}, { data: [], segments: [] })`);
        const errors = [];
        p.on('pageerror', (e) => errors.push(e.message));
        await p.waitForTimeout(1500);
        await p.locator('#before').focus();
        await p.keyboard.press('Tab');
        await p.keyboard.press('ArrowRight');
        await p.waitForTimeout(300);
        if (errors.length) found.push(`${chart}: ${errors[0]}`);
    }
    return found.join('; ') || null;
});
