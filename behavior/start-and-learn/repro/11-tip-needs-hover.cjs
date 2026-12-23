/** "About AI feedback" does nothing by touch. */
const { check, btn, wait } = require('./lib.cjs');

check('Tapping About AI feedback shows what it says', 3, async (s) => {
    const p = await s.page('lessons', { width: 375, height: 700, touch: true }); await btn(p, 'Resume').tap(); await wait(p, 600);
    await btn(p, 'About AI feedback').tap(); await wait(p, 1200);
    return await p.getByText('AI feedback reads your answer and suggests one change.').filter({ visible: true }).count() === 0 && 'a tap shows nothing';
});
