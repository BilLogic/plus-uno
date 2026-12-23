import { failure } from '../lib/failure.mjs';
import { same } from '../lib/harness.mjs';

const states = async (t, b) => same([await b.getAttribute('aria-expanded'), await b.getAttribute('aria-pressed')], ['false', null], 'aria-expanded and aria-pressed');

await failure('10. A Filter button that opens a menu also says it is a toggle, “not pressed”', [
    ['as a Dropdown menu’s trigger', 'bench:part=filter', (t) => states(t, t.page.getByRole('button', { name: /^Status/ }))],
    ['with a filter applied, it keeps its selected look', 'bench:part=filter&selected=true', async (t) => same(await t.page.getByRole('button', { name: /^Status/ }).evaluate((e) => e.classList.contains('plus-btn--selected')), true, 'selected')],
    ...(process.env.STORYBOOK_DIR ? [['in the Approvals table, as shipped', 'story:screens-admin-sessions-approvals-table--to-decide', async (t) => { const b = t.page.getByRole('button', { name: /^School/ }); await b.waitFor({ timeout: 15000 }); await states(t, b); }]] : []),
]);
