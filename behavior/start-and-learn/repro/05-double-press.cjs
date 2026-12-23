/** A double press on Next or Finish module acts twice, because the next step's button is under the pointer. */
const { check, btn, wait, h, toReflect } = require('./lib.cjs');

const twice = async (p, name) => { const b = await btn(p, name).boundingBox(); await p.mouse.dblclick(b.x + b.width / 2, b.y + b.height / 2); await wait(p, 900); };
(async () => { await Promise.all([
    check('Double press on Next in a lesson moves one section', 5, async (s) => {
        const p = await s.page('lessons'); await btn(p, 'Resume').click(); await wait(p, 600);
        await p.getByRole('button', { name: /Why motivation dips/ }).click(); await wait(p, 700); await twice(p, 'Next');
        const now = await h(p); return !now.includes('Value and expectancy') && `skipped "Value and expectancy" and landed on "${now.split(' | ')[1]}"`;
    }),
    check('Double press on Next in a module moves one section', 5, async (s) => {
        const p = await s.page('onboarding'); await btn(p, 'Continue module').click(); await wait(p, 600); await btn(p, 'Start module').click(); await wait(p, 700); await twice(p, 'Next');
        const now = await h(p); return !now.includes('Getting started') && `skipped "Getting started" and landed on "${now.split(' | ')[1]}"`;
    }),
    check('Double press on Finish module stops at Module done', 5, async (s) => {
        const p = await s.page('onboarding'); await toReflect(p);
        await p.locator('textarea').fill('I will watch the dashboard'); await twice(p, 'Finish module');
        const now = await h(p); return !now.includes('Module done') && `opened the next module: "${now}"`;
    }),
]); })();
