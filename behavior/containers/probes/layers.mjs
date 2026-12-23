// Layers inside layers: each press closes one, and focus lands where the person was.
import { run } from '../lib/probe.mjs';
const openDeep = async (p) => { await p.btn('Open modal').click(); await p.btn('Open popup').click(); await p.rest(250); };
await run('layers', [
    ['modal>popup>menu escape', ['Modal:1,2', 'Popup:1,2'], 'ModalDeep', async (p, is) => {
        await openDeep(p); await p.btn('Popup menu').click(); await p.rest(250);
        is('open', (await p.layers()).length, 3);
        await p.press('Escape'); await p.rest(200); is('after 1', (await p.layers()).length, 2); is('focus 1', await p.at(), 'button Popup menu');
        await p.press('Escape'); await p.rest(200); is('after 2', (await p.layers()).length, 1); is('focus 2', await p.at(), 'button Open popup');
        await p.press('Escape'); await p.rest(400); is('after 3', (await p.layers()).length, 0); is('focus 3', await p.at(), 'button Open modal');
        is('modal closed once', await p.ran(), ['modal:escape-key']);
    }],
    ['modal>popup>popup>menu escape', ['Popup:1,2', 'Modal:1,2'], 'ModalDeep', async (p, is) => {
        await openDeep(p); await p.btn('Open inner popup').click(); await p.rest(250); await p.btn('Inner menu').click(); await p.rest(250);
        is('open', (await p.layers()).length, 4);
        for (const [left, focus] of [[3, 'button Inner menu'], [2, 'button Open inner popup'], [1, 'button Open popup'], [0, 'button Open modal']]) { await p.press('Escape'); await p.rest(350); is(`left ${left}`, (await p.layers()).length, left); is(`focus ${left}`, await p.at(), focus); }
    }],
    ['modal>popup>menu blanket presses', ['Modal:2', 'Popup:2'], 'ModalDeep', async (p, is) => {
        await openDeep(p); await p.btn('Popup menu').click(); await p.rest(250);
        const seen = [];
        for (let i = 0; i < 3; i += 1) { await p.mouse.click(8, 400); await p.rest(400); seen.push((await p.layers()).length); }
        is('layers after each press', seen, [2, 1, 0]); is('focus', await p.at(), 'button Open modal');
    }],
    ['modal>popup tooltip escape', ['Tooltip:1,2', 'Popup:2'], 'ModalDeep', async (p, is) => {
        await openDeep(p); await p.keyboard.press('Tab'); await p.keyboard.press('Tab'); await p.rest(250);
        is('at', await p.at(), 'button Tipped'); is('tip', (await p.layers()).some((l) => l.startsWith('tooltip')), true);
        await p.press('Escape'); await p.rest(300); is('layers', await p.layers(), /./); is('focus kept', await p.at(), /Tipped|Open popup/);
    }],
    ['modal section detail + menu escape', ['Section:1,2', 'Modal:2'], 'ModalDeep', async (p, is) => {
        await p.btn('Open modal').click(); await p.btn('More detail').click(); await p.rest(400); await p.btn('Detail menu').click(); await p.rest(250);
        await p.press('Escape'); await p.rest(250); is('menu closed', (await p.layers()).length, 1); is('focus', await p.at(), 'button Detail menu');
        await p.press('Escape'); await p.rest(400); is('detail closed, modal open', [(await p.layers()).length, await p.at()], [1, 'button More detail']);
        await p.press('Escape'); await p.rest(400); is('modal closed', [(await p.layers()).length, await p.at()], [0, 'button Open modal']);
    }],
    ['modal inline message escape', ['InlineMessage:1,2'], 'ModalDeep', async (p, is) => {
        await p.btn('Open modal').click(); await p.btn('About tutors').click(); await p.rest(250); is('focus in', await p.at(), 'button Inside message');
        await p.press('Escape'); await p.rest(250); is('closed one', [(await p.layers()).length, await p.at()], [1, 'button About tutors']);
        await p.btn('About tutors').click(); await p.btn('Tutor').click().catch(() => p.getByRole('combobox', { name: 'Tutor' }).click()); await p.rest(300);
        is('message gave way to select', (await p.layers()).filter((l) => /Tutors/.test(l)).length, 0);
    }],
    ['modal traps tab', ['Modal:3'], 'ModalDeep', async (p, is) => {
        await p.btn('Open modal').click(); await p.rest(300);
        const seen = []; for (let i = 0; i < 16; i += 1) { await p.keyboard.press('Tab'); seen.push(await p.at()); }
        is('never out', seen.filter((s) => /body|Before|After|Open modal/.test(s)), []); is('all reached', new Set(seen).size > 7, true);
    }],
    ['panel>menu, popup>menu escape and press', ['Panel:1,2', 'Popup:1,2'], 'PanelDeep', async (p, is) => {
        await p.btn('Open panel').click(); await p.rest(300); await p.btn('Open popup').click(); await p.rest(200); await p.btn('Popup menu').click(); await p.rest(250);
        const seen = []; for (let i = 0; i < 3; i += 1) { await p.press('Escape'); await p.rest(300); seen.push(`${(await p.layers()).length} ${await p.at()}`); }
        is('escape', seen, ['2 button Popup menu', '1 button Open popup', '0 button Open panel']);
        await p.btn('Open panel').click(); await p.rest(300); await p.btn('Open popup').click(); await p.rest(200); await p.btn('Popup menu').click(); await p.rest(250);
        const press = []; for (let i = 0; i < 3; i += 1) { await p.mouse.click(300, 600); await p.rest(300); press.push((await p.layers()).length); }
        is('press', press, [2, 1, 0]);
    }],
    ['panel>modal escape and confirm', ['Panel:1,2', 'Modal:1,2'], 'PanelDeep', async (p, is) => {
        await p.btn('Open panel').click(); await p.rest(300); await p.btn('Open modal').click(); await p.rest(400); is('safe focus', await p.at(), 'button Keep');
        await p.press('Escape'); await p.rest(400); is('panel stays', [(await p.layers()).length, await p.at()], [1, 'button Open modal']);
        await p.btn('Open modal').click(); await p.rest(300); await p.btn('Remove note').click(); await p.rest(400); is('after confirm', [(await p.layers()).length, await p.at()], [1, 'button Open modal']);
        await p.press('Escape'); await p.rest(300); is('panel closes', [(await p.layers()).length, await p.at()], [0, 'button Open panel']);
    }],
    ['panel>menu row>modal, focus returns to the menu button', ['Panel:1', 'Modal:2'], 'PanelDeep', async (p, is) => {
        await p.btn('Open panel').click(); await p.rest(300); await p.btn('Row actions').click(); await p.rest(200); await p.getByRole('menuitem', { name: 'Remove' }).click(); await p.rest(500); is('safe focus', await p.at(), 'button Keep');
        await p.press('Escape'); await p.rest(500); is('back', [(await p.layers()).length, await p.at()], [1, 'button Row actions']);
        await p.btn('Row actions').focus(); await p.press('Enter'); await p.press('Enter'); await p.rest(500); is('keys open', await p.at(), 'button Keep'); await p.press('Enter'); await p.rest(500); is('keys back', await p.at(), 'button Row actions');
    }],
    ['popups three deep', ['Popup:1,2'], 'PopupsInPopups', async (p, is) => {
        for (const n of ['One', 'Two', 'Three']) { await p.btn(n).click(); await p.rest(250); } await p.btn('Deep menu').click(); await p.rest(250); is('open', (await p.layers()).length, 4);
        const seen = []; for (let i = 0; i < 4; i += 1) { await p.press('Escape'); await p.rest(250); seen.push(`${(await p.layers()).length} ${await p.at()}`); }
        is('escape', seen, ['3 button Deep menu', '2 button Three', '1 button Two', '0 button One']);
        for (const n of ['One', 'Two', 'Three']) { await p.btn(n).click(); await p.rest(250); }
        const press = []; for (let i = 0; i < 3; i += 1) { await p.mouse.click(900, 700); await p.rest(250); press.push((await p.layers()).length); }
        is('press', press, [2, 1, 0]);
    }],
    ['popups three deep, press in the first', ['Popup:2'], 'PopupsInPopups', async (p, is) => {
        for (const n of ['One', 'Two', 'Three']) { await p.btn(n).click(); await p.rest(250); }
        await p.btn('In one').click(); await p.rest(300); is('layers', (await p.layers()).length, /1|2/); is('focus', await p.at(), 'button In one');
    }],
    ['popups three deep, tab away', ['Popup:2,3'], 'PopupsInPopups', async (p, is) => {
        for (const n of ['One', 'Two', 'Three']) { await p.btn(n).focus(); await p.press('Enter'); await p.rest(250); }
        const seen = []; for (let i = 0; i < 8; i += 1) { await p.press('Tab'); seen.push(await p.at()); }
        is('reaches After', seen.includes('button After'), true); is('all closed there', (await p.layers()).length, 0); is('never lost', seen.filter((s) => s === 'body').length < 2, true);
    }],
    ['row menu>modal>removal', ['Modal:2,5'], 'RowMenuModal', async (p, is) => {
        await p.btn('Actions for Bo Reyes').click(); await p.getByRole('menuitem', { name: 'Remove' }).click(); await p.rest(450); await p.press('Escape'); await p.rest(400); is('cancel', await p.at(), 'button Actions for Bo Reyes');
        await p.btn('Actions for Bo Reyes').click(); await p.getByRole('menuitem', { name: 'Remove' }).click(); await p.rest(450); await p.btn('Remove tutor').click(); await p.rest(600); is('once', (await p.ran()).filter((r) => r.startsWith('remove')), ['remove:Bo Reyes']); is('focus after removal (no recovery wired)', await p.at(), /./);
    }],
    ['modal to modal', ['Modal:1,2'], 'ModalToModal', async (p, is) => {
        await p.btn('Start').click(); await p.rest(300); await p.btn('Next').click(); await p.rest(600); is('second shows', await p.layers(), ['dialog Step two']); is('focus in second', await p.at(), /Close|Finish/);
        await p.press('Escape'); await p.rest(500); is('focus at end', await p.at(), 'button Start'); is('page usable', await p.evaluate(() => [document.querySelectorAll('[inert]').length, getComputedStyle(document.documentElement).overflow, document.body.style.overflow]), [0, 'visible', '']);
    }],
    ['modal to modal by keyboard', ['Modal:3'], 'ModalToModal', async (p, is) => {
        await p.btn('Start').focus(); await p.press('Enter'); await p.rest(300); await p.btn('Next').focus(); await p.press('Enter'); await p.rest(600); is('focus in second', await p.at(), /Close|Finish/); await p.btn('Finish').focus(); await p.press('Enter'); await p.rest(500); is('focus at end', await p.at(), 'button Start');
    }],
    ['modal in place', ['Modal:1,2,3'], 'ModalInPlace', async (p, is) => {
        await p.btn('Open in place').click(); await p.rest(400); await p.btn('Open popup').click(); await p.rest(200); await p.btn('Popup menu').click(); await p.rest(200);
        const seen = []; for (let i = 0; i < 3; i += 1) { await p.press('Escape'); await p.rest(400); seen.push(`${(await p.layers()).length} ${await p.at()}`); }
        is('escape', seen, ['2 button Popup menu', '1 button Open popup', '0 button Open in place']);
        await p.btn('Open in place').click(); await p.rest(400); await p.btn('Page after').click(); await p.rest(200); is('page press keeps it', [(await p.layers()).length, await p.at()], [1, 'button Page after']);
        await p.press('Escape'); await p.rest(200); is('escape from the page leaves it', (await p.layers()).length, 1);
        await p.btn('Save').click(); await p.rest(400); is('closed', [(await p.layers()).length, await p.at()], [0, 'button Open in place']);
    }],
    ['command menu everywhere', ['CommandMenu:1,2,3'], 'CommandAnywhere', async (p, is) => {
        await p.getByLabel('Page field').focus(); await p.press('Control+k'); await p.rest(300); is('opens', (await p.layers())[0], /dialog Command menu/); await p.press('Escape'); await p.rest(400); is('back to field', await p.at(), 'input Page field');
        await p.btn('Open popup').click(); await p.rest(200); await p.press('Control+k'); await p.rest(400); is('over popup', (await p.layers()).length >= 2, true); await p.press('Escape'); await p.rest(400); is('popup back', await p.at(), 'button In popup'); is('popup open', (await p.layers()).length, 1); await p.press('Escape'); await p.rest(300);
        await p.btn('Open modal').click(); await p.rest(400); await p.clear(); await p.press('Control+k'); await p.rest(400); is('one modal', (await p.layers()).filter((l) => l.startsWith('dialog')).length, 1);
        await p.press('Escape'); await p.rest(400); is('modal closes', (await p.layers()).length, 0); is('focus', await p.at(), 'button Open modal');
    }],
    ['command menu action opens a modal', ['CommandMenu:1,2'], 'CommandAnywhere', async (p, is) => {
        await p.btn('Open commands').click(); await p.rest(300); await p.keyboard.type('Open a'); await p.rest(150); await p.press('Enter'); await p.rest(700); is('modal shows', await p.layers(), ['dialog Other']); await p.press('Escape'); await p.rest(500); is('focus', await p.at(), 'button Open commands');
    }],
    ['disabled group', ['Popup:1', 'InlineMessage:1', 'Tabs:1', 'Card:1', 'Section:1'], 'DisabledGroup', async (p, is) => {
        for (const b of await p.locator('fieldset button, fieldset [role=tab], fieldset [role=combobox]').all()) { await b.click({ force: true, timeout: 500 }).catch(() => {}); await p.rest(60); }
        is('nothing ran', await p.ran(), []); is('nothing opened', await p.layers(), []);
        await p.evaluate(() => document.activeElement.blur()); await p.press('Tab'); is('skipped', await p.at(), /After|tab/);
    }],
    ['spotlight and menu', ['Spotlight:1,2,5'], 'SpotlightNest', async (p, is) => {
        await p.btn('Show tip').click(); await p.rest(400); is('focus in', await p.at(), /Dismiss/); await p.press('Escape'); await p.rest(400); is('escape', [(await p.layers()).length, await p.at()], [0, 'button Show tip']);
        await p.btn('Show tip').click(); await p.rest(400); await p.btn('Page menu').click(); await p.rest(400); is('press outside', await p.layers(), ['menu Page menu']); await p.press('Escape'); await p.rest(200);
        await p.btn('Show tip').click(); await p.rest(400); await p.btn('Drop target').click(); await p.rest(400); is('target gone: still on screen and focus kept', await p.at(), /Drop target/); await p.press('Escape'); await p.rest(400); is('closes', [(await p.layers()).length, await p.at()], [0, 'button Show tip']);
    }],
    ['in a scroller', ['Popup:1'], 'InScroller', async (p, is) => {
        await p.btn('Scrolled popup').click(); await p.rest(200); is('open', (await p.layers()).length, 1); await p.getByTestId('scroller').evaluate((el) => { el.scrollTop += 60; }); await p.rest(200);
        const gap = await p.evaluate(() => { const a = [...document.querySelectorAll('button')].find((b) => b.textContent === 'Scrolled popup').getBoundingClientRect(); const b = document.querySelector('.plus-popup').getBoundingClientRect(); return Math.min(Math.abs(b.top - a.bottom), Math.abs(a.top - b.bottom)); }); is('follows', gap < 12, true);
        await p.press('Escape'); await p.rest(200); is('focus', await p.at(), 'button Scrolled popup');
    }],
]);
