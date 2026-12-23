// F01 on ui-sdk alone, with no PLUS code: the small example for the ui-sdk project.
import { failing } from '../lib/harness.mjs';
await failing('F01 (ui-sdk alone) a held Enter only opens the menu', 'RawMenu', async (p) => {
    await p.btn('More').focus();
    for (let i = 0; i < 10; i += 1) { await p.keyboard.down('Enter'); await p.rest(i ? 33 : 500); }
    await p.keyboard.up('Enter'); await p.rest(300);
    const rows = (await p.ran()).filter((each) => each.startsWith('row'));
    return rows.length ? `the first row ran ${rows.length} times from one press` : null;
});
