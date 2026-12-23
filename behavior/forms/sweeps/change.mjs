// Changes each component while its popup is open: disabled, read-only, value, options gone, options shrunk, unmounted.
import { start, focus, popups, pool, wait, log } from '../lib.mjs';
const OPEN = { Cascader: 'combobox', ColorPicker: 'button', DatePicker: 'combobox', DateRange: 'combobox', DateFilter: 'button', FilterMenu: 'button', PopupSelect: 'button', PopupSelectPlain: 'button', Select: 'combobox', SelectPlain: 'combobox', SelectMulti: 'combobox', TagInput: 'combobox', TimePicker: 'combobox', TreeSelect: 'combobox', TreeMulti: 'combobox', RichTextEditor: 'button' };
const VALUE = { Cascader: ['sci', 'bio'], ColorPicker: '#ff0000', DatePicker: '2026-12-03', DateRange: ['2026-12-01', '2026-12-05'], DateFilter: ['2026-09-01', '2026-09-05'], FilterMenu: { 'First-subject': ['biology'] }, PopupSelect: 'drama', PopupSelectPlain: 'drama', Select: 'drama', SelectPlain: 'drama', SelectMulti: ['drama'], TagInput: [{ value: 'z', text: 'Graphs' }], TimePicker: '09:00 AM', TreeSelect: 'bio', TreeMulti: ['bio'], RichTextEditor: '<p>New</p>' };
const t = await start();
const kinds = ['disabled', 'readOnly', 'value', 'none', 'shrink', 'unmount'];
const jobs = Object.keys(OPEN).flatMap((c) => kinds.map((k) => ({ c, k })));
const res = await pool(jobs, 6, async ({ c, k }) => {
    const page = await t.open(`c=${c}`); const notes = [];
    const control = page.getByRole(OPEN[c]).filter({ hasNotText: /^(Before|After)$/ }).first();
    await control.focus(); await wait(page, 100);
    if (c !== 'TagInput') await page.keyboard.press(OPEN[c] === 'button' ? 'Enter' : 'ArrowDown');
    await wait(page, 350); if (!(await popups(page)).length) notes.push('NOT OPEN');
    if (k === 'none' || k === 'shrink') { await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowDown'); }
    const set = (p) => page.evaluate((x) => window.setProps(x), p);
    if (k === 'disabled') await set({ disabled: true });
    if (k === 'readOnly') await set({ readOnly: true });
    if (k === 'value') await page.evaluate((v) => window.setValue(v), VALUE[c]);
    if (k === 'none') await set({ options: [] });
    if (k === 'shrink') await set({ options: [{ value: 'only', label: 'Only one', text: 'Only one' }] });
    if (k === 'unmount') await page.evaluate(() => window.unmount());
    await wait(page, 450);
    const p = await popups(page); notes.push(`open=${p.length} focus=${await focus(page)}`);
    if (k === 'disabled' || k === 'readOnly') {
        await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter'); await wait(page, 200);
        const l = await log(page); if (l.length) notes.push(`CHANGED ${JSON.stringify(l)}`);
        await set({ [k]: false }); await wait(page, 350);
        const again = await popups(page); if (!p.length && again.length) notes.push('REOPENED BY ITSELF');
    } else if (k === 'none' || k === 'shrink') { await page.keyboard.press('Enter'); await wait(page, 300); notes.push(JSON.stringify(await log(page))); }
    else if (k === 'value') notes.push(await page.evaluate(() => [...document.querySelectorAll('.plus-field input, .plus-field button, [aria-selected=true]')].map((n) => n.value || n.textContent).filter(Boolean).join('/').slice(0, 90)));
    const noise = [...new Set(page.noise)].map((x) => x.slice(0, 200)); const crash = await page.evaluate(() => window.crashed);
    await page.context().close();
    return `${c} ${k}: ${notes.join(' | ')}${crash ? ` CRASH ${crash}` : ''} ${noise.join(' ')}`;
});
for (const r of res) console.log(typeof r === 'string' ? r : JSON.stringify(r));
await t.stop();
