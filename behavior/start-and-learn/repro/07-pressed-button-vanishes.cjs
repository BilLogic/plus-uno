/** A button that removes itself when pressed drops keyboard focus on the page body. */
const { check, btn, wait, focus } = require('./lib.cjs');

const press = async (p, name, then) => { await btn(p, name).last().focus(); await p.keyboard.press('Enter'); if (then) for (const x of [].concat(then)) { await p.evaluate((y) => window.stress.set(y), x); await wait(p, 700); } await wait(p, 700); const f = await focus(p); return f.startsWith('nothing') && 'focus is on nothing'; };
const set = (p, x) => p.evaluate((y) => window.stress.set(y), x).then(() => wait(p));
(async () => { await Promise.all([
    check('Lessons: Try again', 3, async (s) => { const p = await s.page('lessons-many'); await set(p, { status: 'error' }); return press(p, 'Try again', [{ status: 'loading' }, { status: 'ready' }]); }),
    check('Clips: Try again', 3, async (s) => { const p = await s.page('clips-many'); await set(p, { state: 'error' }); return press(p, 'Try again', [{ state: 'loading' }, { state: 'library' }]); }),
    check('A lesson: Try again', 3, async (s) => press(await s.page('lesson-load'), 'Try again', [{ status: 'loading' }, { status: 'ready' }])),
    check('A module: Try again', 3, async (s) => press(await s.page('module-load'), 'Try again', [{ status: 'loading' }, { status: 'ready' }])),
]);
await Promise.all([
    check('Clips: Reset filters, in the page', 3, async (s) => { const p = await s.page('clips-many'); await p.getByPlaceholder('Search clips').fill('zzz'); await wait(p); return press(p, 'Reset filters'); }),
    check('Clips: Reset filters, in the bar', 3, async (s) => { const p = await s.page('clips-many'); await p.getByRole('button', { name: /^See all/ }).first().click(); await wait(p); return press(p, 'Reset filters'); }),
    check('Clips: Browse all clips', 3, async (s) => { const p = await s.page('clips-many'); await p.getByRole('tab', { name: 'Saved' }).click(); await wait(p); return press(p, 'Browse all clips'); }),
    check('Lessons: Show all', 3, async (s) => { const p = await s.page('lessons-many'); await set(p, { lessons: [{ id: 'a', title: 'A lesson', groupId: 'motivation-to-learn', length: '9 min', status: 'todo' }] }); await p.getByRole('tab', { name: /^Done/ }).click(); await wait(p); return press(p, 'Show all'); }),
]); })();
