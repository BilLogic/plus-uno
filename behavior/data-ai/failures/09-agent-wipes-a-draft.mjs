import { failure, focused, logOf, act, actOn, snapshot } from '../lib.mjs';

await failure('09', 'An agent replaces what a person is typing, and Undo cannot bring it back', async ({ scene }) => {
    const p = await scene(({ h, C }) => () => h(C.PromptInput, { label: 'Ask' }));
    const field = p.locator('textarea');
    await field.focus();
    await p.keyboard.type('Maya did well on slope today');
    await actOn(p, 'prompt-input', 'Ask', 'setValue', 'Summarize my week');
    if ((await field.inputValue()).includes('Maya')) return null;
    for (let i = 0; i < 3; i += 1) await p.keyboard.press('Control+z');
    const value = await field.inputValue();
    return value.includes('Maya') ? null : `the draft is gone, and after Undo the field holds "${value}"`;
});
