/** A rating already sent opens its comment box again when the tutor comes back to the question. */
const { check, btn, wait, answerAi } = require('./lib.cjs');

check('A sent rating stays sent', 3, async (s) => {
    const p = await s.page('lessons', { width: 768, height: 1024 }); await btn(p, 'Resume').click(); await wait(p, 600); await btn(p, 'Get feedback').click(); await answerAi(p); await wait(p, 900);
    await btn(p, 'Not helpful').click(); await p.keyboard.type('Too long', { delay: 30 }); await btn(p, 'Send').click(); await wait(p); await btn(p, 'Next').click(); await wait(p, 700); await btn(p, 'Back').click(); await wait(p, 900);
    return await btn(p, 'Send').count() > 0 && 'an empty "What would have helped?" with Send is open again';
});
