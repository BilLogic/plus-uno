import { failure, focused, logOf, act, actOn, snapshot } from '../lib.mjs';

await failure('20', 'Nobody in an Organization chart can be reached or heard', async ({ scene }) => {
    const p = await scene(({ h, D }) => () => h(D.OrganizationChart, { data: [['Lead', 'Ana'], ['Lead', 'Ben'], ['Ana', 'Cam']] }));
    await p.waitForTimeout(1500);
    await p.locator('#before').focus();
    await p.keyboard.press('Tab');
    const heard = new Set();
    for (let i = 0; i < 6; i += 1) { heard.add(await p.evaluate(() => document.activeElement.getAttribute('aria-label') ?? 'no name')); await p.keyboard.press('ArrowRight'); }
    const all = [...heard].join(' | ');
    return ['Ana', 'Ben', 'Cam'].every((n) => all.includes(n)) ? null : `the arrows reach only: ${all.replace(/highcharts-\w+/g, 'highcharts-…')}`;
});
