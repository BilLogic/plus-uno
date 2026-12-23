import { failure } from '../lib/failure.mjs';
import { same } from '../lib/harness.mjs';

const ticked = (t) => t.page.getByRole('menuitemcheckbox', { checked: true }).allTextContents();
const red = (t) => t.page.getByRole('menuitemcheckbox', { name: 'Red' });

await failure('1. In a menu with two or more checkbox rows, only the last one works', [
    ['a click on Red ticks Red', 'bench:case=checks', async (t) => { await t.button('Colors').click(); await t.wait(200); await red(t).click(); await t.wait(100); same(await ticked(t), ['Red'], 'ticked'); }],
    ['a tap on Red ticks Red', 'bench:case=checks', async (t) => { await t.button('Colors').tap(); await t.wait(200); await red(t).tap(); await t.wait(100); same(await ticked(t), ['Red'], 'ticked'); }, { touch: true, viewport: { width: 375, height: 740 } }],
    ['an agent that presses Red ticks Red', 'bench:case=checks', async (t) => { const { ok } = await t.act({ ref: 'Colors', action: 'press', args: ['Red'] }); await t.wait(100); if (!(await t.page.getByRole('menu').count())) await t.button('Colors').click(); await t.wait(200); same([ok, await ticked(t)], [true, ['Red']], 'the answer, and what is ticked'); }],
    ['arrows reach every row', 'bench:case=checks', async (t) => { await t.button('Colors').focus(); await t.key('Enter'); await t.wait(200); const seen = [await t.focus()]; for (let i = 0; i < 3; i += 1) { await t.key('ArrowDown'); seen.push(await t.focus()); } same(seen, ['Red', 'Green', 'Blue', 'Reset'], 'rows'); }],
    ['arrows reach every selectable tag behind +n', 'bench:case=tagMenu', async (t) => { await t.page.getByRole('button', { name: /more tags/ }).focus(); await t.key('Enter'); await t.wait(200); const seen = [await t.focus()]; for (let i = 0; i < 3; i += 1) { await t.key('ArrowDown'); seen.push(await t.focus()); } same(seen, ['Biology', 'Chemistry', 'Drama', 'Economics'], 'rows'); }],
]);
