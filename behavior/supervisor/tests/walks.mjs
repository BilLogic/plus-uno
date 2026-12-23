/**
 * Every Flow in scope from start to end, first with the keyboard alone, then by touch at 375. A walk only presses what
 * it can reach that way, so a dead end fails it. `node tests/walks.mjs`; `ONLY=touch` or `ONLY=keyboard` runs half.
 */
import { expect, open, run, test } from '../lib.mjs';

// A 375 window with touch. Not Playwright's phone mode: it misplaces a tap once the page has moved sideways.
const PHONE = { width: 375, height: 740, touch: true, mobile: false };

/** One driver per way in: `go(name)` reaches a control and presses it. Names are matched as focus reads them. */
const keyboard = (p) => ({
    go: async (name, { key = 'Enter', back = false } = {}) => {
        await p.tabTo(name instanceof RegExp ? name : new RegExp(`"${name}"`), { key: back ? 'Shift+Tab' : 'Tab' });
        await p.keyboard.press(key);
        await p.settle(700);
    },
    pick: async (name) => {
        for (let i = 0; i < 12; i += 1) {
            const now = await p.evaluate(() => {
                const a = document.activeElement;
                const el = a?.getAttribute('aria-activedescendant') ? document.getElementById(a.getAttribute('aria-activedescendant')) : a;
                return el?.textContent.trim() ?? '';
            });
            if (now.startsWith(name)) { await p.keyboard.press('Enter'); await p.settle(700); return; }
            await p.keyboard.press('ArrowDown');
        }
        throw new Error(`the arrow keys never reached "${name}"`);
    },
    type: async (label, text) => {
        await p.tabTo(new RegExp(`${label}`));
        await p.keyboard.press('ControlOrMeta+a');
        await p.keyboard.type(text, { delay: 20 });
    },
});
const locate = (p, name) => {
    const text = name instanceof RegExp ? new RegExp(name.source.replace(/^\^?[a-z]+ "|"|\$$/g, '')) : name;
    return ['button', 'link', 'tab', 'checkbox', 'menuitem'].map((role) => p.getByRole(role, { name: text, exact: !(name instanceof RegExp) })).reduce((a, b) => a.or(b)).first();
};
const touch = (p) => ({
    go: async (name) => { await locate(p, name).tap(); await p.settle(700); },
    pick: async (name) => { await p.getByRole('option', { name }).or(p.getByRole('menuitem', { name })).or(p.getByRole('menuitemradio', { name })).last().tap(); await p.settle(700); },
    type: async (label, text) => {
        const field = p.getByRole('textbox', { name: new RegExp(label) }).or(p.getByRole('searchbox', { name: new RegExp(label) })).first();
        await field.tap();
        await p.keyboard.press('ControlOrMeta+a');
        await p.keyboard.type(text, { delay: 20 });
    },
});

const both = (name, query, walk) => {
    if (process.env.ONLY !== 'touch') test(`keyboard  ${name}`, async () => { const p = await open(query); try { await walk(p, keyboard(p), false); } finally { await p.context().close(); } });
    if (process.env.ONLY !== 'keyboard') test(`touch     ${name}`, async () => { const p = await open(query, PHONE); try { await walk(p, touch(p), true); } finally { await p.context().close(); } });
};
const title = async (p, text) => expect((await p.locator('h1').allTextContents()).includes(text), `the page is not "${text}" but ${await p.locator('h1').allTextContents()}`);
const once = async (p, name, count = 1) => { const got = (await p.log(name)).length; expect(got === count, `${name} ran ${got} times`); };
const shows = async (p, text) => expect(await p.getByText(text).count() > 0, `"${text}" is not on the page`);

both('Check today’s sessions and fill-ins', { s: 'home' }, async (p, me) => { await me.go(/Open schedule/); await once(p, 'onOpenSchedule'); });
both('Settle my To do list', { s: 'home' }, async (p, me) => {
    await me.go(/Kind: All/); await me.pick('Tutors'); await shows(p, /of 7 items/);
    await me.go(/Kind: Tutors/); await me.pick('All');
    await me.go('Excuse'); await me.go('Approve'); await me.go('Remind on Slack'); await once(p, 'onAction', 3);
});
both('Try again when call-offs did not load', { s: 'home', callOffs: 'failed' }, async (p, me) => { await me.go('Try again'); await once(p, 'onRetry'); expect(!(await p.getByText(/Call-offs didn.t load/).count()), 'the error stays'); });
both('Decide late call-offs, one and several', { s: 'sessions', n: 10, type: 'one-time' }, async (p, me, isTouch) => {
    await me.go(/Decide Robin Abara 001/); await me.go('Unexcused'); await once(p, 'onDecide');
    if (isTouch) { await me.go('Select row 1'); await me.go('Select row 2'); } else { await me.go(/Select row \d/, { key: 'Space', back: true }); await p.keyboard.press('ArrowDown'); await p.keyboard.press('Space'); await p.settle(300); }
    await me.go(/button "Unexcused, 2/, { back: true });
    await me.go(/button "Unexcused, 2/); await once(p, 'onDecide', 3);
});
both('Decide weekly slot changes', { s: 'sessions', n: 3, type: 'weekly' }, async (p, me) => { await me.go(/Decide Robin Abara 001/); await me.go('Approve and next'); await me.go('Decline'); await once(p, 'onDecide', 2); });
both('Name a new lead, then decide', { s: 'sessions' }, async (p, me) => { await me.go(/Decide Amelia Blue/); await me.go('Make Kofi lead'); await once(p, 'onMakeLead'); await me.go('Excuse, next'); await shows(p, 'Kofi Mensah leads Garfield 2:10 PM.'); });
both('Review flagged recordings', { s: 'coaching' }, async (p, me) => { await me.go('Ben Adler'); await me.go(/^button "Next/); await me.go('Review recording'); await once(p, 'onReviewRecording'); });
both('Add tutors, one', { s: 'tutors' }, async (p, me) => {
    await me.go('Add tutors'); await me.type('First name', 'Robin'); await me.type('Last name', 'Abara'); await me.type('PLUS account email', 'robin@example.edu');
    await me.go('Add tutor'); await once(p, 'onAddTutorsSuccess'); await shows(p, 'Robin Abara');
});
both('Fix the rows a CSV import skipped', { s: 'tutors' }, async (p, me, isTouch) => {
    await me.go('Add tutors');
    if (isTouch) { await me.go(/Add method/); await me.pick('Multiple tutors'); } else { await p.tabTo(/"Individual/, { key: 'Tab' }); await p.keyboard.press('ArrowRight'); await p.settle(400); }
    await p.locator('input[type=file]').first().setInputFiles({ name: 'tutors.csv', mimeType: 'text/csv', buffer: Buffer.from('first,last') });
    await p.settle(800);
    await me.go('Skip duplicate'); await me.go('Use Carnegie Mellon'); await me.go(/button "Import \d+ tutors/); await once(p, 'onImportTutorsSuccess');
});
both('Check whether tutors are keeping up', { s: 'home' }, async (p, me) => { await me.go(/[Cc]oaching"$|Open Coaching|See coaching/); expect((await p.log()).length > 0, 'nothing happened'); });
both('Edit a tutor’s profile, failing once', { s: 'tutors', screen: 'record', save: 'fail-first' }, async (p, me) => { await me.go('Edit'); await me.type('Year', 'Senior'); await me.go('Save and update'); await shows(p, /didn.t save/); await me.go('Try again'); await once(p, 'onSaveProfile'); await shows(p, 'Senior'); });
both('Export the tutor list', { s: 'tutors' }, async (p, me) => { await me.go('More actions'); await me.pick('Export this list'); await me.go('Export'); await once(p, 'onExport'); });
both('Find a tutor and open their record', { s: 'tutors' }, async (p, me) => { await me.type('Search', 'Nina'); await p.settle(400); await me.go('Nina Becker'); await title(p, 'Nina Becker'); await me.go(/^a "Tutors"/); await title(p, 'Tutors'); });
both('Remind tutors who owe work, failing once', { s: 'tutors', remind: 'fail-first' }, async (p, me) => { await me.go(/button "Remind Dev Kapoor/); await shows(p, /Reminder didn.t send/); await me.go(/button "Remind Dev Kapoor/); await shows(p, 'Reminder sent'); });
both('Remove a tutor, failing once', { s: 'tutors', screen: 'record', remove: 'fail-first' }, async (p, me) => { await me.go('More actions'); await me.pick('Remove from PLUS'); await me.go('Remove tutor'); await me.go('Try again'); await once(p, 'onRemoveTutor'); await p.settle(500); await title(p, 'Tutors'); });
both('See a tutor’s attendance', { s: 'tutors', screen: 'record' }, async (p, me, isTouch) => { await shows(p, '13 of 16'); if (isTouch) await me.go('Status'); else { await p.tabTo(/tab "Profile/); await p.keyboard.press('ArrowRight'); await p.settle(400); } await shows(p, 'Clearances'); });
both('Make lead and Move are off, and the menu says so', { s: 'tutors', screen: 'record' }, async (p, me) => { await me.go('More actions'); for (const name of ['Make lead tutor', 'Move to another supervisor']) expect(await p.getByRole('menuitem', { name }).getAttribute('aria-disabled') === 'true', `${name} is not marked off`); });
both('Read my updates in the Inbox', { s: 'app' }, async (p, me, isTouch) => { if (isTouch) await me.go('Open sidebar'); await me.go(/button "Inbox, 4/); await me.go(/Mark all as read/); expect(await p.getByRole('button', { name: 'Inbox, no unread notifications' }).count() > 0, 'the bell still counts'); });
both('Move between areas of the app', { s: 'app' }, async (p, me, isTouch) => { if (isTouch) await me.go('Open sidebar'); await me.go('Tutors'); await title(p, 'Tutors'); if (!isTouch) await me.go('Home', { back: true }); else { await me.go('Home'); } await title(p, 'Good afternoon, Sam'); });

await run();
