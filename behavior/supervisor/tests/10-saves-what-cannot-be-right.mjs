import { expect, open, run, test } from '../lib.mjs';

const add = async (email) => {
    const p = await open({ s: 'tutors' });
    await p.btn('Add tutors').click();
    await p.settle();
    await p.getByRole('textbox', { name: 'First name' }).fill('Robin');
    await p.getByRole('textbox', { name: 'Last name' }).fill('Abara');
    await p.getByRole('textbox', { name: /email/ }).fill(email);
    await p.getByRole('dialog').getByRole('button', { name: 'Add tutor', exact: true }).click();
    await p.settle();
    return p;
};
test('a profile with no name or email does not save', async () => {
    const p = await open({ s: 'tutors', screen: 'record' });
    await p.btn('Edit').click();
    for (const name of ['First name', 'Last name', 'PLUS email']) await p.getByRole('textbox', { name }).fill('');
    await p.btn('Save and update').click();
    await p.settle(400);
    expect(!(await p.log('onSaveProfile')).length, 'it saved blank, and the page still shows the old name as saved');
});
test('"robin" is not taken as an email', async () => { const p = await add('robin'); expect(!(await p.log('onAddTutorsSuccess')).length, 'it added the tutor and said "Invite sent"'); });
test('an email another tutor in the list has is not taken', async () => { const p = await add('ben.carter@example.edu'); expect(!(await p.log('onAddTutorsSuccess')).length, 'it added a second tutor on Ben Carter’s email'); });
await run();
