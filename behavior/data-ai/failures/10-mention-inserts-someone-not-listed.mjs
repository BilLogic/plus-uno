import { failure, focused, logOf, act, actOn, snapshot } from '../lib.mjs';

await failure('10', 'When the list changes while it is open, Enter picks an item that is no longer there', async ({ scene }) => {
    const p = await scene(({ h, C, log, useState }) => () => {
        const [n, setN] = useState(4);
        window.scene.setN = setN;
        const some = (kind) => Array.from({ length: n }, (_, i) => ({ value: `${kind}${i}`, label: `${kind} ${i}` }));
        return h('div', { style: { marginTop: 300 } }, h(C.PromptInput, { label: 'Ask', mentions: some('Person'), skills: some('Skill'), onSkillChange: (v) => log(v) }));
    });
    const field = p.locator('textarea');
    const wrong = [];
    for (const char of ['@', '/']) {
        await p.evaluate(() => window.scene.setN(4));
        await field.fill('');
        await field.pressSequentially(char);
        await p.waitForTimeout(300);
        for (let i = 0; i < 3; i += 1) await p.keyboard.press('ArrowDown');
        await p.evaluate(() => window.scene.setN(1));
        await p.waitForTimeout(300);
        const listed = await p.getByRole('option').allInnerTexts();
        await p.keyboard.press('Enter');
        await p.waitForTimeout(300);
        const value = await field.inputValue();
        if (char === '@' && value.includes('Person 3')) wrong.push(`the list shows only ${listed.join()}, and Enter writes "${value.trim()}"`);
        if (char === '/' && (await logOf(p)).flat().includes(null)) wrong.push('with skills, Enter clears the picked skill instead');
    }
    return wrong.length ? wrong.join('; ') : null;
});
