import { failure, focused, logOf, act, actOn, snapshot } from '../lib.mjs';

await failure('27', 'Focus is lost when the AI rewrites a question someone is answering', async ({ scene }) => {
    const p = await scene(({ h, C, useState }) => () => { const [s, set] = useState({ status: 'ready', question: 'What helped Maya?' }); window.scene.set = set; return h(C.AiQuestionBlock, { name: 'Maya', ...s }); });
    await p.locator('textarea').fill('Drawing it');
    await p.evaluate(() => window.scene.set({ status: 'generating' }));
    await p.waitForTimeout(300);
    await p.evaluate(() => window.scene.set({ status: 'ready', question: 'What should she try next?' }));
    await p.waitForTimeout(900);
    return (await focused(p)).startsWith('nothing') ? 'focus is on nothing, though the answer field is back' : null;
});
