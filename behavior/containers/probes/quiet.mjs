// The parts with little to press: changed while in use, pressed fast, given long words, and read by an agent.
import { run } from '../lib/probe.mjs';
const LONG = `${'Supervision '.repeat(40)}${'x'.repeat(90)}`;
const wide = (p) => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
await run('quiet', [
    ['changed under focus', ['Card:5', 'Page:5,10', 'Link:5', 'SectionMessage:5', 'EmptyState:5,10', 'Banner:5'], 'QuietParts', async (p, is) => {
        await p.btn('In card').focus(); await p.set({ card: 'New name', extra: true, banner: 2 }); await p.rest(200); is('card keeps focus', await p.at(), 'button In card'); await p.press('Tab'); is('new control is next', await p.at(), 'button Extra');
        await p.getByRole('link', { name: 'Next page' }).focus(); await p.set({ link: 'Last page' }); await p.rest(200); is('link keeps focus', await p.at(), 'a Last page');
        await p.btn('Fix it').focus(); await p.set({ appearance: 'error', words: 'Changed' }); await p.rest(200); is('message keeps focus', await p.at(), 'button Fix it');
        await p.btn('Add').focus(); await p.set({ words: 'Again' }); await p.rest(200); is('empty state keeps focus', await p.at(), 'button Add');
        is('one h1, one main', [await p.getByRole('heading', { level: 1 }).count(), await p.getByRole('main').count() <= 1], [1, true]);
    }],
    ['breadcrumb rushed', ['Breadcrumb:4', 'Link:4'], 'QuietParts', async (p, is) => {
        const more = p.btn('Show hidden levels'); for (let i = 0; i < 9; i += 1) await more.click(); await p.rest(500); is('nine presses end open', (await p.layers()).length, 1);
        await p.press('Escape'); await p.rest(400); is('closed and back', [(await p.layers()).length, await p.at()], [0, 'button Show hidden levels']); await more.click(); await p.rest(250); await p.clear();
        const b = await p.getByRole('menuitem', { name: 'A' }).boundingBox(); await p.mouse.dblclick(b.x + 10, b.y + 8); await p.rest(400); is('a double click opens one level', (await p.ran()).filter((r) => r.startsWith('crumb')), ['crumb:A']);
    }],
    ['long words', ['InlineMessage:6', 'SectionMessage:6', 'Spotlight:6', 'Banner:6', 'Link:6', 'EmptyState:6'], 'QuietParts', async (p, is) => {
        await p.set({ words: LONG, link: LONG }); await p.rest(300); is('page does not scroll sideways', await wide(p), true);
        await p.btn('Why').click(); await p.rest(300); is('popup on screen', await p.btn('Reason').isVisible(), true); await p.btn('Reason').scrollIntoViewIfNeeded(); is('its control is reachable', await p.btn('Reason').evaluate((el) => { const r = el.getBoundingClientRect(); return r.bottom <= innerHeight && r.right <= innerWidth; }), true); await p.press('Escape'); await p.rest(300);
        await p.btn('Target').click(); await p.rest(500); is('spotlight action reachable', await p.btn('Got it').evaluate((el) => { const r = el.getBoundingClientRect(); return r.bottom <= innerHeight && r.right <= innerWidth && r.top >= 0; }), true);
    }],
    ['long words on a phone', ['Banner:8', 'EmptyState:8', 'Page:8'], 'QuietParts', async (p, is) => { await p.setViewportSize({ width: 375, height: 700 }); await p.set({ words: 'Supervision '.repeat(40), link: 'Supervision '.repeat(12) }); await p.rest(400); is('page does not scroll sideways', await wide(p), true); await p.btn('Add').click(); is('still pressable', await p.at(), 'button Add'); }],
    ['agent reads and leaves alone', ['Page:9', 'Banner:9', 'EmptyState:9'], 'QuietParts', async (p, is) => { await p.btn('In card').focus(); const all = await p.snap(); is('has entries', all.length > 0, true); is('person keeps focus', await p.at(), 'button In card'); }],
    ['dialog drawn on a page, touched', ['Dialog:8'], 'PartsInModal', async (p, is) => { await p.setViewportSize({ width: 375, height: 700 }); await p.btn('Open modal').click(); await p.rest(500); is('fits', await wide(p), true); }],
    ['section says its count and its state', ['Section:10'], 'SectionLab', async (p, is) => { is('count is a status', await p.getByRole('status').filter({ hasText: '3 of 12' }).count(), 1); is('shut', await p.btn('More').getAttribute('aria-expanded'), 'false'); await p.btn('More').click(); await p.rest(400); is('open', await p.btn('More').getAttribute('aria-expanded'), 'true'); is('heading', await p.getByRole('heading', { name: 'Tutors' }).count(), 1); }],
]);
