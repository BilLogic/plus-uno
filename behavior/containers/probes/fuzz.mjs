// Presses keys and buttons at random across the deep pages, from a seed, and checks what must always hold. node fuzz.mjs [seeds] [first seed] [page]
import { launch, openPage, startServer } from '../lib/harness.mjs';
const [seeds, first, only] = [Number(process.argv[2] ?? 6), Number(process.argv[3] ?? 1), process.argv[4]];
const STEPS = 45;
const PAGES = [['ModalDeep'], ['PanelDeep'], ['PopupsInPopups'], ['FrameDeep', { width: 1440 }], ['FrameDeep', { width: 900 }], ['FrameDeep', { width: 600 }], ['FrameDeep', { width: 1440, query: '&kind=ai' }], ['ModalInPlace'], ['SpotlightNest'], ['CommandAnywhere']].filter(([n]) => !only || n === only);
const random = (seed) => () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const state = (page) => page.evaluate(() => {
    const at = document.activeElement;
    const modal = [...document.querySelectorAll('[aria-modal="true"]')].filter((el) => el.checkVisibility() && !el.hasAttribute('data-ending-style')).at(-1);
    const shown = at && at !== document.body && at.checkVisibility({ visibilityProperty: true });
    return {
        focus: !at || at === document.body ? 'body' : `${at.getAttribute('role') ?? at.tagName.toLowerCase()} ${(at.getAttribute('aria-label') ?? at.textContent).replace(/[\s\u200b]+/g, ' ').trim().slice(0, 30)}`,
        hiddenFocus: Boolean(at && at !== document.body && (!shown || at.closest('[inert]'))),
        behind: Boolean(modal && at !== document.body && !modal.contains(at) && !at.closest('[popover], .plus-flag, .plus-popup, .plus-dropdown-menu')),
        inert: document.querySelectorAll('[inert]:not([aria-hidden="true"])').length > 0 && !modal,
        locked: !modal && getComputedStyle(document.documentElement).overflow === 'hidden',
    };
});
const stop = await startServer(); const browser = await launch(); const found = new Map(); let steps = 0;
const jobs = []; for (const [name, options] of PAGES) for (let i = 0; i < seeds; i += 1) jobs.push([name, options, first + i]);
const work = async () => { while (jobs.length) {
    const [name, options, seed] = jobs.shift(); const next = random(seed * 7919); const page = await openPage(browser, name, options); const trail = [];
    const note = (what) => { const key = `${name}${options?.width ?? ''}${options?.query ?? ''}: ${what}`; if (!found.has(key)) { found.set(key, { count: 0 }); console.log(`${key}\n     seed ${seed}: ${trail.slice(-7).join(' · ')}`); } found.get(key).count += 1; };
    try { for (let i = 0; i < STEPS; i += 1) {
        const r = next(); let act; const before = (await page.layers()).filter((l) => !l.startsWith('tooltip')); let byKey = true;
        if (r < 0.34) { act = 'Tab'; await page.keyboard.press('Tab'); } else if (r < 0.42) { act = 'Shift+Tab'; await page.keyboard.press('Shift+Tab'); } else if (r < 0.62) { act = 'Enter'; await page.keyboard.press('Enter'); } else if (r < 0.66) { act = 'Space'; await page.keyboard.press(' '); } else if (r < 0.72) { act = 'ArrowDown'; await page.keyboard.press('ArrowDown'); } else if (r < 0.85) { act = 'Escape'; await page.keyboard.press('Escape'); } else {
            byKey = false; const all = await page.locator('button:visible, [role=menuitem]:visible, [role=tab]:visible, a:visible').all(); const el = all[Math.floor(next() * all.length)]; if (!el) continue; act = `click ${(await el.evaluate((e) => (e.getAttribute('aria-label') ?? e.textContent).trim().slice(0, 25)).catch(() => '?'))}`; await el.click({ timeout: 250 }).catch(() => { act += ' (blocked)'; });
        }
        trail.push(act); steps += 1; await page.rest(330);
        const after = (await page.layers()).filter((l) => !l.startsWith('tooltip')); let now = await state(page);
        // A closing layer still holds the page for a moment: look again before calling it trouble.
        if (now.inert || now.locked || now.hiddenFocus || now.behind || now.focus === 'body') { await page.rest(700); now = await state(page); }
        // The Command menu is a dialog and its list: one layer.
        if (act === 'Escape' && before.length - after.length > 1 && !before.some((layer) => /Command menu/.test(layer))) note(`one Escape closed ${before.length - after.length}: [${before.join(' | ')}] left [${after.join(' | ')}]`);
        if (now.hiddenFocus) note(`focus on something hidden: ${now.focus}`);
        if (now.behind) note(`focus behind a modal: ${now.focus}`);
        if (now.inert) note('page left inert'); if (now.locked) note('scrolling left locked');
        if (byKey && now.focus === 'body' && !/Tab/.test(act) && i > 0 && trail.lastFocus !== 'body') note(`${act} on "${trail.lastFocus}" lost focus`);
        trail.lastFocus = now.focus;
    } } catch (error) { note(`stopped: ${error.message.slice(0, 120)}`); }
    [...new Set(page.said)].forEach((line) => note(`says ${line.slice(0, 200)}`)); await page.context().close();
} };
await Promise.all([work(), work(), work()]); await browser.close(); stop();
for (const [what, { count }] of found) if (count > 1) console.log(`${count}x ${what}`);
console.log(`${steps} steps, ${found.size} kinds of trouble`);
