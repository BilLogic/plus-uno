import { expect, open, run, test } from '../lib.mjs';

const openItem = async () => {
    const p = await open({ s: 'app' });
    await p.btn('Inbox, 4 unread notifications').click();
    await p.settle();
    await p.getByRole('complementary', { name: 'Inbox' }).getByRole('link', { name: /Nina Becker/ }).click();
    await p.settle(700);
    return p;
};
test('opening an unread update marks it read', async () => { const p = await openItem(); expect(await p.getByRole('button', { name: /^Inbox, 3 unread/ }).count(), 'the bell still says 4 unread'); });
test('the Inbox stays open as one is picked', async () => { const p = await openItem(); expect(await p.getByRole('complementary', { name: 'Inbox' }).count(), 'the Inbox closed'); });
await run();
