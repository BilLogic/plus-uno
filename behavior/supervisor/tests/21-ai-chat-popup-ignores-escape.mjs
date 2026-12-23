import { expect, open, run, test } from '../lib.mjs';

const openChat = async () => { const p = await open({ s: 'chat' }); await p.locator('.plus-ai-chat__fab').focus(); await p.keyboard.press('Enter'); await p.settle(700); return p; };
test('Escape closes the chat popup', async () => {
    const p = await openChat();
    await p.getByRole('textbox', { name: /Message/ }).focus();
    await p.keyboard.press('Escape');
    await p.settle(600);
    expect(!(await p.getByRole('log').count()), 'the popup stays open');
});
await run();
