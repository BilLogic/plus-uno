// F10, moderate. Dismissing a SectionMessage loses focus.
import { failing } from '../lib/harness.mjs';
await failing('F10 focus moves on when a SectionMessage is dismissed', 'MessageLab', async (p) => {
    await p.btn('Dismiss message').focus(); await p.press('Enter'); await p.rest(800);
    if (!(await p.ran()).includes('dismissed')) return 'it was not dismissed';
    return await p.at() === 'body' ? 'focus is on nothing' : null;
});
