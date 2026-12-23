import { failure, focused, logOf, act, actOn, snapshot } from '../lib.mjs';

await failure('17', 'A rating nobody pressed takes focus', async ({ scene }) => {
    const wrong = [];
    let p = await scene(({ h, C }) => () => h('div', null, ['A', 'B'].map((x) => h(C.FeedbackRating, { key: x, label: `Rate ${x}`, defaultValue: 'inaccurate' }))));
    if ((await focused(p)).startsWith('textarea')) wrong.push('a page that opens with a saved rating puts focus in its comment');
    p = await scene(({ h, C, useState }) => () => { const [v, set] = useState(null); window.scene.set = set; return h('div', null, h(C.TextField, { label: 'Note' }), h(C.FeedbackRating, { value: v })); });
    await p.getByLabel('Note').focus();
    await p.keyboard.type('Maya ');
    await p.evaluate(() => window.scene.set('inaccurate'));
    await p.waitForTimeout(300);
    await p.keyboard.type('did well');
    const note = await p.getByLabel('Note').inputValue();
    if (note !== 'Maya did well') wrong.push(`a rating that arrives while someone types elsewhere takes the rest of the words ("${note}" is left)`);
    return wrong.length ? wrong.join('; ') : null;
});
