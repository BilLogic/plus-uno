// F01, serious. Enter held a little too long on a menu button opens the menu and runs its first row, again and again.
import { failing } from '../lib/harness.mjs';
await failing('F01 a held Enter only opens the menu', 'PanelDeep', async (p) => {
    await p.btn('Open panel').click(); await p.rest(300); await p.btn('Panel menu').focus(); await p.clear();
    // As a keyboard repeats: half a second, then every 33 ms.
    for (let i = 0; i < 10; i += 1) { await p.keyboard.down('Enter'); await p.rest(i ? 33 : 500); }
    await p.keyboard.up('Enter'); await p.rest(300);
    const ran = await p.ran();
    return ran.length ? `the first row ran ${ran.length} times from one press` : null;
});
