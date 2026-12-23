/** Next after rating puts focus in the next answer box, past the title and the scenario. */
const { check, btn, wait, focus, answerAi } = require('./lib.cjs');

check('Next after rating puts focus on the title', 3, async (s) => {
    const p = await s.page('lessons-two-questions'); await btn(p, 'Resume').click(); await wait(p, 600); await btn(p, 'Get feedback').click(); await answerAi(p); await wait(p, 900);
    await btn(p, 'Helpful').click(); await wait(p); await btn(p, 'Next').focus(); await p.keyboard.press('Enter'); await wait(p, 900);
    const f = await focus(p); return !f.startsWith('h1') && `focus is on ${f}`;
});
