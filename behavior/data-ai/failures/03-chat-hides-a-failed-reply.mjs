import { failure, focused, logOf, act, actOn, snapshot } from '../lib.mjs';

await failure('03', 'AI chat says nothing when the reply fails', async ({ scene }) => {
    const p = await scene(({ h, C }) => () => h('div', { style: { height: 700 } }, h(C.AiChat, { storageKey: null, defaultOpen: true, respond: () => new Promise((_, reject) => { window.fail = () => reject(new Error('offline')); }) }, h('p', null, 'Page'))));
    const field = p.locator('textarea:visible');
    await field.fill('Which students missed two sessions?');
    await field.press('Enter');
    await p.evaluate(() => { window.heard = []; window.fail(); });
    await p.waitForTimeout(800);
    const shown = (await p.locator('[role=log]').innerText()).replace('Which students missed two sessions?', '').trim();
    const heard = await p.evaluate(() => window.heard);
    const draft = await field.inputValue();
    return shown || heard.length || draft ? null : 'the question sits there as if sent: no error, no retry, nothing announced, and the field is empty';
});
