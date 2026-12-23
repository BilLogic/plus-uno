/** What a tutor writes in a lesson is gone after Save and exit, and after they finish. */
const { check, btn, wait, text } = require('./lib.cjs');

const MINE = 'My own words about fractions and pizza slices';
const write = async (s) => { const p = await s.page('lessons'); await btn(p, 'Resume').click(); await wait(p, 600); await p.locator('textarea').fill(MINE); return p; };
(async () => { await Promise.all([
    check('Save and exit, then Resume, keeps the answer', 3, async (s) => {
        const p = await write(s); await p.locator('a, button').filter({ hasText: 'Save and exit' }).click(); await wait(p, 600);
        await btn(p, 'Resume').click(); await wait(p, 600);
        const now = await p.locator('textarea').inputValue(); return now !== MINE && `the box says "${now.slice(0, 40)}…"`;
    }),
    check('A finished lesson shows the answer the tutor wrote', 3, async (s) => {
        const p = await write(s);
        for (const name of ['Next', 'Next', 'Finish']) { await btn(p, name).click(); await wait(p, 700); }
        await p.getByRole('button', { name: /Using Motivational Strategies/ }).first().click(); await wait(p, 600);
        const page = await text(p); return !page.includes(MINE) && `"Your answer" shows other words: "${page.split('Your answer')[1]?.trim().slice(0, 40)}…"`;
    }),
]); })();
