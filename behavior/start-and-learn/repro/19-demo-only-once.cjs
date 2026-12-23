/** If the demo doesn't open, Continue never works again for the same pick. */
const { check, btn, wait, log } = require('./lib.cjs');

check('Continue can be pressed again when the demo did not open', 3, async (s) => { const p = await s.page('demo'); await p.getByRole('radio').first().focus(); await p.keyboard.press('Space'); await btn(p, 'Continue').click(); await wait(p, 3000); await btn(p, 'Continue').click(); await wait(p); const n = (await log(p)).length; return n < 2 && 'three seconds later, a second press does nothing'; });
