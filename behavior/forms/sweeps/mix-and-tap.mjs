// Two of a component side by side, the first held by the page and the second holding itself; then one tap on each simple control at 375px.
import { is, log, pool, start, wait } from '../lib.mjs';

const t = await start();
// ChoiceGrid and Rating take no defaultValue, so they are always held by the page.
const picks = { Checkbox: ['checkbox'], CheckboxGroup: ['checkbox'], RadioGroup: ['radio'], SegmentedControl: ['radio', 'last'], Switch: ['switch'], Select: ['combobox', 'type'], SelectMulti: ['combobox', 'type'], TagInput: ['combobox', 'type'], TextField: ['textbox', 'type'], TextArea: ['textbox', 'type'], OneTimeCode: ['textbox', 'type'], SearchField: ['textbox', 'type'], Range: ['slider', 'key'], DatePicker: ['combobox', 'date'], TimePicker: ['combobox', 'time'], RichTextEditor: ['textbox', 'type'] };
const read = (page) => page.evaluate(() => [...document.querySelectorAll('input, textarea, [role=radio], [role=checkbox], [role=switch], [contenteditable=true]')].map((n) => `${n.value ?? n.innerText}|${n.checked ?? n.getAttribute('aria-checked')}`));
await pool(Object.entries(picks), 5, async ([c, [role, how]]) => {
    const page = await t.open(`c=${c}&two=1&mix=1`);
    const before = await read(page);
    const all = how === 'type' && role === 'textbox' ? page.locator('#root input:not([type=hidden]), #root textarea, #root [contenteditable=true]') : page.locator(role === 'slider' ? '#root input[type=range], #root [role=slider]' : `#root [role=${role}]`);
    const n = await all.count();
    const act = async (el) => {
        if (how === 'type') { await el.click(); await page.keyboard.type('ab1', { delay: 20 }); }
        else if (how === 'key') { await el.focus(); await page.keyboard.press('ArrowRight'); }
        else if (how === 'date' || how === 'time') { await el.click(); await page.keyboard.type(how === 'date' ? '10/30/2026' : '9:05', { delay: 20 }); await page.keyboard.press('Enter'); }
        else await el.click();
        await wait(page, 200);
    };
    try {
        await act(all.nth(how === 'last' ? n / 2 - 1 : 0));
        const one = await read(page);
        const half = before.length / 2;
        is(one.slice(half), before.slice(half), `${c}: the second changed with the first`);
        if (JSON.stringify(one) === JSON.stringify(before)) throw new Error(`${c}: the first did not change`);
        await page.keyboard.press('Escape');
        await act(all.nth(how === 'last' ? n - 1 : n / 2));
        const both = await read(page);
        if (JSON.stringify(both.slice(half)) === JSON.stringify(one.slice(half))) throw new Error(`${c}: the uncontrolled one did not change`);
        console.log(c, 'mixed: held up', page.noise.length ? page.noise[0].slice(0, 160) : '');
    } catch (e) { console.log(c, 'mixed:', e.message.split('\n')[0]); }
    await page.context().close();
});
await pool(['Checkbox', 'CheckboxGroup', 'ChoiceGrid', 'RadioGroup', 'Radio', 'Rating', 'SegmentedControl', 'Switch', 'SettingRow', 'Calendar', 'TextField', 'TextArea', 'OneTimeCode', 'SearchField', 'InlineEdit', 'InlineEditableTextfield', 'Range', 'FileItem', 'Comment'], 5, async (c) => {
    const page = await t.open(`c=${c}`, { viewport: { width: 375, height: 760 }, hasTouch: true, isMobile: true });
    const target = { Calendar: page.getByRole('gridcell').nth(10), Radio: page.getByRole('radio').last(), RadioGroup: page.getByRole('radio').last(), SegmentedControl: page.getByRole('radio').last(), Range: page.locator('.plus-form-range-thumb'), FileItem: page.getByRole('button').last(), Comment: page.getByRole('button', { name: 'Reply' }) }[c] ?? page.locator('#root button:not(#before):not(#after), #root input, #root textarea, #root [role=switch]').first();
    try { await target.tap(); if (/Text|Search|Code/.test(c) && !/Inline/.test(c)) await page.keyboard.type('1'); await wait(page, 300); } catch (e) { console.log(c, e.message.split('\n')[0]); }
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    console.log(c, 'tap:', (await log(page)).length, 'change;', await page.evaluate(() => document.activeElement?.tagName), wide > 0 ? `page ${wide}px too wide` : '');
    await page.context().close();
});
await t.stop();
