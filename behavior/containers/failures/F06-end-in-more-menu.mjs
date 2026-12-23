// F06, moderate. End in the open More menu throws focus out of the menu, onto the More tab, with the menu still open.
import { failing } from '../lib/harness.mjs';
await failing('F06 End goes to the last row of the More menu', 'TabsLab', async (p) => {
    await p.set({ count: 12, width: 420 }); await p.rest(300);
    await p.getByRole('tab', { name: /^More/ }).focus(); await p.press('Enter'); await p.rest(300); await p.press('End');
    const at = await p.at();
    return at === 'menuitemradio View 11' ? null : `focus is on ${at}`;
});
