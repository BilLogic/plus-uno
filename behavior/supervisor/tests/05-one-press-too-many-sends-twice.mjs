import { expect, open, run, test } from '../lib.mjs';

const once = async (p, name) => { await p.settle(400); const sent = (await p.log(name)).length; expect(sent === 1, `it was sent ${sent} times`); };
test('a double press on Remind sends one reminder', async () => {
    const p = await open({ s: 'tutors' });
    await p.btn('Remind Dev Kapoor').dblclick();
    await once(p, 'onRemind');
});
test('Enter pressed twice on Remind sends one reminder', async () => {
    const p = await open({ s: 'tutors' });
    await p.btn('Remind Dev Kapoor').focus();
    await p.keyboard.press('Enter');
    await p.keyboard.press('Enter');
    await once(p, 'onRemind');
});
test('a double press on the bulk Remind sends one round', async () => {
    const p = await open({ s: 'tutors' });
    for (const n of [5, 6]) await p.getByRole('checkbox', { name: `Select row ${n}`, exact: true }).click();
    await p.settle(300);
    await p.btn('Remind').dblclick();
    await once(p, 'onRemindSelected');
});
for (const name of ['Excuse', 'Remind on Slack']) {
    test(`a double press on "${name}" in Home’s To do acts once`, async () => {
        const p = await open({ s: 'home' });
        await p.getByRole('button', { name: new RegExp(`^${name}`) }).first().dblclick();
        await once(p, 'onAction');
    });
}
await run();
