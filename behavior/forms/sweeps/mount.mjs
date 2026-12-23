// Every component twice on one page: warnings, repeated ids, names, Tab stops, agent entries.
import { start, focus, pool } from '../lib.mjs';
const t = await start();
const first = await t.open('c=TextField');
const { components } = await first.evaluate(() => window.names);
const out = await pool(components, 4, async (c) => {
    const page = await t.open(`c=${c}&two=1`);
    const ids = await page.evaluate(() => { const s = {}; document.querySelectorAll('[id]').forEach((n) => { s[n.id] = (s[n.id] ?? 0) + 1; }); return Object.entries(s).filter(([, n]) => n > 1).map(([i]) => i); });
    await page.focus('#before');
    const stops = [];
    for (let i = 0; i < 30; i += 1) { await page.keyboard.press('Tab'); await page.waitForTimeout(20); const f = await focus(page); stops.push(f); if (f === 'button:After') break; }
    const agent = await page.evaluate(() => window.agent.snapshot().map((e) => `${e.component}=${e.label ?? 'UNNAMED'}[${(e.actions ?? []).join(',')}]`));
    const crash = await page.evaluate(() => window.crashed);
    await page.context().close();
    return { c, crash, ids, stops: stops.join(' > '), agent, noise: [...new Set(page.noise)] };
});
for (const o of out) console.log(JSON.stringify(o));
await t.stop();
