import { FILL_IN, MONDAY, button, calls, expect, flags, focus, wait } from '../scripts/lib.mjs';

export const title = 'Layers, large lists, and rows that change underneath';

const dialogs = (page) => page.locator('[role="dialog"], [role="alertdialog"]').count();
const inbox = (page) => page.locator('[data-testid="home-inbox"]').count();
const openReason = async (page) => {
    await button(page, MONDAY).click();
    await wait(page, 300);
    await page.getByRole('menuitem', { name: 'Call off this session' }).click();
    await wait(page, 500);
    await page.getByRole('combobox', { name: /Reason/ }).click();
    await wait(page, 300);
};
const NEXT = { probe: { props: { range: 'next' } } };

export const checks = {
    'Escape in Reason closes its list, then the Modal': async (open) => {
        const page = await open('sessions', NEXT);
        await openReason(page);
        await page.keyboard.press('Escape');
        await wait(page, 300);
        expect(await dialogs(page) === 1 && !(await page.getByRole('listbox').count()), 'one Escape closed both, or neither');
        await page.keyboard.press('Escape');
        await wait(page, 600);
        expect(!(await dialogs(page)) && /More actions/.test(await focus(page)), await focus(page));
    },
    'a press outside closes the list and keeps the Modal': async (open) => {
        const page = await open('sessions', NEXT);
        await openReason(page);
        await page.mouse.click(20, 850);
        await wait(page, 400);
        expect(await dialogs(page) === 1 && !(await page.getByRole('listbox').count()), 'one press closed both, or neither');
    },
    'Tab stays in the call-off Modal, and the page behind holds still': async (open) => {
        const page = await open('sessions', { height: 600, ...NEXT });
        await button(page, MONDAY).click();
        await wait(page, 300);
        await page.getByRole('menuitem', { name: 'Call off this session' }).click();
        await wait(page, 500);
        for (let i = 0; i < 12; i += 1) {
            await page.keyboard.press('Tab');
            expect(await page.evaluate(() => Boolean(document.activeElement.closest('[role="dialog"]'))), `Tab reached ${await focus(page)}`);
        }
        const tops = () => page.evaluate(() => [...document.querySelectorAll('*')].map((el) => el.scrollTop).filter(Boolean).join());
        const before = await tops();
        await page.mouse.move(720, 560);
        await page.mouse.wheel(0, 500);
        await wait(page, 400);
        expect(await tops() === before, 'the page scrolled behind the Modal');
    },
    'a Flag over a Modal: Escape in the Modal closes the Modal only': async (open) => {
        const page = await open('sessions');
        await button(page, FILL_IN).click();
        await wait(page, 300);
        await button(page, 'Add to calendar').click();
        await wait(page, 500);
        await page.keyboard.press('Escape');
        await wait(page, 500);
        expect(!(await dialogs(page)) && /You're on/.test(await flags(page)), `dialogs ${await dialogs(page)}, Flag "${await flags(page)}"`);
        expect(/Add to calendar/.test(await focus(page)), await focus(page));
    },
    'Inbox with the account menu open: one Escape, one thing': async (open) => {
        const page = await open('home');
        await button(page, /^Inbox/).click();
        await wait(page, 500);
        await button(page, /account menu/).click();
        await wait(page, 400);
        await page.keyboard.press('Escape');
        await wait(page, 400);
        expect(!(await page.getByRole('menu').count()) && await inbox(page) === 1, 'Escape closed both, or neither');
        await page.keyboard.press('Escape');
        await wait(page, 400);
        expect(!(await inbox(page)), 'the second Escape left the Inbox open');
    },
    'the floating Sidebar at 900: Inbox over it, one Escape each': async (open) => {
        const page = await open('home', { width: 900 });
        const opener = page.getByRole('button', { name: 'Open sidebar' });
        if (await opener.count()) await opener.click();
        await wait(page, 500);
        await button(page, /^Inbox/).click();
        await wait(page, 500);
        expect(await inbox(page) === 1, 'the Inbox did not open');
        await page.keyboard.press('Escape');
        await wait(page, 500);
        expect(!(await inbox(page)), 'Escape did not close the Inbox');
        expect(!/page body/.test(await focus(page)), await focus(page));
    },
    'the certificate: Escape and a press outside close it, focus goes back': async (open) => {
        const page = await open('home-certificate');
        for (const close of [() => page.keyboard.press('Escape'), () => page.mouse.click(5, 5)]) {
            await button(page, 'Claim certificate').click();
            await wait(page, 500);
            await close();
            await wait(page, 500);
            expect(!(await dialogs(page)) && /Claim certificate/.test(await focus(page)), await focus(page));
        }
    },
    '400 open sessions: sort, page, take': async (open) => {
        const page = await open('sessions');
        await page.evaluate(() => {
            const data = window.SESSIONS_PAGE.open;
            const rows = Array.from({ length: 400 }, (_, i) => ({ ...data.open[0], id: `many-${i}`, school: `School ${String(i).padStart(3, '0')}${i % 7 ? '' : ' with a very long name that goes on past its column'}` }));
            data.open = rows;
            data.all = rows;
            window.setProps({});
        });
        await page.getByRole('button', { name: /^School/ }).first().click();
        await page.getByRole('navigation', { name: 'Open to you pages' }).getByRole('button', { name: /next/i }).click();
        await wait(page, 300);
        await button(page, 'Take session, School 004, Fri, Nov 20').click();
        await wait(page, 400);
        expect((await calls(page, 'onTakeSession'))[0]?.id === 'many-4', 'the wrong one');
        expect(await button(page, 'Take session, School 005, Fri, Nov 20').isVisible(), 'the page or the sort went');
    },
    'the row with focus is taken by someone else: focus moves to the next row\'s first cell': async (open) => {
        const page = await open('sessions');
        await button(page, FILL_IN).focus();
        await page.evaluate(() => {
            const data = window.SESSIONS_PAGE.open;
            data.open = data.open.slice(1);
            window.setProps({});
        });
        await wait(page, 500);
        expect(/^td "Wed, Nov 25"/.test(await focus(page)), await focus(page));
    },
    'a list sorted under a focused button keeps focus on that button': async (open) => {
        const page = await open('sessions');
        await button(page, FILL_IN).focus();
        await page.evaluate(() => window.agent.act({ steps: [{ ref: 'Open to you', action: 'setSort', args: ['school', 'ascending'] }] }));
        await wait(page, 300);
        expect(/Take session, Lincoln/.test(await focus(page)), await focus(page));
    },
};
