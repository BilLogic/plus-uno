/** Leave a question while AI reads it, come back: it reads forever and Next never opens. */
const { check, btn, wait, text, answerAi } = require('./lib.cjs');

const run = (how) => async (s) => {
    const p = await s.page('lessons'); await btn(p, 'Resume').click(); await wait(p, 600);
    await btn(p, 'Get feedback').click(); await wait(p, 200);
    await how(p); await wait(p, 600);
    await answerAi(p); await wait(p, 300); // the reply does arrive
    await p.getByRole('button', { name: /Why do we even need/ }).click(); await wait(p, 5000);
    return (await text(p)).includes('Reading your answer…') && await btn(p, 'Next').isDisabled() && 'five seconds after the reply: still "Reading your answer…", Next off, no way to edit or retry';
};
(async () => { await Promise.all([
    check('Back while AI reads, then return', 3, run((p) => btn(p, 'Back').click())),
    check('An earlier section while AI reads, then return', 3, run((p) => p.getByRole('button', { name: /Value and expectancy/ }).click())),
]); })();
