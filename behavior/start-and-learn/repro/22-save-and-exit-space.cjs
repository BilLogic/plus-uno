/** Save and exit is an action drawn as a link, so Space does nothing. */
const { check, btn, wait, h } = require('./lib.cjs');

check('Space presses Save and exit', 3, async (s) => { const p = await s.page('lessons'); await btn(p, 'Resume').click(); await wait(p, 600); await p.locator('a, button').filter({ hasText: 'Save and exit' }).focus(); await p.keyboard.press('Space'); await wait(p, 600); return !(await h(p)).startsWith('Lessons') && 'the lesson stays open'; });
