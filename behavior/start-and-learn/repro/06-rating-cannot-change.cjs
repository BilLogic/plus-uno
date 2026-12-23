/** After Helpful, pressing Not helpful changes nothing, but a screen reader hears that it did. */
const { check, btn, wait, heard, answerAi } = require('./lib.cjs');

check('Changing Helpful to Not helpful works, or says it did not', 3, async (s) => {
    const p = await s.page('lessons'); await btn(p, 'Resume').click(); await wait(p, 600); await btn(p, 'Get feedback').click(); await answerAi(p); await wait(p, 900);
    await btn(p, 'Helpful').click(); await wait(p); await heard(p);
    await btn(p, 'Not helpful').click(); await wait(p);
    const said = await heard(p); const on = await btn(p, 'Helpful').getAttribute('aria-pressed');
    return on === 'true' && said.length > 0 && `Helpful is still on, and it announced "${said.join(' ')}"`;
});
