import { expect, open, run, test } from '../lib.mjs';

/** Ben's record open in a tab, then Amelia's, being edited. */
const twoOpen = async () => {
    const p = await open({ s: 'app', area: 'tutors' });
    await p.btn('Ben Carter').first().click();
    await p.settle(900);
    await p.getByRole('link', { name: 'Tutors' }).click();
    await p.settle(900);
    await p.locator('[data-drill-row="amelia-blue"]').click();
    await p.settle(900);
    await p.btn('Edit').click();
    return p;
};
const toBen = async (p) => { await p.getByRole('navigation', { name: 'Main' }).getByRole('button', { name: 'Ben Carter', exact: true }).first().click(); await p.settle(1000); };
test('another tutor’s record opens for reading, not in the last one’s edit', async () => {
    const p = await twoOpen();
    await toBen(p);
    expect(!(await p.getByRole('textbox', { name: 'First name' }).count()), 'Ben Carter opened in edit mode; nobody pressed Edit there');
});
test('"Profile saved" stays with the tutor it is about', async () => {
    const p = await twoOpen();
    await p.btn('Save and update').click();
    await p.settle(300);
    await toBen(p);
    const said = await p.getByText('Preferred name is now “Ben.”').count();
    expect(!said, 'Ben Carter’s record says his profile was saved; it was Amelia’s');
});
await run();
