// The rating is named by its question, and no two controls on a screen share a name.
import { check, FEEDBACK, REFLECTION, REPORT } from './lib.mjs';

const twins = (id) => async ({ page, story }) => {
    await story(id);
    const saw = await page.evaluate(() => {
        const names = window.agent.snapshot().filter((e) => !e.offPage && e.label && e.component !== 'frame').map((e) => e.label);
        return [...new Set(names.filter((n, i) => names.indexOf(n) !== i))].join(' and ');
    });
    return { holds: !saw, saw: saw || 'none shared' };
};

await check({
    'How did it go?': async ({ page, story }) => {
        await story(`${REFLECTION}wrap-up`);
        const n = await page.getByRole('radiogroup', { name: /How did it go/ }).count();
        return { holds: n === 1, saw: await page.evaluate(() => window.agent.snapshot().find((e) => e.component === 'rating').label) };
    },
    'shared names on Session information': twins(`${REFLECTION}session-information`),
    'shared names on Report': twins(`${REPORT}recording-yes`),
    'shared names on Feedback': twins(`${FEEDBACK}current`),
});
