/** The short-answer warning from one question shows on the other question, over an answer that is long enough. */
const { check, btn, wait, text } = require('./lib.cjs');

check('A good answer has no warning', 3, async (s) => {
    const p = await s.page('lessons-two-questions'); await btn(p, 'Resume').click(); await wait(p, 600); await btn(p, 'Next').click(); await wait(p, 700);
    await p.locator('textarea').fill('ok'); await btn(p, 'Get feedback').click(); await wait(p); await btn(p, 'Back').click(); await wait(p, 700);
    return (await text(p, 'main')).includes('in a full sentence') && 'the full answer to the other question now says "Write what you would say to Kiera in a full sentence"';
});
