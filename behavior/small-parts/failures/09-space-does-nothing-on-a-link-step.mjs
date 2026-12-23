import { failure } from '../lib/failure.mjs';
import { same } from '../lib/harness.mjs';

const by = (key) => async (t) => { await t.page.locator('a[href="#plan"]').focus(); await t.key(key); await t.wait(200); same([new URL(t.page.url()).hash, await t.log()], ['#plan', ['click plan', 'step plan']], 'address, and what the page heard'); };

await failure('9. Space does nothing on a Progress tracker step that is a link', [
    ['Space opens it', 'bench:case=links', by('Space')],
    ['for comparison, Enter opens it', 'bench:case=links', by('Enter')],
]);
