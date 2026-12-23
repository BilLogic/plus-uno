// F12, moderate. "Reset filters" goes away as it is pressed, and takes focus with it.
import { failing } from '../lib/harness.mjs';
await failing('F12 focus moves on after Reset filters', 'SectionLab', async (p) => {
    await p.btn('Reset filters').focus(); await p.press('Enter'); await p.rest(300);
    if (await p.btn('Reset filters').count()) return 'the button stayed';
    return await p.at() === 'body' ? 'focus is on nothing' : null;
});
