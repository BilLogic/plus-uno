/** Start next module opens the next module with focus on nothing. */
const { check, btn, wait, focus, h, toReflect } = require('./lib.cjs');

check('Start next module puts focus on the new title', 3, async (s) => {
    const p = await s.page('onboarding'); await toReflect(p);
    await p.locator('textarea').fill('I will watch the dashboard'); await btn(p, 'Finish module').click(); await wait(p, 700);
    await btn(p, 'Start next module').focus(); await p.keyboard.press('Enter'); await wait(p, 900);
    const f = await focus(p); return !f.startsWith('h1') && `on "${(await h(p)).split(' | ')[0]}", focus is on ${f}`;
});
