import { failure, focused, logOf, act, actOn, snapshot } from '../lib.mjs';

await failure('08', 'A double press on Keep all saves the note twice', async ({ scene }) => {
    // The page stays on the review while it saves.
    const p = await scene(({ h, C, log }) => {
        const segments = ['She was ', { id: 'a', from: 'realy', to: 'really' }, ' glad.'];
        return () => h(C.AiNoteCleanup, { status: 'review', segments, onResolve: (note) => log(note) });
    });
    await p.getByRole('button', { name: 'Keep all' }).dblclick();
    await p.waitForTimeout(300);
    const saves = (await logOf(p)).length;
    return saves === 1 ? null : `onResolve ran ${saves} times`;
});
