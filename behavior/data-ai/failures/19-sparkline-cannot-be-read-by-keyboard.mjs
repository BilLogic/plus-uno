import { failure, focused, logOf, act, actOn, snapshot } from '../lib.mjs';

await failure('19', 'A Sparkline is a tab stop with no name, no ring and no points', async ({ scene }) => {
    const p = await scene(({ h, D }) => () => h(D.Sparkline, { data: [1, 3, 2, 5], label: 'Hours by week' }));
    await p.waitForTimeout(1200);
    await p.locator('#before').focus();
    await p.keyboard.press('Tab');
    const read = () => p.evaluate(() => ({ name: document.activeElement.getAttribute('aria-label'), ring: Boolean(document.querySelector('.highcharts-focus-border')) || getComputedStyle(document.activeElement).outlineStyle !== 'none' }));
    const first = await read();
    await p.keyboard.press('ArrowRight');
    const second = await read();
    return first.name && second.name && first.ring ? null : `Tab lands on "${first.name ?? 'no name'}" (${first.ring ? 'a' : 'no'} ring), and Right on "${second.name ?? 'no name'}"`;
});
