/** Several controls on one page share a name and nothing else tells them apart, for a screen reader's list or an agent. */
const { check } = require('./lib.cjs');

const same = (story, name) => async (s) => { const p = await s.page(story); const n = await p.evaluate((wanted) => window.agent.snapshot().filter((e) => !e.offPage && e.label === wanted).length, name); return n > 1 && `${n} controls are named "${name}"`; };
(async () => { await Promise.all([
    check('Lessons: Clips of this skill', 3, same('lessons', 'Clips of this skill')),
    check('Clips: Lessons in this competency', 3, same('clips-many', 'Lessons in this competency')),
    check('Onboarding: Start', 3, same('onboarding', 'Start')),
]); })();
