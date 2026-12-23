// Every component in a disabled Fieldset: press a grid of points all over it, Tab through it, and act as an agent. Nothing may open or change.
// Then it is enabled again, and nothing may open by itself.
import { start, focus, popups, pool, wait, log } from '../lib.mjs';
const t = await start();
const names = (await (await t.open('c=TextField')).evaluate(() => window.names)).components;
const ARGS = { setChecked: [true], setOpen: [true], open: [], toggle: [], press: [], edit: [], change: ['Zed'], confirm: [], increment: [], setText: ['Zed'], format: ['bold'], addTag: ['Ratios'], removeTag: ['Fractions'], remove: [], clear: [], setPressed: [true] };
const VALUES = { calendar: '2026-10-03', cascader: ['math', 'alg'], checkbox: ['algebra'], radio: 'biology', 'color-picker': '#ff0000', 'date-picker': '2026-10-03', combobox: 'biology', select: 'biology', slider: 70, rating: 4, 'segmented-control': 'cards', 'tree-select': 'alg', input: 'Zed', textarea: 'Zed', 'number-input': 5, 'otp-input': '123456', autocomplete: 'Zed' };
const res = await pool(names, 5, async (c) => {
    const page = await t.open(`c=${c}&wrap=disabled`);
    const bad = [];
    const html = () => page.evaluate(() => [...document.querySelectorAll('[data-host=disabled] input, [data-host=disabled] textarea, [data-host=disabled] [aria-checked], [data-host=disabled] [contenteditable], [data-host=disabled] [role=textbox]')].map((n) => n.value + (n.getAttribute('aria-checked') ?? '') + (n.isContentEditable ? n.innerHTML : '')).join('|'));
    const before = await html();
    const box = await page.locator('[data-host=disabled]').boundingBox();
    const seen = new Set();
    for (let y = box.y + 6; y < box.y + box.height; y += 12) for (const x of [...Array(12)].map((_, i) => box.x + 6 + i * (Math.min(box.width, 700) - 12) / 11).concat(box.x + box.width - 14, box.x + box.width - 30, box.x + box.width - 50)) {
        const el = await page.evaluate(([a, b]) => { const e = document.elementFromPoint(a, b); return e ? `${e.tagName}.${String(e.className?.baseVal ?? e.className).split(' ')[0]}` : ''; }, [x, y]);
        if (seen.has(el)) continue; seen.add(el);
        await page.mouse.click(x, y); await wait(page, 60);
        const p = await popups(page); const l = await log(page);
        const f = await focus(page);
        if (p.length) { bad.push(`press on ${el} opened ${p}`); await page.keyboard.press('Escape'); await wait(page, 200); }
        if (l.length) { bad.push(`press on ${el} changed ${JSON.stringify(l)}`); await page.evaluate(() => { window.log.length = 0; }); }
        if (f !== 'BODY' && !f.includes('Before')) bad.push(`press on ${el} focused ${f}`);
        if (f !== 'BODY') { await page.keyboard.type('q'); if ((await html()) !== before) bad.push(`typing after a press on ${el} changed the text`); await page.evaluate(() => document.activeElement.blur()); }
    }
    await page.focus('#before'); await page.keyboard.press('Tab'); const f = await focus(page); if (f !== 'button:After') bad.push(`Tab reaches ${f}`);
    await page.evaluate(() => { window.log.length = 0; });
    const refused = await page.evaluate(async ({ ARGS, VALUES }) => {
        const out = [];
        for (const e of window.agent.snapshot()) for (const a of e.actions ?? []) {
            const args = a === 'setValue' ? [VALUES[e.component]] : ARGS[a]; if (!args || ['Before', 'After'].includes(e.label)) continue;
            const r = await window.agent.act({ steps: [{ ref: e.ref, action: a, args }] });
            if (r.ok) out.push(`${e.component}.${a}`);
        } return out;
    }, { ARGS, VALUES });
    await wait(page, 300);
    if (refused.length) bad.push(`agent told ok: ${refused}`);
    const l = await log(page); if (l.length) bad.push(`agent changed ${JSON.stringify(l)}`);
    const p = await popups(page); if (p.length) bad.push(`agent opened ${p}`);
    if ((await html()) !== before) bad.push('content changed');
    await page.keyboard.press('Escape'); await wait(page, 200);
    await page.evaluate(() => window.setDisabled(false)); await wait(page, 400);
    const p2 = await popups(page); if (p2.length) bad.push(`enabled again: ${p2} opened by itself`);
    await page.context().close();
    return { c, bad, noise: [...new Set(page.noise)] };
});
for (const r of res) console.log(r.error ? JSON.stringify(r) : `${r.c}: ${r.bad.join('\n    ') || 'held up'} ${r.noise.join(' ')}`);
await t.stop();
