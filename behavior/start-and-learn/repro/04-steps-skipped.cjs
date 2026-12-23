/** Steps past the tutor's answers are open in the Sidebar, so a module or lesson can be finished unread. */
const { check, btn, wait, text, h, log } = require('./lib.cjs');

/** Presses a Sidebar row; false when it is off, as it should be. */
const open = async (p, name) => { const row = p.getByRole('button', { name }); if (await row.isDisabled() || await row.getAttribute('aria-disabled') === 'true') return false; await row.click(); return true; };
(async () => { await Promise.all([
    check('A module cannot be finished with no reading and no quiz', 3, async (s) => {
        const p = await s.page('onboarding'); await btn(p, 'Continue module').click(); await wait(p, 600);
        if (!await open(p, /^Reflect/)) return false; await wait(p, 700);
        await p.locator('textarea').fill('x'); await btn(p, 'Finish module').click(); await wait(p, 700);
        return (await h(p)).includes('Module done') && 'opened Reflect first, typed "x", and got "Module done"';
    }),
    check('The quiz summary is true for a quiz nobody took', 3, async (s) => {
        const p = await s.page('onboarding'); await btn(p, 'Continue module').click(); await wait(p, 600);
        if (!await open(p, /^Reflect/)) return false; await wait(p, 700); await btn(p, 'Back').click(); await wait(p, 700);
        const said = (await text(p)).match(/You answered all[^.]*\.[^.]*\./)?.[0]; return said && `it says "${said}"`;
    }),
    check('A lesson cannot be finished from its last row', 3, async (s) => {
        const p = await s.page('lessons'); await btn(p, 'Resume').click(); await wait(p, 600);
        if (!await open(p, /Wrap-up/)) return false; await wait(p, 700); await btn(p, 'Finish').click(); await wait(p, 700);
        return (await log(p)).some((l) => l.startsWith('onDone')) && 'two sections never opened, lesson marked Done';
    }),
]); })();
