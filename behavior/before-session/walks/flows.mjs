import { FILL_IN, MONDAY, act, allow, button, callOff, calls, expect, flags, focus, nav, row, wait } from '../scripts/lib.mjs';

export const title = 'Every Flow in scope, start to finish';

const PHONE = { width: 375, height: 760, touch: true };
const key = async (page, ...keys) => {
    for (const k of keys) {
        await page.keyboard.press(k);
        await wait(page, 300);
    }
};
/** Tab until the focused thing's name matches. */
const tabTo = async (page, name, limit = 60) => {
    for (let i = 0; i < limit; i += 1) {
        await page.keyboard.press('Tab');
        if (name.test(await focus(page))) return;
    }
    expect(false, `Tab never reached ${name}`);
};
const tap = async (locator) => {
    await locator.scrollIntoViewIfNeeded();
    await locator.tap();
    await wait(locator.page(), 500);
};
const at = async (page, name, what) => {
    const now = await focus(page);
    expect(name.test(now), `${what}: focus is on ${now}`);
};

export const checks = {
    'Pick up a fill-in, keyboard': async (open) => {
        const page = await open('sessions');
        await tabTo(page, /Take session, Lincoln/);
        await key(page, 'Enter');
        expect(/You're on Lincoln Middle/.test(await flags(page)), await flags(page));
        await at(page, /Undo/, 'after the take');
        await key(page, 'Enter');
        await at(page, /Take session, Lincoln/, 'after Undo');
    },
    'Pick up a fill-in, touch at 375': async (open) => {
        const page = await open('sessions', PHONE);
        await tap(button(page, FILL_IN));
        expect((await calls(page, 'onTakeSession')).length === 1 && /You're on/.test(await flags(page)), await flags(page));
    },
    'Find another fill-in when someone took mine first, keyboard': async (open) => {
        const page = await open('sessions', { probe: { props: { state: 'takenFirst' } } });
        await tabTo(page, /Take session, Lincoln/);
        await key(page, 'Enter');
        expect(/just taken/.test(await flags(page)), await flags(page));
        await key(page, 'F6');
        await tabTo(page, /See Open to you/, 4);
        await key(page, 'Enter');
        await at(page, /Take session/, 'after See Open to you');
    },
    'Sign up for a weekly slot, keyboard': async (open) => {
        const page = await open('sessions');
        await tabTo(page, /Sign up, Westview/);
        await key(page, 'Enter');
        await at(page, /Not now/, 'the Modal opened');
        await tabTo(page, /^button "Sign up"$/, 3);
        await key(page, 'Enter');
        await at(page, /View in schedule/, 'signed up');
        await key(page, 'Enter');
        await at(page, /Westview K-8, Tue, Dec 1/, 'View in schedule');
    },
    'Sign up for a weekly slot, touch at 375': async (open) => {
        const page = await open('sessions', PHONE);
        await tap(button(page, /^Sign up, Westview/));
        await tap(button(page, 'Sign up'));
        await tap(button(page, 'View in schedule'));
        await at(page, /Westview K-8, Tue, Dec 1/, 'View in schedule');
    },
    'Pick another slot when mine filled, keyboard': async (open) => {
        const page = await open('sessions', { probe: { props: { state: 'slotFilled' } } });
        await tabTo(page, /Sign up, Westview/);
        await key(page, 'Enter');
        await tabTo(page, /^button "Sign up"$/, 3);
        await key(page, 'Enter');
        expect(/just filled/.test(await page.getByRole('alertdialog').innerText()), 'the Modal does not say it filled');
        await at(page, /See other slots/, 'filled');
        await key(page, 'Enter');
        expect(!(await page.getByRole('alertdialog').count()) && !(await calls(page, 'onSignUp')).length, 'signed up anyway, or still open');
    },
    'Call off a session, keyboard': async (open) => {
        const page = await open('sessions', { probe: { props: { range: 'next' } } });
        await tabTo(page, /More actions, Westview/);
        await key(page, 'Enter', 'Enter');
        await wait(page, 300);
        await tabTo(page, /Reason/, 3);
        await key(page, 'Enter', 'ArrowDown', 'Enter');
        await tabTo(page, /Call off session/, 4);
        await key(page, 'Enter');
        await wait(page, 300);
        expect(/Called off · Auto/.test(await row(page, 'Mon, Nov 23')), await row(page, 'Mon, Nov 23'));
        await at(page, /More actions/, 'sent');
    },
    'Call off a session, touch at 375': async (open) => {
        const page = await open('sessions', { ...PHONE, probe: { props: { range: 'next' } } });
        await tap(button(page, MONDAY));
        await tap(page.getByRole('menuitem', { name: 'Call off this session' }));
        await tap(page.getByRole('combobox', { name: /Reason/ }));
        await tap(page.getByRole('option', { name: 'Illness' }));
        await tap(button(page, 'Call off session'));
        expect((await calls(page, 'onCallOff')).length === 1, 'not sent once');
    },
    'Call off with no reason keeps the Modal open and goes to Reason': async (open) => {
        const page = await open('sessions', { probe: { props: { range: 'next' } } });
        await button(page, MONDAY).click();
        await page.getByRole('menuitem', { name: 'Call off this session' }).click();
        await wait(page, 500);
        await button(page, 'Call off session').click();
        await wait(page, 300);
        await at(page, /Reason/, 'blocked');
        expect(!(await calls(page, 'onCallOff')).length, 'it was sent');
    },
    'Call off at short notice reads Pending, then the decision': async (open) => {
        const sent = { mode: 'calloff', reason: 'illness', sentAt: '2026-11-23T05:00:00' };
        const page = await open('sessions', { probe: { props: { range: 'next', callOffs: { 'westview-k-8-okafor-nov-23': sent } } } });
        expect(/Pending/.test(await row(page, 'Mon, Nov 23')), await row(page, 'Mon, Nov 23'));
        // The decision comes while the row's menu is open: the menu closes and focus stays in the table.
        await button(page, MONDAY).click();
        await wait(page, 300);
        await page.evaluate((s) => window.setProps({ callOffs: { 'westview-k-8-okafor-nov-23': { ...s, decision: { outcome: 'excused', at: '2026-11-23T05:30:00' } } } }), sent);
        await wait(page, 500);
        expect(/Excused/.test(await row(page, 'Mon, Nov 23')), await row(page, 'Mon, Nov 23'));
        await at(page, /Westview K-8/, 'the menu left');
    },
    'Ask for a swap, keyboard': async (open) => {
        const page = await open('sessions', { probe: { props: { range: 'next' } } });
        await button(page, MONDAY).focus();
        await key(page, 'Enter', 'ArrowDown', 'Enter');
        await wait(page, 300);
        await tabTo(page, /Reason/, 3);
        await key(page, 'Enter', 'ArrowDown', 'Enter');
        await tabTo(page, /Ask for a swap/, 4);
        await key(page, 'Enter');
        const [sent] = await calls(page, 'onCallOff');
        expect(sent?.details.mode === 'swap', JSON.stringify(sent));
    },
    'Take back a call-off, keyboard': async (open) => {
        const page = await open('sessions', { probe: { props: { range: 'next' } } });
        await callOff(page);
        await at(page, /More actions/, 'sent');
        await key(page, 'Enter', 'Enter');
        expect((await calls(page, 'onWithdrawCallOff')).length === 1 && !/Called off/.test(await row(page, 'Mon, Nov 23')), await row(page, 'Mon, Nov 23'));
        await at(page, /More actions/, 'withdrawn');
    },
    'Sync sessions to my calendar, keyboard': async (open) => {
        const page = await open('sessions', { probe: { calendar: {} } });
        await tabTo(page, /Calendar sync/);
        await key(page, 'Enter');
        await tabTo(page, /Use GCal/, 4);
        await key(page, 'Enter');
        expect(/Link copied/.test(await page.getByRole('dialog').innerText()), 'no message');
        await key(page, 'Escape');
        await wait(page, 300);
        await at(page, /Calendar sync/, 'closed');
    },
    'Sync sessions to my calendar, touch at 375, clipboard refused': async (open) => {
        const page = await open('sessions', { ...PHONE, probe: { calendar: { copyFails: true } } });
        await tap(button(page, 'Calendar sync'));
        await tap(page.locator('[data-calendar="google"]'));
        expect(/Copy the link/.test(await page.getByRole('dialog').innerText()) && await page.getByRole('textbox', { name: 'Calendar link' }).isVisible(), 'no way to copy by hand');
    },
    'Check my schedule: weeks, formats and ranges, keyboard': async (open) => {
        const page = await open('sessions', { probe: { props: { defaultFormat: 'calendar' } } });
        await button(page, 'Next week').focus();
        for (let i = 0; i < 20; i += 1) await page.keyboard.press('Enter');
        await at(page, /Next week/, 'twenty weeks on');
        await button(page, 'Today').click();
        expect(await page.getByRole('group', { name: 'Calendar, Nov 16 to 20' }).isVisible(), 'Today does not come back');
    },
    'See when my next session starts, and open it, keyboard': async (open) => {
        const page = await open('app');
        await tabTo(page, /Open session/);
        await key(page, 'Enter');
        await wait(page, 1200);
        await at(page, /Get ready/, 'opened');
    },
    'See when the session I lead starts, keyboard': async (open) => {
        const page = await open('home-lead');
        await tabTo(page, /Open session/);
        await key(page, 'Enter');
        expect((await calls(page, 'onOpenSession')).length === 1, 'not once');
    },
    'Try again when my sessions did not load, touch at 375': async (open) => {
        const page = await open('home', { ...PHONE, probe: { props: { sessionsStatus: 'error' } } });
        await tap(button(page, 'Try again'));
        await at(page, /Open session/, 'loaded');
    },
    'Act on my latest notice, keyboard': async (open) => {
        const page = await open('home-notice');
        await tabTo(page, /Take fill-in/);
        await key(page, 'Enter');
        expect((await calls(page, 'onNoticeAction')).length === 1, 'not once');
    },
    'See how my students are doing: search, no match, reset, keyboard': async (open) => {
        const page = await open('students');
        await page.getByPlaceholder('Search students').focus();
        await page.keyboard.type('zzz');
        await wait(page, 300);
        await tabTo(page, /Reset filters/, 4);
        await key(page, 'Enter');
        await wait(page, 200);
        expect(await page.getByPlaceholder('Search students').evaluate((el) => el === document.activeElement && !el.value), `focus is on ${await focus(page)}`);
    },
    'See how the students in my groups are doing: sort and view kept while paging 189': async (open) => {
        const page = await open('students', { probe: { props: { state: 'lead' } } });
        await page.getByRole('button', { name: /^Last session/ }).click();
        await button(page, 'Next').focus();
        await key(page, 'Enter', 'Enter', 'Enter');
        await at(page, /Next|Previous/, 'the last page');
        expect(await page.getByRole('columnheader', { name: /Last session/ }).getAttribute('aria-sort') === 'ascending', 'the sort went');
        expect(await page.getByText('151–189 of 189 students').isVisible(), 'not the last page');
    },
    'An agent takes, signs up and calls off, each asked once': async (open) => {
        const page = await open('sessions', { probe: { props: { range: 'next' } } });
        await allow(page, act(page, { ref: FILL_IN, action: 'press' }));
        await act(page, { ref: 'Sign up, Westview K-8, Tue from Dec 1', action: 'press' });
        await wait(page, 500);
        await allow(page, act(page, { ref: 'Sign up', action: 'press' }));
        await wait(page, 600);
        await act(page, { ref: MONDAY, action: 'press', args: ['Call off this session'] });
        await wait(page, 500);
        await act(page, { ref: 'Reason', action: 'setValue', args: ['illness'] });
        await allow(page, act(page, { ref: 'Call off session', action: 'press' }));
        await wait(page, 500);
        const names = (await calls(page)).map((c) => c.name).join(',');
        expect(names === 'onTakeSession,onSignUp,onCallOff', names);
    },
    'An agent refused by the person changes nothing': async (open) => {
        const page = await open('sessions');
        const reply = act(page, { ref: FILL_IN, action: 'press' });
        await button(page, "Don't allow").click();
        expect(!(await reply).ok && !(await calls(page)).length, 'it ran');
    },
    'Areas switched ten times fast end on the last one, once': async (open) => {
        const page = await open('app');
        for (let i = 0; i < 5; i += 1) {
            await nav(page, 'Sessions').click();
            await nav(page, 'Home').click();
        }
        await nav(page, 'Sessions').click();
        await wait(page, 1500);
        await at(page, /h1 "Sessions"/, 'settled');
        expect(await page.locator('h1:visible').count() === 1, 'two pages are drawn');
    },
};
