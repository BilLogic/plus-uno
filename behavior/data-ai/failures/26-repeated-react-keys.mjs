import { failure, focused, logOf, act, actOn, snapshot } from '../lib.mjs';

await failure('26', 'Ordinary ids and file names repeat a React key', async ({ scene }) => {
    const wrong = [];
    const check = (p, what) => { if (p.noise.some((n) => n.includes('two children with the same key'))) wrong.push(what); };
    check(await scene(({ h, C }) => { const segments = ['One ', { id: '1', from: 'a', to: 'A' }, ' two ', { id: '2', from: 'b', to: 'B' }, ' three']; return () => h(C.AiNoteCleanup, { status: 'review', segments }); }), 'AiNoteCleanup with changes "1" and "2"');
    check(await scene(({ h, C }) => () => h(C.PromptInput, { label: 'Ask', onAddFiles: () => {}, attachments: [{ name: 'image.png', status: 'done' }, { name: 'image.png', status: 'done' }] })), 'PromptInput with two pasted "image.png"');
    return wrong.length ? wrong.join('; ') : null;
});
