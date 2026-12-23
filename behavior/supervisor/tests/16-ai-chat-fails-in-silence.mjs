import { expect, open, run, test } from '../lib.mjs';

test('a reply that fails says so and offers another try', async () => {
    const p = await open({ s: 'chat' });
    await p.locator('.plus-ai-chat__fab').click();
    await p.settle();
    await p.getByRole('textbox', { name: /Message/ }).fill('Who owes a reflection?');
    await p.keyboard.press('Enter');
    await p.settle(300);
    await p.evaluate(() => window.__replies[0].no(new Error('offline')));
    await p.settle(800);
    const log = await p.getByRole('log').innerText();
    const retry = await p.getByRole('button', { name: /try again|retry/i }).count();
    expect(retry || log.trim() !== 'Who owes a reflection?', 'the question sits there with no answer, no error and no Try again');
});
await run();
