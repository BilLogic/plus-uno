import React, { useState } from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { findEscapes } from '@/storybook-docs/lib/contained-demos.js';
import { setTestViewport, withTestViewport } from '@/storybook-docs/lib/test-viewport.js';
import { clickWhenPointable } from '@/storybook-docs/lib/pick-option.js';

import { SESSIONS_DEFAULT_NOW, SESSIONS_NOV_13_NOW, SESSIONS_PAGE } from '@/flows/toolkit/fixtures.js';
import SessionsPage, { useSessionsSession } from '@/flows/toolkit/sessions/SessionsPage.jsx';
import { sessionsOfSlot } from '@/flows/toolkit/sessions/useSessionsSession.js';
import { actionsIn } from '@/flows/shared/describedControls.jsx';

import { expectFitsPhone } from '../../expectFitsPhone.js';

/**
 * Toolkit › Sessions: what is open to the tutor and their own schedule on one
 * page. Open to you lists the fill-ins and weekly slots that fit the tutor's
 * week, with a count, a pager and one action per row: Take session on a
 * fill-in, Sign up on a weekly slot. The Schedule lists the tutor's own
 * sessions (Mine), today's tagged Today with when its Zoom opens, or every
 * session a tutor could join (All sessions). Mine shows a range ("Show:" This
 * week, Next week, This month or Semester, the longer ones under a band per
 * week), narrows to a search with a count of the sessions listed, and lists
 * the earlier sessions under an Earlier band whose count warns when one needs
 * the tutor. Which row is today is read from `now`, which the stories fix at
 * Thu, Nov 19, 1:52 PM. Take session goes straight through: the fill-in
 * leaves Open to you for Mine, tagged Fill-in, and its own Flag offers Undo
 * and, while it is the newest, stays until it is dismissed (`onUndoTake` hears Undo); when another tutor took it first, a
 * warning Flag says so. Sign up opens one Modal for the weekly slot; its
 * primary Button signs the tutor up (`onSignUp` hears it, with the table),
 * the slot leaves Open to you, its sessions land in Mine tagged New, and a
 * Flag offers View in schedule and Add to calendar (`onAddToCalendar` hears
 * it, and it opens Calendar sync); a slot that filled meanwhile says so in the same Modal and signs no one
 * up (`onSlotFilled` hears it instead). Every other row action reports its row
 * through `onOpenSession`, `onStartReflection`, `onUpload` or
 * `onOpenReflection`; nothing opens yet. Calendar sync in the page header
 * opens the Calendar sync Modal. A scheduled session's More actions
 * calls it off or asks for a swap from one Modal, "Can’t make it?", with a
 * required Reason and, under 12 hours out, a warning; sending (`onCallOff`
 * hears it) leaves a Flag, the row's status shows the call-off, and the menu
 * keeps only Withdraw call-off (`onWithdrawCallOff`), which restores the row.
 * The page follows its data: when a list refreshes, an open Modal reads the
 * slot or session as it stands now, and what the tutor took or signed up for
 * stays in the Schedule.
 * Data lives in memory and resets on reload.
 *
 * The Schedule's Calendar and List switch turns it into a week grid, Monday
 * to Friday, with an all-day row for canceled days and closed schools, hour
 * lines that follow the week's sessions, a line at now, and Today, Previous
 * week and Next week. A called-off session is a quiet block with its time struck
 * out and the status its row shows. Take session and Sign up in it do what they do in the
 * lists, and View in schedule opens the first new week there.
 *
 * One story per drawn board (1.1 open to you, 1.2 nothing open, 1.3 Earlier),
 * per preset of taking a fill-in (taken, taken by someone else), per
 * board of signing up (one step, the slot filled, signed up) and per preset
 * of calling off (menu, form, late, sent, withdraw, excused) and per preset
 * of the Calendar (this week, next week, called off, sign-ups, busy, max), each ending
 * on its state; walks beyond them are `Test: …` stories, kept out of the
 * picker. A story with a play is a test: `Sessions.test.jsx` runs each one
 * on jsdom, and the Storybook run in the browser.
 *
 * Run: npx vitest run --project=storybook design-system/src/screens/toolkit/sessions/Sessions.stories.jsx
 */
import { cutCells } from '@/storybook-docs/lib/cut-text.js';
export default {
    // These stories read every column, so they run on a 1280 screen; narrower ones leave columns out.
    beforeEach: async () => {
        if (!window.__vitest_browser__) return undefined;
        const { innerWidth, innerHeight } = window;
        await setTestViewport(1280, 900);
        return () => setTestViewport(innerWidth, innerHeight);
    },
    title: 'Screens/Toolkit/Sessions/Overview',
    component: SessionsPage,
    tags: ['!dev', '!autodocs'],
    parameters: { layout: 'fullscreen', fullPage: true, redline: { phone: true } },
    args: {
        state: 'open',
        now: SESSIONS_DEFAULT_NOW,
        // The Schedule opens on Calendar; these stories read its list unless one says otherwise.
        defaultFormat: 'list',
        onTakeSession: fn(),
        onUndoTake: fn(),
        onSignUp: fn(),
        onSlotFilled: fn(),
        onAddToCalendar: fn(),
        onCallOff: fn(),
        onWithdrawCallOff: fn(),
        onLeaveSlot: fn(),
        onWithdrawLeave: fn(),
        onOpenSession: fn(),
        onStartReflection: fn(),
        onUpload: fn(),
        onOpenReflection: fn(),
        onViewChange: fn(),
        onRangeChange: fn(),
        onSearchChange: fn(),
        onInbox: fn(),
    },
    render: (args) => (
        <div style={{ blockSize: '100vh' }}>
            <SessionsPage {...args} />
        </div>
    ),
};

/** Walks beyond a drawn board: run as tests, left out of the Storybook sidebar. */
const TEST = ['!dev'];

/** A phone shows two days of the Calendar at once, so an open slot on another day waits a sideways scroll in its own box. The same slot is in Open to you, whole. */
const OTHER_DAY_ON_A_PHONE = {
    redline: {
        accept: [{
            rule: 'page-fits',
            label: 'Take session, Lincoln Middle, Fri, Nov 20',
            widths: [375, 320],
            reason: 'The Calendar scrolls sideways in its own box on a phone. The same Take session is whole on screen in Open to you, above it.',
        }],
    },
};

const table = (canvas, name) => canvas.getByRole('table', { name });

/** The body rows of a table, top to bottom. */
const bodyRows = (canvas, name) => within(table(canvas, name)).getAllByRole('row').filter((row) => !within(row).queryAllByRole('columnheader').length);

const rowFor = (canvas, name, text) => {
    const row = bodyRows(canvas, name).find((r) => within(r).queryByText(text));
    if (!row) throw new Error(`No row with ${text}`);
    return row;
};

/** The cell that names a row, where focus lands after a take or an Undo. */
const dateCell = (canvas, name, date) => within(table(canvas, name)).getByRole('cell', { name: date });

/** The first cell of each row, a row header (a week's band, the Earlier band) or a cell: the dates, top to bottom. */
const dates = (canvas, name) => bodyRows(canvas, name).map((row) => row.cells[0].textContent);

/** The Schedule's count, read from its live region: the Earlier count can carry the same words. */
const scheduleCount = (canvas) => canvas.getByText(/^\d+ sessions?$/, { selector: '[role="status"]' });

const pill = (canvas, name) => canvas.getByRole('tab', { name });

/** The tutor Sidebar with the Sessions row selected. */
const expectSessionsSelected = async (canvas) => {
    const nav = canvas.getByRole('navigation', { name: 'Main' });
    const sessions = within(nav).getAllByText('Sessions')[0].closest('a, button');
    await expect(sessions).toHaveAttribute('aria-current', 'page');
};

/** The Schedule as Mine draws it this week: the Earlier band with earlier rows, the week band, then today's session and the one the school canceled. */
const expectMineThisWeek = async (canvas) => {
    await expect(canvas.getByRole('heading', { level: 2, name: 'Schedule' })).toBeInTheDocument();
    await expect(pill(canvas, 'Mine')).toHaveAttribute('aria-selected', 'true');
    await expect(canvas.getByRole('button', { name: /^Show: / })).toHaveTextContent('Show: This week');
    await expect(scheduleCount(canvas)).toHaveTextContent('4 sessions');
    await expect(dates(canvas, 'Your sessions')).toEqual([
        'Earlier this week 22 sessions', 'Mon, Nov 16', 'Tue, Nov 17', 'This week', 'Thu, Nov 19 Today', 'Fri, Nov 20',
    ]);
    await expect(canvas.queryByRole('button', { name: /^Earlier/ })).toBeNull();
    const today = rowFor(canvas, 'Your sessions', 'Thu, Nov 19');
    await expect(today).toHaveTextContent('Lincoln Middle');
    await expect(today).toHaveTextContent('Ms. Whitaker, period 8');
    await expect(today).toHaveTextContent('Join opens 3:20 PM');
    await expect(within(today).getByRole('button', { name: 'Open session, Lincoln Middle, Thu, Nov 19' }))
        .toHaveAccessibleDescription('Opens at 3:20 PM, 10 minutes before the session');
    await expect(within(today).getByRole('link', { name: /^Thu, Nov 19 Today(,|$)/ })).toHaveAttribute('href');
    const canceled = rowFor(canvas, 'Your sessions', 'Fri, Nov 20');
    const tag = within(canceled).getByText('Canceled by the school').closest('[tabindex="0"]');
    await expect(tag).toHaveAccessibleDescription('No need to call off. It does not count against you.');
    await expect(actionsIn(canceled), 'a canceled session offers no action to press; its tip is allowed').toHaveLength(0);
};

/**
 * Board 1.1, Sessions: open to you, schedule. Seven sessions open to the
 * tutor, four on the first page: two fill-ins with Take session and two
 * weekly slots with Sign up. The Schedule opens on Mine, as a list: today's
 * session at Lincoln Middle and Friday's at Westview K-8, which the school
 * canceled.
 */
export const OpenToYouSchedule = {
    name: 'Sessions: open to you, schedule',
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Sessions' })).toBeInTheDocument();
        await expectSessionsSelected(canvas);

        await expect(canvas.getByRole('heading', { level: 2, name: /^Open to you/ })).toHaveTextContent('7');
        await expect(dates(canvas, 'Open to you')).toEqual(['Fri, Nov 20', 'Wed, Nov 25', 'Tue from Dec 1', 'Wed from Dec 2']);
        const actions = bodyRows(canvas, 'Open to you').map((row) => within(row).getByRole('button').textContent);
        await expect(actions).toEqual(['Take', 'Take', 'Sign up', 'Sign up']);
        await expect(rowFor(canvas, 'Open to you', 'Tue from Dec 1')).toHaveTextContent('Westview K-8');
        await expect(rowFor(canvas, 'Open to you', 'Tue from Dec 1')).toHaveTextContent('Ms. Adeyemi, period 6');
        await expect(rowFor(canvas, 'Open to you', 'Tue from Dec 1')).toHaveTextContent('Weekly · 22 sessions');
        await expect(canvas.getByText('1–4 of 7')).toBeInTheDocument();

        await expectMineThisWeek(canvas);
    },
};

/**
 * Board 1.2, Sessions: nothing open. Open to you says nothing fits the
 * tutor's week and where new fill-ins also post, with a count of 0; the
 * Schedule is as on board 1.1.
 */
export const NothingOpen = {
    name: 'Sessions: nothing open',
    args: { state: 'nothingOpen' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 2, name: /^Open to you/ })).toHaveTextContent('0');
        await expect(canvas.getByText('Nothing open that fits your week')).toBeInTheDocument();
        await expect(canvas.getByText('New fill-ins also post to #sessions-in-need.')).toBeInTheDocument();
        await expect(canvas.queryByRole('button', { name: /^Take session/ })).toBeNull();
        await expect(canvas.queryByRole('button', { name: /^Sign up/ })).toBeNull();
        await expectMineThisWeek(canvas);
    },
};

/**
 * Board 1.3, Earlier: a reflection opens from its session. The Earlier band
 * holds the last two weeks: five reflected sessions, Iris's concern
 * from Nov 12 closed, and Tuesday's reflection owed, so its count warns
 * "1 need you". The owed row offers Start reflection; a reflected one opens
 * its reflection, read only. This week's two sessions follow under their band.
 */
export const Earlier = {
    name: 'Earlier: a reflection opens from its session',
    args: { state: 'earlier' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.queryByRole('button', { name: /^Earlier/ })).toBeNull();
        const band = await canvas.findByRole('rowheader', { name: /^Earlier/ });
        await expect(band).toHaveTextContent('Earlier · last 2 weeks 1 need you');
        await expect(dates(canvas, 'Your sessions')).toEqual([
            'Earlier · last 2 weeks 1 need you',
            'Mon, Nov 9', 'Tue, Nov 10', 'Thu, Nov 12', 'Fri, Nov 13', 'Mon, Nov 16', 'Tue, Nov 17',
            'This week', 'Thu, Nov 19 Today', 'Fri, Nov 20',
        ]);
        const escalated = rowFor(canvas, 'Your sessions', 'Thu, Nov 12');
        await expect(within(escalated).queryByText('Escalation · Closed')).toBeNull();
        await expect(within(escalated).getByText('Reflected').closest('[tabindex="0"]'))
            .toHaveAccessibleDescription('Escalation closed. Sam R.: Called the school counselor; she checked in with Iris’s family that week.');
        await expect(within(escalated).getByRole('link', { name: /^Thu, Nov 12(,|$)/ })).toHaveAttribute('href');
        const owed = rowFor(canvas, 'Your sessions', 'Tue, Nov 17');
        await expect(within(owed).getByText('Reflection owed').closest('[tabindex="0"]'))
            .toHaveAccessibleDescription('Not started. Your session notes are kept until you write it.');
        await expect(within(owed).getByRole('button', { name: 'Write reflection, Lincoln Middle, Tue, Nov 17' }))
            .toHaveAccessibleDescription('Opens the session at its Reflection');
        await expect(canvas.getByText('1–8 of 8')).toBeInTheDocument();
        // The band is below the fold; the screen scrolls to it.
        band.scrollIntoView({ block: 'start' });
    },
};

const TAKE_LINCOLN = 'Take session, Lincoln Middle, Fri, Nov 20';
const TAKEN = 'You\'re on Lincoln Middle, Fri Nov 20';

/** The Flag with this title, once it has landed. */
const flagOf = async (canvas, title) => (await canvas.findByText(title)).closest('.plus-flag');

/**
 * Taken: the tutor pressed Take session on the Lincoln Middle fill-in, Fri,
 * Nov 20, and it went straight through. A Flag says they are on it and offers
 * Undo until it is dismissed or a newer take passes it; the row has left Open to you (6 now), focus is on the
 * next one, and Mine lists it tagged Fill-in.
 */
export const Taken = {
    name: 'Sessions: taken',
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('button', { name: TAKE_LINCOLN }));
        await expect(args.onTakeSession).toHaveBeenLastCalledWith(expect.objectContaining({ school: 'Lincoln Middle', date: 'Fri, Nov 20' }), { from: 'open' });
        await expect(canvas.queryByRole('alertdialog'), 'a take goes straight through').toBeNull();

        const flag = await flagOf(canvas, TAKEN);
        await expect(flag).toHaveTextContent('Added to your schedule.');
        await expect(flag.querySelector('.plus-flag-timer'), 'Undo does not time out, so nothing counts').toBeNull();
        await expect(within(flag).getByRole('button', { name: 'Undo' })).toBeInTheDocument();
        await waitFor(() => expect(dateCell(canvas, 'Open to you', 'Wed, Nov 25')).toHaveFocus());

        await expect(canvas.getByRole('heading', { level: 2, name: /^Open to you/ })).toHaveTextContent('6');
        await expect(dates(canvas, 'Open to you')).toEqual(['Wed, Nov 25', 'Tue from Dec 1', 'Wed from Dec 2', 'Mon, Dec 7']);
        await expect(dates(canvas, 'Your sessions')).toEqual([
            'Earlier this week 22 sessions', 'Mon, Nov 16', 'Tue, Nov 17', 'This week', 'Thu, Nov 19 Today', 'Fri, Nov 20', 'Fri, Nov 20',
        ]);
        const fillIn = rowFor(canvas, 'Your sessions', 'Ms. Park, period 5');
        await expect(fillIn).toHaveTextContent('12:30–1:30 PM');
        await expect(within(fillIn).getByText('Fill-in')).toBeInTheDocument();
        await expect(scheduleCount(canvas)).toHaveTextContent('5 sessions');
    },
};

/**
 * Taken by someone else: another tutor took the Lincoln Middle fill-in while
 * the page was open. Take session finds it gone: a warning Flag says so and
 * sends the tutor back to Open to you, where the row has left and focus is on
 * the next row. Nothing lands in the Schedule.
 */
export const TakenBySomeoneElse = {
    name: 'Sessions: taken by someone else',
    args: { state: 'takenFirst' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('button', { name: TAKE_LINCOLN }));

        const flag = await flagOf(canvas, 'That fill-in was just taken');
        await expect(flag).toHaveTextContent('Another tutor took it first.');
        await expect(within(flag).queryByRole('button', { name: 'Undo' })).toBeNull();

        await expect(canvas.getByRole('heading', { level: 2, name: /^Open to you/ })).toHaveTextContent('6');
        await expect(dates(canvas, 'Open to you')).toEqual(['Wed, Nov 25', 'Tue from Dec 1', 'Wed from Dec 2', 'Mon, Dec 7']);
        await waitFor(() => expect(dateCell(canvas, 'Open to you', 'Wed, Nov 25')).toHaveFocus());
        await expectMineThisWeek(canvas);
    },
};

const SIGN_UP_WESTVIEW = 'Sign up, Westview K-8, Tue from Dec 1';
const SIGNED_UP = 'You’re signed up for Tuesdays';

/** The Modal's facts as label: value pairs, in reading order. */
const factsOf = (dialog) => [...dialog.querySelectorAll('.plus-facts__row')]
    .map((row) => `${row.querySelector('dt').textContent}: ${row.querySelector('dd').textContent}`);

/** Opens the Westview K-8 Tuesdays' Modal from Open to you. */
const openWestviewSignUp = async (canvasElement) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: SIGN_UP_WESTVIEW }));
    return confirmNamed(canvasElement, 'Sign up for Tuesdays?');
};

/**
 * Sign up: one step: the tutor pressed Sign up on the Westview K-8 Tuesdays.
 * One 6-column Modal asks "Sign up for Tuesdays?", names the slot as its row
 * does, and lists When, Dates, Tutors, the tutor's other Tuesday session with
 * no overlap, and that students and Zoom show after sign-up. Not now and Sign
 * up for Tuesdays close it.
 */
export const SignUpOneStep = {
    name: 'Sign up: one step',
    play: async ({ canvasElement, args }) => {
        const dialog = await openWestviewSignUp(canvasElement);
        await expect(dialog).toHaveClass('plus-dialog-width-6-col');
        await expect(dialog).toHaveTextContent('Westview K-8 · Ms. Adeyemi, period 6');
        await expect(factsOf(dialog)).toEqual([
            'When: Tuesdays, 2:15–3:15 PM',
            'Dates: Dec 1 to May 25 · 22 sessions, skipping school breaks',
            'Tutors: 2 of 5 · lead 1 of 1',
            'Your Tuesdays: Lincoln Middle, 3:30–4:30 PM. No overlap.',
            'Students and Zoom: Shown after you sign up',
        ]);
        await expect(within(dialog).getByRole('button', { name: 'Not now' })).toBeInTheDocument();
        await expect(within(dialog).getByRole('button', { name: 'Sign up' })).toBeEnabled();
        await expect(args.onSignUp).not.toHaveBeenCalled();
    },
};

/**
 * Sign up: slot filled while deciding: another tutor took the last spot on the
 * Westview K-8 Tuesdays while the Modal was open. Sign up finds
 * it full: the same Modal says "This slot just filled", Tutors reads "5 of 5 ·
 * full", and the primary Button becomes See other slots. The tutor is not
 * signed up, and no Flag shows.
 */
export const SlotFilledWhileDeciding = {
    name: 'Sign up: slot filled while deciding',
    args: { state: 'slotFilled' },
    play: async ({ canvasElement, args }) => {
        const dialog = await openWestviewSignUp(canvasElement);
        await userEvent.click(within(dialog).getByRole('button', { name: 'Sign up' }));

        const message = await within(dialog).findByRole('alert');
        await expect(message).toHaveTextContent('This slot just filled');
        // It stays until the Modal closes: no × to hide the only words that explain it.
        await expect(within(message).queryByRole('button')).toBeNull();
        // Signed up for nothing, so no fit line and nothing to show after.
        await expect(factsOf(dialog).filter((fact) => /^(Your |Students and Zoom)/.test(fact))).toEqual([]);
        await expect(message).toHaveTextContent('Another tutor took the last spot while you were deciding. You are not signed up.');
        await expect(factsOf(dialog)).toContain('Tutors: 5 of 5 · full');
        await expect(within(dialog).getByRole('button', { name: 'See other slots' })).toBeInTheDocument();
        await expect(within(dialog).queryByRole('button', { name: 'Sign up' })).toBeNull();
        await expect(args.onSignUp).not.toHaveBeenCalled();
        await expect(args.onSlotFilled).toHaveBeenLastCalledWith(expect.objectContaining({ school: 'Westview K-8' }), { from: 'open' });
        await expect(within(canvasElement).queryByText(SIGNED_UP)).toBeNull();
    },
};

/** Opens a weekly slot's Sign up from All sessions, by its school. */
const openSignUpFor = async (canvasElement, school) => {
    await userEvent.click(await within(canvasElement).findByRole('button', { name: `Sign up, ${school}, Tue, from Dec 1` }));
    return confirmNamed(canvasElement, 'Sign up for Tuesdays?');
};

/**
 * Sign up: small overlap. The Garfield Middle Tuesdays start 10 minutes
 * before the tutor's own session at Lincoln Middle ends. A warning names it
 * and the minutes, no fit line shows, and the tutor can still Sign up anyway.
 */
export const SignUpSmallOverlap = {
    name: 'Sign up: small overlap',
    args: { state: 'overlap', view: 'all', onSignUp: fn() },
    play: async ({ canvasElement, args }) => {
        const dialog = await openSignUpFor(canvasElement, 'Garfield Middle');
        await expect(dialog).toHaveTextContent('Overlaps Lincoln Middle by 10 minutes');
        await expect(dialog).toHaveTextContent('You already tutor there on Tuesdays, 3:30–4:30 PM. You would miss 10 minutes of one of them every week.');
        await expect(factsOf(dialog).filter((fact) => fact.startsWith('Your '))).toEqual([]);
        await expect(within(dialog).getByRole('button', { name: 'Sign up anyway' })).toBeEnabled();
        await expect(args.onSignUp).not.toHaveBeenCalled();
    },
};

/**
 * Sign up: too much overlap. The Kennedy Middle Tuesdays run 30 minutes into
 * the tutor's own session, so the slot can't be added beside it: the primary
 * Button is See other slots, and nothing is signed up for.
 */
export const SignUpBlockedByOverlap = {
    name: 'Sign up: too much overlap',
    args: { state: 'overlap', view: 'all', onSignUp: fn(), onSlotFilled: fn() },
    play: async ({ canvasElement, args }) => {
        const dialog = await openSignUpFor(canvasElement, 'Kennedy Middle');
        await expect(dialog).toHaveTextContent('Overlaps Lincoln Middle by 30 minutes');
        await expect(dialog).toHaveTextContent('To switch, ask to leave that slot first.');
        await expect(within(dialog).queryByRole('button', { name: /^Sign up/ })).toBeNull();
        await expect(within(dialog).getByRole('button', { name: 'See other slots' })).toBeEnabled();
        await expect(args.onSignUp).not.toHaveBeenCalled();
        await expect(args.onSlotFilled).not.toHaveBeenCalled();
    },
};

/** See other slots on a slot that overlaps too much closes the Modal; the slot was never full, so it stays listed. */
export const TestOverlapSeeOtherSlots = {
    name: 'See other slots leaves an overlapping slot listed',
    tags: TEST,
    args: { state: 'overlap', view: 'all' },
    play: async ({ canvasElement }) => {
        const dialog = await openSignUpFor(canvasElement, 'Kennedy Middle');
        await userEvent.click(within(dialog).getByRole('button', { name: 'See other slots' }));
        await waitFor(() => expect(within(canvasElement.ownerDocument.body).queryByRole('alertdialog')).toBeNull());
        const button = within(canvasElement).getByRole('button', { name: 'Sign up, Kennedy Middle, Tue, from Dec 1' });
        await waitFor(() => expect(button).toHaveFocus());
    },
};

/** Sign up anyway signs the tutor up and says so. */
export const TestSignUpAnyway = {
    name: 'Sign up anyway signs up',
    tags: TEST,
    args: { state: 'overlap', view: 'all' },
    play: async ({ canvasElement, args }) => {
        const dialog = await openSignUpFor(canvasElement, 'Garfield Middle');
        await userEvent.click(within(dialog).getByRole('button', { name: 'Sign up anyway' }));
        await expect(args.onSignUp).toHaveBeenLastCalledWith(expect.objectContaining({ school: 'Garfield Middle' }), { from: 'all' });
        await expect(await flagOf(within(canvasElement), SIGNED_UP)).toHaveTextContent('Garfield Middle, 4:20–5:20 PM');
    },
};

/**
 * Signed up: the Tuesdays are in your schedule. Sign up signed
 * the tutor up in one step: a Flag says so with View in schedule and Add to
 * calendar, focus on View in schedule; the slot has left Open to you (6 now);
 * and Mine, shown over the Semester, lists the new Tuesdays tagged New.
 */
export const SignedUp = {
    name: 'Signed up: the Tuesdays are in your schedule',
    args: { range: 'semester' },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const dialog = await openWestviewSignUp(canvasElement);
        await userEvent.click(within(dialog).getByRole('button', { name: 'Sign up' }));
        await expect(args.onSignUp).toHaveBeenLastCalledWith(expect.objectContaining({ school: 'Westview K-8' }), { from: 'open' });
        await waitFor(() => expect(within(canvasElement.ownerDocument.body).queryByRole('alertdialog')).toBeNull());

        const flag = await flagOf(canvas, SIGNED_UP);
        await expect(flag).toHaveTextContent('Westview K-8, 2:15–3:15 PM, from Dec 1. The sessions are in your schedule.');
        await expect(within(flag).getByRole('button', { name: 'Add to calendar' })).toBeInTheDocument();
        await waitFor(() => expect(within(flag).getByRole('button', { name: 'View in schedule' })).toHaveFocus());

        await expect(canvas.getByRole('heading', { level: 2, name: /^Open to you/ })).toHaveTextContent('6');
        await expect(dates(canvas, 'Open to you')).toEqual(['Fri, Nov 20', 'Wed, Nov 25', 'Wed from Dec 2', 'Mon, Dec 7']);
        const added = bodyRows(canvas, 'Your sessions').filter((row) => within(row).queryByText('New'));
        await expect(added.map((row) => row.cells[0].textContent)).toEqual(['Tue, Dec 1', 'Tue, Dec 8']);
    },
};

/** After sign-up, further down: the new Tuesdays in the Schedule, tagged New. */
export const SignedUpInSchedule = {
    name: 'Signed up: the new Tuesdays in the Schedule',
    args: SignedUp.args,
    play: async (context) => {
        await SignedUp.play(context);
        const added = bodyRows(within(context.canvasElement), 'Your sessions').filter((row) => within(row).queryByText('New'));
        added[added.length - 1].scrollIntoView({ block: 'center' });
    },
};

/**
 * View in schedule closes the signed-up Flag and opens Mine on the Calendar
 * at the first week of new Tuesdays, with focus on the first; Add to calendar
 * reports the slot and leaves the Flag. All sessions reads "You signed up"
 * with one more tutor.
 */
export const ViewInSchedule = {
    name: 'Test: sign up, then View in schedule',
    tags: TEST,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const dialog = await openWestviewSignUp(canvasElement);
        await userEvent.click(within(dialog).getByRole('button', { name: 'Sign up' }));
        const flag = await flagOf(canvas, SIGNED_UP);

        await userEvent.click(within(flag).getByRole('button', { name: 'Add to calendar' }));
        await expect(args.onAddToCalendar).toHaveBeenLastCalledWith(expect.objectContaining({ school: 'Westview K-8' }));
        const syncDialog = await canvas.findByRole('dialog', { name: 'Calendar sync' });
        await expect(syncDialog).toBeInTheDocument();
        await userEvent.click(within(syncDialog).getByRole('button', { name: 'Close' }));
        await expect(canvas.getByText(SIGNED_UP)).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: /^Show: / })).toHaveTextContent('Show: This week');

        await userEvent.click(within(flag).getByRole('button', { name: 'View in schedule' }));
        await waitFor(() => expect(canvas.queryByText(SIGNED_UP)).toBeNull());
        await expect(pill(canvas, 'Mine')).toHaveAttribute('aria-selected', 'true');
        await expect(canvas.getByRole('radio', { name: 'Calendar' })).toHaveAttribute('aria-checked', 'true');
        await expect(canvas.getByText('Nov 30 to Dec 4')).toBeInTheDocument();
        const first = canvas.getByRole('list', { name: 'Tue, Dec 1' });
        await expect(within(first).getByText('New').closest('[tabindex="0"]')).toHaveAccessibleDescription('You signed up for Tuesdays');
        await waitFor(() => expect(within(first).getByRole('button', { name: 'Westview K-8, Tue, Dec 1' })).toHaveFocus());

        await userEvent.click(canvas.getByRole('radio', { name: 'List' }));
        await expect(canvas.getByRole('button', { name: /^Show: / })).toHaveTextContent('Show: Semester');
        await userEvent.click(pill(canvas, 'All sessions'));
        const westview = rowFor(canvas, 'All sessions', 'Ms. Adeyemi, period 6');
        await expect(westview).toHaveTextContent('3 of 5');
        await expect(westview).toHaveTextContent('You signed up');
        await expect(within(westview).queryAllByRole('button')).toHaveLength(0);
    },
};

/**
 * See other slots on a filled slot closes the Modal for Open to you: the slot
 * has left it, focus is on the next row, and All sessions reads
 * "Weekly · Full" with every spot taken.
 */
export const SeeOtherSlots = {
    name: 'Test: a filled slot, then See other slots',
    tags: TEST,
    args: { state: 'slotFilled' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const dialog = await openWestviewSignUp(canvasElement);
        await userEvent.click(within(dialog).getByRole('button', { name: 'Sign up' }));
        await userEvent.click(within(dialog).getByRole('button', { name: 'See other slots' }));

        await waitFor(() => expect(within(canvasElement.ownerDocument.body).queryByRole('alertdialog')).toBeNull());
        await expect(canvas.getByRole('heading', { level: 2, name: /^Open to you/ })).toHaveTextContent('6');
        await waitFor(() => expect(dateCell(canvas, 'Open to you', 'Wed from Dec 2')).toHaveFocus());

        await userEvent.click(pill(canvas, 'All sessions'));
        const westview = rowFor(canvas, 'All sessions', 'Ms. Adeyemi, period 6');
        await expect(westview).toHaveTextContent('5 of 5');
        await expect(westview).toHaveTextContent('Weekly · Full');
        await expect(within(westview).queryAllByRole('button')).toHaveLength(0);
    },
};

/**
 * Take a fill-in, then Undo: the row comes back to Open to you (7 again),
 * leaves Mine, reads "Fill-in, one session" with Take session in All
 * sessions, and focus is on it.
 */
export const TakeThenUndo = {
    name: 'Test: take a fill-in, then Undo',
    tags: TEST,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('button', { name: TAKE_LINCOLN }));
        const flag = await flagOf(canvas, TAKEN);

        await userEvent.click(within(flag).getByRole('button', { name: 'Undo' }));
        await expect(args.onUndoTake).toHaveBeenLastCalledWith(expect.objectContaining({ school: 'Lincoln Middle', date: 'Fri, Nov 20' }), { from: 'open' });
        await waitFor(() => expect(canvas.queryByText(TAKEN)).toBeNull());
        await waitFor(() => expect(dateCell(canvas, 'Open to you', 'Fri, Nov 20')).toHaveFocus());
        await expect(canvas.getByRole('heading', { level: 2, name: /^Open to you/ })).toHaveTextContent('7');
        await expect(dates(canvas, 'Open to you')).toEqual(['Fri, Nov 20', 'Wed, Nov 25', 'Tue from Dec 1', 'Wed from Dec 2']);
        await expectMineThisWeek(canvas);

        await userEvent.click(pill(canvas, 'All sessions'));
        const lincoln = rowFor(canvas, 'All sessions', 'Ms. Park, period 5');
        await expect(lincoln).toHaveTextContent('Fill-in, one session');
        await expect(within(lincoln).getByRole('button', { name: TAKE_LINCOLN })).toBeInTheDocument();
    },
};

/**
 * All sessions lists every session a tutor could join: the tutor's own say
 * "You are on this", a full weekly slot "Weekly · Full", and only fill-ins
 * and open weekly slots offer an action. Mine brings the week back.
 */
export const SwitchToAllSessions = {
    name: 'Test: switch to All sessions',
    tags: TEST,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Sessions' });
        await userEvent.click(pill(canvas, 'All sessions'));
        await expect(args.onViewChange).toHaveBeenLastCalledWith('all');
        await expect(pill(canvas, 'All sessions')).toHaveAttribute('aria-selected', 'true');

        await expect(dates(canvas, 'All sessions')).toEqual([
            'Thu, Nov 19', 'Fri, Nov 20', 'Mon, Nov 23', 'Wed, Nov 25', 'Tue from Dec 1', 'Wed, from Dec 2', 'Thu, from Dec 3',
        ]);
        const rows = bodyRows(canvas, 'All sessions');
        await expect(rows.map((row) => within(row).getAllByRole('cell')[5].textContent)).toEqual([
            'You are on this', 'Fill-in, one session', 'You are on this', 'Fill-in, one session',
            'Weekly · 22 sessions', 'Weekly · 22 sessions', 'Weekly · Full',
        ]);
        await expect(rows.map((row) => within(row).queryAllByRole('button').map((b) => b.textContent).join(''))).toEqual([
            '', 'Take', '', 'Take', 'Sign up', 'Sign up', '',
        ]);
        await expect(canvas.getByText('1–7 of 7')).toBeInTheDocument();

        await userEvent.click(pill(canvas, 'Mine'));
        await expectMineThisWeek(canvas);
    },
};

/** Open to you pages through all seven: the second page holds the last three. */
export const PageOpenToYou = {
    name: 'Test: page Open to you',
    tags: TEST,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Sessions' });
        const pager = canvas.getByRole('navigation', { name: 'Open to you pages' });
        await userEvent.click(within(pager).getByRole('button', { name: /2/ }));
        await expect(dates(canvas, 'Open to you')).toEqual(['Mon, Dec 7', 'Tue from Dec 8', 'Wed, Dec 9']);
        await expect(canvas.getByText('5–7 of 7')).toBeInTheDocument();
        await userEvent.click(within(pager).getByRole('button', { name: /1/ }));
        await expect(canvas.getByText('1–4 of 7')).toBeInTheDocument();
    },
};

/** The open Modal with this name, found on the whole page: it draws in a portal, outside the story's canvas. */
const dialogNamed = async (canvasElement, name) => within(canvasElement.ownerDocument.body).findByRole('dialog', { name });

/** The same for a Modal that asks a question. */
const confirmNamed = async (canvasElement, name) => within(canvasElement.ownerDocument.body).findByRole('alertdialog', { name });

/** Presses a Sign up, then Not now in the Modal it opens, and waits for focus to come back to the Sign up. */
const notNow = async (canvasElement, signUp, title) => {
    await userEvent.click(signUp);
    await userEvent.click(within(await confirmNamed(canvasElement, title)).getByRole('button', { name: 'Not now' }));
    await waitFor(() => expect(within(canvasElement.ownerDocument.body).queryByRole('alertdialog')).toBeNull());
    await waitFor(() => expect(signUp).toHaveFocus());
};

/**
 * The seam test: each row action reports its row through its callback.
 * Take session in Open to you and All sessions, Open session and the
 * school's name on today's row; Sign up opens its Modal, which Not now
 * closes without signing the tutor up.
 */
export const RowActions = {
    name: 'Test: row actions',
    tags: TEST,
    // Its own spies: other stories take fill-ins too, and it counts its calls.
    args: { onTakeSession: fn(), onSignUp: fn(), onOpenSession: fn() },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Sessions' });

        // Before the take: the fill-in it takes lands in Mine at Lincoln Middle too.
        await userEvent.click(canvas.getByRole('button', { name: 'Open session, Lincoln Middle, Thu, Nov 19' }));
        await expect(args.onOpenSession).toHaveBeenLastCalledWith(expect.objectContaining({ school: 'Lincoln Middle', date: 'Thu, Nov 19' }));
        await userEvent.click(canvas.getByRole('link', { name: /^Thu, Nov 19 Today(,|$)/ }));
        await expect(args.onOpenSession).toHaveBeenCalledTimes(2);

        await userEvent.click(canvas.getByRole('button', { name: 'Take session, Lincoln Middle, Fri, Nov 20' }));
        await expect(args.onTakeSession).toHaveBeenLastCalledWith(expect.objectContaining({ school: 'Lincoln Middle', date: 'Fri, Nov 20' }), { from: 'open' });
        // Sign up opens its Modal; Not now closes it, and only its primary Button signs the tutor up.
        await notNow(canvasElement, canvas.getByRole('button', { name: /^Sign up, Roosevelt Middle/ }), 'Sign up for Wednesdays?');

        await userEvent.click(pill(canvas, 'All sessions'));
        const all = within(table(canvas, 'All sessions'));
        await userEvent.click(all.getByRole('button', { name: 'Take session, Roosevelt Middle, Wed, Nov 25' }));
        await expect(args.onTakeSession).toHaveBeenLastCalledWith(expect.objectContaining({ school: 'Roosevelt Middle', date: 'Wed, Nov 25' }), { from: 'all' });
        await notNow(canvasElement, all.getByRole('button', { name: 'Sign up, Westview K-8, Tue from Dec 1' }), 'Sign up for Tuesdays?');

        await expect(args.onTakeSession).toHaveBeenCalledTimes(2);
        await expect(args.onSignUp).not.toHaveBeenCalled();
    },
};

/** Picks a range in "Show:" and waits for the trigger to name it. */
const chooseRange = async (canvasElement, label) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: /^Show: / }));
    const body = within(canvasElement.ownerDocument.body);
    await clickWhenPointable(await body.findByRole('option', { name: label }));
    await waitFor(() => expect(canvas.getByRole('button', { name: /^Show: / })).toHaveTextContent(`Show: ${label}`));
};

/**
 * The range filter: Next week shows the session the school moved and the
 * days schools close, with no Earlier row; This month and Semester list each
 * week under its band; This week brings the week back.
 */
export const ChangeRange = {
    name: 'Test: change the range',
    tags: TEST,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Sessions' });

        await chooseRange(canvasElement, 'Next week');
        await expect(args.onRangeChange).toHaveBeenLastCalledWith('next');
        await expect(dates(canvas, 'Your sessions')).toEqual(['Mon, Nov 23', 'Tue, Nov 24', 'Nov 26 and 27']);
        const moved = rowFor(canvas, 'Your sessions', 'Mon, Nov 23');
        await expect(within(moved).getByText('Moved from 2:15 PM').closest('[tabindex="0"]'))
            .toHaveAccessibleDescription('Moved by the school on Nov 18');
        const closed = rowFor(canvas, 'Your sessions', 'Nov 26 and 27');
        await expect(closed).toHaveTextContent('Schools closed');
        await expect(closed).toHaveTextContent('Thanksgiving');
        await expect(canvas.queryByRole('button', { name: /^Earlier/ })).toBeNull();
        await expect(canvas.getByText('3 sessions')).toBeInTheDocument();

        await chooseRange(canvasElement, 'This month');
        await expect(dates(canvas, 'Your sessions')).toEqual([
            'Earlier this week 22 sessions', 'Mon, Nov 16', 'Tue, Nov 17',
            'This week', 'Thu, Nov 19 Today', 'Fri, Nov 20',
            'Nov 23 to 27', 'Mon, Nov 23', 'Tue, Nov 24', 'Nov 26 and 27',
            'Nov 30', 'Mon, Nov 30',
        ]);
        await expect(canvas.getByText('8 sessions')).toBeInTheDocument();

        await chooseRange(canvasElement, 'Semester');
        await expect(dates(canvas, 'Your sessions').filter((text) => /^(This week|Nov 23 to 27|Nov 30 to Dec 4|Dec 7 to 11)$/.test(text)))
            .toEqual(['This week', 'Nov 23 to 27', 'Nov 30 to Dec 4', 'Dec 7 to 11']);
        await expect(canvas.getByText('15 sessions')).toBeInTheDocument();

        await chooseRange(canvasElement, 'This week');
        await expectMineThisWeek(canvas);
    },
};

/**
 * Search narrows Mine and its count as the tutor types; a search that
 * matches nothing shows the table's empty view, and clearing it brings the
 * week back.
 */
export const SearchSchedule = {
    name: 'Test: search the Schedule',
    tags: TEST,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Sessions' });
        await chooseRange(canvasElement, 'This month');
        const field = canvas.getByRole('searchbox', { name: 'Search sessions' });

        await userEvent.type(field, 'westview');
        await expect(args.onSearchChange).toHaveBeenLastCalledWith('westview');
        await expect(dates(canvas, 'Your sessions')).toEqual([
            'Earlier this week 11 session', 'Mon, Nov 16', 'This week', 'Fri, Nov 20', 'Nov 23 to 27', 'Mon, Nov 23', 'Nov 30', 'Mon, Nov 30',
        ]);
        await expect(canvas.getByText('4 sessions')).toBeInTheDocument();

        await userEvent.clear(field);
        await userEvent.type(field, 'Carver');
        await expect(canvas.queryByRole('table', { name: 'Your sessions' })).toBeNull();
        await expect(canvas.getByText('No sessions match “Carver”.')).toBeInTheDocument();
        await expect(canvas.getByText('0 sessions')).toBeInTheDocument();

        await userEvent.clear(field);
        await chooseRange(canvasElement, 'This week');
        await expectMineThisWeek(canvas);
    },
};

/** A session whose recording upload stopped, under the Earlier band, offering Upload. */
export const EarlierUploadStopped = {
    name: 'Earlier: a recording upload stopped',
    args: { state: 'uploadStopped', now: SESSIONS_NOV_13_NOW },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const upload = await canvas.findByRole('button', { name: 'Upload, Lincoln Middle, Thu, Nov 12' });
        // The row is below the fold; the screen scrolls to it.
        upload.scrollIntoView({ block: 'center' });
    },
};

/**
 * Earlier sessions show under their band without a toggle; their count
 * stays neutral, as nothing there needs the tutor.
 */
export const EarlierBand = {
    name: 'Test: Earlier band and rows',
    tags: TEST,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await expect(canvas.queryByRole('button', { name: /^Earlier/ })).toBeNull();
        await expect(dates(canvas, 'Your sessions')).toEqual([
            'Earlier this week 22 sessions', 'Mon, Nov 16', 'Tue, Nov 17', 'This week', 'Thu, Nov 19 Today', 'Fri, Nov 20',
        ]);
        await expect(rowFor(canvas, 'Your sessions', 'Mon, Nov 16')).toHaveTextContent('Reflected');
        await userEvent.click(canvas.getByRole('link', { name: /^Mon, Nov 16(,|$)/ }));
        await expect(args.onOpenReflection).toHaveBeenLastCalledWith(expect.objectContaining({ date: 'Mon, Nov 16' }));
        await expectMineThisWeek(canvas);
    },
};

/**
 * The seam test for the Earlier rows: Start reflection on an owed row, the
 * read-only open on a reflected one, and, on Fri, Nov 13, Upload on the
 * session whose recording upload stopped. Each reports its row; nothing opens.
 */
export const EarlierActions = {
    name: 'Test: Earlier row actions',
    tags: TEST,
    args: { state: 'uploadStopped', now: SESSIONS_NOV_13_NOW },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await expect(canvas.queryByRole('button', { name: /^Earlier/ })).toBeNull();
        const band = await canvas.findByRole('rowheader', { name: /^Earlier this week/ });
        await expect(band).toHaveTextContent('Earlier this week 2 need you');
        await expect(within(band).getByText(/need you$/).closest('[tabindex="0"]'))
            .toHaveAccessibleDescription('Mon Nov 9 is owed; Thu Nov 12 needs its recording.');

        const upload = rowFor(canvas, 'Your sessions', 'Thu, Nov 12');
        await expect(within(upload).queryByText('Upload stopped')).toBeNull();
        await expect(within(upload).getByText('Escalation · In review').closest('[tabindex="0"]'))
            .toHaveAccessibleDescription('Iris Calloway, well-being, High. Sam R. opened it Thu 4:52 PM; due Fri Nov 13. Upload stopped: Reflection submitted Thu 4:58 PM. The recording upload stopped at 41%; it resumes where it left off.');
        await userEvent.click(within(upload).getByRole('button', { name: 'Upload, Lincoln Middle, Thu, Nov 12' }));
        await expect(args.onUpload).toHaveBeenLastCalledWith(expect.objectContaining({ date: 'Thu, Nov 12', reflection: 'upload' }));

        await userEvent.click(canvas.getByRole('button', { name: 'Write reflection, Westview K-8, Mon, Nov 9' }));
        await expect(args.onStartReflection).toHaveBeenLastCalledWith(expect.objectContaining({ date: 'Mon, Nov 9', reflection: 'owed' }));
        await userEvent.click(canvas.getByRole('link', { name: /^Tue, Nov 10(,|$)/ }));
        await expect(args.onOpenReflection).toHaveBeenLastCalledWith(expect.objectContaining({ date: 'Tue, Nov 10', reflection: 'reflected' }));

        await expect(rowFor(canvas, 'Your sessions', 'Fri, Nov 13')).toHaveTextContent('Join opens 2:05 PM');
        await expect(canvas.queryByRole('dialog')).toBeNull();
    },
};

/* ---------- Call off or ask for a swap ---------- */

// Thu, Nov 19 at 1:48 PM, when the boards send the call-off. The presets show Next week, where Monday's session is.
const CALL_OFF_ARGS = { now: '2026-11-19T13:48:00', range: 'next' };
const MORE_MONDAY = 'More actions, Westview K-8, Mon, Nov 23';
const CANT_MAKE_IT = 'Can’t make it?';

/** A row's More actions button, by its name. */
const moreButton = (canvasElement, more) => within(canvasElement).findByRole('button', { name: more });

/**
 * The item texts of the menu a row's More actions opened: the popup its
 * trigger controls, so a menu another story or row left open is never read.
 * The menu renders outside the canvas.
 */
const menuItemsOf = async (trigger) => {
    const doc = trigger.ownerDocument;
    let menu = null;
    await waitFor(() => {
        menu = doc.getElementById(trigger.getAttribute('aria-controls') ?? '');
        expect(menu?.querySelector('[role="menuitem"]')).toBeTruthy();
    });
    return [...menu.querySelectorAll('[role="menuitem"]')].map((item) => item.textContent);
};

/** Opens a row's More actions and returns its items. */
const openMenu = async (canvasElement, more = MORE_MONDAY) => {
    const trigger = await moreButton(canvasElement, more);
    await userEvent.click(trigger);
    return menuItemsOf(trigger);
};

/** Opens a row's More actions, unless it is open already, and picks `item`. */
const pickFromMenu = async (canvasElement, item, more = MORE_MONDAY) => {
    const trigger = await moreButton(canvasElement, more);
    if (trigger.getAttribute('aria-expanded') !== 'true') await userEvent.click(trigger);
    await menuItemsOf(trigger);
    const menu = canvasElement.ownerDocument.getElementById(trigger.getAttribute('aria-controls'));
    await userEvent.click(within(menu).getByRole('menuitem', { name: item }));
};

/** Closes the open row menu with Escape, so no menu is left open when the story ends. */
const closeMenu = async (canvasElement, more = MORE_MONDAY) => {
    const trigger = await moreButton(canvasElement, more);
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'false'));
};

/**
 * Waits for the Flag with this title to leave. A leaving Flag stays mounted
 * until its exit motion ends, marked `data-leaving`; gone counts too.
 */
const expectFlagLeaving = (canvas, title) => waitFor(() => {
    const flag = canvas.queryByText(title)?.closest('.plus-flag');
    expect(!flag || flag.hasAttribute('data-leaving'), `the "${title}" Flag is leaving`).toBe(true);
});

/**
 * Picks Illness, the one reason the boards draw. While the list shows, the
 * docs guard counts nothing: the list sits in the Modal's in-place Blanket.
 */
const chooseIllness = async (canvasElement, dialog) => {
    await userEvent.click(within(dialog).getByRole('combobox', { name: /^Reason/ }));
    const illness = await within(canvasElement.ownerDocument.body).findByRole('option', { name: 'Illness' });
    // The list counts as shown once its entry motion ends, however long that takes.
    await Promise.all((illness.closest('.plus-listbox--floating').getAnimations?.() ?? []).map((motion) => motion.finished.catch(() => {})));
    await expect(findEscapes(canvasElement)).toEqual([]);
    await userEvent.click(illness);
    // The list leaves on its exit motion, which runs slowly in a window without focus. Closed, it stays in the page, hidden.
    await waitFor(() => expect(canvasElement.ownerDocument.body.querySelector('.plus-listbox--floating:not([hidden])')).toBeNull(), { timeout: 5000 });
};

/** Calls off Monday's session at Westview K-8, more than 12 hours out, and waits for the Modal to close. */
const callOffMonday = async (canvasElement) => {
    await pickFromMenu(canvasElement, 'Call off this session');
    const dialog = await dialogNamed(canvasElement, CANT_MAKE_IT);
    await chooseIllness(canvasElement, dialog);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Call off session' }));
    await waitFor(() => expect(within(canvasElement.ownerDocument.body).queryByRole('dialog')).toBeNull());
};

/** The tag with this text in a row, by the element that holds its tip. */
const tipTagOf = (row, text) => within(row).getByText(text).closest('[tabindex="0"]');

/**
 * Call off: the row menu. On a scheduled session that is not today's and not
 * canceled, More actions offers Call off this session and Ask for a swap.
 * Today's session and the ones the school canceled have none.
 */
export const CallOffMenu = {
    name: 'Call off: the row menu',
    args: CALL_OFF_ARGS,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(actionsIn(rowFor(canvas, 'Your sessions', 'Nov 26 and 27')), 'closed schools offer no action to press').toHaveLength(0);
        await expect(await openMenu(canvasElement)).toEqual(['Call off this session', 'Ask for a swap', 'Leave this weekly slot']);
    },
};

/**
 * Call off: the row menu at short notice. Today's session at Lincoln Middle
 * starts in under 12 hours, and its More actions offers Call off this session.
 */
export const CallOffLateMenu = {
    name: 'Call off: the row menu at short notice',
    args: { now: CALL_OFF_ARGS.now },
    play: async ({ canvasElement }) => {
        const more = 'More actions, Lincoln Middle, Thu, Nov 19';
        const trigger = await moreButton(canvasElement, more);
        // The row is below the fold; the screen scrolls to it, then opens its menu.
        trigger.scrollIntoView({ block: 'center' });
        await expect(await openMenu(canvasElement, more)).toContain('Call off this session');
    },
};

/**
 * Call off: the form. Call off this session opens one 8-column Modal, "Can’t
 * make it?", on Monday's session at Westview K-8, more than 12 hours out:
 * Ask for a swap or Call off (chosen from the menu), each with one line on
 * what happens, and a Reason, here Illness. Keep session sends nothing; Call
 * off session sends it.
 */
export const CallOffForm = {
    name: 'Call off: the form',
    args: CALL_OFF_ARGS,
    play: async ({ canvasElement, args }) => {
        const sent = args.onCallOff.mock.calls.length;
        await pickFromMenu(canvasElement, 'Call off this session');
        const dialog = await dialogNamed(canvasElement, CANT_MAKE_IT);
        await expect(dialog).toHaveClass('plus-dialog-width-8-col');
        await expect(dialog).toHaveTextContent('Mon, Nov 23 · 1:45–2:45 PM · Westview K-8, Mr. Okafor');
        await expect(within(dialog).queryByText('Starts in under 12 hours')).toBeNull();
        await expect(within(dialog).getByRole('radio', { name: /^Call off/ })).toHaveAttribute('aria-checked', 'true');
        await chooseIllness(canvasElement, dialog);
        await expect(within(dialog).getByRole('combobox', { name: /^Reason/ })).toHaveTextContent('Illness');
        await expect(within(dialog).getByRole('button', { name: 'Keep session' })).toBeInTheDocument();
        await expect(within(dialog).getByRole('button', { name: 'Call off session' })).toBeEnabled();
        await expect(args.onCallOff.mock.calls.length, 'nothing is sent yet').toBe(sent);
    },
};

/**
 * Call off: late. Under 12 hours before a session the same Modal opens with
 * a warning: "Starts in under 12 hours", and the supervisor records Excused
 * or Unexcused. Read from "now", Tue, Nov 24 at 10:30 PM: the tutor took the
 * Roosevelt Middle fill-in for Wed, Nov 25 at 10:00, then asks for a swap.
 */
export const CallOffLate = {
    name: 'Call off: late',
    args: { now: '2026-11-24T22:30:00', range: 'next' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('button', { name: 'Take session, Roosevelt Middle, Wed, Nov 25' }));
        await pickFromMenu(canvasElement, 'Ask for a swap', 'More actions, Roosevelt Middle, Wed, Nov 25');
        const dialog = await dialogNamed(canvasElement, CANT_MAKE_IT);
        await expect(dialog).toHaveTextContent('Wed, Nov 25 · 10:00–11:00 AM · Roosevelt Middle, Mr. Haddad');
        const notice = within(dialog).getByText('Starts in under 12 hours').closest('.plus-section-message');
        await expect(notice).toHaveTextContent('Sam R. records Excused or Unexcused.');
        await expect(within(notice.closest('.plus-section-message')).queryByRole('button'), 'the warning has no ×').toBeNull();
        await expect(within(dialog).getByRole('radio', { name: /^Ask for a swap/ })).toHaveAttribute('aria-checked', 'true');
        await chooseIllness(canvasElement, dialog);
        await expect(within(dialog).getByRole('button', { name: 'Ask for a swap' })).toBeEnabled();
    },
};

/**
 * Call off: sent. Call off session, more than 12 hours out, is approved at
 * once: a Flag says "Call-off approved", the row reads "Called off · Auto"
 * with when it was sent in its tip, and focus is back on the row's More
 * actions.
 */
export const CallOffSent = {
    name: 'Call off: sent',
    args: CALL_OFF_ARGS,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await callOffMonday(canvasElement);
        await expect(args.onCallOff).toHaveBeenLastCalledWith(
            expect.objectContaining({ school: 'Westview K-8', date: 'Mon, Nov 23' }),
            { mode: 'calloff', reason: 'illness', late: false, sentAt: new Date('2026-11-19T13:48:00') },
        );
        await expect(await flagOf(canvas, 'Call-off approved')).toHaveTextContent('Sam R. is told.');
        const monday = rowFor(canvas, 'Your sessions', 'Mon, Nov 23');
        await expect(tipTagOf(monday, 'Called off · Auto'))
            .toHaveAccessibleDescription('Sent Thu Nov 19, 1:48 PM. More than 12 hours out, so it is approved automatically. Sam R. is told.');
        await waitFor(() => expect(within(monday).getByRole('button', { name: MORE_MONDAY })).toHaveFocus());
        // Resting the pointer on the Flag holds its countdown, so the story stays on it.
        await userEvent.hover(await flagOf(canvas, 'Call-off approved'));
    },
};

/** Picks Ask for a swap on Monday's session and gives the reason, without sending it. */
const fillSwapForm = async (canvasElement) => {
    await pickFromMenu(canvasElement, 'Ask for a swap');
    const dialog = await dialogNamed(canvasElement, CANT_MAKE_IT);
    await chooseIllness(canvasElement, dialog);
    return dialog;
};

/** Swap: the form. Ask for a swap opens "Can’t make it?" with Ask for a swap chosen, here with a Reason of Illness. */
export const SwapForm = {
    name: 'Swap: the form',
    args: CALL_OFF_ARGS,
    play: async ({ canvasElement }) => {
        const dialog = await fillSwapForm(canvasElement);
        await expect(within(dialog).getByRole('radio', { name: /^Ask for a swap/ })).toHaveAttribute('aria-checked', 'true');
        await expect(within(dialog).getByRole('button', { name: 'Ask for a swap' })).toBeEnabled();
    },
};

/** Swap: sent. A Flag says "Swap request sent" and Monday's row reads "Swap requested". */
export const SwapSent = {
    name: 'Swap: sent',
    args: CALL_OFF_ARGS,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const dialog = await fillSwapForm(canvasElement);
        await userEvent.click(within(dialog).getByRole('button', { name: 'Ask for a swap' }));
        await waitFor(() => expect(within(canvasElement.ownerDocument.body).queryByRole('dialog')).toBeNull());
        const flag = await flagOf(canvas, 'Swap request sent');
        await expect(rowFor(canvas, 'Your sessions', 'Mon, Nov 23')).toHaveTextContent('Swap requested');
        // Resting the pointer on the Flag holds its countdown, so the story stays on it.
        await userEvent.hover(flag);
    },
};

/**
 * Call off: withdraw. Once a call-off is sent, the row's More actions holds
 * only Withdraw call-off; picking it takes the call-off back: its Flag
 * leaves and the row reads "Moved from 2:15 PM" again.
 */
export const CallOffWithdraw = {
    name: 'Call off: withdraw',
    args: CALL_OFF_ARGS,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await callOffMonday(canvasElement);
        await flagOf(canvas, 'Call-off approved');
        await expect(await openMenu(canvasElement)).toEqual(['Withdraw call-off']);
        await pickFromMenu(canvasElement, 'Withdraw call-off');
        await expect(args.onWithdrawCallOff).toHaveBeenLastCalledWith(expect.objectContaining({ date: 'Mon, Nov 23' }));
        await expectFlagLeaving(canvas, 'Call-off approved');
        await expect(await flagOf(canvas, "You're back on Westview K-8, Mon Nov 23")).toHaveTextContent('Added to your schedule.');
        await expect(rowFor(canvas, 'Your sessions', 'Mon, Nov 23')).toHaveTextContent('Moved from 2:15 PM');
    },
};

/** More actions on the tutor's Tuesday at Lincoln Middle, one session of a weekly slot. */
const MORE_TUESDAY = 'More actions, Lincoln Middle, Tue, Nov 24';
const LEAVE_TUESDAYS = 'Leave Tuesdays at Lincoln Middle?';
const LEAVE_SENT = 'Leave request sent to Sam R.';

/** Opens the leave Modal from Tuesday's More actions. */
const openLeave = async (canvasElement) => {
    await pickFromMenu(canvasElement, 'Leave this weekly slot', MORE_TUESDAY);
    return dialogNamed(canvasElement, LEAVE_TUESDAYS);
};

/** Picks a reason in the leave Modal, then waits for the list to close. */
const chooseLeaveReason = async (canvasElement, dialog, reason) => {
    await userEvent.click(within(dialog).getByRole('combobox', { name: /^Reason/ }));
    await userEvent.click(await within(canvasElement.ownerDocument.body).findByRole('option', { name: reason }));
    await waitFor(() => expect(canvasElement.ownerDocument.body.querySelector('.plus-listbox--floating:not([hidden])')).toBeNull(), { timeout: 5000 });
};

/** Asks to leave the Tuesdays, and waits for the Modal to close. */
const askToLeave = async (canvasElement, reason = 'Class schedule changed') => {
    const dialog = await openLeave(canvasElement);
    await chooseLeaveReason(canvasElement, dialog, reason);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Ask to leave' }));
    await waitFor(() => expect(within(canvasElement.ownerDocument.body).queryByRole('dialog')).toBeNull());
};

/**
 * Leave a weekly slot: the row menu. A session of a weekly slot offers Leave
 * this weekly slot under Call off this session and Ask for a swap.
 */
export const LeaveSlotMenu = {
    name: 'Leave a slot: the row menu',
    args: CALL_OFF_ARGS,
    play: async ({ canvasElement }) => {
        await expect(await openMenu(canvasElement, MORE_TUESDAY)).toEqual(['Call off this session', 'Ask for a swap', 'Leave this weekly slot']);
    },
};

/**
 * Leave a weekly slot: the form. It names the slot, says how many sessions
 * the tutor would leave and that the supervisor approves it, and asks for a
 * Reason.
 */
export const LeaveSlotForm = {
    name: 'Leave a slot: the form',
    args: { ...CALL_OFF_ARGS, onLeaveSlot: fn() },
    play: async ({ canvasElement, args }) => {
        const dialog = await openLeave(canvasElement);
        await expect(dialog).toHaveTextContent('Ms. Whitaker · 3:30–4:30 PM');
        await expect(factsOf(dialog)).toEqual([
            'You would leave: 23 sessions, Nov 24 to May 25',
            'What happens: Sam R. approves it. Until then you stay on every session.',
        ]);
        await expect(within(dialog).queryByText(/under 12 hours/)).toBeNull();
        await expect(within(dialog).getByRole('button', { name: 'Keep slot' })).toBeInTheDocument();
        await expect(within(dialog).getByRole('button', { name: 'Ask to leave' })).toBeEnabled();
        await expect(args.onLeaveSlot).not.toHaveBeenCalled();
    },
};

/**
 * Leave a weekly slot: sent. Every session of the slot reads Leave requested,
 * the other sessions read as before, and the menu offers to take it back.
 */
export const LeaveSlotSent = {
    name: 'Leave a slot: sent',
    args: { ...CALL_OFF_ARGS, range: 'semester' },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await askToLeave(canvasElement);
        await expect(args.onLeaveSlot).toHaveBeenLastCalledWith(
            expect.objectContaining({ school: 'Lincoln Middle', date: 'Tue, Nov 24' }),
            { reason: 'class', note: '', instant: false, sentAt: new Date('2026-11-19T13:48:00') },
        );
        await expect(await flagOf(canvas, LEAVE_SENT)).toHaveTextContent('You hear back by email. Until then you stay on every session.');
        const asked = bodyRows(canvas, 'Your sessions').filter((row) => within(row).queryByText('Leave requested'));
        await expect(asked.map((row) => row.cells[0].textContent)).toEqual(['Tue, Nov 24', 'Tue, Dec 1', 'Tue, Dec 8']);
        await expect(tipTagOf(asked[0], 'Leave requested'))
            .toHaveAccessibleDescription('Sent Thu Nov 19, 1:48 PM. You stay on every session until Sam R. approves it.');
        await waitFor(() => expect(canvas.getByRole('button', { name: MORE_TUESDAY })).toHaveFocus());
        // The rows are below the fold; the screen scrolls to them.
        asked[1].scrollIntoView({ block: 'center' });
        await userEvent.hover(await flagOf(canvas, LEAVE_SENT));
    },
};

/** Ask to leave with no reason sends nothing: Reason says so and takes focus. */
export const TestLeaveNeedsAReason = {
    name: 'Leaving a slot needs a reason',
    tags: TEST,
    args: { ...CALL_OFF_ARGS, onLeaveSlot: fn() },
    play: async ({ canvasElement, args }) => {
        const dialog = await openLeave(canvasElement);
        await userEvent.click(within(dialog).getByRole('button', { name: 'Ask to leave' }));
        const reason = within(dialog).getByRole('combobox', { name: /^Reason/ });
        await expect(await within(dialog).findByText('Choose a reason.')).toBeInTheDocument();
        await waitFor(() => expect(reason).toHaveFocus());
        await expect(args.onLeaveSlot).not.toHaveBeenCalled();
        await userEvent.click(within(dialog).getByRole('button', { name: 'Keep slot' }));
        await waitFor(() => expect(within(canvasElement).getByRole('button', { name: MORE_TUESDAY })).toHaveFocus());
        await expect(args.onLeaveSlot).not.toHaveBeenCalled();
    },
};

/** Withdraw leave request puts every session back as it was, and the menu offers to leave again. */
export const TestLeaveWithdraw = {
    name: 'A leave request can be withdrawn',
    tags: TEST,
    args: CALL_OFF_ARGS,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await askToLeave(canvasElement);
        await expect(await openMenu(canvasElement, MORE_TUESDAY)).toEqual(['Call off this session', 'Ask for a swap', 'Withdraw leave request']);
        await pickFromMenu(canvasElement, 'Withdraw leave request', MORE_TUESDAY);
        await expect(args.onWithdrawLeave).toHaveBeenLastCalledWith(expect.objectContaining({ date: 'Tue, Nov 24' }));
        await flagOf(canvas, "You're staying on Tuesdays at Lincoln Middle");
        await expect(rowFor(canvas, 'Your sessions', 'Tue, Nov 24')).toHaveTextContent('Scheduled');
        await expect(await openMenu(canvasElement, MORE_TUESDAY)).toContain('Leave this weekly slot');
    },
};

/** Under 12 hours before the slot's next session, the form says the request does not cover it. */
export const TestLeaveNextSessionSoon = {
    name: 'Leaving a slot warns about a session in under 12 hours',
    tags: TEST,
    args: { ...CALL_OFF_ARGS, now: '2026-11-24T08:00:00' },
    play: async ({ canvasElement }) => {
        const dialog = await openLeave(canvasElement);
        await expect(dialog).toHaveTextContent('The next session starts in under 12 hours');
        await expect(dialog).toHaveTextContent('Call off that session too.');
    },
};

/** A slot signed up for by mistake this visit is left at once: its sessions go, and it is open again. */
export const TestLeaveAMistake = {
    name: 'A mistaken sign-up is left at once',
    tags: TEST,
    args: { range: 'semester' },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const signUp = await openWestviewSignUp(canvasElement);
        await userEvent.click(within(signUp).getByRole('button', { name: 'Sign up' }));
        await flagOf(canvas, SIGNED_UP);
        await pickFromMenu(canvasElement, 'Leave this weekly slot', 'More actions, Westview K-8, Tue, Dec 1');
        const dialog = await dialogNamed(canvasElement, 'Leave Tuesdays at Westview K-8?');
        await chooseLeaveReason(canvasElement, dialog, 'Signed up by mistake');
        await expect(factsOf(dialog)).toContain('What happens: You leave right away. It doesn’t count as a call-off.');
        await userEvent.click(within(dialog).getByRole('button', { name: 'Leave slot' }));
        await expect(args.onLeaveSlot).toHaveBeenLastCalledWith(expect.objectContaining({ school: 'Westview K-8' }), expect.objectContaining({ reason: 'mistake', instant: true }));
        await flagOf(canvas, 'You left Tuesdays at Westview K-8');
        await expect(bodyRows(canvas, 'Your sessions').filter((row) => within(row).queryByText('New'))).toHaveLength(0);
        await expect(canvas.getByRole('button', { name: SIGN_UP_WESTVIEW })).toBeInTheDocument();
    },
};

/** A leave request that fails keeps its reason in the Modal and sends again. */
let leaveTries = 0;
export const TestLeaveFailsThenSends = {
    name: 'A leave request that fails keeps its reason',
    tags: TEST,
    args: {
        ...CALL_OFF_ARGS,
        onLeaveSlot: () => {
            leaveTries += 1;
            return leaveTries % 2 ? Promise.reject(new Error('offline')) : Promise.resolve();
        },
    },
    play: async ({ canvasElement }) => {
        leaveTries = 0;
        const canvas = within(canvasElement);
        const dialog = await openLeave(canvasElement);
        await chooseLeaveReason(canvasElement, dialog, 'Job conflict');
        await userEvent.click(within(dialog).getByRole('button', { name: 'Ask to leave' }));
        await expect(await within(dialog).findByText('Request didn’t send')).toBeInTheDocument();
        await expect(within(dialog).getByRole('combobox', { name: /^Reason/ })).toHaveTextContent('Job conflict');
        await clickWhenPointable(within(dialog).getByRole('button', { name: 'Try again' }));
        await waitFor(() => expect(within(canvasElement.ownerDocument.body).queryByRole('dialog')).toBeNull());
        await flagOf(canvas, LEAVE_SENT);
        await expect(rowFor(canvas, 'Your sessions', 'Tue, Nov 24')).toHaveTextContent('Leave requested');
    },
};

/**
 * Call off: excused. The supervisor recorded today's late call-off at
 * Lincoln Middle as Excused: the row reads "Called off · Excused", its tip
 * says when, and no menu is left. The decision comes from the host
 * (`callOffs`), read on Thu, Nov 19 at 3:10 PM.
 */
export const CallOffExcused = {
    name: 'Call off: excused',
    args: {
        now: '2026-11-19T15:10:00',
        callOffs: {
            'lincoln-middle-whitaker-nov-19': {
                mode: 'calloff',
                reason: 'illness',
                sentAt: '2026-11-19T13:48:00',
                decision: { outcome: 'excused', at: '2026-11-19T15:05:00' },
            },
        },
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const today = rowFor(canvas, 'Your sessions', 'Thu, Nov 19');
        await expect(tipTagOf(today, 'Called off · Excused'))
            .toHaveAccessibleDescription('Sam R. recorded it as Excused Thu Nov 19, 3:05 PM.');
        await expect(within(today).queryByRole('button', { name: /^More actions/ })).toBeNull();
        // The row sits low on the page; the screen scrolls to it.
        today.scrollIntoView({ block: 'center' });
    },
};

/**
 * Call off, then withdraw: the menu offers Call off this session; Send with
 * no reason marks Reason; with Illness the call-off is sent, approved, and
 * the row reads "Called off · Auto". Withdraw call-off takes it back: the Flag
 * leaves, the row reads "Moved from 2:15 PM" again, and the menu offers both
 * items once more.
 */
export const CallOffThenWithdraw = {
    name: 'Test: call off, then withdraw',
    tags: TEST,
    args: CALL_OFF_ARGS,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const sent = args.onCallOff.mock.calls.length;
        await pickFromMenu(canvasElement, 'Call off this session');
        const dialog = await dialogNamed(canvasElement, CANT_MAKE_IT);
        await userEvent.click(within(dialog).getByRole('button', { name: 'Call off session' }));
        const reason = within(dialog).getByRole('combobox', { name: /^Reason/ });
        await expect(reason).toHaveAttribute('aria-invalid', 'true');
        await expect(dialog).toHaveTextContent('Choose a reason.');
        await waitFor(() => expect(reason).toHaveFocus());
        await expect(args.onCallOff.mock.calls.length, 'a blocked Send sends nothing').toBe(sent);

        await chooseIllness(canvasElement, dialog);
        await userEvent.click(within(dialog).getByRole('button', { name: 'Call off session' }));
        await waitFor(() => expect(within(canvasElement.ownerDocument.body).queryByRole('dialog')).toBeNull());
        await flagOf(canvas, 'Call-off approved');
        await expect(rowFor(canvas, 'Your sessions', 'Mon, Nov 23')).toHaveTextContent('Called off · Auto');

        await pickFromMenu(canvasElement, 'Withdraw call-off');
        await expect(args.onWithdrawCallOff).toHaveBeenLastCalledWith(expect.objectContaining({ date: 'Mon, Nov 23' }));
        await expectFlagLeaving(canvas, 'Call-off approved');
        const monday = rowFor(canvas, 'Your sessions', 'Mon, Nov 23');
        await expect(monday).toHaveTextContent('Moved from 2:15 PM');
        await expect(monday).not.toHaveTextContent('Called off');
        await waitFor(() => expect(within(monday).getByRole('button', { name: MORE_MONDAY })).toHaveFocus());
        await expect(await openMenu(canvasElement)).toEqual(['Call off this session', 'Ask for a swap', 'Leave this weekly slot']);
        await closeMenu(canvasElement);
    },
};

/**
 * The lines a cell's visible text runs to, hidden text left out. Text in a tag
 * sits a little higher or lower than the text beside it, so pieces that overlap
 * in height count as one line.
 */
const linesOf = (el) => {
    const doc = el.ownerDocument;
    const walker = doc.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const rects = [];
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (!node.textContent.trim() || node.parentElement.closest('.visually-hidden')) continue;
        const range = doc.createRange();
        range.selectNodeContents(node);
        rects.push(...[...range.getClientRects()].filter((r) => r.width > 0));
    }
    rects.sort((one, other) => one.top - other.top);
    let lines = 0;
    let bottom = -Infinity;
    rects.forEach((rect) => {
        const middle = (rect.top + rect.bottom) / 2;
        if (middle >= bottom) lines += 1;
        bottom = Math.max(bottom, rect.bottom);
    });
    return lines;
};

const SCROLLS = 'table scrolls sideways';

/** What a table gets wrong: a clipped body cell or anything in one, a status tag on more than one line, a header on more than one line, a body cell on more than one line, or sideways scroll. */
const tableFaults = (tableEl) => {
    // Text read and not seen is meant to be one pixel wide: a tip read as a description, a count's name.
    const clipped = [...tableEl.querySelectorAll('tbody td, tbody td *')]
        .filter((el) => !el.closest('.visually-hidden, .plus-count__label'))
        .filter((el) => el.scrollWidth > el.clientWidth && getComputedStyle(el).overflowX !== 'visible')
        .map((el) => `clipped: ${el.textContent.trim()}`);
    const tags = [...tableEl.querySelectorAll('tbody .plus-status')]
        .filter((tag) => linesOf(tag) > 1)
        .map((tag) => `tag on ${linesOf(tag)} lines: ${tag.textContent.trim()}`);
    const headers = [...tableEl.querySelectorAll('thead th')]
        .filter((th) => linesOf(th) > 1)
        .map((th) => `header on ${linesOf(th)} lines: ${th.textContent.trim()}`);
    const multiLineCells = [...tableEl.querySelectorAll('tbody tr')]
        .filter((tr) => !tr.querySelector('[role="rowheader"]'))
        .flatMap((tr) => [...tr.querySelectorAll('td')])
        .filter((td) => linesOf(td) > 1)
        .map((td) => `cell on ${linesOf(td)} lines: ${td.textContent.trim()}`);
    // A tag's label or a Button can be cut without its cell being cut.
    const wideTags = [...tableEl.querySelectorAll('tbody .plus-status, tbody .plus-tag')]
        .filter((tag) => {
            const label = tag.querySelector('.plus-status__label, .plus-tag__label') || tag;
            return label.scrollWidth > label.clientWidth;
        })
        .map((tag) => `tag wider than column: ${tag.textContent.trim()}`);
    const cutButtons = [...tableEl.querySelectorAll('tbody .plus-btn, tbody button')]
        .filter((btn) => btn.scrollWidth > btn.clientWidth || linesOf(btn) > 1)
        .map((btn) => `button cut: ${btn.textContent.trim()}`);
    const scroll = tableEl.closest('.plus-table-shell-scroll, .plus-table-scroll');
    const scrolls = scroll && scroll.scrollWidth > scroll.clientWidth ? [SCROLLS] : [];
    return [...new Set([...clipped, ...tags, ...wideTags, ...cutButtons, ...headers, ...multiLineCells, ...scrolls])];
};

/** Both tables as they stand, Open to you and the Schedule's, each with what it gets wrong. */
const pageFaults = (canvas, schedule) => ({
    'Open to you': tableFaults(table(canvas, 'Open to you')),
    [schedule]: tableFaults(table(canvas, schedule)),
});
const NO_FAULTS = (schedule) => ({ 'Open to you': [], [schedule]: [] });

/**
 * The Sessions page is taller than the screen, so a reader's browser gives a scrollbar's width of it away. The
 * test browser draws its scrollbars over the page, at no width: the measured page gets an empty edge of a
 * scrollbar's width instead, where the scrollbar sits.
 */
const SCROLLBAR_WIDTH = '15px';
const SCROLLBAR_ROOM = <style>{`.plus-frame__surface { border-inline-end: ${SCROLLBAR_WIDTH} solid transparent; }`}</style>;

/** Measures on a 1280 screen, in the page's own fonts, once the Sidebar is docked open beside the page. */
const AT_1280 = {
    tags: [...TEST, 'measures-layout'],
    render: (args) => (
        <div style={{ inlineSize: 1280, blockSize: 800 }}>
            {SCROLLBAR_ROOM}
            <SessionsPage {...args} />
        </div>
    ),
};
const readyToMeasure = async (canvasElement) => {
    const canvas = within(canvasElement);
    await canvas.findByRole('heading', { level: 1, name: 'Sessions' });
    await canvasElement.ownerDocument.fonts?.ready;
    const nav = canvas.getByRole('navigation', { name: 'Main' });
    await expect(nav.closest('[inert]'), 'the Sidebar is live').toBeNull();
    await expect(within(nav).getByText('Sessions'), 'the Sidebar is open, its labels showing').toBeVisible();
    return canvas;
};

/**
 * On a 1280 screen with the Sidebar open and no call-off: every body cell in
 * Open to you and the Schedule shows its whole text and every header reads on
 * one line, in Mine over each range (today's row, with its Today tag,
 * included) and in All sessions. Read on Thu, Nov 19.
 */
export const TestTablesFitAt1280 = {
    ...AT_1280,
    name: 'Test: tables fit at 1280',
    play: async ({ canvasElement }) => {
        const canvas = await readyToMeasure(canvasElement);
        for (const label of ['This week', 'Next week', 'This month', 'Semester']) {
            if (label !== 'This week') await chooseRange(canvasElement, label);
            await expect(pageFaults(canvas, 'Your sessions'), `Mine, ${label}`).toEqual(NO_FAULTS('Your sessions'));
        }
        await userEvent.click(pill(canvas, 'All sessions'));
        await expect(pageFaults(canvas, 'All sessions'), 'All sessions').toEqual(NO_FAULTS('All sessions'));
    },
};

/** Measures on a 1024 screen, in the page's own fonts, once the Sidebar is docked open beside the page. */
const AT_1024 = {
    tags: [...TEST, 'measures-layout'],
    render: (args) => (
        <div style={{ inlineSize: 1024, blockSize: 800 }}>
            {SCROLLBAR_ROOM}
            <SessionsPage {...args} />
        </div>
    ),
};

/**
 * On a 1024 screen with the Sidebar open: no table scrolls sideways, and every
 * cell, tag and word shows whole, the narrow table leaving out what it can.
 */
export const TestTablesFitAt1024 = {
    ...AT_1024,
    name: 'Test: tables fit at 1024',
    play: async ({ canvasElement }) => {
        const canvas = await readyToMeasure(canvasElement);
        for (const label of ['This week', 'Next week', 'This month', 'Semester']) {
            if (label !== 'This week') await chooseRange(canvasElement, label);
            await expect(pageFaults(canvas, 'Your sessions'), `Mine, ${label}`).toEqual(NO_FAULTS('Your sessions'));
        }
        await userEvent.click(pill(canvas, 'All sessions'));
        await expect(pageFaults(canvas, 'All sessions'), 'All sessions').toEqual(NO_FAULTS('All sessions'));
    },
};

/**
 * Sibling stories measuring states at 1280: Earlier with Start reflection (last 2 weeks),
 * the Nov 13 state, and the busy-week Semester rows with 11:00 AM–12:00 PM range.
 */
export const TestEarlierTablesFitAt1280 = {
    ...AT_1280,
    name: 'Test: Earlier tables fit at 1280',
    args: { state: 'earlier' },
    play: async ({ canvasElement }) => {
        const canvas = await readyToMeasure(canvasElement);
        await expect(pageFaults(canvas, 'Your sessions'), 'Mine, Earlier (last 2 weeks)').toEqual(NO_FAULTS('Your sessions'));
    },
};

export const TestNov13TablesFitAt1280 = {
    ...AT_1280,
    name: 'Test: Nov 13 tables fit at 1280',
    args: { state: 'uploadStopped', now: SESSIONS_NOV_13_NOW },
    play: async ({ canvasElement }) => {
        const canvas = await readyToMeasure(canvasElement);
        await expect(pageFaults(canvas, 'Your sessions'), 'Mine, Nov 13 state').toEqual(NO_FAULTS('Your sessions'));
    },
};

export const TestBusyWeekTablesFitAt1280 = {
    ...AT_1280,
    name: 'Test: busy-week Semester tables fit at 1280',
    args: { state: 'busyWeek' },
    play: async ({ canvasElement }) => {
        const canvas = await readyToMeasure(canvasElement);
        await chooseRange(canvasElement, 'Semester');
        await expect(pageFaults(canvas, 'Your sessions'), 'Mine, busy-week Semester').toEqual(NO_FAULTS('Your sessions'));
    },
};

/**
 * The same with call-offs in Mine: the longest statuses (Called off ·
 * Unexcused, Pending · Sam R.) and More actions on the rows that offer it,
 * then All sessions, which shows no call-off. Read on Tue, Nov 24 at 9:10 AM.
 */
export const TestCallOffFitsAt1280 = {
    ...AT_1280,
    name: 'Test: call-off statuses fit at 1280',
    args: {
        now: '2026-11-24T09:10:00',
        range: 'next',
        callOffs: {
            'westview-k-8-okafor-nov-23': {
                mode: 'calloff',
                reason: 'illness',
                sentAt: '2026-11-23T08:00:00',
                decision: { outcome: 'unexcused', at: '2026-11-23T10:05:00' },
            },
            'lincoln-middle-whitaker-nov-24': { mode: 'calloff', reason: 'illness', sentAt: '2026-11-24T09:00:00' },
        },
    },
    play: async ({ canvasElement }) => {
        const canvas = await readyToMeasure(canvasElement);
        await expect(await canvas.findByText('Called off · Unexcused')).toBeInTheDocument();
        await expect(canvas.getByText('Pending · Sam R.')).toBeInTheDocument();
        await expect(pageFaults(canvas, 'Your sessions'), 'Mine, Next week').toEqual(NO_FAULTS('Your sessions'));
        await userEvent.click(pill(canvas, 'All sessions'));
        await expect(pageFaults(canvas, 'All sessions'), 'All sessions').toEqual(NO_FAULTS('All sessions'));
    },
};


/* ---------- Schedule, calendar ---------- */

/** The Calendar's grid in the Schedule, by its accessible name. */
const calendarOf = (canvas) => canvas.getByRole('group', { name: /^Calendar, / });
const hoursOf = (canvasElement) => [...canvasElement.querySelectorAll('[data-hour]')].map((el) => el.textContent);

/**
 * The Calendar presets keep their format, view and week in the story, so
 * Today, Previous week, Next week and the switches move as they do on the page.
 */
const CalendarPage = ({ format: initialFormat, view: initialView, week: initialWeek, ...args }) => {
    const [format, setFormat] = useState(initialFormat);
    const [view, setView] = useState(initialView);
    const [week, setWeek] = useState(initialWeek);
    return (
        <div style={{ blockSize: '100vh' }}>
            <SessionsPage
                {...args}
                format={format}
                onFormatChange={(next) => { setFormat(next); args.onFormatChange?.(next); }}
                view={view}
                onViewChange={(next) => { setView(next); args.onViewChange?.(next); }}
                week={week}
                onWeekChange={(next) => { setWeek(next); args.onWeekChange?.(next); }}
            />
        </div>
    );
};

const calendarStory = (story) => ({
    ...story,
    args: { format: 'calendar', view: 'mine', week: '2026-11-16', onFormatChange: fn(), onWeekChange: fn(), ...story.args },
    render: (args) => <CalendarPage {...args} />,
});

/**
 * Calendar: this week: Mine as a week, Mon, Nov 16 to Fri, Nov 20. Monday's
 * and Tuesday's sessions are past; today's says when joining opens and offers
 * Open session, with the line at now; Friday's canceled Westview K-8 session
 * is a note in the all-day row. The hour lines run from 12 PM to 4 PM.
 */
export const ScheduleCalendar = calendarStory({
    name: 'Calendar: this week',
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const grid = await canvas.findByRole('group', { name: 'Calendar, Nov 16 to 20' });
        await expect(canvas.getByRole('radio', { name: 'Calendar' })).toHaveAttribute('aria-checked', 'true');
        await expect(hoursOf(canvasElement)).toEqual(['12 PM', '1 PM', '2 PM', '3 PM', '4 PM']);
        const today = within(grid).getByRole('list', { name: 'Thu, Nov 19' });
        await expect(today).toHaveTextContent('Join opens 3:20 PM');
        await expect(within(today).getByRole('button', { name: 'Open session, Lincoln Middle, Thu, Nov 19' })).toBeInTheDocument();
        await expect(within(grid).getByRole('button', { name: 'Westview K-8 Canceled' }))
            .toHaveAccessibleDescription('The school is closed. No need to call off; it does not count against you.');
        await expect(within(grid).queryByRole('button', { name: /^Take session/ })).toBeNull();
    },
});

/**
 * Calendar: next week: next week, Nov 23 to 27. Monday's session the school
 * moved and Tuesday's; Thursday and Friday read Thanksgiving in the all-day
 * row. Wednesday's 10:00 fill-in, shown in All sessions, starts the hours at
 * 10 AM in Mine too, so the grid holds still when the view changes.
 */
export const ScheduleCalendarNextWeek = calendarStory({
    name: 'Calendar: next week',
    args: { week: '2026-11-23' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const grid = await canvas.findByRole('group', { name: 'Calendar, Nov 23 to 27' });
        await expect(hoursOf(canvasElement)[0]).toBe('10 AM');
        await expect(within(grid).getAllByText('Thanksgiving')).toHaveLength(2);
        await expect(within(grid).getByRole('list', { name: 'Mon, Nov 23' })).toHaveTextContent(/Westview K-8.*Mr\. Okafor.*1:45–2:45 PM/);
    },
});

/** A call-off sent at `sentAt`, and what the supervisor recorded, if anything. */
const callOffAt = (sentAt, outcome, at) => ({ mode: 'calloff', reason: 'illness', sentAt, ...(outcome ? { decision: { outcome, at } } : {}) });

/**
 * Calendar: called off: next week with Monday's session called off more than
 * 12 hours ahead and Tuesday's under 12 hours: each block is quiet, with a
 * border, its time struck out and the status its row shows, and still opens
 * the session from the school's name.
 */
export const ScheduleCalendarCalledOff = calendarStory({
    name: 'Calendar: called off',
    args: {
        week: '2026-11-23',
        callOffs: {
            'westview-k-8-okafor-nov-23': callOffAt('2026-11-19T13:48:00'),
            'lincoln-middle-whitaker-nov-24': callOffAt('2026-11-24T08:00:00'),
        },
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const grid = await canvas.findByRole('group', { name: 'Calendar, Nov 23 to 27' });
        const monday = within(grid).getByRole('list', { name: 'Mon, Nov 23' });
        await expect(tipTagOf(monday, 'Called off · Auto'))
            .toHaveAccessibleDescription('Sent Thu Nov 19, 1:48 PM. More than 12 hours out, so it is approved automatically. Sam R. is told.');
        await expect(within(monday).getByRole('button', { name: 'Westview K-8, Mon, Nov 23' })).toHaveAccessibleDescription('Open the session');
        await expect(within(grid).getByRole('list', { name: 'Tue, Nov 24' })).toHaveTextContent('Pending · Sam R.');
    },
});

/**
 * Calendar: sign-ups: All sessions in the week of Nov 30. The
 * Westview K-8 Tuesdays and the Roosevelt Middle Wednesdays are drawn dotted
 * with Sign up beside the tutor's own sessions; the full Carver Middle
 * Thursdays are not drawn.
 */
export const ScheduleCalendarSignUps = calendarStory({
    name: 'Calendar: sign-ups',
    args: { view: 'all', week: '2026-11-30' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const grid = await canvas.findByRole('group', { name: 'Calendar, Nov 30 to Dec 4' });
        await expect(pill(canvas, 'All sessions')).toHaveAttribute('aria-selected', 'true');
        await expect(within(grid).getByRole('button', { name: SIGN_UP_WESTVIEW })).toHaveTextContent('Sign up');
        await expect(within(grid).getByRole('button', { name: /^Sign up, Roosevelt Middle/ })).toBeInTheDocument();
        await expect(within(grid).getByRole('list', { name: 'Thu, Dec 3' })).not.toHaveTextContent('Carver Middle');
    },
});

/** Calendar: busy week: a busy week, Dec 7 to 11, nine sessions, the hours from 10 AM. */
export const ScheduleCalendarBusy = calendarStory({
    name: 'Calendar: busy week',
    args: { state: 'busyWeek', week: '2026-12-07' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const grid = await canvas.findByRole('group', { name: 'Calendar, Dec 7 to 11' });
        await expect(within(grid).getAllByRole('listitem')).toHaveLength(9);
        await expect(hoursOf(canvasElement)[0]).toBe('10 AM');
    },
});

/** Calendar: max week: the most sessions in a week, Dec 14 to 18, 23 of them from 8 AM. */
export const ScheduleCalendarMax = calendarStory({
    name: 'Calendar: max week',
    args: { state: 'mostInAWeek', week: '2026-12-14' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const grid = await canvas.findByRole('group', { name: 'Calendar, Dec 14 to 18' });
        await expect(within(grid).getAllByRole('listitem')).toHaveLength(23);
        await expect(hoursOf(canvasElement)[0]).toBe('8 AM');
    },
});

/**
 * Today, Previous week and Next week move the Calendar a week at a time; Take
 * session on the open fill-in in All sessions takes it as the list does, and
 * Undo gives it back.
 */
export const CalendarWalk = calendarStory({
    name: 'Test: the Calendar, a week at a time, and a fill-in taken from it',
    parameters: OTHER_DAY_ON_A_PHONE,
    tags: TEST,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('group', { name: 'Calendar, Nov 16 to 20' });
        await userEvent.click(canvas.getByRole('button', { name: 'Next week' }));
        await expect(calendarOf(canvas)).toHaveAccessibleName('Calendar, Nov 23 to 27');
        await expect(args.onWeekChange).toHaveBeenLastCalledWith('2026-11-23');
        await userEvent.click(canvas.getByRole('button', { name: 'Previous week' }));
        await userEvent.click(canvas.getByRole('button', { name: 'Previous week' }));
        await expect(calendarOf(canvas)).toHaveAccessibleName('Calendar, Nov 9 to 13');
        await userEvent.click(canvas.getByRole('button', { name: 'Today' }));
        await expect(calendarOf(canvas)).toHaveAccessibleName('Calendar, Nov 16 to 20');

        await userEvent.click(pill(canvas, 'All sessions'));
        await userEvent.click(within(calendarOf(canvas)).getByRole('button', { name: TAKE_LINCOLN }));
        await expect(args.onTakeSession).toHaveBeenLastCalledWith(expect.objectContaining({ school: 'Lincoln Middle' }), { from: 'calendar' });
        const flag = await flagOf(canvas, 'You\'re on Lincoln Middle, Fri Nov 20');
        await waitFor(() => expect(within(calendarOf(canvas)).getByText('Ms. Park').closest('li')).toHaveFocus());
        await userEvent.click(within(flag).getByRole('button', { name: 'Undo' }));
        await waitFor(() => expect(within(calendarOf(canvas)).getByRole('button', { name: TAKE_LINCOLN }).closest('li')).toHaveFocus());
    },
});

/** Every line of every block: whole, inside its block, and starting on one edge. */
const expectBlocksWhole = async (canvasElement, count) => {
    // The Sidebar folds away on the narrow screen, so this waits on the grid and the fonts alone.
    await within(canvasElement).findByRole('group', { name: /^Calendar, / });
    await canvasElement.ownerDocument.fonts?.ready;
    const blocks = [...canvasElement.querySelectorAll('[data-block-kind]')];
    await expect(blocks).toHaveLength(count);
    blocks.forEach((block) => {
        const box = block.getBoundingClientRect();
        const lines = ['.plus-week-block__school', '[data-block-teacher]', '[data-block-time]'].map((part) => block.querySelector(part));
        const name = lines.map((line) => line.textContent).join(', ');
        const lefts = lines.map((line) => {
            const range = document.createRange();
            range.selectNodeContents(line);
            return range.getBoundingClientRect().left;
        });
        expect(Math.max(...lefts) - Math.min(...lefts), `${name}: one left edge`).toBeLessThanOrEqual(1);
        [lines[0], lines[2], ...block.querySelectorAll('.plus-btn-text')].forEach((line) => {
            expect(line.scrollWidth, `${name}: ${line.textContent} is whole`).toBeLessThanOrEqual(line.clientWidth);
        });
        block.querySelectorAll('.plus-week-block__body > *').forEach((part) => {
            expect(part.getBoundingClientRect().bottom, `${name}: inside the block`).toBeLessThanOrEqual(box.bottom);
        });
    });
};

/** On a 1280 screen, the week with the most sessions: every block reads whole, on one left edge. */
export const TestBlockTitlesFit = {
    ...AT_1280,
    name: 'Test: blocks read whole at 1280',
    args: { state: 'mostInAWeek', defaultFormat: 'calendar', week: '2026-12-14' },
    play: async ({ canvasElement }) => expectBlocksWhole(canvasElement, 23),
};

/** The same week on a 768 screen, where the columns are tight: the period drops, and a long school or time wraps. */
export const TestBlocksFitTight = {
    ...TestBlockTitlesFit,
    name: 'Test: blocks read whole at 768',
    render: (args) => (
        <div style={{ inlineSize: 768, blockSize: 800 }}>
            {SCROLLBAR_ROOM}
            <SessionsPage {...args} />
        </div>
    ),
};

/** The week with the most sessions, its first three and its longest time called off, in each status a call-off can read. */
const CALLED_OFF_WEEK = {
    state: 'mostInAWeek',
    defaultFormat: 'calendar',
    week: '2026-12-14',
    callOffs: {
        'max-2026-12-14-0': callOffAt('2026-12-10T08:00:00'),
        'max-2026-12-14-1': callOffAt('2026-12-14T06:00:00', 'excused', '2026-12-14T07:00:00'),
        'max-2026-12-14-2': callOffAt('2026-12-14T06:00:00', 'unexcused', '2026-12-14T07:00:00'),
        'max-2026-12-15-1': callOffAt('2026-12-15T06:00:00', 'unexcused', '2026-12-15T07:00:00'),
        'max-2026-12-14-3': callOffAt('2026-12-14T06:00:00'),
    },
};

/** The words of a tag that are drawn: a part kept for screen readers only is left out. */
const drawnText = (tag) => [...tag.querySelector('.plus-status__label').childNodes]
    .filter((node) => node.nodeType === Node.TEXT_NODE || node.getBoundingClientRect().width > 1).map((node) => node.textContent).join('').trim();

/**
 * Every called-off block shows its status on one line inside its edges, ends
 * with its hour, and names the status in full. `drawn` is the words each
 * status shows.
 */
const expectStatusesWhole = async (canvasElement, drawn, supervisor = 'Sam R.') => {
    await expectBlocksWhole(canvasElement, 23);
    // An hour's block that is not called off, for the height to match.
    const { height } = canvasElement.querySelector('[data-block-kind="mine"]').getBoundingClientRect();
    const tags = [...canvasElement.querySelectorAll('[data-block-kind] .plus-status')];
    await expect(tags.map((tag) => tag.textContent).sort()).toEqual([
        'Called off · Auto', 'Called off · Excused', 'Called off · Unexcused', 'Called off · Unexcused', `Pending · ${supervisor}`,
    ]);
    await waitFor(() => expect(tags.map(drawnText).sort()).toEqual(drawn));
    tags.forEach((tag) => {
        const box = tag.closest('[data-block-kind]').getBoundingClientRect();
        const { right, bottom, height: tagHeight } = tag.getBoundingClientRect();
        expect(Math.abs(box.height - height), `${tag.textContent}: the block keeps to its hour`).toBeLessThan(1);
        expect(tagHeight, `${tag.textContent}: one line`).toBeLessThan(24);
        expect(tag.closest('[tabindex="0"]')).toHaveAccessibleName(tag.textContent);
        expect(right, `${tag.textContent}: inside the block`).toBeLessThanOrEqual(box.right);
        expect(bottom, `${tag.textContent}: above the block's edge`).toBeLessThan(box.bottom);
        const label = tag.querySelector('.plus-status__label');
        expect(label.scrollWidth, `${tag.textContent}: whole`).toBeLessThanOrEqual(label.clientWidth);
    });
};

/** The tag whose full status is `text`, by the element that holds its tip. */
const calledOffTag = (canvasElement, text) => [...canvasElement.querySelectorAll('[data-block-kind] .plus-status')]
    .find((tag) => tag.textContent === text).closest('[tabindex="0"]');

/** The tip a tag shows on hover and on focus, and what a screen reader hears after its name: `heard`, with the status said once. */
const expectTip = async (canvasElement, text, { shown, heard }) => {
    const tag = calledOffTag(canvasElement, text);
    const tips = () => [...canvasElement.ownerDocument.querySelectorAll('[role="tooltip"]')].map((tip) => tip.textContent);
    tag.scrollIntoView({ block: 'center' });
    await expect(tag).toHaveAccessibleDescription(heard);
    // By mouse, then by Tab from the school's name before it.
    const tabTo = async () => {
        tag.closest('[data-block-kind]').querySelector('.plus-week-block__school').focus();
        await userEvent.tab();
        await expect(tag).toHaveFocus();
    };
    for (const [open, close] of [[() => userEvent.hover(tag), () => userEvent.unhover(tag)], [tabTo, () => tag.blur()]]) {
        await open();
        await waitFor(() => expect(tips()).toEqual([shown]));
        await expect(tag).not.toHaveAccessibleDescription(expect.stringContaining(text));
        await close();
        await waitFor(() => expect(tips()).toEqual([]));
    }
};

const SHORT_STATUSES = ['Called off · Auto', 'Excused', 'Pending · Sam R.', 'Unexcused', 'Unexcused'];

/** On a 1440 screen there is room for every status in full. */
export const TestCalledOffFitsAt1440 = {
    ...AT_1024,
    name: 'Test: called-off blocks read in full at 1440',
    args: CALLED_OFF_WEEK,
    render: (args) => (
        <div style={{ inlineSize: 1440, blockSize: 800 }}>
            <SessionsPage {...args} />
        </div>
    ),
    play: async ({ canvasElement }) => expectStatusesWhole(canvasElement, ['Called off · Auto', 'Called off · Excused', 'Called off · Unexcused', 'Called off · Unexcused', 'Pending · Sam R.']),
};

/** On a 1024 screen a decision that doesn't fit in full shows as its last word, on one line, and the rest fit. */
export const TestCalledOffFitsAt1024 = {
    ...AT_1024,
    name: 'Test: called-off blocks read whole at 1024',
    args: CALLED_OFF_WEEK,
    play: async ({ canvasElement }) => {
        await expectStatusesWhole(canvasElement, SHORT_STATUSES);
        const excused = 'Sam R. recorded it as Excused Mon Dec 14, 7:00 AM.';
        await expectTip(canvasElement, 'Called off · Excused', { shown: `Called off · Excused. ${excused}`, heard: excused });
        // Whole, the tag says it all, so its tip starts with what more there is.
        const auto = 'Sent Thu Dec 10, 8:00 AM. More than 12 hours out, so it is approved automatically. Sam R. is told.';
        await expectTip(canvasElement, 'Called off · Auto', { shown: auto, heard: auto });
    },
};

/** A supervisor's longer name doesn't fit beside Pending: the tag says Pending, and its name and tip say whose. */
export const TestLongSupervisorNameFits = {
    ...AT_1024,
    name: 'Test: Pending with a long supervisor name fits at 1024',
    args: { ...CALLED_OFF_WEEK, supervisor: 'Alexandra M.' },
    play: async ({ canvasElement }) => {
        await expectStatusesWhole(canvasElement, ['Called off · Auto', 'Excused', 'Pending', 'Unexcused', 'Unexcused'], 'Alexandra M.');
        const heard = 'Sent Mon Dec 14, 6:00 AM. Under 12 hours: Alexandra M. records Excused or Unexcused. It stays open, with reminders to Alexandra M., until then.';
        await expectTip(canvasElement, 'Pending · Alexandra M.', { shown: `Pending · Alexandra M. ${heard}`, heard });
    },
};

/** The same on a 768 screen, under a time that wraps. */
export const TestCalledOffFitsTight = {
    ...TestBlocksFitTight,
    name: 'Test: called-off blocks read whole at 768',
    args: CALLED_OFF_WEEK,
    play: async ({ canvasElement }) => expectStatusesWhole(canvasElement, SHORT_STATUSES),
};

/** On a phone's 375, where the grid scrolls sideways, the same words fit. */
export const TestCalledOffFitsAt375 = {
    ...TestBlocksFitTight,
    name: 'Test: called-off blocks read whole at 375',
    args: CALLED_OFF_WEEK,
    render: (args) => (
        <div style={{ inlineSize: 375, blockSize: 800 }}>
            <SessionsPage {...args} />
        </div>
    ),
    play: async ({ canvasElement }) => expectStatusesWhole(canvasElement, SHORT_STATUSES),
};

/** A column that widens or narrows changes the words with it: they follow the room, not the screen. */
export const TestCalledOffFollowsItsRoom = {
    ...AT_1024,
    name: 'Test: a called-off status follows the room it has',
    args: CALLED_OFF_WEEK,
    render: (args) => (
        <div data-testid="room" style={{ inlineSize: 1024, blockSize: 800 }}>
            <SessionsPage {...args} />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('group', { name: /^Calendar, / });
        await canvasElement.ownerDocument.fonts?.ready;
        const status = () => drawnText([...canvasElement.querySelectorAll('[data-block-kind] .plus-status')].find((tag) => /Unexcused/.test(tag.textContent)));
        await waitFor(() => expect(status()).toBe('Unexcused'));
        canvas.getByTestId('room').style.inlineSize = '1440px';
        await waitFor(() => expect(status()).toBe('Called off · Unexcused'));
        canvas.getByTestId('room').style.inlineSize = '1024px';
        await waitFor(() => expect(status()).toBe('Unexcused'));
    },
};

/**
 * A block is one target: a click on its empty corner does its one action.
 * A fill-in is the exception, since taking it puts the tutor on the session:
 * only its Button does. Every block's Button fills the block's width, but for
 * More actions beside it on a session of the tutor's own.
 */
export const TestBlockIsOneTarget = calendarStory({
    name: 'Test: a click anywhere on a block does its action',
    parameters: OTHER_DAY_ON_A_PHONE,
    tags: [...TEST, 'measures-layout'],
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('group', { name: 'Calendar, Nov 16 to 20' });
        await userEvent.click(pill(canvas, 'All sessions'));
        await readyToMeasure(canvasElement);
        const buttons = [...canvasElement.querySelectorAll('.plus-week-block__go .plus-btn')];
        await expect(buttons.map((button) => button.textContent)).toEqual(expect.arrayContaining(['Open', 'Take']));
        for (const button of buttons) {
            const block = button.closest('.plus-week-block');
            const lines = block.querySelector('.plus-week-block__lines').getBoundingClientRect();
            const more = block.querySelector('.plus-week-block__more')?.getBoundingClientRect();
            // More actions ends where the lines do, and the Button stops short of it.
            const end = more ? more.left - parseFloat(getComputedStyle(button.closest('.plus-week-block__action')).columnGap) : lines.right;
            await expect(Math.abs(button.getBoundingClientRect().left - lines.left), `${button.textContent} starts with its lines`).toBeLessThan(1);
            await expect(Math.abs(button.getBoundingClientRect().right - end), `${button.textContent} fills its block`).toBeLessThan(1);
        }
        const corner = (kind) => {
            const block = canvasElement.querySelector(`[data-block-kind="${kind}"]`);
            block.scrollIntoView({ block: 'center' });
            const box = block.getBoundingClientRect();
            return document.elementFromPoint(box.right - 8, box.top + box.height / 2);
        };
        await userEvent.click(corner('today'));
        await expect(args.onOpenSession).toHaveBeenCalledWith(expect.objectContaining({ school: 'Lincoln Middle' }));
        await userEvent.click(corner('past'));
        await expect(args.onOpenReflection).toHaveBeenCalledWith(expect.objectContaining({ school: 'Westview K-8' }));
        await userEvent.click(corner('open'));
        await expect(args.onTakeSession).not.toHaveBeenCalled();
    },
});

/**
 * The Calendar sync Modal open over the Sessions page, from the header Calendar sync button.
 */
export const CalendarSyncOpen = {
    name: 'Calendar sync open',
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const headerBtn = await canvas.findByRole('button', { name: 'Calendar sync' });
        await userEvent.click(headerBtn);
        const dialog = await canvas.findByRole('dialog', { name: 'Calendar sync' });
        await expect(dialog).toBeInTheDocument();
        await expect(within(dialog).getByRole('heading', { name: 'Calendar sync' })).toBeInTheDocument();
        await expect(within(dialog).getByRole('button', { name: 'Use GCal Copy link' })).toBeInTheDocument();
        await expect(within(dialog).getByRole('button', { name: 'Use iCal Open in Apple' })).toBeInTheDocument();
        // Focus moves into the Modal: the page behind it is covered and cannot hold it.
        await waitFor(() => expect(within(dialog).getByRole('button', { name: 'Close' })).toHaveFocus());
        await expect(headerBtn.closest('[inert]'), 'the page behind is covered').not.toBeNull();
    },
};

/** Close on the Calendar sync Modal puts focus back on the header button that opened it. */
export const TestCalendarSyncCloses = {
    name: 'Test: Calendar sync closes to its button',
    tags: TEST,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const headerBtn = await canvas.findByRole('button', { name: 'Calendar sync' });
        await userEvent.click(headerBtn);
        const dialog = await canvas.findByRole('dialog', { name: 'Calendar sync' });
        await userEvent.click(within(dialog).getByRole('button', { name: 'Close' }));
        await waitFor(() => expect(canvas.queryByRole('dialog', { name: 'Calendar sync' })).toBeNull());
        await waitFor(() => expect(headerBtn).toHaveFocus());

        // Escape, with nothing in the Modal clicked first, does the same.
        await userEvent.click(headerBtn);
        await canvas.findByRole('dialog', { name: 'Calendar sync' });
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(canvas.queryByRole('dialog', { name: 'Calendar sync' })).toBeNull());
        await waitFor(() => expect(headerBtn).toHaveFocus());
    },
};

/** On a phone, nothing scrolls sideways and every row's action stays in view while its table scrolls. */
export const TestFitsPhone = {
    name: 'Test: fits a phone',
    tags: TEST,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expectFitsPhone(canvasElement, () => [
            canvas.getByRole('button', { name: 'Calendar sync' }),
            ...canvas.getAllByRole('button', { name: /^(Take session|Sign up|Open session)/ }),
        ]);
        if (!window.__vitest_browser__) return;
        // A school and a time read whole beside the pinned action, not under it.
        for (const width of [375, 320]) {
            await withTestViewport(width, 812, async () => {
                await waitFor(() => {
                    const rows = [...canvasElement.querySelectorAll('tbody [data-row-stack]')];
                    expect(rows.length).toBeGreaterThan(0);
                    for (const stack of rows) {
                        const action = stack.closest('tr').lastElementChild.getBoundingClientRect();
                        for (const line of [...stack.children].slice(-2)) {
                            expect(line.getBoundingClientRect().right, `${line.textContent} at ${width}`).toBeLessThanOrEqual(action.left);
                        }
                    }
                });
            });
        }
    },
};

/** On a phone, the Calendar keeps its columns in its own box, and opens with today's session in view. */
export const TestCalendarFitsPhone = {
    name: 'Test: the Calendar fits a phone',
    tags: TEST,
    args: { defaultFormat: 'calendar' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        if (!window.__vitest_browser__) return;
        for (const width of [375, 320]) {
            await withTestViewport(width, 812, async () => {
                // The week opens on today, so each width opens it afresh.
                await userEvent.click(canvas.getByRole('radio', { name: 'List' }));
                await userEvent.click(canvas.getByRole('radio', { name: 'Calendar' }));
                const page = canvasElement.querySelector('.plus-frame__surface');
                await waitFor(() => expect(page.scrollWidth, `the page scrolls sideways at ${width}`).toBeLessThanOrEqual(page.clientWidth));
                const open = canvas.getByRole('button', { name: /^Open session/ });
                const box = open.closest('.plus-scrollbar').getBoundingClientRect();
                await expect(open.getBoundingClientRect().left, `Open session starts in view at ${width}`).toBeGreaterThanOrEqual(box.left);
                await expect(open.getBoundingClientRect().right, `Open session ends in view at ${width}`).toBeLessThanOrEqual(box.right);
            });
        }
    },
};

/* ---------- The data changes while the page is open ---------- */

const WESTVIEW_TUESDAYS = 'westview-k-8-adeyemi-tuesdays';
const LINCOLN_FRI_20 = 'lincoln-middle-park-nov-20';
const OKAFOR_MON_23 = 'westview-k-8-okafor-nov-23';
const HADDAD_WED_25 = 'roosevelt-middle-haddad-nov-25';

/** Sessions as a host holds it: `host.refresh` hands over new lists and `host.hold` new call-offs, as when someone else changes them. */
const LivePage = ({ host, state, callOffs: firstCallOffs, onTakeSession, onUndoTake, onSignUp, onSlotFilled, onCallOff, onWithdrawCallOff, ...args }) => {
    const [data, setData] = useState(SESSIONS_PAGE[state]);
    const [callOffs, setCallOffs] = useState(firstCallOffs);
    const session = useSessionsSession(data, { onTakeSession, onUndoTake, onSignUp, onSlotFilled, onCallOff, onWithdrawCallOff, callOffs });
    host.refresh = setData;
    host.hold = setCallOffs;
    return <div style={{ blockSize: '100vh' }}><SessionsPage {...args} state={state} session={session} /></div>;
};

const liveStory = ({ play, ...story }) => {
    const host = {};
    return { ...story, tags: TEST, render: (args) => <LivePage host={host} {...args} />, play: (context) => play({ ...context, host }) };
};

/** The lists with one open row changed by `change`, or gone when it returns null. A full one is no longer open to the tutor. */
const withOpenRow = (id, change) => (data) => {
    const next = (rows) => rows.map((row) => (row.id === id ? change(row) : row)).filter(Boolean);
    return { ...data, open: next(data.open).filter((row) => !row.full), all: next(data.all) };
};

/** The lists with one of the tutor's own sessions changed by `change`, or gone when it returns null. */
const withMyRow = (id, change) => (data) => ({
    ...data,
    mine: Object.fromEntries(Object.entries(data.mine).map(([range, weeks]) => [range, weeks.map((week) => ({
        ...week, rows: week.rows.map((row) => (row.id === id ? change(row) : row)).filter(Boolean),
    }))])),
});

const noModal = (canvasElement) => waitFor(() => {
    const body = within(canvasElement.ownerDocument.body);
    expect(body.queryByRole('dialog')).toBeNull();
    expect(body.queryByRole('alertdialog')).toBeNull();
});
const openToYouTitle = (canvasElement) => canvasElement.querySelector('[data-testid="sessions-open-title"]');

/** Opens the call-off Modal on Monday's session, with a reason picked, ready to send. */
const readyToCallOffMonday = async (canvasElement) => {
    await pickFromMenu(canvasElement, 'Call off this session');
    const dialog = await dialogNamed(canvasElement, CANT_MAKE_IT);
    await chooseIllness(canvasElement, dialog);
    return dialog;
};

/** The refreshed list no longer holds a fill-in the tutor took: the page stays, and it is in the Schedule. */
export const TestTakenFillInLeavesTheLists = liveStory({
    name: 'Test: a fill-in taken stays in the Schedule when the lists drop it',
    play: async ({ canvasElement, host }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('button', { name: TAKE_LINCOLN }));
        await flagOf(canvas, TAKEN);
        host.refresh(withOpenRow(LINCOLN_FRI_20, () => null));
        await waitFor(() => expect(canvas.getByRole('heading', { level: 2, name: /^Open to you/ })).toHaveTextContent('6'));
        const fridays = bodyRows(canvas, 'Your sessions').filter((row) => within(row).queryByText('Ms. Park, period 5'));
        await expect(fridays).toHaveLength(1);
        await expect(fridays[0]).toHaveTextContent('Fill-in');
        await userEvent.click(pill(canvas, 'All sessions'));
        await expect(rowFor(canvas, 'All sessions', 'Ms. Park, period 5')).toHaveTextContent('You took this');
    },
});

/** The refreshed list no longer holds a weekly slot the tutor signed up for: its sessions stay, and View in schedule finds them. */
export const TestSignedUpSlotLeavesTheLists = liveStory({
    name: 'Test: a slot signed up for stays in the Schedule when the lists drop it',
    play: async ({ canvasElement, host }) => {
        const canvas = within(canvasElement);
        const dialog = await openWestviewSignUp(canvasElement);
        await userEvent.click(within(dialog).getByRole('button', { name: 'Sign up' }));
        const flag = await flagOf(canvas, SIGNED_UP);
        host.refresh(withOpenRow(WESTVIEW_TUESDAYS, () => null));
        await noModal(canvasElement);
        await userEvent.click(within(flag).getByRole('button', { name: 'View in schedule' }));
        const tuesday = within(await canvas.findByRole('group', { name: 'Calendar, Nov 30 to Dec 4' })).getByRole('list', { name: 'Tue, Dec 1' });
        await waitFor(() => expect(within(tuesday).getByRole('button', { name: 'Westview K-8, Tue, Dec 1' })).toHaveFocus());
    },
});

/** The last spot fills while the Modal is open: it says so before any press, and signs no one up. */
export const TestSlotFillsUnderTheModal = liveStory({
    name: 'Test: a slot fills while its Modal is open',
    play: async ({ canvasElement, args, host }) => {
        const canvas = within(canvasElement);
        const signedUp = args.onSignUp.mock.calls.length;
        const dialog = await openWestviewSignUp(canvasElement);
        host.refresh(withOpenRow(WESTVIEW_TUESDAYS, (row) => ({ ...row, full: true, tutors: '5 of 5' })));
        await expect(await within(dialog).findByText('This slot just filled')).toBeInTheDocument();
        await expect(factsOf(dialog)).toContain('Tutors: 5 of 5 · full');
        await expect(within(dialog).queryByRole('button', { name: 'Sign up' })).toBeNull();
        await userEvent.click(within(dialog).getByRole('button', { name: 'See other slots' }));
        await noModal(canvasElement);
        await expect(args.onSignUp.mock.calls.length, 'no one is signed up').toBe(signedUp);
        await expect(canvas.queryByText(SIGNED_UP)).toBeNull();
        await userEvent.click(pill(canvas, 'All sessions'));
        await expect(rowFor(canvas, 'All sessions', 'Ms. Adeyemi, period 6')).toHaveTextContent('Weekly · Full');
    },
});

/** The slot leaves both lists while the Modal is open: the Modal closes and focus is on the Open to you title. */
export const TestSlotGoesUnderTheModal = liveStory({
    name: 'Test: a slot goes while its Modal is open',
    play: async ({ canvasElement, args, host }) => {
        const signedUp = args.onSignUp.mock.calls.length;
        await openWestviewSignUp(canvasElement);
        host.refresh(withOpenRow(WESTVIEW_TUESDAYS, () => null));
        await noModal(canvasElement);
        await waitFor(() => expect(openToYouTitle(canvasElement)).toHaveFocus());
        await expect(args.onSignUp.mock.calls.length, 'no one is signed up').toBe(signedUp);
    },
});

/** Another tutor joins while the Modal is open: the Modal's facts follow, and the slot can still be signed up for. */
export const TestSlotChangesUnderTheModal = liveStory({
    name: 'Test: a slot changes while its Modal is open',
    play: async ({ canvasElement, args, host }) => {
        const dialog = await openWestviewSignUp(canvasElement);
        host.refresh(withOpenRow(WESTVIEW_TUESDAYS, (row) => ({ ...row, tutors: '3 of 5' })));
        await waitFor(() => expect(factsOf(dialog)).toContain('Tutors: 3 of 5 · lead 1 of 1'));
        await userEvent.click(within(dialog).getByRole('button', { name: 'Sign up' }));
        await noModal(canvasElement);
        await expect(args.onSignUp).toHaveBeenLastCalledWith(expect.objectContaining({ tutors: '3 of 5' }), { from: 'open' });
    },
});

/**
 * The school cancels the session while the call-off Modal is open: the Modal
 * stays and says so, with only a way to close. Nothing is sent, and closing it
 * puts focus on the status that says why.
 */
export const TestSchoolCancelsUnderTheModal = liveStory({
    name: 'Test: the school cancels while the call-off Modal is open',
    args: CALL_OFF_ARGS,
    play: async ({ canvasElement, args, host }) => {
        const canvas = within(canvasElement);
        const sent = args.onCallOff.mock.calls.length;
        const dialog = await readyToCallOffMonday(canvasElement);
        host.refresh(withMyRow(OKAFOR_MON_23, (row) => ({ ...row, canceled: 'No need to call off. It does not count against you.' })));
        await waitFor(() => expect(dialog).toHaveTextContent('Canceled by the school'));
        await expect(dialog).toHaveTextContent('No need to call off. It does not count against you.');
        await expect(within(dialog).queryByRole('radio')).toBeNull();
        await expect(within(dialog).queryByRole('button', { name: /^(Call off session|Ask for a swap|Keep session)$/ })).toBeNull();
        // Two ways to close: the header's × and the Button under the message.
        const closers = within(dialog).getAllByRole('button', { name: 'Close' });
        await waitFor(() => expect(closers.at(-1), 'focus is on the way out').toHaveFocus());
        await userEvent.click(closers.at(-1));
        await noModal(canvasElement);
        await canvas.findByRole('table', { name: 'Your sessions' });
        const tag = tipTagOf(rowFor(canvas, 'Your sessions', 'Mon, Nov 23'), 'Canceled by the school');
        await waitFor(() => expect(tag).toHaveFocus());
        await expect(tag).toHaveAccessibleDescription('No need to call off. It does not count against you.');
        await expect(args.onCallOff.mock.calls.length, 'nothing is sent').toBe(sent);
    },
});

/** The session is called off somewhere else while the call-off Modal is open: it is not sent twice. */
export const TestCalledOffElsewhereUnderTheModal = liveStory({
    name: 'Test: a session is called off elsewhere while its Modal is open',
    args: CALL_OFF_ARGS,
    play: async ({ canvasElement, args, host }) => {
        const canvas = within(canvasElement);
        const sent = args.onCallOff.mock.calls.length;
        await readyToCallOffMonday(canvasElement);
        host.hold({ [OKAFOR_MON_23]: callOffAt('2026-11-19T13:47:00') });
        await noModal(canvasElement);
        await waitFor(() => expect(tipTagOf(rowFor(canvas, 'Your sessions', 'Mon, Nov 23'), 'Called off · Auto')).toHaveFocus());
        await expect(args.onCallOff.mock.calls.length, 'nothing is sent').toBe(sent);
    },
});

/** The session leaves the Schedule while the call-off Modal is open: the Modal closes and focus is on the Open to you title. */
export const TestSessionGoesUnderTheModal = liveStory({
    name: 'Test: a session goes while its call-off Modal is open',
    args: CALL_OFF_ARGS,
    play: async ({ canvasElement, args, host }) => {
        const sent = args.onCallOff.mock.calls.length;
        await readyToCallOffMonday(canvasElement);
        host.refresh(withMyRow(OKAFOR_MON_23, () => null));
        await noModal(canvasElement);
        await waitFor(() => expect(openToYouTitle(canvasElement)).toHaveFocus());
        await expect(args.onCallOff.mock.calls.length, 'nothing is sent').toBe(sent);
    },
});

/** The school moves the session while the call-off Modal is open: the Modal names the new time, keeps the reason, and sends it. */
export const TestSessionMovesUnderTheModal = liveStory({
    name: 'Test: the school moves a session while its call-off Modal is open',
    args: CALL_OFF_ARGS,
    play: async ({ canvasElement, args, host }) => {
        const dialog = await readyToCallOffMonday(canvasElement);
        host.refresh(withMyRow(OKAFOR_MON_23, (row) => ({ ...row, start: '14:15', time: '2:15 to 3:15' })));
        await waitFor(() => expect(dialog).toHaveTextContent('Mon, Nov 23 · 2:15–3:15 PM'));
        await expect(within(dialog).getByRole('combobox', { name: /^Reason/ })).toHaveTextContent('Illness');
        await userEvent.click(within(dialog).getByRole('button', { name: 'Call off session' }));
        await noModal(canvasElement);
        await expect(args.onCallOff).toHaveBeenLastCalledWith(expect.objectContaining({ time: '2:15 to 3:15' }), expect.objectContaining({ mode: 'calloff' }));
    },
});

/** Calendar sync is about every session, so a session that changes under it leaves it open. */
export const TestCalendarSyncStaysOpen = liveStory({
    name: 'Test: Calendar sync stays open when a session changes',
    play: async ({ canvasElement, host }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('button', { name: 'Calendar sync' }));
        const dialog = await within(canvasElement.ownerDocument.body).findByRole('dialog');
        host.refresh(withOpenRow(LINCOLN_FRI_20, () => null));
        await waitFor(() => expect(openToYouTitle(canvasElement)).toHaveTextContent(/^Open to you\s*6/));
        await waitFor(() => expect(dialog).toBeVisible());
    },
});

/** A fill-in taken, called off and given back starts fresh when it is taken again. */
export const TestRetakenFillInIsOn = liveStory({
    name: 'Test: a fill-in given back and taken again is on',
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('button', { name: TAKE_LINCOLN }));
        const flag = await flagOf(canvas, TAKEN);
        await pickFromMenu(canvasElement, 'Call off this session', 'More actions, Lincoln Middle, Fri, Nov 20');
        const dialog = await dialogNamed(canvasElement, CANT_MAKE_IT);
        await chooseIllness(canvasElement, dialog);
        await userEvent.click(within(dialog).getByRole('button', { name: 'Call off session' }));
        await flagOf(canvas, 'Call-off approved');
        await userEvent.click(within(flag).getByRole('button', { name: 'Undo' }));
        await expectFlagLeaving(canvas, 'Call-off approved');
        await userEvent.click(await canvas.findByRole('button', { name: TAKE_LINCOLN }));
        const row = await waitFor(() => rowFor(canvas, 'Your sessions', 'Ms. Park, period 5'));
        await expect(row).toHaveTextContent('Fill-in');
        await expect(row).not.toHaveTextContent('Called off');
    },
});

/** A session called off in the list reads called off in the Calendar, in Mine and in All sessions. */
export const TestCallOffShowsInTheCalendar = liveStory({
    name: 'Test: a session called off in the list is called off in the Calendar',
    args: CALL_OFF_ARGS,
    parameters: {
        redline: {
            accept: [{
                rule: 'page-fits',
                label: 'Take session, Roosevelt Middle, Wed, Nov 25',
                widths: [375, 320],
                reason: 'The Calendar scrolls sideways in its own box on a phone. The same Take session is whole on screen in Open to you.',
            }],
        },
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await callOffMonday(canvasElement);
        await userEvent.click(canvas.getByRole('radio', { name: 'Calendar' }));
        await userEvent.click(canvas.getByRole('button', { name: 'Next week' }));
        const monday = () => within(calendarOf(canvas)).getByRole('list', { name: 'Mon, Nov 23' });
        await expect(monday()).toHaveTextContent('Called off · Auto');
        await userEvent.click(pill(canvas, 'All sessions'));
        await expect(monday()).toHaveTextContent('Called off · Auto');
    },
});

/** The supervisor's decision shows even when it lands just after the tutor withdrew. */
export const TestDecisionAfterWithdraw = liveStory({
    name: 'Test: a decision recorded as the tutor withdraws shows',
    args: { ...CALL_OFF_ARGS, callOffs: { [OKAFOR_MON_23]: callOffAt('2026-11-23T05:00:00') } },
    play: async ({ canvasElement, host }) => {
        const canvas = within(canvasElement);
        await pickFromMenu(canvasElement, 'Withdraw call-off');
        const monday = () => rowFor(canvas, 'Your sessions', 'Mon, Nov 23');
        await waitFor(() => expect(monday()).toHaveTextContent('Moved from 2:15 PM'));
        host.hold({ [OKAFOR_MON_23]: callOffAt('2026-11-23T05:00:00', 'unexcused', '2026-11-23T05:30:00') });
        await waitFor(() => expect(monday()).toHaveTextContent('Called off · Unexcused'));
    },
});

/** The list already has the tutor on the slot while its Modal is open: it closes, no one is signed up twice, and focus is on the Open to you title. */
export const TestSlotIsTheirsUnderTheModal = liveStory({
    name: 'Test: the tutor is put on a slot while its Modal is open',
    play: async ({ canvasElement, args, host }) => {
        const signedUp = args.onSignUp.mock.calls.length;
        await openWestviewSignUp(canvasElement);
        host.refresh(withOpenRow(WESTVIEW_TUESDAYS, (row) => ({ ...row, kind: 'signed' })));
        await noModal(canvasElement);
        await waitFor(() => expect(openToYouTitle(canvasElement)).toHaveFocus());
        await expect(args.onSignUp.mock.calls.length, 'no one is signed up again').toBe(signedUp);
    },
});

/** The school moves one session of a slot the tutor just signed up for: the Calendar shows it once, still New, at its new time. */
export const TestMovedSessionShowsOnce = liveStory({
    name: 'Test: a new session the school moves shows once in the Calendar',
    play: async ({ canvasElement, host }) => {
        const canvas = within(canvasElement);
        const dialog = await openWestviewSignUp(canvasElement);
        await userEvent.click(within(dialog).getByRole('button', { name: 'Sign up' }));
        const flag = await flagOf(canvas, SIGNED_UP);
        const slot = SESSIONS_PAGE.open.open.find((row) => row.id === WESTVIEW_TUESDAYS);
        const [first] = sessionsOfSlot(slot);
        host.refresh((data) => ({
            ...data,
            mine: { ...data.mine, semester: [...data.mine.semester, { band: 'Moved', rows: [{ ...first, start: '10:00', time: '10:00 to 11:00' }] }] },
        }));
        await noModal(canvasElement);
        await userEvent.click(within(flag).getByRole('button', { name: 'View in schedule' }));
        const tuesday = within(await canvas.findByRole('group', { name: 'Calendar, Nov 30 to Dec 4' })).getByRole('list', { name: 'Tue, Dec 1' });
        const blocks = await waitFor(() => {
            const found = within(tuesday).getAllByRole('listitem').filter((item) => within(item).queryByText('Ms. Adeyemi'));
            expect(found).toHaveLength(1);
            return found;
        });
        await expect(blocks[0]).toHaveTextContent(/10:00–11:00 AM.*New/);
        await waitFor(() => expect(within(blocks[0]).getByRole('button', { name: 'Westview K-8, Tue, Dec 1' })).toHaveFocus());
    },
});

/** A withdrawn call-off is gone, and a new one sent somewhere else shows: an open call-off Modal closes and does not send a second. */
export const TestNewCallOffAfterWithdraw = liveStory({
    name: 'Test: a call-off sent elsewhere after a withdrawal shows',
    args: { ...CALL_OFF_ARGS, callOffs: { [OKAFOR_MON_23]: callOffAt('2026-11-19T09:00:00') } },
    play: async ({ canvasElement, args, host }) => {
        const canvas = within(canvasElement);
        const sent = args.onCallOff.mock.calls.length;
        await pickFromMenu(canvasElement, 'Withdraw call-off');
        await waitFor(() => expect(rowFor(canvas, 'Your sessions', 'Mon, Nov 23')).toHaveTextContent('Moved from 2:15 PM'));
        host.hold({});
        await readyToCallOffMonday(canvasElement);
        host.hold({ [OKAFOR_MON_23]: callOffAt('2026-11-19T13:47:00') });
        await noModal(canvasElement);
        await canvas.findByRole('table', { name: 'Your sessions' });
        await expect(rowFor(canvas, 'Your sessions', 'Mon, Nov 23')).toHaveTextContent('Called off · Auto');
        await expect(args.onCallOff.mock.calls.length, 'nothing is sent').toBe(sent);
    },
});

/** Called off, then canceled by the school: the List and the Calendar both say the school canceled it. */
export const TestCanceledWinsOverCalledOff = liveStory({
    name: 'Test: a called-off session the school then cancels reads canceled',
    args: { ...CALL_OFF_ARGS, callOffs: { [OKAFOR_MON_23]: callOffAt('2026-11-19T09:00:00') } },
    play: async ({ canvasElement, host }) => {
        const canvas = within(canvasElement);
        const monday = () => rowFor(canvas, 'Your sessions', 'Mon, Nov 23');
        await expect(monday()).toHaveTextContent('Called off · Auto');
        host.refresh(withMyRow(OKAFOR_MON_23, (row) => ({ ...row, canceled: 'No need to call off. It does not count against you.' })));
        await waitFor(() => expect(monday()).toHaveTextContent('Canceled by the school'));
        await expect(monday()).not.toHaveTextContent('Called off');
        await userEvent.type(canvas.getByRole('searchbox', { name: 'Search sessions' }), 'canceled by');
        await waitFor(() => expect(bodyRows(canvas, 'Your sessions').map((row) => row.cells[0].textContent)).toContain('Mon, Nov 23'));
        await userEvent.click(canvas.getByRole('radio', { name: 'Calendar' }));
        await userEvent.click(canvas.getByRole('button', { name: 'Next week' }));
        const day = (label) => within(calendarOf(canvas)).getByRole('list', { name: label });
        await expect(within(day('All day, Mon, Nov 23')).getByRole('button', { name: 'Westview K-8 Canceled' })).toBeInTheDocument();
        await expect(day('Mon, Nov 23')).not.toHaveTextContent('Westview K-8');
    },
});

/** A New tag's tip works by mouse: the tag sits over the block's own target. */
export const TestNewTagTip = calendarStory({
    name: 'Test: the New tag shows its tip on hover',
    tags: [...TEST, 'measures-layout'],
    args: { view: 'all', week: '2026-11-30' },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('group', { name: /^Calendar, / });
        await userEvent.click(within(calendarOf(canvas)).getByRole('button', { name: SIGN_UP_WESTVIEW }));
        const dialog = await confirmNamed(canvasElement, 'Sign up for Tuesdays?');
        await userEvent.click(within(dialog).getByRole('button', { name: 'Sign up' }));
        await noModal(canvasElement);
        const tag = (await within(calendarOf(canvas)).findAllByText('New'))[0].closest('[tabindex="0"]');
        tag.scrollIntoView({ block: 'center' });
        const box = tag.getBoundingClientRect();
        const under = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
        await expect(tag.contains(under), 'the pointer meets the tag, not the block').toBe(true);
        await userEvent.hover(under);
        await waitFor(() => expect(canvasElement.ownerDocument.querySelector('[role="tooltip"]')).toHaveTextContent('You signed up for Tuesdays'));
        await userEvent.click(under);
        await expect(args.onOpenSession).not.toHaveBeenCalled();
    },
});

/** A withdrawn call-off the host still holds stays gone when the tutor sends a new one: the row reads the new one. */
export const TestNewCallOffOverWithdrawn = liveStory({
    name: 'Test: a new call-off shows over one withdrawn and not yet cleared',
    args: { now: '2026-11-24T22:30:00', range: 'next', callOffs: { [HADDAD_WED_25]: callOffAt('2026-11-20T09:00:00') } },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const more = 'More actions, Roosevelt Middle, Wed, Nov 25';
        const wednesday = () => rowFor(canvas, 'Your sessions', 'Wed, Nov 25');
        await userEvent.click(await canvas.findByRole('button', { name: 'Take session, Roosevelt Middle, Wed, Nov 25' }));
        await pickFromMenu(canvasElement, 'Withdraw call-off', more);
        await waitFor(() => expect(wednesday()).toHaveTextContent('Fill-in'));
        await pickFromMenu(canvasElement, 'Ask for a swap', more);
        const dialog = await dialogNamed(canvasElement, CANT_MAKE_IT);
        await chooseIllness(canvasElement, dialog);
        await userEvent.click(within(dialog).getByRole('button', { name: 'Ask for a swap' }));
        await noModal(canvasElement);
        await canvas.findByRole('table', { name: 'Your sessions' });
        await expect(wednesday()).toHaveTextContent('Swap requested');
    },
});

/** At 768 every row's word is on screen: the table leaves out columns rather than scroll. */
export const TestActionsOnScreenAt768 = {
    name: 'Test: row actions on screen at 768 and 1024',
    tags: TEST,
    args: { defaultFormat: 'list' },
    play: async ({ canvasElement }) => {
        // Widths are only real in a browser: jsdom lays nothing out, so the unit run skips it.
        if (navigator.userAgent.includes('jsdom')) return;
        for (const [width, height] of [[768, 1024], [1024, 768]]) {
            await withTestViewport(width, height, async () => {
                for (const label of ['Open to you', 'Your sessions']) {
                    const table = await within(canvasElement).findByRole('table', { name: label });
                    const region = table.closest('.plus-table-shell-scroll');
                    await waitFor(() => expect(region.scrollWidth, `${label} scrolls sideways`).toBeLessThanOrEqual(region.clientWidth));
                    const words = [...table.querySelectorAll('.plus-row-action__word')];
                    await expect(words.length, label).toBeGreaterThan(0);
                    await waitFor(() => { for (const word of words) expect(word.getBoundingClientRect().right).toBeLessThanOrEqual(window.innerWidth); });
                    await waitFor(() => expect(cutCells(table, [...table.tHead.rows[0].cells].map((_, at) => at)), `${label} cuts text`).toEqual([]));
                }
            });
        }
    },
};

/** A host save that the story answers when it likes: `ok()` or `fail()` settles the call now waiting. */
const slowSave = (spy) => {
    const waiting = [];
    spy.mockImplementation(() => new Promise((resolve, reject) => waiting.push({ resolve, reject })));
    return { ok: () => waiting.shift().resolve(), fail: () => waiting.shift().reject(new Error('offline')) };
};
const bodyOf = (canvasElement) => within(canvasElement.ownerDocument.body);

/** Test: a take says it is on its way, is sent once, and a failed one is told with Try again. */
export const TestTakeSaveFails = {
    name: 'Test: a take that fails is told',
    tags: TEST,
    args: { onTakeSession: fn() },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const save = slowSave(args.onTakeSession);
        const take = await canvas.findByRole('button', { name: TAKE_LINCOLN });
        await userEvent.click(take);
        await expect(canvas.queryByText(TAKEN), 'nothing is said done while it saves').toBeNull();
        await expect(dates(canvas, 'Open to you')).toContain('Fri, Nov 20');
        take.click();
        await expect(args.onTakeSession, 'the second press sends nothing').toHaveBeenCalledTimes(1);

        save.fail();
        const failed = await flagOf(canvas, 'Fill-in wasn’t taken');
        await expect(failed).toHaveTextContent('Lincoln Middle, Fri, Nov 20. Check your connection, then Try again.');
        await expect(dates(canvas, 'Open to you'), 'the fill-in is still open').toContain('Fri, Nov 20');

        await userEvent.click(within(failed).getByRole('button', { name: 'Try again' }));
        save.ok();
        await flagOf(canvas, TAKEN);
        await expect(args.onTakeSession).toHaveBeenCalledTimes(2);
        await waitFor(() => expect(canvas.queryByText('Fill-in wasn’t taken')).toBeNull());
    },
};

/** Test: a failed Undo leaves the fill-in taken and says so. */
export const TestUndoSaveFails = {
    name: 'Test: an undo that fails is told',
    tags: TEST,
    args: { onUndoTake: fn() },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const save = slowSave(args.onUndoTake);
        await userEvent.click(await canvas.findByRole('button', { name: TAKE_LINCOLN }));
        await userEvent.click(within(await flagOf(canvas, TAKEN)).getByRole('button', { name: 'Undo' }));
        await expect(rowFor(canvas, 'Your sessions', 'Ms. Park, period 5'), 'still theirs while it saves').toBeInTheDocument();
        save.fail();
        await flagOf(canvas, 'Fill-in wasn’t given back');
        await expect(rowFor(canvas, 'Your sessions', 'Ms. Park, period 5')).toBeInTheDocument();
    },
};

/** Test: a call-off that fails keeps the Modal and its reason; Try again sends it. */
export const TestCallOffSaveFails = {
    name: 'Test: a call-off that fails stays in the Modal',
    tags: TEST,
    args: { ...CALL_OFF_ARGS, onCallOff: fn() },
    play: async ({ canvasElement, args }) => {
        const save = slowSave(args.onCallOff);
        await pickFromMenu(canvasElement, 'Call off this session');
        const dialog = await dialogNamed(canvasElement, CANT_MAKE_IT);
        await chooseIllness(canvasElement, dialog);
        await userEvent.click(within(dialog).getByRole('button', { name: 'Call off session' }));
        await expect(within(dialog).getByRole('button', { name: 'Keep session' })).toBeDisabled();
        save.fail();
        await within(dialog).findByText('Call-off didn’t send');
        await expect(within(dialog).getByRole('combobox', { name: /^Reason/ })).toHaveTextContent('Illness');
        await expect(bodyOf(canvasElement).queryAllByText('Call-off didn’t send'), 'said once, in the Modal').toHaveLength(1);
        await userEvent.click(await within(dialog).findByRole('button', { name: 'Try again' }));
        save.ok();
        await waitFor(() => expect(bodyOf(canvasElement).queryByRole('dialog')).toBeNull());
        await within(canvasElement).findByText('Call-off approved');
        await expect(args.onCallOff).toHaveBeenCalledTimes(2);
    },
};

/** Test: closed while it sends, a call-off that then fails is told by a Flag. */
export const TestCallOffFailsAfterClose = {
    name: 'Test: a call-off that fails after Close',
    tags: TEST,
    args: { ...CALL_OFF_ARGS, onCallOff: fn() },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const save = slowSave(args.onCallOff);
        await pickFromMenu(canvasElement, 'Call off this session');
        const dialog = await dialogNamed(canvasElement, CANT_MAKE_IT);
        await chooseIllness(canvasElement, dialog);
        await userEvent.click(within(dialog).getByRole('button', { name: 'Call off session' }));
        await userEvent.click(within(dialog).getByRole('button', { name: 'Close' }));
        await waitFor(() => expect(bodyOf(canvasElement).queryByRole('dialog')).toBeNull());
        save.fail();
        await flagOf(canvas, 'Call-off didn’t send');
    },
};

/** Test: closed and reopened while it sends, the Modal shows what is on its way and takes no second choice. */
export const TestCallOffReopenedWhileSending = {
    name: 'Test: a call-off reopened while it sends',
    tags: TEST,
    args: { ...CALL_OFF_ARGS, onCallOff: fn() },
    play: async ({ canvasElement, args }) => {
        const save = slowSave(args.onCallOff);
        await pickFromMenu(canvasElement, 'Call off this session');
        const dialog = await dialogNamed(canvasElement, CANT_MAKE_IT);
        await chooseIllness(canvasElement, dialog);
        await userEvent.click(within(dialog).getByRole('button', { name: 'Call off session' }));
        await userEvent.click(within(dialog).getByRole('button', { name: 'Close' }));
        await waitFor(() => expect(bodyOf(canvasElement).queryByRole('dialog')).toBeNull());

        // The other menu item: it still shows the call-off that is on its way.
        await pickFromMenu(canvasElement, 'Ask for a swap');
        const again = await dialogNamed(canvasElement, CANT_MAKE_IT);
        await expect(within(again).getByRole('radio', { name: /^Call off/ })).toBeChecked();
        await expect(within(again).getByRole('combobox', { name: /^Reason/ })).toHaveTextContent('Illness');
        const send = within(again).getByRole('button', { name: /Call off session/ });
        await expect(send).toHaveAttribute('aria-busy', 'true');
        await userEvent.click(within(again).getByRole('radio', { name: /^Ask for a swap/ }));
        await expect(within(again).getByRole('radio', { name: /^Call off/ })).toBeChecked();

        save.fail();
        await within(again).findByText('Call-off didn’t send');
        await userEvent.click(await within(again).findByRole('button', { name: 'Try again' }));
        save.ok();
        await waitFor(() => expect(bodyOf(canvasElement).queryByRole('dialog')).toBeNull());
        await expect(args.onCallOff).toHaveBeenCalledTimes(2);
        await expect(args.onCallOff.mock.calls[1][1]).toMatchObject({ mode: 'calloff', reason: 'illness' });
    },
};

/** Test: a withdraw that fails leaves the call-off standing and says so. */
export const TestWithdrawSaveFails = {
    name: 'Test: a withdraw that fails is told',
    tags: TEST,
    args: { ...CALL_OFF_ARGS, onWithdrawCallOff: fn() },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const save = slowSave(args.onWithdrawCallOff);
        await callOffMonday(canvasElement);
        await pickFromMenu(canvasElement, 'Withdraw call-off');
        save.fail();
        await flagOf(canvas, 'Call-off wasn’t withdrawn');
        const menu = await openMenu(canvasElement);
        await expect(menu).toEqual(['Withdraw call-off']);
        await closeMenu(canvasElement);
    },
};

/** Test: a sign-up that fails stays in its Modal; Try again signs up. */
export const TestSignUpSaveFails = {
    name: 'Test: a sign-up that fails stays in the Modal',
    tags: TEST,
    args: { onSignUp: fn() },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const save = slowSave(args.onSignUp);
        const dialog = await openWestviewSignUp(canvasElement);
        await userEvent.click(within(dialog).getByRole('button', { name: 'Sign up' }));
        await expect(within(dialog).getByRole('button', { name: 'Not now' })).toBeDisabled();
        save.fail();
        await within(dialog).findByText('Sign-up didn’t save');
        await userEvent.click(await within(dialog).findByRole('button', { name: 'Try again' }));
        save.ok();
        await flagOf(canvas, SIGNED_UP);
        await waitFor(() => expect(bodyOf(canvasElement).queryByRole('alertdialog')).toBeNull());
    },
};

/**
 * Call off from the Calendar: a block of the tutor's own to come offers More
 * actions, as its row does. A swap asked there is confirmed as a swap, the
 * block says "Swap requested" and keeps its time, since the tutor may still
 * teach it, and focus is on the block.
 */
export const CalendarSwap = liveStory({
    name: 'Test: ask for a swap from the Calendar',
    args: { ...CALL_OFF_ARGS, defaultFormat: 'calendar', week: '2026-11-23' },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await expect(await openMenu(canvasElement)).toEqual(['Call off this session', 'Ask for a swap', 'Leave this weekly slot']);
        await pickFromMenu(canvasElement, 'Ask for a swap');
        const dialog = await dialogNamed(canvasElement, CANT_MAKE_IT);
        await chooseIllness(canvasElement, dialog);
        await userEvent.click(within(dialog).getByRole('button', { name: 'Ask for a swap' }));
        await noModal(canvasElement);
        await expect(args.onCallOff).toHaveBeenLastCalledWith(
            expect.objectContaining({ school: 'Westview K-8', date: 'Mon, Nov 23' }),
            expect.objectContaining({ mode: 'swap' }),
        );
        await expect(await flagOf(canvas, 'Swap request sent'))
            .toHaveTextContent('Other tutors see it. Sam R. still reviews it if someone fills in.');
        const monday = calendarOf(canvas).querySelector('[data-row-id="westview-k-8-okafor-nov-23"]');
        await expect(monday).toHaveTextContent('Swap requested');
        await expect(within(monday).queryByRole('button', { name: MORE_MONDAY })).toBeNull();
        await expect(getComputedStyle(monday.querySelector('[data-block-time]')).textDecorationLine).not.toBe('line-through');
        await waitFor(() => expect(monday).toHaveFocus());
    },
});

