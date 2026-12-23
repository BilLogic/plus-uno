/** On a phone, picking a section leaves the Sidebar over the section it opened, with focus behind it. */
const { check, btn, wait, focus } = require('./lib.cjs');

check('Picking a section shows that section', 3, async (s) => {
    const p = await s.page('lessons', { width: 375, height: 700, touch: true }); await btn(p, 'Resume').tap(); await wait(p, 600); await p.getByRole('button', { name: 'Open sidebar' }).tap(); await wait(p, 600);
    await p.getByRole('button', { name: /Value and expectancy/ }).tap(); await wait(p, 1500);
    const covered = await p.evaluate(() => { const r = document.activeElement.getBoundingClientRect(); const e = document.elementFromPoint(r.x + 10, r.y + 10); return !document.activeElement.contains(e); });
    return covered && `the Sidebar still covers the page; focus is behind it on ${await focus(p)}`;
});
