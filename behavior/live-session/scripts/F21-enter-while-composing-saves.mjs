import { check, expect } from './lib.mjs';

await check('Enter that finishes a Japanese word saves the preferred name half typed', {}, async (t) => {
    await t.open('Iris Calloway');
    await t.more('Edit preferred name');
    await t.wait(200);
    const cdp = await t.context.newCDPSession(t.page);
    await cdp.send('Input.imeSetComposition', { text: 'あい', selectionStart: 2, selectionEnd: 2 });
    await t.wait(100);
    await cdp.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 229 });
    await t.wait(300);
    expect((await t.saves()).length === 0, `“${(await t.saves())[0]?.args[1]}” was sent before the word was finished`);
});
