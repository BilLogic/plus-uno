import { check, expect, typeOnSlowComputer } from './lib.mjs';

await check('Typing on a slow computer loses letters from Today’s note', {}, async (t) => {
    const text = 'three fractions';
    await t.open('Iris Calloway');
    await typeOnSlowComputer(t, text, { slower: 4, gap: 120 });
    const got = await t.noteField.inputValue();
    expect(got === text, `Typed “${text}”, the note holds “${got}”`);
});
