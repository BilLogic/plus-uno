/** The same thing failing twice looks and sounds as if the second press did nothing. */
const { check, btn, wait, heard } = require('./lib.cjs');

const twice = async (p, l) => { await heard(p); await l.click(); await wait(p); const first = await heard(p); await l.click(); await wait(p); const second = await heard(p); return first.length > 0 && second.length === 0 && `first failure: "${first[0].slice(0, 50)}"; second: nothing`; };
const fail = (p, x) => p.evaluate((y) => window.stress.set(y), x);
(async () => { await Promise.all([
    check('Save and exit fails twice in a lesson', 3, async (s) => { const p = await s.page('lessons'); await fail(p, { saveOutcome: 'failure' }); await btn(p, 'Resume').click(); await wait(p, 600); return twice(p, p.locator('a, button').filter({ hasText: 'Save and exit' })); }),
    check('Save and exit fails twice in a module', 3, async (s) => { const p = await s.page('onboarding'); await fail(p, { saveOutcome: 'failure' }); await btn(p, 'Continue module').click(); await wait(p, 600); return twice(p, p.locator('a, button').filter({ hasText: 'Save and exit' })); }),
    check('Continue with Google fails twice', 3, async (s) => { const p = await s.page('login'); await fail(p, { googleOutcome: 'failed' }); await wait(p, 200); return twice(p, btn(p, 'Continue with Google')); }),
]); })();
