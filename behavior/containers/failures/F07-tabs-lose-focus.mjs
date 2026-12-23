// F07, moderate. Tabs drop focus when the tab a person is on folds into More, comes out of it, or is removed.
import { failing } from '../lib/harness.mjs';
await failing('F07 focus stays in the strip when it folds, unfolds or loses a tab', 'TabsLab', async (p) => {
    const wrong = [];
    const lost = async (when) => { await p.rest(500); if (await p.at() === 'body') wrong.push(when); };
    await p.set({ count: 8, width: 900 }); await p.rest(300); await p.getByRole('tab', { name: 'View 6' }).click(); await p.set({ width: 360 }); await lost('its tab folded into More');
    await p.getByRole('tab', { name: /^More/ }).focus(); await p.set({ width: 1240 }); await lost('More went away');
    await p.getByRole('tab', { name: 'View 7' }).click(); await p.set({ count: 4 }); await lost('its tab was removed');
    return wrong.length ? `focus was lost when ${wrong.join('; when ')}` : null;
});
