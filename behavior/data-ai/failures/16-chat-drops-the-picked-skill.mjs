import { failure, focused, logOf, act, actOn, snapshot } from '../lib.mjs';

await failure('16', 'Moving AI chat drops the skill a person picked', async ({ scene }) => {
    const p = await scene(({ h, C }) => () => h('div', { style: { height: 700 } }, h(C.AiChat, { storageKey: null, defaultOpen: true, skills: [{ value: 'plan', label: 'Plan' }] }, h('p', null, 'Page'))));
    const field = p.locator('textarea:visible');
    await field.pressSequentially('/pl');
    await p.waitForTimeout(300);
    await field.press('Enter');
    await field.pressSequentially('for Maya');
    if (!(await p.locator('.plus-prompt-input__skill').count())) throw new Error('No skill was picked.');
    await p.getByRole('button', { name: 'Move to Panel' }).click();
    await p.waitForTimeout(800);
    return (await p.locator('.plus-prompt-input__skill').count()) ? null : `the text moved ("${await field.inputValue()}") and the skill did not`;
});
