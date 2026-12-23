import { expect, open, run, test } from '../lib.mjs';

const addSecondBen = async () => {
    const p = await open({ s: 'tutors' });
    await p.btn('Add tutors').click();
    await p.settle();
    await p.getByRole('textbox', { name: 'First name' }).fill('Ben');
    await p.getByRole('textbox', { name: 'Last name' }).fill('Carter');
    await p.getByRole('textbox', { name: /email/ }).fill('ben.two@example.edu');
    await p.getByRole('dialog').getByRole('button', { name: 'Add tutor', exact: true }).click();
    await p.settle(800);
    return p;
};
test('a new tutor with a name already in the list opens their own record', async () => {
    const p = await addSecondBen();
    await p.btn('Ben Carter').first().click();
    await p.settle(900);
    expect(await p.getByText('ben.two@example.edu').count(), 'the first Ben Carter’s record opened for the new one');
});
test('selecting one of them selects one', async () => {
    const p = await addSecondBen();
    await p.getByRole('checkbox', { name: 'Select row 1', exact: true }).click();
    await p.settle(300);
    const checked = await p.getByRole('checkbox', { name: /^Select row/, checked: true }).count();
    expect(checked === 1, `${checked} rows were ticked`);
});
test('removing one of them leaves the other', async () => {
    const p = await addSecondBen();
    await p.btn('Ben Carter').first().click();
    await p.settle(900);
    await p.btn('More actions').click();
    await p.getByRole('menuitem', { name: 'Remove from PLUS' }).click();
    await p.settle();
    await p.btn('Remove tutor').click();
    await p.settle(1000);
    const left = await p.btn('Ben Carter').count();
    expect(left >= 1, 'both Ben Carters are gone from the list');
});
await run();
