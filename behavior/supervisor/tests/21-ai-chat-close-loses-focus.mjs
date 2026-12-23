import { expect, open, run, test } from '../lib.mjs';

const chat = async (width) => {
    const p = await open({ s: 'chat' }, { width, height: 740 });
    await p.locator('.plus-ai-chat__fab').focus();
    await p.keyboard.press('Enter');
    await p.settle(700);
    return p;
};
const back = async (p) => { await p.settle(700); const now = await p.focus(); expect(now === 'button "AI chat"', `focus is on ${now}, not back on the AI chat button`); };
const close = (p) => p.getByRole('button', { name: /^Close/ }).last();

test('at 375, Escape puts focus back on the AI chat button', async () => { const p = await chat(375); await p.keyboard.press('Escape'); await back(p); });
test('at 375, Close puts focus back on the AI chat button', async () => { const p = await chat(375); await close(p).focus(); await p.keyboard.press('Enter'); await back(p); });
test('at 1440, the popup’s Close puts focus back on the AI chat button', async () => { const p = await chat(1440); await close(p).focus(); await p.keyboard.press('Enter'); await back(p); });
await run();
