import { failure, focused, logOf, act, actOn, snapshot } from '../lib.mjs';

await failure('22', 'A change is announced that the page did not make', async ({ scene }) => {
    // The page holds each value and turns every change down.
    const p = await scene(({ h, C }) => () => h('div', null,
        h(C.SortableList, { label: 'Lessons', items: [{ id: 'a', label: 'Slope' }], onRemove: () => {} }),
        h(C.FeedbackRating, { value: null }),
        h(C.PromptInput, { label: 'Ask', skill: null, skills: [{ value: 's', label: 'Plan' }] })));
    const wrong = [];
    const said = async (words) => { await p.waitForTimeout(400); if ((await p.evaluate(() => window.heard)).some((x) => x.includes(words))) wrong.push(`"${words}"`); };
    await p.getByRole('button', { name: 'Remove Slope' }).click();
    await said('Slope removed');
    await p.getByRole('button', { name: 'Not helpful' }).click();
    await said('Marked as not helpful');
    await actOn(p, 'prompt-input', 'Ask', 'setSkill', 's');
    await said('Skill added: Plan');
    return wrong.length ? `said ${wrong.join(', ')}, and none of it happened` : null;
});
