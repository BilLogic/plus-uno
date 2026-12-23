// F08, moderate. The More menu opens by itself when the strip folds again, if it was open when everything fitted.
import { failing } from '../lib/harness.mjs';
await failing('F08 the More menu opens only when a person opens it', 'TabsLab', async (p) => {
    await p.set({ count: 12, width: 420 }); await p.rest(300); await p.getByRole('tab', { name: /^More/ }).click(); await p.rest(300);
    await p.set({ width: 1240 }); await p.rest(500); await p.getByRole('tab', { name: 'View 2' }).click(); await p.set({ width: 420 }); await p.rest(600);
    const open = (await p.layers()).filter((layer) => layer.startsWith('menu'));
    return open.length ? `${open[0]} opened by itself` : null;
});
