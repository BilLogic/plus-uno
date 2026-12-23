// F19, small. When a Breadcrumb grows to five levels and folds, focus on a level that folds away is lost.
import { failing } from '../lib/harness.mjs';
await failing('F19 focus goes to "Show hidden levels" when the level under it folds', 'BreadcrumbLab', async (p) => {
    await p.set({ items: ['Home', 'Sessions', 'Algebra', 'Unit'] }); await p.getByRole('link', { name: 'Sessions' }).focus();
    await p.set({ items: ['Home', 'Sessions', 'Algebra', 'Unit', 'Lesson'] }); await p.rest(300);
    return await p.at() === 'body' ? 'focus is on nothing' : null;
});
