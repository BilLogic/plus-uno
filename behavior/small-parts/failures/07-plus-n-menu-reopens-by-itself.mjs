import { failure } from '../lib/failure.mjs';
import { same } from '../lib/harness.mjs';

const back = async (t, away, home) => {
    await t.page.locator('[aria-haspopup=menu]').first().click(); await t.wait(200); await t.set(away); await t.wait(350);
    same(await t.page.getByRole('menu').count(), 0, 'menus while it is away'); await t.set(home); await t.wait(350);
    same(await t.page.getByRole('menu').count(), 0, 'menus once it is back');
};

await failure('7. The +n menu opens by itself after +n goes and comes back', [
    ['Tag group: the row widens until all fit, then narrows', 'bench:case=tagMenu&max=9&width=200', (t) => back(t, { width: 1100 }, { width: 200 })],
    ['Tag group: disabled, then enabled', 'bench:part=tags', (t) => back(t, { disabled: true }, { disabled: false })],
    ['Avatar group: people leave, then return', 'bench:part=avatars', (t) => back(t, { items: 2 }, { items: 6 })],
]);
