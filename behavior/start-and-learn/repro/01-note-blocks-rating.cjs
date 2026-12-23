/** The "Before you go on" note covers the rating it asks for, takes focus, and nothing closes it. */
const { check, btn, wait, focus, answerAi } = require('./lib.cjs');

/** The most of a button a mouse or finger can ever hit, over every scroll position (0 to 100). */
const reach = (p, name) => p.evaluate(async (wanted) => {
    const button = [...document.querySelectorAll('button')].find((b) => b.innerText.trim() === wanted);
    if (!button) return 'absent';
    const scroller = [...document.querySelectorAll('#storybook-root *')].filter((e) => e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY) && e.contains(button)).pop();
    let best = 0;
    const max = scroller ? scroller.scrollHeight - scroller.clientHeight : 0;
    for (let y = 0; y <= max + 10; y += 10) {
        if (scroller) scroller.scrollTop = y;
        await new Promise((r) => { requestAnimationFrame(() => requestAnimationFrame(r)); });
        const r = button.getBoundingClientRect(); let hit = 0; let all = 0;
        for (let i = 0.1; i < 1; i += 0.1) for (let j = 0.1; j < 1; j += 0.2) { all += 1; const e = document.elementFromPoint(r.x + r.width * i, r.y + r.height * j); if (e && button.contains(e)) hit += 1; }
        best = Math.max(best, Math.round((hit / all) * 100));
    }
    return best;
}, name);

const toFeedback = async (s, o) => {
    const p = await s.page('lessons', o);
    await btn(p, 'Resume').click(); await wait(p, 600);
    await btn(p, 'Get feedback').click(); await answerAi(p); await wait(p, 900);
    return p;
};
(async () => {
    const phone = { width: 375, height: 667, touch: true };
    await Promise.all([
        check('Not helpful can be pressed on a phone (375x667)', 3, async (s) => { const p = await toFeedback(s, phone); const n = await reach(p, 'Not helpful'); return n === 0 && `${n}% of it can be hit at any scroll position`; }),
        ...[[1440, 900], [1280, 800], [1024, 768]].map(([width, height]) => check(`Send can be clicked at ${width}x${height}`, 3, async (s) => {
            const p = await toFeedback(s, { width, height }); await btn(p, 'Not helpful').click(); await wait(p, 600);
            const n = await reach(p, 'Send'); return n === 0 && `${n}% of it can be hit at any scroll position`;
        })),
        check('Focus goes to the feedback when it arrives', 3, async (s) => { const p = await toFeedback(s); const f = await focus(p); return /Before you go on/.test(f) && `focus is on ${f}`; }),
        check('The open Sidebar covers the note on a phone', 3, async (s) => {
            const p = await toFeedback(s, phone); await p.getByRole('button', { name: 'Open sidebar' }).tap(); await wait(p, 600);
            const over = await p.evaluate(() => { const n = document.querySelector('.plus-popup')?.getBoundingClientRect(); return n && Boolean(document.elementFromPoint(n.x + 20, n.y + 20)?.closest('.plus-popup')); });
            return over && 'the note is drawn on top of the Sidebar';
        }),
    ]);
})();
