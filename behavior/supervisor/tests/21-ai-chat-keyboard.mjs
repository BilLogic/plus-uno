import { expect, open, run, test } from '../lib.mjs';

const openChat = async () => { const p = await open({ s: 'chat' }); await p.locator('.plus-ai-chat__fab').focus(); await p.keyboard.press('Enter'); await p.settle(700); return p; };
test('Escape closes the chat popup', async () => {
    const p = await openChat();
    await p.getByRole('textbox', { name: /Message/ }).focus();
    await p.keyboard.press('Escape');
    await p.settle(600);
    expect(!(await p.getByRole('log').count()), 'the popup stays open');
});
test('closing the chat Panel gives focus back to the AI chat button', async () => {
    const p = await openChat();
    await p.btn('Move to Panel').focus();
    await p.keyboard.press('Enter');
    await p.settle(800);
    await p.btn('Close chat').focus();
    await p.keyboard.press('Enter');
    await p.settle(800);
    const at = await p.focus();
    expect(/AI chat/.test(at), `focus went to ${at}`);
});
await run();
