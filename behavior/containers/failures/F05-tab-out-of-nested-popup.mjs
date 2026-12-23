// F05, moderate. Tab from the last control of a Popup inside a Popup leaves the page, past everything after it.
import { failing } from '../lib/harness.mjs';
await failing('F05 Tab goes from a Popup in a Popup to what follows on the page', 'PopupsInPopups', async (p) => {
    for (const name of ['One', 'Two']) { await p.btn(name).focus(); await p.press('Enter'); await p.rest(300); }
    await p.press('Tab'); if (await p.at() !== 'button Three') return `did not reach the last control: ${await p.at()}`;
    await p.press('Tab'); const at = await p.at();
    return at === 'button After' ? null : `focus is on ${at}, not on the button after the Popups`;
});
