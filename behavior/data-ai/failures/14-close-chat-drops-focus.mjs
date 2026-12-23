import { failure, focused, logOf, act, actOn, snapshot } from '../lib.mjs';

await failure('14', 'Close chat leaves a keyboard user on nothing', async ({ scene }) => {
    const wrong = [];
    for (const mode of ['popup', 'panel', 'fullscreen']) {
        const p = await scene(`({ h, C }) => () => h('div', { style: { height: 700 } }, h(C.AiChat, { storageKey: null, defaultMode: '${mode}' }, h('p', null, 'Page')))`);
        await p.getByRole('button', { name: 'AI chat' }).focus();
        await p.keyboard.press('Enter');
        await p.waitForTimeout(800);
        await p.getByRole('button', { name: 'Close chat' }).focus();
        await p.keyboard.press('Enter');
        await p.waitForTimeout(900);
        if ((await focused(p)).startsWith('nothing')) wrong.push(mode);
    }
    return wrong.length ? `focus is on nothing after closing: ${wrong.join(', ')}` : null;
});
