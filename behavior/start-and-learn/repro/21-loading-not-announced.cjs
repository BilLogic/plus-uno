/** Lessons loads and fails in silence; a lesson, a module and Onboarding never say they finished loading. */
const { check, wait, heard } = require('./lib.cjs');

const after = async (p, x) => { await heard(p); await p.evaluate((y) => window.stress.set(y), x); await wait(p, 700); return heard(p); };
(async () => { await Promise.all([
    check('Lessons says it is loading', 3, async (s) => !(await after(await s.page('lessons-many'), { status: 'loading' })).length && 'nothing announced'),
    check('Lessons says it could not load', 3, async (s) => !(await after(await s.page('lessons-many'), { status: 'error' })).length && 'nothing announced'),
    ...[['lesson-load', { status: 'loading' }, { status: 'ready' }], ['module-load', { status: 'loading' }, { status: 'ready' }], ['onboarding-page-alone', { state: 'loading' }, { state: 'modules' }]].map(([story, a, b]) => check(`${story}: says it has loaded`, 3, async (s) => {
        const p = await s.page(story); await after(p, a); return !(await after(p, b)).some((t) => /loaded/i.test(t)) && 'nothing says it loaded';
    })),
]); })();
