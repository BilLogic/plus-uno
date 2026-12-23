import { failure, focused, logOf, act, actOn, snapshot } from '../lib.mjs';

await failure('23', 'Focus is lost when the chart point it is on goes away', async ({ scene }) => {
    const p = await scene(({ h, D, useState }) => () => { const [n, set] = useState(5); window.scene.set = set; return h(D.BarChart, { sort: false, categories: Array.from({ length: n }, (_, i) => `Week ${i + 1}`), series: [{ name: 'Hours', data: Array.from({ length: n }, (_, i) => i + 1) }] }); });
    await p.waitForTimeout(1500);
    await p.locator('#before').focus();
    await p.keyboard.press('Tab');
    for (let i = 0; i < 4; i += 1) await p.keyboard.press('ArrowRight');
    await p.evaluate(() => window.scene.set(2));
    await p.waitForTimeout(900);
    return (await focused(p)).startsWith('nothing') ? 'focus is on nothing' : null;
});
