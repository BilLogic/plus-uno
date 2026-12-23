import { ok, same } from '../lib/harness.mjs';

/* Every small part that opens something, in every place it gets used. */
const OPENERS = {
    menu: { parts: ['DropdownMenu', 'Button'], name: /^Actions/, first: 'Algebra' },
    split: { parts: ['SplitButton', 'IconButton'], name: 'More save options', first: 'Algebra' },
    filter: { parts: ['FilterButton', 'DropdownMenu'], name: /^Status/, first: 'Algebra' },
    status: { parts: ['StatusTag'], name: /^Attendance/, first: 'Present' },
    date: { parts: ['DateTag'], name: /^Due date/, popup: true },
    tags: { parts: ['TagGroup', 'Tag'], name: /more tags?$/, first: 'Chemistry' },
    avatars: { parts: ['AvatarGroup', 'Avatar'], name: /more (people|person)$/, first: 'Priya Nair' },
};
const NESTS = ['', 'modal', 'panel', 'popup', 'cell', 'accordion', 'scroll', 'modal.accordion.cell', 'panel.accordion.scroll', 'popup.scroll', 'modal.scroll.cell'];
const holds = (nest) => /^(modal|panel|popup)/.test(nest);

const enter = async (t, nest) => {
    if (holds(nest)) { await t.button('Open container').click(); await t.button('Before').waitFor(); await t.wait(150); }
    await t.clear();
};
const trigger = (t, o) => t.page.getByRole('button', { name: o.name }).first();
const isOpen = (t, o) => trigger(t, o).getAttribute('aria-expanded').then((v) => v === 'true');
const settled = (t) => t.wait(180);
const containerIsOpen = (t) => t.button('Before').isVisible();
const openIt = async (t, o, how = 'key') => {
    if (how === 'key') { await trigger(t, o).focus(); await t.key('Enter'); } else await trigger(t, o)[how]();
    await settled(t);
    ok(await isOpen(t, o), `did not open by ${how}`);
};

/* Small parts with no popup of their own: act by key and by tap in each place, and Escape still belongs to the container. */
const ACTS = {
    toggles: { parts: ['ToggleGroup', 'Toggle'], find: (t) => t.button('Bold'), said: 'value Bold' },
    tracker: { parts: ['ProgressTracker'], find: (t) => t.page.getByRole('button', { name: /Plan/ }), said: 'step plan' },
    dots: { parts: ['ProgressIndicator'], find: (t) => t.button('Two'), said: 'dot 1' },
    removable: { parts: ['TagGroup', 'Tag'], find: (t) => t.button('Remove Drama'), said: 'remove Drama' },
    cropper: { parts: ['ImageCropper'], find: (t) => t.button('Reset') },
};
const QUIET = Object.entries(ACTS).flatMap(([part, a]) => NESTS.flatMap((nest) => [['key', undefined], ['tap', { viewport: { width: 375, height: 740 }, touch: true }], ['click', { zoom: 2 }]].map(([how, opts]) => ({
    parts: a.parts, ways: { key: [1, 2, 3], tap: [1, 8], click: [1, 8] }[how], at: `bench:part=${part}&in=${nest}`, opts, name: `acts once by ${how === 'click' ? 'click at 200% zoom' : how}, and Escape is the container's, in ${nest || 'page'}`,
    run: async (t) => {
        await enter(t, nest); await t.wait(200); await t.clear();
        if (how === 'key') { await a.find(t).focus(); await t.key('Enter'); } else await a.find(t)[how]();
        await t.wait(100); if (a.said) same((await t.log()).filter((x) => !x.startsWith('change')), [a.said], 'actions');
        if (holds(nest)) { ok(await containerIsOpen(t), 'the container closed'); await t.key('Escape'); await t.wait(400); ok(!(await containerIsOpen(t)), 'Escape did not close the container'); same(await t.focus(), 'Open container', 'focus after'); }
    },
}))));

export default Object.entries(OPENERS).flatMap(([part, o]) => NESTS.flatMap((nest) => {
    const base = { parts: o.parts, at: `bench:part=${part}&in=${nest}` };
    const where = nest || 'page';
    const probe = (ways, name, run, extra) => ({ ...base, ...extra, ways, name: `${name}, in ${where}`, run: async (t) => { await enter(t, nest); await run(t); } });
    return [
        probe([1, 2, 3], 'Escape closes one layer and focus goes back', async (t) => {
            await openIt(t, o);
            ok(await t.focus() !== 'body', 'focus is on nothing while open');
            await t.key('Escape'); await settled(t);
            ok(!(await isOpen(t, o)), 'still open after Escape');
            if (holds(nest)) ok(await containerIsOpen(t), 'one Escape closed the container too');
            ok(await trigger(t, o).evaluate((el) => el === document.activeElement), `focus went to "${await t.focus()}"`);
            if (holds(nest)) { await t.key('Escape'); await t.wait(400); ok(!(await containerIsOpen(t)), 'the second Escape did not close the container'); same(await t.focus(), 'Open container', 'focus after the container closed'); }
        }),
        probe([1, 2], 'an outside press closes one layer', async (t) => {
            await openIt(t, o, 'click');
            const box = await t.page.locator('[data-bench=inner]').boundingBox();
            // Beside the content, clear of the open popup.
            await t.page.mouse.click(box.x + box.width - 2, box.y + 4); await settled(t);
            ok(!(await isOpen(t, o)), 'still open after a press outside');
            if (holds(nest)) ok(await containerIsOpen(t), 'one press closed the container too');
        }),
        probe([2, 3], 'Tab leaves and closes it, with no trap', async (t) => {
            await openIt(t, o);
            for (let i = 0; i < (o.popup ? 12 : 1) && await isOpen(t, o); i += 1) { await t.key('Tab'); await t.wait(60); }
            await settled(t);
            ok(!(await isOpen(t, o)), 'still open after Tab');
            ok(await t.focus() !== 'body', 'Tab left focus on nothing');
        }),
        probe([2, 5], 'its trigger is removed while open', async (t) => {
            await openIt(t, o);
            await t.set({ gone: true }); await t.wait(300);
            same(await t.page.locator('[role=menu]:visible, [role=dialog][popover]:visible').filter({ hasText: o.first ?? 'November' }).count(), 0, 'popups left behind');
            if (holds(nest)) { ok(await containerIsOpen(t), 'the container closed with it'); await t.key('Escape'); await t.wait(400); ok(!(await containerIsOpen(t)), 'Escape no longer closes the container'); } else { await t.key('Tab'); ok(await t.focus() !== 'body', 'Tab goes nowhere'); }
        }),
        probe([4], 'open and close fast ends in one state', async (t) => {
            for (let i = 0; i < 6; i += 1) await trigger(t, o).click({ delay: 0, force: true });
            await t.wait(350);
            const opened = await isOpen(t, o);
            const shown = await t.page.locator('[role=menu]:visible, [popover]:popover-open').filter({ hasText: o.first ?? 'November', hasNotText: 'Plain text to press on' }).count() > 0;
            same(shown, opened, 'what is on screen against aria-expanded');
            if (opened) { await t.key('Escape'); await settled(t); ok(!(await isOpen(t, o)), 'stuck open'); }
            if (holds(nest)) ok(await containerIsOpen(t), 'the container closed');
        }),
        probe([8], 'by touch at 375', async (t) => {
            await openIt(t, o, 'tap');
            const pop = t.page.locator('[role=menu]:visible, [popover]:popover-open').filter({ hasText: o.first ?? 'November', hasNotText: 'Plain text to press on' }).last();
            const box = await pop.boundingBox();
            ok(box.x >= 0 && box.x + box.width <= 376, `popup runs off the screen: ${box.x} to ${box.x + box.width}`);
            await trigger(t, o).tap({ force: true }); await settled(t);
            ok(!(await isOpen(t, o)), 'a second tap did not close it');
        }, { opts: { viewport: { width: 375, height: 740 }, touch: true } }),
        ...(o.first ? [probe([3], 'arrows, Home, End and typing ahead', async (t) => {
            await openIt(t, o); same(await t.focus(), o.first, 'first row');
            await t.key('End'); const last = await t.focus(); ok(last !== o.first, 'End did not move'); await t.key('Home'); same(await t.focus(), o.first, 'Home');
            await t.key('ArrowDown'); ok(await t.focus() !== o.first, 'ArrowDown did not move'); ok(await t.seesFocus() || await t.page.evaluate(() => getComputedStyle(document.activeElement).backgroundColor !== 'rgba(0, 0, 0, 0)'), 'nothing shows where the keyboard is');
            await t.key('Home'); await t.page.keyboard.type(last.slice(0, 3)); await t.wait(50); same(await t.focus(), last, 'typing ahead');
        })] : []),
    ];
}).concat([
    { parts: o.parts, ways: [1, 9], name: 'a disabled fieldset around it', at: `bench:part=${part}&in=fieldset`, run: async (t) => {
        await trigger(t, o).click({ force: true, timeout: 1000 }).catch(() => {}); await settled(t);
        ok(await trigger(t, o).getAttribute('aria-expanded') !== 'true', 'opened by a click');
        const before = await t.log(); const entry = (await t.snapshot()).find((e) => e.actions?.includes('open') || e.actions?.includes('setOpen'));
        if (entry) { await t.act({ ref: entry.ref, action: entry.actions.includes('open') ? 'open' : 'setOpen', args: entry.actions.includes('open') ? [] : [true] }); await settled(t); ok(await trigger(t, o).getAttribute('aria-expanded') !== 'true', 'an agent opened it'); same(await t.log(), before, 'what the page heard'); }
    } },
    { parts: o.parts, ways: [5], name: 'becomes disabled while open', at: `bench:part=${part}&in=`, run: async (t) => {
        if (part === 'avatars') return;
        await openIt(t, o); await t.set({ disabled: true }); await t.wait(300);
        const opened = await isOpen(t, o);
        if (opened) { await t.key('Escape'); await settled(t); ok(!(await isOpen(t, o)), 'stuck open'); }
        ok(await t.page.locator('[role=menu]:visible').count() === 0, 'menu left on screen');
        await t.set({ disabled: false }); await t.wait(200);
        ok(!(await isOpen(t, o)), 'opened again by itself once enabled');
    } },
    { parts: o.parts, ways: [8], name: 'at 200% zoom, in modal', at: `bench:part=${part}&in=modal`, opts: { zoom: 2 }, run: async (t) => {
        await enter(t, 'modal'); await openIt(t, o, 'click'); const box = await t.page.locator('[role=menu]:visible, [popover]:popover-open').filter({ hasText: o.first ?? 'November', hasNotText: 'Plain text to press on' }).last().boundingBox();
        ok(box.x >= 0 && box.y >= -1 && box.x + box.width <= 641 && box.y + box.height <= 451, `popup is off the screen: ${JSON.stringify(box)}`);
    } },
])).concat(QUIET);
