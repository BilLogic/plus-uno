// The controls that open nothing: nested, pressed twice, held, changed under focus and given long text. Then quick open and close on the ones that open.
import { doublePress, focus, hold, log, pool, popups, start, wait } from '../lib.mjs';

const t = await start();
const press = { Checkbox: '[role=checkbox]', CheckboxGroup: '[role=checkbox]', Radio: '[role=radio] >> nth=1', RadioGroup: '[role=radio] >> nth=1', ChoiceGrid: '[role=radio] >> nth=1', Rating: '[role=radio] >> nth=2', SegmentedControl: '[role=radio] >> nth=1', Switch: '[role=switch]', SettingRow: '[role=switch]', Calendar: '[role=gridcell] >> nth=12', Comment: 'button:has-text("Reply")', FileItem: 'button[aria-label^="Remove notes"]' };
const type = { TextField: 'input', TextArea: 'textarea', SearchField: 'input', OneTimeCode: 'input:not([type=hidden])', RichTextEditor: '[contenteditable=true]', Fieldset: 'input', Range: 'input' };
const find = (page, sel, nested) => page.locator(nested ? '[data-host] >> nth=-1' : '#root').locator(sel).first();
const toggles = ['Checkbox', 'CheckboxGroup', 'Switch', 'SettingRow'];
const say = (...a) => console.log(...a);
const each = async (name, query, fn, options) => { const page = await t.open(query, options); try { const bad = await fn(page); if (bad) say(name, '→', bad); if (page.noise.length) say(name, 'noise', page.noise[0].slice(0, 200)); if (await page.evaluate(() => window.crashed)) say(name, 'CRASHED'); } catch (e) { say(name, 'ERR', e.message.split('\n')[0]); } finally { await page.context().close(); } };
const openHosts = async (page, hosts) => { for (const h of hosts) if (['modal', 'panel', 'popup'].includes(h)) { await page.getByRole('button', { name: `Open ${h}` }).click(); await wait(page, 450); } };
const jobs = [];
for (const hosts of [['modal'], ['panel'], ['popup'], ['table'], ['accordion'], ['scroll'], ['modal', 'popup'], ['panel', 'table']]) for (const c of [...Object.keys(press), ...Object.keys(type), 'FileUpload']) jobs.push([`${c} in ${hosts.join('+')}`, `c=${c}&wrap=${hosts}`, async (page) => {
    await openHosts(page, hosts);
    const open = (await popups(page)).length;
    if (c === 'FileUpload') { const chooser = page.waitForEvent('filechooser', { timeout: 2000 }); await find(page, 'button', true).click(); await (await chooser).setFiles({ name: 'a.pdf', mimeType: 'application/pdf', buffer: Buffer.from('x') }); }
    else if (press[c]) await find(page, press[c], true).click();
    else { await find(page, type[c], true).focus(); if (c === 'Range') await page.keyboard.press('ArrowRight'); else await page.keyboard.type('1'); }
    await wait(page, 250);
    const said = (await log(page)).length;
    const now = (await popups(page)).length;
    if (now < open) return `the host closed: ${open} to ${now}`;
    return said === 1 || c === 'Fieldset' ? null : `${said} changes from one press`;
}]);
for (const [c, sel] of Object.entries(press)) {
    if (c === 'Comment') continue;
    jobs.push([`${c} double press`, `c=${c}`, async (page) => { await doublePress(page, find(page, sel), 90); const n = (await log(page)).length; return n === (toggles.includes(c) ? 2 : 1) || c === 'FileItem' ? null : `${n} changes`; }]);
    if (c !== 'FileItem') jobs.push([`${c} held Space`, `c=${c}`, async (page) => { await find(page, sel).focus(); await hold(page, 'Space', 8); await wait(page, 150); const n = (await log(page)).length; return n <= 1 ? null : `${n} changes from one held key`; }]);
}
for (const [c, sel] of Object.entries({ ...press, ...type })) {
    if (['Comment', 'FileItem', 'Fieldset', 'SettingRow', 'Radio'].includes(c)) continue;
    jobs.push([`${c} disabled under focus`, `c=${c}`, async (page) => {
        await find(page, sel).focus();
        await page.evaluate(() => window.setProps({ disabled: true })); await wait(page, 200);
        await page.keyboard.press('Space'); await page.keyboard.press('ArrowRight'); await wait(page, 100);
        if ((await log(page)).length) return 'changed while disabled';
        await page.evaluate(() => window.setProps({ disabled: false })); await wait(page, 200);
        if (press[c]) await find(page, sel).click(); else { await find(page, sel).focus(); await page.keyboard.press(c === 'Range' ? 'ArrowRight' : '1'); }
        await wait(page, 150);
        return (await log(page)).length === 1 ? null : `${(await log(page)).length} changes once back on`;
    }]);
}
const long = 'Extraordinarily long name with no end in sight '.repeat(8);
for (const c of ['Checkbox', 'CheckboxGroup', 'RadioGroup', 'Rating', 'Switch', 'Range', 'TextField', 'TextArea', 'Fieldset', 'SettingRow', 'OneTimeCode', 'Comment', 'FileItem', 'FileUpload', 'DatePicker', 'ColorPicker', 'InlineEditableTextfield', 'FilterMenu', 'PopupSelect', 'DateTimePicker']) jobs.push([`${c} long text`, `c=${c}&props=${encodeURIComponent(JSON.stringify({ label: long, legend: undefined, name: long }))}`, async (page) => { const el = page.locator('#root button:not(#before):not(#after), #root input:not([type=hidden]), #root textarea, #root [role=radio]').first(); await el.click(); await wait(page, 300); return null; }]);
for (const c of ['Cascader', 'ColorPicker', 'DatePicker', 'DateRange', 'DateFilter', 'DateTimePicker', 'FilterMenu', 'PopupSelect', 'PopupSelectPlain', 'Select', 'SelectPlain', 'SelectMulti', 'TagInput', 'TimePicker', 'TreeSelect']) jobs.push([`${c} quick open and close`, `c=${c}`, async (page) => {
    const el = page.locator('#root [role=combobox], #root button:not(#before):not(#after)').first();
    for (let i = 0; i < 4; i++) { await el.click(); await page.waitForTimeout(40); await page.keyboard.press('Escape'); await page.waitForTimeout(40); }
    await wait(page, 500);
    const left = (await popups(page)).length;
    if (left) return `${left} left open`;
    await el.click(); await wait(page, 450);
    if ((await popups(page)).length !== 1) return `then opened ${(await popups(page)).length}`;
    await page.keyboard.press('Escape'); await wait(page, 400);
    return (await popups(page)).length ? 'then did not close' : (await focus(page)) === 'BODY' ? 'focus lost' : null;
}]);
await pool(jobs, 6, (job) => each(...job));
say(`${jobs.length} runs`);
await t.stop();
