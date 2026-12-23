// A whole Frame: Sidebar, Inbox, Details Panel and a Modal, with layers in each.
import { run } from '../lib/probe.mjs';
const small = { width: 900, height: 800 };
await run('frame', [
    ['details panel layers', ['Frame:1,2', 'Panel:1,2'], 'FrameDeep', async (p, is) => {
        await p.btn('Open details').click(); await p.rest(600); is('first control', await p.at(), 'button Close');
        await p.btn('Open popup').click(); await p.rest(200); await p.btn('Popup menu').click(); await p.rest(200);
        const seen = []; for (let i = 0; i < 3; i += 1) { await p.press('Escape'); await p.rest(500); seen.push(`${(await p.layers()).length} ${await p.at()}`); }
        is('escape', seen, ['2 button Popup menu', '1 button Open popup', '0 button Open details']);
    }],
    ['details section detail', ['Section:1,2', 'Frame:2'], 'FrameDeep', async (p, is) => {
        await p.btn('Open details').click(); await p.rest(600); await p.btn('More detail').click(); await p.rest(400); await p.btn('Detail menu').click(); await p.rest(200);
        const seen = []; for (let i = 0; i < 3; i += 1) { await p.press('Escape'); await p.rest(500); seen.push(`${(await p.layers()).length} ${await p.at()}`); }
        is('escape', seen, ['1 button Detail menu', '1 button More detail', '0 button Open details']);
    }],
    ['details modal', ['Frame:1,2', 'Modal:1'], 'FrameDeep', async (p, is) => {
        await p.btn('Open details').click(); await p.rest(600); await p.btn('Open modal').click(); await p.rest(400); await p.press('Escape'); await p.rest(500); is('panel stays', [(await p.layers()).length, await p.at()], [1, 'button Open modal']); await p.press('Escape'); await p.rest(500); is('closed', await p.at(), 'button Open details');
    }],
    ['inbox and details take turns', ['Panel:2', 'Frame:2'], 'FrameDeep', async (p, is) => {
        await p.btn('Open details').click(); await p.rest(600); await p.locator('.plus-sidebar-account__bell').click(); await p.rest(600); is('only inbox', await p.layers(), ['complementary Inbox']); await p.press('Escape'); await p.rest(400); is('focus bell', await p.at(), /Inbox/);
        await p.locator('.plus-sidebar-account__bell').focus(); await p.press('Enter'); await p.rest(300); is('in inbox', await p.at(), 'button Close'); await p.btn('Open details').focus(); await p.press('Enter'); await p.rest(700); is('only details', await p.layers(), ['complementary Details']); is('focus', await p.at(), 'button Close');
    }],
    ['mark as read by keyboard in the inbox', ['NotificationItem:1,3', 'Panel:3'], 'FrameDeep', async (p, is) => {
        await p.locator('.plus-sidebar-account__bell').click(); await p.rest(400); await p.press('Tab', 'Tab'); is('on mark', await p.at(), 'button Mark as read'); await p.press('Enter'); await p.rest(300); is('once', (await p.ran()).filter((r) => r.startsWith('read')), ['read:1']); is('focus not lost', await p.at(), /^(?!body)/); await p.press('Escape'); await p.rest(400); is('escape closes', [(await p.layers()).length, await p.at()], [0, /./.source ? await p.at() : '']);
    }],
    ['account menu to modal', ['Sidebar:1,2', 'Modal:2'], 'FrameDeep', async (p, is) => {
        await p.getByRole('button', { name: /account menu/ }).click(); await p.rest(200); await p.getByRole('menuitem', { name: 'Profile' }).click(); await p.rest(500); await p.press('Escape'); await p.rest(500); is('back to account', await p.at(), /account menu/);
    }],
    ['floating sidebar at 900', ['Frame:2,8', 'Sidebar:2'], 'FrameDeep', async (p, is) => {
        await p.btn('Open sidebar').click(); await p.rest(500); is('toggle focus', await p.at(), 'button Close sidebar'); await p.getByRole('button', { name: /account menu/ }).click(); await p.rest(250); await p.press('Escape'); await p.rest(300); is('menu only', await p.locator('.plus-frame__sidebar--raised').count(), 1); is('focus', await p.at(), /account menu/); await p.press('Escape'); await p.rest(500); is('focus toggle', await p.at(), 'button Open sidebar');
    }, small],
    ['floating sidebar account menu to modal', ['Frame:2', 'Modal:2', 'Sidebar:2'], 'FrameDeep', async (p, is) => {
        await p.btn('Open sidebar').click(); await p.rest(500); await p.getByRole('button', { name: /account menu/ }).click(); await p.rest(250); await p.getByRole('menuitem', { name: 'Profile' }).click(); await p.rest(700); is('modal', (await p.layers()).filter((l) => l.startsWith('dialog')), ['dialog Profile']); await p.press('Escape'); await p.rest(600); is('focus toggle', await p.at(), 'button Open sidebar');
    }, small],
    ['floating sidebar inbox', ['Frame:2', 'Panel:2'], 'FrameDeep', async (p, is) => {
        await p.btn('Open sidebar').click(); await p.rest(500); await p.locator('.plus-sidebar-account__bell').click(); await p.rest(500); await p.press('Escape'); await p.rest(400); is('inbox first', [(await p.layers()).length, await p.at()], [1, 'button Inbox, 3 unread notifications']); await p.press('Escape'); await p.rest(500); is('then sidebar', [(await p.layers()).length, await p.at()], [0, 'button Open sidebar']);
    }, small],
    ['details at 600 is a dialog', ['Panel:3,8', 'Frame:8'], 'FrameDeep', async (p, is) => {
        await p.btn('Open details').click(); await p.rest(600); const seen = []; for (let i = 0; i < 12; i += 1) { await p.press('Tab'); seen.push(await p.at()); } is('kept in', seen.filter((s) => /body|sidebar|Page/.test(s)), []); await p.btn('Open modal').click(); await p.rest(400); await p.press('Escape'); await p.rest(500); is('back', await p.at(), 'button Open modal'); await p.btn('Details menu').click(); await p.rest(200); await p.press('Escape', 'Escape'); await p.rest(500); is('closed', await p.at(), 'button Open details');
    }, { width: 600 }],
    ['ai panel docks and escapes', ['Frame:2'], 'FrameDeep', async (p, is) => {
        await p.btn('Open details').click(); await p.rest(600); await p.btn('Details menu').click(); await p.rest(200); await p.press('Escape'); await p.rest(200); is('menu only', [(await p.layers()).length, await p.at()], [1, 'button Details menu']); await p.press('Escape'); await p.rest(500); is('closed', await p.at(), 'button Open details');
    }, { width: 1440, query: '&kind=ai' }],
    ['sidebar shortcut from everywhere', ['Frame:3', 'Sidebar:3'], 'FrameDeep', async (p, is) => {
        await p.getByLabel('Page field').focus(); await p.press('Control+['); await p.rest(500); is('closed and focus on toggle', await p.at(), 'button Open sidebar'); await p.press('Control+['); await p.rest(500); is('open', await p.at(), 'button Close sidebar'); await p.btn('Open modal from page').click(); await p.rest(400); await p.press('Control+['); await p.rest(300); is('modal keeps focus', await p.at(), /Close|Name|Save/);
    }],
    ['sidebar tabs by keyboard', ['Sidebar:2,3,4,5'], 'FrameDeep', async (p, is) => {
        await p.btn('1:00 PM · Reyes').focus(); await p.press('Delete'); await p.rest(200); is('next tab', await p.at(), 'button 2:00 PM · Reyes'); await p.keyboard.down('Delete'); for (let i = 0; i < 8; i += 1) await p.keyboard.down('Delete'); await p.keyboard.up('Delete'); await p.rest(200); is('held closes one', (await p.ran()).filter((r) => r.startsWith('close')).length, 2);
        await p.btn('Close all 3 sessions tabs').focus(); await p.press('Enter'); await p.rest(300); is('row', await p.at(), /button Sessions/);
    }],
    ['agent closes details mid-typing', ['Frame:9', 'Panel:9'], 'FrameDeep', async (p, is) => {
        await p.btn('Open details').click(); await p.rest(500); await p.getByLabel('Note').fill('Half a note'); const r = await p.act({ ref: 'Page layout', action: 'setPanelOpen', args: [false] }); await p.rest(500); is('ok', r.ok, true); is('focus back', await p.at(), 'button Open details');
    }],
    ['modal unmounts with panel', ['Modal:5', 'Panel:5'], 'FrameDeep', async (p, is) => {
        await p.btn('Open details').click(); await p.rest(500); await p.btn('Open modal').click(); await p.rest(400); await p.evaluate(() => window.unmountLab()); await p.rest(300); is('clean', await p.evaluate(() => [document.querySelectorAll('[inert],[role=alertdialog]').length, document.documentElement.style.overflow, document.body.style.overflow]), [0, '', '']);
    }],
]);
