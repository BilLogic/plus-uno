import { failure } from '../lib/failure.mjs';
import { same } from '../lib/harness.mjs';

const picks = async (t, change) => {
    await t.page.locator('[aria-haspopup=menu]').first().click(); await t.wait(200); await t.set(change); await t.wait(250);
    const row = t.page.getByRole('menuitem').nth(1); if (await row.count()) await row.click({ force: true }); await t.wait(150);
    same((await t.log()).filter((x) => x.startsWith('pick')), [], 'picks taken');
};

await failure('6. A menu that is open when its trigger turns disabled or starts saving still takes a pick', [
    ['Dropdown menu, trigger disabled', 'bench:part=menu', (t) => picks(t, { disabled: true })],
    ['Status tag, disabled', 'bench:part=status', (t) => picks(t, { disabled: true })],
    ['Status tag, saving', 'bench:part=status', (t) => picks(t, { loading: true })],
]);
