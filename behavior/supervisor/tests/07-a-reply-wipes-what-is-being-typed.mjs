import { expect, open, run, test } from '../lib.mjs';

const typed = async (p, name, text) => p.getByRole('textbox', { name }).fill(text);
test('what is typed while a save is on its way is still there when it lands', async () => {
    const p = await open({ s: 'saving' });
    await p.btn('Edit').click();
    await typed(p, 'First name', 'Benny');
    await p.btn('Save and update').click();
    await typed(p, 'Languages', 'English, Portuguese');
    await p.evaluate(() => window.__reply(true, { firstName: 'Benny' }));
    await p.settle();
    const field = p.getByRole('textbox', { name: 'Languages' });
    const kept = await field.count() ? await field.inputValue() === 'English, Portuguese' : await p.getByText('English, Portuguese').count() > 0;
    expect(kept, 'the later edit is gone, and the page says "Profile saved"');
});
test('the record changing elsewhere leaves unsaved edits in the form', async () => {
    const p = await open({ s: 'saving' });
    await p.btn('Edit').click();
    await typed(p, 'Languages', 'English, Portuguese');
    await p.evaluate(() => window.__serverChange({ status: 'Inactive' }));
    await p.settle(300);
    const now = await p.getByRole('textbox', { name: 'Languages' }).inputValue();
    expect(now === 'English, Portuguese', `a new status put the field back to "${now}"`);
});
await run();
