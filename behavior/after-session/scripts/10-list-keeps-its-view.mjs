// Opening a reflection and coming back keeps the filter, the sort and the page.
import { check, focusOf, HARNESS } from './lib.mjs';

const toList = async ({ button, wait }) => { await button('Reflections', { exact: true }).click(); await wait(900); };

await check({
    'the filter': async (t) => {
        const { page, goto, wait } = t;
        await goto(HARNESS);
        await page.getByRole('tab', { name: 'Submitted' }).click();
        await wait(400);
        await page.locator('[data-drill-row="westview-k-8-2026-11-13"] button').first().click();
        await wait(900);
        await toList(t);
        const on = await page.getByRole('tab', { selected: true }).innerText();
        return { holds: on === 'Submitted', saw: on };
    },
    'the sort': async (t) => {
        const { page, goto, button, wait } = t;
        await goto(HARNESS);
        await page.getByRole('columnheader', { name: /Date/ }).getByRole('button').first().click();
        await wait(400);
        await page.locator('[data-drill-row="westview-k-8-2026-11-13"] button').first().click();
        await wait(900);
        await toList(t);
        const by = await page.locator('th[aria-sort="ascending"], th[aria-sort="descending"]').innerText();
        return { holds: /Date/.test(by), saw: by.split('\n')[0] };
    },
    'page 2 of 60 rows, and focus': async (t) => {
        const { page, goto, button, wait } = t;
        await goto(`${HARNESS}/?rows=60`);
        await button(/page 2/i).last().click();
        await wait(400);
        const row = page.locator('tr[data-drill-row]').nth(5);
        const id = await row.getAttribute('data-drill-row');
        await row.locator('button').last().click();
        await wait(900);
        await toList(t);
        const shown = await page.locator(`tr[data-drill-row="${id}"]`).count();
        const saw = await focusOf(page);
        return { holds: shown === 1 && saw !== 'nothing', saw: `row shown: ${shown === 1}, focus on ${saw}` };
    },
});
