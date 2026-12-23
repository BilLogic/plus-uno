// F18, small. When there are fewer pages, and the page number a person is on goes, focus goes with it.
import { failing } from '../lib/harness.mjs';
await failing('F18 focus moves to a page that is left', 'PaginationOwn', async (p) => {
    await p.getByRole('button', { name: 'Page 9' }).focus(); await p.set({ pageCount: 3 }); await p.rest(300);
    return await p.at() === 'body' ? 'focus is on nothing' : null;
});
