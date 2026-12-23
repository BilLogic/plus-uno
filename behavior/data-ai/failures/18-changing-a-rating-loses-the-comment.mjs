import { failure, focused, logOf, act, actOn, snapshot } from '../lib.mjs';

await failure('18', 'Changing a rating throws away the comment and leaves focus behind', async ({ scene }) => {
    const p = await scene(({ h, C }) => () => h(C.FeedbackRating, { label: 'Rate' }));
    await p.getByRole('button', { name: 'Not helpful' }).click();
    await p.keyboard.type('She was absent that day');
    await p.getByRole('button', { name: 'Inaccurate' }).click();
    await p.waitForTimeout(300);
    const comment = await p.locator('textarea').inputValue();
    const now = await focused(p);
    const wrong = [comment === '' && 'the comment is gone', !now.startsWith('textarea') && `focus stays on ${now}, not in the new question`].filter(Boolean);
    return wrong.length ? wrong.join(', and ') : null;
});
