// Every component that opens something, in every host: open by key and by mouse, close by Escape, outside press and Tab.
// One press closes one layer, the popup is on top and in view, and focus comes back to the control.
import { start, focus, pool, wait } from '../lib.mjs';
export const OPENERS = {
    Cascader: 'combobox', ColorPicker: 'button', DatePicker: 'combobox', DateRange: 'combobox', DateFilter: 'button', DateTimePicker: 'combobox',
    FileItem: 'button', FilterMenu: 'button', PopupSelect: 'button', PopupSelectPlain: 'button', Select: 'combobox', SelectPlain: 'combobox',
    SelectMulti: 'combobox', TagInput: 'combobox', TimePicker: 'combobox', TreeSelect: 'combobox', TreeMulti: 'combobox', RichTextEditor: 'button',
};
const SURFACE = '.plus-listbox--floating, .plus-popup, .plus-dropdown-menu, [role="menu"]';
const HOSTS = (process.argv[2] ?? ',modal,panel,popup,table,accordion,scroll,modal+accordion,panel+table,panel+popup,modal+popup,modal+scroll').split(',');
const only = process.argv[3]?.split(',');
const mobile = process.env.TOUCH ? { viewport: { width: 375, height: 700 }, hasTouch: true, isMobile: true } : {};
export const openHosts = async (page, hosts) => {
    for (const h of hosts) if (['modal', 'panel', 'popup'].includes(h)) { await page.getByRole('button', { name: `Open ${h}` }).click(); await wait(page, 500); }
};
const state = (page, last) => page.evaluate(({ SURFACE, last }) => {
    const shown = (n) => !n.closest('[inert]') && n.getAttribute('aria-hidden') !== 'true' && n.checkVisibility();
    const surfaces = [...document.querySelectorAll(SURFACE)].filter(shown).filter((n) => !n.querySelector('[data-host]'));
    const s = surfaces.at(-1);
    let top = null;
    if (s) { const r = s.getBoundingClientRect(); const x = r.left + Math.min(r.width / 2, 60); const y = r.top + Math.min(r.height / 2, 40); top = { hit: s.contains(document.elementFromPoint(x, y)), inView: r.left >= -1 && r.right <= innerWidth + 1 && r.top >= -1 && r.bottom <= innerHeight + 1, box: [r.left, r.top, r.right, r.bottom].map(Math.round) }; }
    const host = last ? document.querySelector(`[data-host="${last}"]`) : null;
    return { open: surfaces.length, top, host: last ? Boolean(host && shown(host)) : null };
}, { SURFACE, last });
const t = await start();
const jobs = HOSTS.flatMap((h) => Object.keys(OPENERS).filter((c) => !only || only.includes(c)).map((c) => ({ c, hosts: h.split('+').filter(Boolean) })));
const results = await pool(jobs, 5, async ({ c, hosts }) => {
    const bad = [];
    const page = await t.open(`c=${c}&wrap=${hosts.join(',')}`, mobile);
    const last = hosts.at(-1);
    const scope = last ? page.locator(`[data-host="${last}"]`) : page.locator('body');
    const control = scope.getByRole(OPENERS[c]).filter({ hasNotText: /^(Before|After|Open .*)$/ }).first();
    await openHosts(page, hosts);
    const press = () => (process.env.TOUCH ? control.tap() : control.click());
    const settle = async (want) => { let s; for (let i = 0; i < 12; i += 1) { await wait(page, 80); s = await state(page, last); if ((s.open > 0) === want) { await wait(page, 120); return state(page, last); } } return s; };
    const check = (cond, what) => { if (!cond) bad.push(what); };
    // keyboard open, Escape
    await control.focus();
    const at = await focus(page);
    let s = await settle(false);
    if (c !== 'TagInput') { check(s.open === 0, `open before pressing (${s.open})`); await page.keyboard.press(OPENERS[c] === 'button' ? 'Enter' : 'ArrowDown'); }
    s = await settle(true);
    check(s.open >= 1, 'did not open by key'); check(s.host !== false, 'host closed when it opened');
    if (s.top) { check(s.top.hit, `covered ${JSON.stringify(s.top)}`); check(s.top.inView, `out of view ${JSON.stringify(s.top.box)}`); }
    await page.keyboard.press('Escape'); s = await settle(false);
    check(s.open === 0, 'Escape did not close it'); check(s.host !== false, 'one Escape closed the host too');
    let f = await focus(page); check(f === at, `after Escape focus is on ${f}, not ${at}`);
    // press open, outside press
    await press(); s = await settle(true); check(s.open >= 1, 'did not open by press'); check(s.host !== false, 'host closed on press');
    const spot = await page.evaluate((last) => {
        const root = last ? document.querySelector(`[data-host="${last}"]`).closest('[role="dialog"], .plus-popup, body') : document.body;
        const r = root.getBoundingClientRect();
        for (let y = Math.min(r.bottom, innerHeight) - 6; y > Math.max(r.top, 0) + 4; y -= 9) for (let x = Math.max(r.left, 0) + 5; x < Math.min(r.right, innerWidth) - 3; x += 17) { const e = document.elementFromPoint(x, y); if (e && (root === document.body ? !e.closest('button, input, .plus-listbox, .plus-popup, [role]') : root.contains(e)) && !e.closest('button, input, a, .plus-listbox, .plus-field, [role="combobox"], [contenteditable]')) return [x, y]; }
        return null;
    }, last);
    if (spot) {
        await (process.env.TOUCH ? page.touchscreen.tap(...spot) : page.mouse.click(...spot)); s = await settle(false);
        check(s.open === 0, 'outside press did not close it'); check(s.host !== false, 'one outside press closed the host too');
        f = await focus(page); check(f === at || f === 'BODY' || f.startsWith('dialog') || c === 'TagInput' || c === 'RichTextEditor', `after an outside press focus is on ${f}`);
    } else bad.push('NOTE no outside spot');
    // reopen, Tab until it leaves: closes, no trap
    await control.focus(); await wait(page, 60); s = await state(page, last);
    if (!s.open) await page.keyboard.press(OPENERS[c] === 'button' ? 'Enter' : 'ArrowDown');
    await settle(true);
    let steps = 0;
    for (; steps < 25; steps += 1) { await page.keyboard.press('Tab'); await wait(page, 60); f = await focus(page); s = await state(page, last); if (f === 'BODY') { await wait(page, 450); const later = await focus(page); check(later === 'BODY', `Tab ${steps + 1} left focus on the page for a moment, then on ${later}`); if (later !== 'BODY') continue; check(false, `Tab ${steps + 1} put focus on the page`); break; } if (!s.open) break; }
    s = await settle(false);
    check(s.open === 0, `still open after ${steps} Tabs, focus on ${f}`); check(s.host !== false, 'Tab closed the host');
    // Escape again closes the host, once
    if (['modal', 'panel', 'popup'].includes(last)) { await control.focus(); await wait(page, 150); s = await state(page, last); if (s.open) { await page.keyboard.press('Escape'); await settle(false); } await page.keyboard.press('Escape'); await wait(page, 450); s = await state(page, last); check(s.host === false, 'the host does not close on the next Escape'); f = await focus(page); check(f === `button:Open ${last}`, `host closed, focus on ${f}`); }
    const noise = [...new Set(page.noise)];
    await page.context().close();
    return { c, host: hosts.join('+') || 'page', bad, noise };
});
let n = 0;
for (const r of results) if (r.error || r.bad?.length || r.noise?.length) { n += 1; console.log(r.error ? `ERR ${JSON.stringify(r)}` : `${r.c} in ${r.host}: ${r.bad.join(' | ')}${r.noise.length ? ` NOISE ${r.noise.join(' ')}` : ''}`); }
console.log(`${results.length} runs, ${n} with something`);
await t.stop();
