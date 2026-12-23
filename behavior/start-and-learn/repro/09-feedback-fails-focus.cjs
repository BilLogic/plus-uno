/** When AI feedback fails, focus falls to nothing. */
const { check, btn, wait, focus, answerAi } = require('./lib.cjs');

check('Focus lands where work continues when feedback fails', 3, async (s) => {
    const p = await s.page('lessons'); await btn(p, 'Resume').click(); await wait(p, 600);
    await btn(p, 'Get feedback').focus(); await p.keyboard.press('Enter'); await wait(p); await answerAi(p, 0, false); await wait(p, 900);
    const f = await focus(p); return f.startsWith('nothing') && `focus is on ${f}`;
});
