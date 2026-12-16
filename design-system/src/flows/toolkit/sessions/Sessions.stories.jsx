import React, { useState } from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { findEscapes } from '@/storybook-docs/lib/contained-demos.js';

import { SESSIONS_DEFAULT_NOW, SESSIONS_NOV_13_NOW } from '../fixtures.js';
import SessionsPage from './SessionsPage.jsx';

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
 * Thu, Nov 19, 1:52 pm. Take session goes straight through: the fill-in
 * leaves Open to you for Mine, tagged Fill-in, and its own Flag offers Undo
 * on a countdown (`onUndoTake` hears it); when another tutor took it first, a
 * warning Flag says so. Sign up opens one Modal for the weekly slot; its
 * primary Button signs the tutor up (`onSignUp` hears it, with the table),
 * the slot leaves Open to you, its sessions land in Mine tagged New, and a
 * Flag offers View in schedule and Add to calendar (`onAddToCalendar` hears
 * it); a slot that filled meanwhile says so in the same Modal and signs no one
 * up (`onSlotFilled` hears it instead). Every other row action reports its row
 * through `onOpenSession`, `onStartReflection`, `onUpload` or
 * `onOpenReflection`; nothing opens yet. A scheduled session's More actions
 * calls it off or asks for a swap from one Modal, "Can’t make it?", with a
 * required Reason and, under 12 hours out, a warning; sending (`onCallOff`
 * hears it) leaves a Flag, the row's status shows the call-off, and the menu
 * keeps only Withdraw call-off (`onWithdrawCallOff`), which restores the row.
 * Calendar Sync in the page header opens one subscribe-only Modal with Use
 * GCal (Copy Link) and Use iCal (Open In Apple); Copy Link copies the feed
 * link and shows a Google alert that leaves after about 8 seconds
 * (`calendarSync.onCopyLink` hears it), and Open In Apple hands the link to the
 * OS as `webcal://` (`calendarSync.onOpenApple`), falling back to Copy Link
 * when nothing takes it. The feed link is a stand-in that points at nothing.
 * Data lives in memory and resets on reload.
 *
 * The Schedule's Calendar and List switch turns it into a week grid, Monday
 * to Friday, with an all-day row for canceled days and closed schools, hour
 * lines that follow the week's sessions, a line at now, and Today, Previous
 * week and Next week; Take session and Sign up in it do what they do in the
 * lists, and View in schedule opens the first new week there.
 *
 * One story per drawn board (1.1 open to you, 1.2 nothing open, 1.3 Earlier),
 * per preset of taking a fill-in (taken, taken by someone else), per
 * board of signing up (one step, the slot filled, signed up) and per preset
 * of calling off (menu, form, late, sent, withdraw, excused) and per preset
 * of the Calendar (this week, next week, sign-ups, busy, max), each ending
 * on its state; walks beyond them are `Test: …` stories, kept out of the
 * sidebar. A story with a play is a test: `Sessions.test.jsx` runs each one
 * on jsdom, and the Storybook run in the browser.
 *
 * Run: npx vitest run --project=storybook design-system/src/flows/toolkit/sessions/Sessions.stories.jsx
 */
export default {
    title: 'Flows/Toolkit/Sessions',
    component: SessionsPage,
    tags: ['!autodocs'],
    parameters: { layout: 'fullscreen', fullPage: true },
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

const table = (canvas, name) => canvas.getByRole('table', { name });

/** The body rows of a table, top to bottom. */
const bodyRows = (canvas, name) => within(table(canvas, name)).getAllByRole('row').filter((row) => !within(row).queryAllByRole('columnheader').length);

const rowFor = (canvas, name, text) => {
    const row = bodyRows(canvas, name).find((r) => within(r).queryByText(text));
    if (!row) throw new Error(`No row with ${text}`);
    return row;
};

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
    await expect(scheduleCount(canvas)).toHaveTextContent('2 sessions');
    await expect(dates(canvas, 'Your sessions')).toEqual([
        'Earlier this week 22 sessions', 'Mon, Nov 16', 'Tue, Nov 17', 'This week', 'Thu, Nov 19Today', 'Fri, Nov 20',
    ]);
    await expect(canvas.queryByRole('button', { name: /^Earlier/ })).toBeNull();
    const today = rowFor(canvas, 'Your sessions', 'Thu, Nov 19');
    await expect(today).toHaveTextContent('Likely: 3 students');
    await expect(today).toHaveTextContent('Join opens 3:15');
    await expect(within(today).getByRole('button', { name: 'Open session, Lincoln Middle, Thu, Nov 19' }))
        .toHaveAccessibleDescription('Opens at 3:15, 15 minutes before the session');
    await expect(within(today).getByRole('button', { name: 'Lincoln Middle' }))
        .toHaveAccessibleDescription('Open the session: Get ready, then Join Zoom');
    const canceled = rowFor(canvas, 'Your sessions', 'Fri, Nov 20');
    const tag = within(canceled).getByText('Canceled by the school').closest('[tabindex="0"]');
    await expect(tag).toHaveAccessibleDescription('No need to call off. It does not count against you.');
    await expect(within(canceled).queryAllByRole('button'), 'a canceled session has nothing to press').toHaveLength(0);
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
        await expect(actions).toEqual(['Take session', 'Take session', 'Sign up', 'Sign up']);
        await expect(rowFor(canvas, 'Open to you', 'Tue from Dec 1')).toHaveTextContent('Westview K-8 · Ms. Adeyemi, period 6');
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
            'This week', 'Thu, Nov 19Today', 'Fri, Nov 20',
        ]);
        const escalated = rowFor(canvas, 'Your sessions', 'Thu, Nov 12');
        await expect(escalated).toHaveTextContent('Reflected');
        await expect(within(escalated).getByText('Escalation · Closed').closest('[tabindex="0"]'))
            .toHaveAccessibleDescription('Sam R.: Called the school counselor; she checked in with Iris’s family that week.');
        await expect(within(escalated).getByRole('button', { name: 'Open the Thu, Nov 12 reflection' }))
            .toHaveAccessibleDescription('Open the session’s reflection, read only');
        const owed = rowFor(canvas, 'Your sessions', 'Tue, Nov 17');
        await expect(within(owed).getByText('Reflection owed').closest('[tabindex="0"]'))
            .toHaveAccessibleDescription('Not started. Your session notes are kept until you write it.');
        await expect(within(owed).getByRole('button', { name: 'Start reflection, Lincoln Middle, Tue, Nov 17' }))
            .toHaveAccessibleDescription('Opens the session at its Reflection');
        await expect(canvas.getByText('1–8 of 8')).toBeInTheDocument();
    },
};

const TAKE_LINCOLN = 'Take session, Lincoln Middle, Fri, Nov 20';
const TAKEN = 'You\'re on Lincoln Middle, Fri Nov 20';

/** The Flag with this title, once it has landed. */
const flagOf = async (canvas, title) => (await canvas.findByText(title)).closest('.plus-flag');

/**
 * Taken: the tutor pressed Take session on the Lincoln Middle fill-in, Fri,
 * Nov 20, and it went straight through. A Flag says they are on it and offers
 * Undo on a countdown, with focus on Undo, which holds the countdown; the row
 * has left Open to you (6 now), and Mine lists it tagged Fill-in.
 */
export const Taken = {
    name: 'Sessions: taken',
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('button', { name: TAKE_LINCOLN }));
        await expect(args.onTakeSession).toHaveBeenLastCalledWith(expect.objectContaining({ school: 'Lincoln Middle', date: 'Fri, Nov 20' }), { from: 'open' });
        await expect(canvas.queryByRole('dialog'), 'a take goes straight through').toBeNull();

        const flag = await flagOf(canvas, TAKEN);
        await expect(flag).toHaveTextContent('Added to your schedule.');
        await expect(flag.querySelector('.plus-flag-timer'), 'Undo with a timer').not.toBeNull();
        // Focus on Undo holds the countdown, so the Flag stays while the tutor is on it.
        await waitFor(() => expect(within(flag).getByRole('button', { name: 'Undo' })).toHaveFocus());

        await expect(canvas.getByRole('heading', { level: 2, name: /^Open to you/ })).toHaveTextContent('6');
        await expect(dates(canvas, 'Open to you')).toEqual(['Wed, Nov 25', 'Tue from Dec 1', 'Wed from Dec 2', 'Mon, Dec 7']);
        await expect(dates(canvas, 'Your sessions')).toEqual([
            'Earlier this week 22 sessions', 'Mon, Nov 16', 'Tue, Nov 17', 'This week', 'Thu, Nov 19Today', 'Fri, Nov 20', 'Fri, Nov 20',
        ]);
        const fillIn = rowFor(canvas, 'Your sessions', 'Ms. Park, period 5');
        await expect(fillIn).toHaveTextContent('12:30 to 1:30');
        await expect(within(fillIn).getByText('Fill-in')).toBeInTheDocument();
        await expect(scheduleCount(canvas)).toHaveTextContent('3 sessions');
    },
};

/**
 * Taken by someone else: another tutor took the Lincoln Middle fill-in while
 * the page was open. Take session finds it gone: a warning Flag says so and
 * sends the tutor back to Open to you, where the row has left and focus is on
 * the next fill-in. Nothing lands in the Schedule.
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
        await waitFor(() => expect(canvas.getByRole('button', { name: 'Take session, Roosevelt Middle, Wed, Nov 25' })).toHaveFocus());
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
    return dialogNamed(canvasElement, 'Sign up for Tuesdays?');
};

/**
 * Sign up, one step: the tutor pressed Sign up on the Westview K-8 Tuesdays.
 * One 6-column Modal asks "Sign up for Tuesdays?", names the slot as its row
 * does, and lists When, Dates, Tutors, the tutor's other Tuesday session with
 * no overlap, and that students and Zoom show after sign-up. Not now and Sign
 * up for Tuesdays close it.
 */
export const SignUpOneStep = {
    name: 'Sign up, one step',
    play: async ({ canvasElement, args }) => {
        const dialog = await openWestviewSignUp(canvasElement);
        await expect(dialog).toHaveClass('plus-dialog-width-6-col');
        await expect(dialog).toHaveTextContent('Westview K-8 · Ms. Adeyemi, period 6');
        await expect(factsOf(dialog)).toEqual([
            'When: Tuesdays, 2:15 to 3:15',
            'Dates: Dec 1 to May 25 · 22 sessions, skipping school breaks',
            'Tutors: 2 of 5 · lead 1 of 1',
            'Your Tuesdays: Lincoln Middle, 3:30 to 4:30. No overlap.',
            'Students and Zoom: Shown after you sign up',
        ]);
        await expect(within(dialog).getByRole('button', { name: 'Not now' })).toBeInTheDocument();
        await expect(within(dialog).getByRole('button', { name: 'Sign up for Tuesdays' })).toBeEnabled();
        await expect(args.onSignUp).not.toHaveBeenCalled();
    },
};

/**
 * The slot filled while deciding: another tutor took the last spot on the
 * Westview K-8 Tuesdays while the Modal was open. Sign up for Tuesdays finds
 * it full: the same Modal says "This slot just filled", Tutors reads "5 of 5 ·
 * full", and the primary Button becomes See other slots. The tutor is not
 * signed up, and no Flag shows.
 */
export const SlotFilledWhileDeciding = {
    name: 'The slot filled while deciding',
    args: { state: 'slotFilled' },
    play: async ({ canvasElement, args }) => {
        const dialog = await openWestviewSignUp(canvasElement);
        await userEvent.click(within(dialog).getByRole('button', { name: 'Sign up for Tuesdays' }));

        const message = await within(dialog).findByRole('alert');
        await expect(message).toHaveTextContent('This slot just filled');
        await expect(message).toHaveTextContent('Another tutor took the last spot while you were deciding. You are not signed up.');
        await expect(factsOf(dialog)).toContain('Tutors: 5 of 5 · full');
        await expect(within(dialog).getByRole('button', { name: 'See other slots' })).toBeInTheDocument();
        await expect(within(dialog).queryByRole('button', { name: 'Sign up for Tuesdays' })).toBeNull();
        await expect(args.onSignUp).not.toHaveBeenCalled();
        await expect(args.onSlotFilled).toHaveBeenLastCalledWith(expect.objectContaining({ school: 'Westview K-8' }), { from: 'open' });
        await expect(within(canvasElement).queryByText(SIGNED_UP)).toBeNull();
    },
};

/**
 * Signed up: the Tuesdays are in your schedule. Sign up for Tuesdays signed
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
        await userEvent.click(within(dialog).getByRole('button', { name: 'Sign up for Tuesdays' }));
        await expect(args.onSignUp).toHaveBeenLastCalledWith(expect.objectContaining({ school: 'Westview K-8' }), { from: 'open' });
        await waitFor(() => expect(within(canvasElement.ownerDocument.body).queryByRole('dialog')).toBeNull());

        const flag = await flagOf(canvas, SIGNED_UP);
        await expect(flag).toHaveTextContent('Westview K-8, 2:15 to 3:15, from Dec 1. The sessions are in your schedule.');
        await expect(within(flag).getByRole('button', { name: 'Add to calendar' })).toBeInTheDocument();
        await waitFor(() => expect(within(flag).getByRole('button', { name: 'View in schedule' })).toHaveFocus());

        await expect(canvas.getByRole('heading', { level: 2, name: /^Open to you/ })).toHaveTextContent('6');
        await expect(dates(canvas, 'Open to you')).toEqual(['Fri, Nov 20', 'Wed, Nov 25', 'Wed from Dec 2', 'Mon, Dec 7']);
        const added = bodyRows(canvas, 'Your sessions').filter((row) => within(row).queryByText('New'));
        await expect(added.map((row) => row.cells[0].textContent)).toEqual(['Tue, Dec 1', 'Tue, Dec 8']);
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
        await userEvent.click(within(dialog).getByRole('button', { name: 'Sign up for Tuesdays' }));
        const flag = await flagOf(canvas, SIGNED_UP);

        await userEvent.click(within(flag).getByRole('button', { name: 'Add to calendar' }));
        await expect(args.onAddToCalendar).toHaveBeenLastCalledWith(expect.objectContaining({ school: 'Westview K-8' }));
        await expect(canvas.getByText(SIGNED_UP)).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: /^Show: / })).toHaveTextContent('Show: This week');

        await userEvent.click(within(flag).getByRole('button', { name: 'View in schedule' }));
        await waitFor(() => expect(canvas.queryByText(SIGNED_UP)).toBeNull());
        await expect(pill(canvas, 'Mine')).toHaveAttribute('aria-selected', 'true');
        await expect(canvas.getByRole('button', { name: 'Calendar' })).toHaveAttribute('aria-pressed', 'true');
        await expect(canvas.getByText('Nov 30 to Dec 4')).toBeInTheDocument();
        const first = canvas.getByRole('list', { name: 'Tue, Dec 1' });
        await expect(within(first).getByText('New').closest('[tabindex="0"]')).toHaveAccessibleDescription('You signed up for Tuesdays');
        await waitFor(() => expect(within(first).getByRole('button', { name: 'Westview K-8, Tue, Dec 1' })).toHaveFocus());

        await userEvent.click(canvas.getByRole('button', { name: 'List' }));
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
 * has left it, focus is on the next row's Sign up, and All sessions reads
 * "Weekly · Full" with every spot taken.
 */
export const SeeOtherSlots = {
    name: 'Test: a filled slot, then See other slots',
    tags: TEST,
    args: { state: 'slotFilled' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const dialog = await openWestviewSignUp(canvasElement);
        await userEvent.click(within(dialog).getByRole('button', { name: 'Sign up for Tuesdays' }));
        await userEvent.click(within(dialog).getByRole('button', { name: 'See other slots' }));

        await waitFor(() => expect(within(canvasElement.ownerDocument.body).queryByRole('dialog')).toBeNull());
        await expect(canvas.getByRole('heading', { level: 2, name: /^Open to you/ })).toHaveTextContent('6');
        await waitFor(() => expect(canvas.getByRole('button', { name: /^Sign up, Roosevelt Middle/ })).toHaveFocus());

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
 * sessions, and focus returns to its Take session.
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
        await waitFor(() => expect(canvas.getByRole('button', { name: TAKE_LINCOLN })).toHaveFocus());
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
        await expect(rows.map((row) => within(row).getAllByRole('cell')[4].textContent)).toEqual([
            'You are on this', 'Fill-in, one session', 'You are on this', 'Fill-in, one session',
            'Weekly · 22 sessions', 'Weekly · 22 sessions', 'Weekly · Full',
        ]);
        await expect(rows.map((row) => within(row).queryAllByRole('button').map((b) => b.textContent).join(''))).toEqual([
            '', 'Take session', '', 'Take session', 'Sign up', 'Sign up', '',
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

/** Presses a Sign up, then Not now in the Modal it opens, and waits for focus to come back to the Sign up. */
const notNow = async (canvasElement, signUp, title) => {
    await userEvent.click(signUp);
    await userEvent.click(within(await dialogNamed(canvasElement, title)).getByRole('button', { name: 'Not now' }));
    await waitFor(() => expect(within(canvasElement.ownerDocument.body).queryByRole('dialog')).toBeNull());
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
        await userEvent.click(canvas.getByRole('button', { name: 'Lincoln Middle' }));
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
    await userEvent.click(await body.findByRole('option', { name: label }));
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
        await expect(within(moved).getByText('Moved from 2:15').closest('[tabindex="0"]'))
            .toHaveAccessibleDescription('Moved by the school on Nov 18');
        await expect(rowFor(canvas, 'Your sessions', 'Nov 26 and 27')).toHaveTextContent('Schools closed Thanksgiving');
        await expect(canvas.queryByRole('button', { name: /^Earlier/ })).toBeNull();
        await expect(canvas.getByText('3 sessions')).toBeInTheDocument();

        await chooseRange(canvasElement, 'This month');
        await expect(dates(canvas, 'Your sessions')).toEqual([
            'Earlier this week 22 sessions', 'Mon, Nov 16', 'Tue, Nov 17',
            'This week', 'Thu, Nov 19Today', 'Fri, Nov 20',
            'Nov 23 to 27', 'Mon, Nov 23', 'Tue, Nov 24', 'Nov 26 and 27',
            'Nov 30', 'Mon, Nov 30',
        ]);
        await expect(canvas.getByText('6 sessions')).toBeInTheDocument();

        await chooseRange(canvasElement, 'Semester');
        await expect(dates(canvas, 'Your sessions').filter((text) => /^(This week|Nov 23 to 27|Nov 30 to Dec 4|Dec 7 to 11)$/.test(text)))
            .toEqual(['This week', 'Nov 23 to 27', 'Nov 30 to Dec 4', 'Dec 7 to 11']);
        await expect(canvas.getByText('13 sessions')).toBeInTheDocument();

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
        await expect(canvas.getByText('3 sessions')).toBeInTheDocument();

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
            'Earlier this week 22 sessions', 'Mon, Nov 16', 'Tue, Nov 17', 'This week', 'Thu, Nov 19Today', 'Fri, Nov 20',
        ]);
        await expect(rowFor(canvas, 'Your sessions', 'Mon, Nov 16')).toHaveTextContent('Reflected');
        await userEvent.click(canvas.getByRole('button', { name: 'Open the Mon, Nov 16 reflection' }));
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
        await expect(within(upload).getByText('Escalation · In review').closest('[tabindex="0"]'))
            .toHaveAccessibleDescription('Iris Calloway, well-being, High. Sam R. opened it Thu 4:52 pm; due Fri Nov 13.');
        await userEvent.click(within(upload).getByRole('button', { name: 'Upload, Lincoln Middle, Thu, Nov 12' }));
        await expect(args.onUpload).toHaveBeenLastCalledWith(expect.objectContaining({ date: 'Thu, Nov 12', reflection: 'upload' }));

        await userEvent.click(canvas.getByRole('button', { name: 'Start reflection, Westview K-8, Mon, Nov 9' }));
        await expect(args.onStartReflection).toHaveBeenLastCalledWith(expect.objectContaining({ date: 'Mon, Nov 9', reflection: 'owed' }));
        await userEvent.click(canvas.getByRole('button', { name: 'Open the Tue, Nov 10 reflection' }));
        await expect(args.onOpenReflection).toHaveBeenLastCalledWith(expect.objectContaining({ date: 'Tue, Nov 10', reflection: 'reflected' }));

        await expect(rowFor(canvas, 'Your sessions', 'Fri, Nov 13')).toHaveTextContent('Join opens 2:00');
        await expect(canvas.queryByRole('dialog')).toBeNull();
    },
};

/* ---------- Call off or ask for a swap ---------- */

// Thu, Nov 19 at 1:48 pm, when the boards send the call-off. The presets show Next week, where Monday's session is.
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
    // The list leaves on its exit motion, which runs slowly in a window without focus.
    await waitFor(() => expect(canvasElement.ownerDocument.body.querySelector('.plus-listbox--floating')).toBeNull(), { timeout: 5000 });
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
        await expect(within(rowFor(canvas, 'Your sessions', 'Nov 26 and 27')).queryAllByRole('button')).toHaveLength(0);
        await expect(await openMenu(canvasElement)).toEqual(['Call off this session', 'Ask for a swap']);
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
        await expect(dialog).toHaveTextContent('Mon, Nov 23 · 1:45 to 2:45 pm · Westview K-8, Mr. Okafor');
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
 * or Unexcused. Read from "now", Tue, Nov 24 at 10:30 pm: the tutor took the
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
        await expect(dialog).toHaveTextContent('Wed, Nov 25 · 10:00 to 11:00 am · Roosevelt Middle, Mr. Haddad');
        const notice = within(dialog).getByText('Starts in under 12 hours').closest('.plus-section-message');
        await expect(notice).toHaveTextContent('Sam R. records Excused or Unexcused.');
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
            { mode: 'calloff', reason: 'illness', late: false },
        );
        await expect(await flagOf(canvas, 'Call-off approved')).toHaveTextContent('Sam R. is told.');
        const monday = rowFor(canvas, 'Your sessions', 'Mon, Nov 23');
        await expect(tipTagOf(monday, 'Called off · Auto'))
            .toHaveAccessibleDescription('Sent Thu Nov 19, 1:48 pm. More than 12 hours out, so it is approved automatically. Sam R. is told.');
        await waitFor(() => expect(within(monday).getByRole('button', { name: MORE_MONDAY })).toHaveFocus());
    },
};

/**
 * Call off: withdraw. Once a call-off is sent, the row's More actions holds
 * only Withdraw call-off; picking it takes the call-off back: its Flag
 * leaves and the row reads "Moved from 2:15" again.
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
        await expect(rowFor(canvas, 'Your sessions', 'Mon, Nov 23')).toHaveTextContent('Moved from 2:15');
    },
};

/**
 * Call off: excused. The supervisor recorded today's late call-off at
 * Lincoln Middle as Excused: the row reads "Called off · Excused", its tip
 * says when, and no menu is left. The decision comes from the host
 * (`callOffs`), read on Thu, Nov 19 at 3:10 pm.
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
            .toHaveAccessibleDescription('Sam R. recorded it as Excused Thu Nov 19, 3:05 pm.');
        await expect(within(today).queryByRole('button', { name: /^More actions/ })).toBeNull();
    },
};

/**
 * Call off, then withdraw: the menu offers Call off this session; Send with
 * no reason marks Reason; with Illness the call-off is sent, approved, and
 * the row reads "Called off · Auto". Withdraw call-off takes it back: the Flag
 * leaves, the row reads "Moved from 2:15" again, and the menu offers both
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
        await expect(monday).toHaveTextContent('Moved from 2:15');
        await expect(monday).not.toHaveTextContent('Called off');
        await waitFor(() => expect(within(monday).getByRole('button', { name: MORE_MONDAY })).toHaveFocus());
        await expect(await openMenu(canvasElement)).toEqual(['Call off this session', 'Ask for a swap']);
        await closeMenu(canvasElement);
    },
};

/** The lines a cell's visible text runs to: the distinct line boxes its text sits on, hidden text left out. */
const linesOf = (el) => {
    const doc = el.ownerDocument;
    const walker = doc.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const tops = new Set();
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (!node.textContent.trim() || node.parentElement.closest('.visually-hidden')) continue;
        const range = doc.createRange();
        range.selectNodeContents(node);
        [...range.getClientRects()].filter((r) => r.width > 0).forEach((r) => tops.add(Math.round(r.top)));
    }
    return tops.size;
};

/** What a table gets wrong: a clipped body cell or anything in one, a status tag on more than one line, a header on more than one line. */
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
    return [...new Set([...clipped, ...tags, ...headers])];
};

/** Both tables as they stand, Open to you and the Schedule's, each with what it gets wrong. */
const pageFaults = (canvas, schedule) => ({
    'Open to you': tableFaults(table(canvas, 'Open to you')),
    [schedule]: tableFaults(table(canvas, schedule)),
});
const NO_FAULTS = (schedule) => ({ 'Open to you': [], [schedule]: [] });

/** Measures on a 1280 screen, in the page's own fonts, once the Sidebar is docked open beside the page. */
const AT_1280 = {
    tags: [...TEST, 'measures-layout'],
    render: (args) => (
        <div style={{ inlineSize: 1280, blockSize: 800 }}>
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

/**
 * The same with call-offs in Mine: the longest statuses (Called off ·
 * Unexcused, Pending · Sam R.) and More actions on the rows that offer it,
 * then All sessions, which shows no call-off. Read on Tue, Nov 24 at 9:10 am.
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
            'lincoln-middle-whitaker-nov-24': { mode: 'swap', reason: 'illness', sentAt: '2026-11-24T09:00:00' },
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
 * Schedule, calendar: Mine as a week, Mon, Nov 16 to Fri, Nov 20. Monday's
 * and Tuesday's sessions are past; today's says when joining opens and offers
 * Open session, with the line at now; Friday's canceled Westview K-8 session
 * is a note in the all-day row. The hour lines run from 12 pm to 4 pm.
 */
export const ScheduleCalendar = calendarStory({
    name: 'Schedule, calendar',
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const grid = await canvas.findByRole('group', { name: 'Calendar, Nov 16 to 20' });
        await expect(canvas.getByRole('button', { name: 'Calendar' })).toHaveAttribute('aria-pressed', 'true');
        await expect(hoursOf(canvasElement)).toEqual(['12 pm', '1 pm', '2 pm', '3 pm', '4 pm']);
        const today = within(grid).getByRole('list', { name: 'Thu, Nov 19' });
        await expect(today).toHaveTextContent('Join opens 3:15');
        await expect(within(today).getByRole('button', { name: 'Open session, Lincoln Middle, Thu, Nov 19' })).toBeInTheDocument();
        await expect(within(grid).getByText('Westview K-8 canceled').closest('[tabindex="0"]'))
            .toHaveAccessibleDescription('The school is closed. No need to call off; it does not count against you.');
        await expect(within(grid).queryByRole('button', { name: /^Take session/ })).toBeNull();
    },
});

/**
 * Schedule, calendar: next week, Nov 23 to 27. Monday's session the school
 * moved and Tuesday's; Thursday and Friday read Thanksgiving in the all-day
 * row. Wednesday's 10:00 fill-in, shown in All sessions, starts the hours at
 * 10 am in Mine too, so the grid holds still when the view changes.
 */
export const ScheduleCalendarNextWeek = calendarStory({
    name: 'Schedule, calendar: next week',
    args: { week: '2026-11-23' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const grid = await canvas.findByRole('group', { name: 'Calendar, Nov 23 to 27' });
        await expect(hoursOf(canvasElement)[0]).toBe('10 am');
        await expect(within(grid).getAllByText('Thanksgiving')).toHaveLength(2);
        await expect(within(grid).getByRole('list', { name: 'Mon, Nov 23' })).toHaveTextContent('1:45 to 2:45Westview K-8');
    },
});

/**
 * Schedule, calendar: sign-ups, All sessions in the week of Nov 30. The
 * Westview K-8 Tuesdays and the Roosevelt Middle Wednesdays are drawn dotted
 * with Sign up beside the tutor's own sessions; the full Carver Middle
 * Thursdays are not drawn.
 */
export const ScheduleCalendarSignUps = calendarStory({
    name: 'Schedule, calendar: sign-ups',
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

/** Schedule, calendar: a busy week, Dec 7 to 11, nine sessions, the hours from 10 am. */
export const ScheduleCalendarBusy = calendarStory({
    name: 'Schedule, calendar: busy week',
    args: { state: 'busyWeek', week: '2026-12-07' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const grid = await canvas.findByRole('group', { name: 'Calendar, Dec 7 to 11' });
        await expect(within(grid).getAllByRole('listitem')).toHaveLength(9);
        await expect(hoursOf(canvasElement)[0]).toBe('10 am');
    },
});

/** Schedule, calendar: the most sessions in a week, Dec 14 to 18, 23 of them from 8 am. */
export const ScheduleCalendarMax = calendarStory({
    name: 'Schedule, calendar: max week',
    args: { state: 'mostInAWeek', week: '2026-12-14' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const grid = await canvas.findByRole('group', { name: 'Calendar, Dec 14 to 18' });
        await expect(within(grid).getAllByRole('listitem')).toHaveLength(23);
        await expect(hoursOf(canvasElement)[0]).toBe('8 am');
    },
});

/**
 * Today, Previous week and Next week move the Calendar a week at a time; Take
 * session on the open fill-in in All sessions takes it as the list does, and
 * Undo gives it back.
 */
export const CalendarWalk = calendarStory({
    name: 'Test: the Calendar, a week at a time, and a fill-in taken from it',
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
        await waitFor(() => expect(within(flag).getByRole('button', { name: 'Undo' })).toHaveFocus());
        await userEvent.click(within(flag).getByRole('button', { name: 'Undo' }));
        await waitFor(() => expect(within(calendarOf(canvas)).getByRole('button', { name: TAKE_LINCOLN })).toHaveFocus());
    },
});

/**
 * On a 1280 screen, the week with the most sessions: every block's time and
 * school stay inside the block, and a school too long for its column ends in
 * an ellipsis rather than being cut mid-letter.
 */
export const TestBlockTitlesFit = {
    ...AT_1280,
    name: 'Test: block titles fit their column at 1280',
    args: { state: 'mostInAWeek', defaultFormat: 'calendar', week: '2026-12-14' },
    play: async ({ canvasElement }) => {
        await readyToMeasure(canvasElement);
        const titles = [...canvasElement.querySelectorAll('[data-block-title]')];
        await expect(titles).toHaveLength(23);
        const spilled = titles.filter((title) => title.scrollWidth > title.clientWidth).map((title) => title.textContent);
        await expect(spilled, 'block titles wider than their block').toEqual([]);
        const labels = titles.map((title) => title.querySelector('.plus-btn-text')).filter(Boolean);
        const cut = labels.filter((label) => label.scrollWidth > label.clientWidth);
        await expect(cut.length, 'some schools are too long for their column, so the ellipsis is exercised').toBeGreaterThan(0);
        cut.forEach((label) => expect(getComputedStyle(label).textOverflow).toBe('ellipsis'));
    },
};

/* ---------- Calendar Sync ---------- */

/** The Calendar Sync button in the page header, opened: the Modal over the Frame. */
const openCalendarSync = async (canvasElement) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: 'Calendar Sync' }));
    return canvas.findByRole('dialog', { name: 'Calendar Sync' });
};

/** A clipboard that works, and a `webcal://` handoff the OS takes (the window loses focus). */
const calendarSyncWorks = () => ({
    onCopyLink: fn(),
    onOpenApple: fn(),
    copyText: fn(() => Promise.resolve()),
    openWebcal: fn(() => { window.dispatchEvent(new Event('blur')); }),
    handoffMs: 60,
});

/**
 * Calendar Sync, subscribe only: Calendar Sync in the page header opens one
 * Modal with two tiles, Use GCal (Copy Link) and Use iCal (Open In Apple),
 * the subtitle with its Learn more link, and the delay caveat in plain sight.
 * Close, Escape and the Blanket close it and focus returns to the button.
 */
export const CalendarSyncOpen = {
    name: 'Calendar Sync, subscribe only',
    args: { calendarSync: calendarSyncWorks() },
    play: async ({ canvasElement }) => {
        const dialog = await openCalendarSync(canvasElement);
        await expect(dialog).toHaveTextContent('Automatically sync all of your sessions to your favorite calendar app.');
        const learn = within(dialog).getByRole('link', { name: 'Learn more' });
        await expect(learn).toHaveAttribute('target', '_blank');
        await expect(learn).toHaveAttribute('rel', expect.stringContaining('noopener'));
        await expect(within(dialog).getByText('Use GCal')).toBeInTheDocument();
        await expect(within(dialog).getByText('Use iCal')).toBeInTheDocument();
        await expect(within(dialog).getByRole('button', { name: 'Copy Link' })).toBeEnabled();
        await expect(within(dialog).getByRole('button', { name: 'Open In Apple' })).toBeEnabled();
        await expect(within(dialog).getByText(/Google updates every 8–24 hours/)).toBeVisible();
        await expect(within(dialog).queryByText('Link copied')).not.toBeInTheDocument();
        await userEvent.keyboard('{Escape}');
        const canvas = within(canvasElement);
        await waitFor(() => expect(canvas.getByRole('button', { name: 'Calendar Sync' })).toHaveFocus());
    },
};

/**
 * The Google state: Use GCal, Copy Link copies the feed link and the Modal
 * shows a dismissible alert with a link to Google Calendar's settings, which
 * opens in a new tab and never navigates by itself.
 */
export const CalendarSyncGoogle = {
    name: 'Calendar Sync, Google state',
    args: { calendarSync: calendarSyncWorks() },
    play: async ({ canvasElement, args }) => {
        const dialog = await openCalendarSync(canvasElement);
        await userEvent.click(within(dialog).getByRole('button', { name: 'Copy Link' }));
        await expect(await within(dialog).findByText('Link copied')).toBeInTheDocument();
        await expect(args.calendarSync.copyText).toHaveBeenCalledWith('https://app.example.com/calendar/feed/sample-token.ics');
        await expect(args.calendarSync.onCopyLink).toHaveBeenCalledTimes(1);
        const settings = within(dialog).getByRole('link', { name: 'Google Calendar' });
        await expect(settings).toHaveAttribute('href', 'https://calendar.google.com/calendar/u/0/r/settings/addbyurl');
        await expect(settings).toHaveAttribute('target', '_blank');
        await expect(within(dialog).queryByRole('textbox')).not.toBeInTheDocument();
    },
};

/** The alert leaves by itself after about 8 seconds (shortened here), back to the subscribe-only state. */
export const CalendarSyncAlertLeaves = {
    name: 'Test: the Google alert leaves by itself',
    tags: TEST,
    args: { calendarSync: { ...calendarSyncWorks(), alertMs: 80 } },
    play: async ({ canvasElement }) => {
        const dialog = await openCalendarSync(canvasElement);
        await userEvent.click(within(dialog).getByRole('button', { name: 'Copy Link' }));
        await within(dialog).findByText('Link copied');
        await waitFor(() => expect(within(dialog).queryByText('Link copied')).not.toBeInTheDocument());
        await expect(within(dialog).getByRole('button', { name: 'Copy Link' })).toBeEnabled();
    },
};

/** With no clipboard the link shows in a selectable field, and the Google state still follows. */
export const CalendarSyncNoClipboard = {
    name: 'Calendar Sync, no clipboard',
    args: { calendarSync: { ...calendarSyncWorks(), copyText: fn(() => Promise.reject(new Error('denied'))) } },
    play: async ({ canvasElement }) => {
        const dialog = await openCalendarSync(canvasElement);
        await userEvent.click(within(dialog).getByRole('button', { name: 'Copy Link' }));
        const field = await within(dialog).findByRole('textbox', { name: 'Calendar link' });
        await expect(field).toHaveValue('https://app.example.com/calendar/feed/sample-token.ics');
        await expect(field).toHaveAttribute('readonly');
        // The alert does not claim a copy that did not happen.
        await expect(within(dialog).getByText('Copy the link')).toBeInTheDocument();
        await expect(within(dialog).queryByText('Link copied')).not.toBeInTheDocument();
    },
};

/** Use iCal, Open In Apple hands the feed to the OS as webcal://, and nothing else happens when the OS takes it. */
export const CalendarSyncApple = {
    name: 'Calendar Sync, open in Apple',
    args: { calendarSync: calendarSyncWorks() },
    play: async ({ canvasElement, args }) => {
        const dialog = await openCalendarSync(canvasElement);
        await userEvent.click(within(dialog).getByRole('button', { name: 'Open In Apple' }));
        await expect(args.calendarSync.openWebcal).toHaveBeenCalledWith('webcal://app.example.com/calendar/feed/sample-token.ics');
        await expect(args.calendarSync.onOpenApple).toHaveBeenCalledTimes(1);
        await new Promise((resolve) => { setTimeout(resolve, 150); });
        await expect(args.calendarSync.copyText).not.toHaveBeenCalled();
        await expect(within(dialog).queryByText('Apple Calendar didn’t open')).not.toBeInTheDocument();
    },
};

/** When nothing takes the webcal:// link, Open In Apple falls back to Copy Link and says so. */
export const CalendarSyncAppleFallback = {
    name: 'Calendar Sync, Apple did not open',
    args: { calendarSync: { ...calendarSyncWorks(), openWebcal: fn(), handoffMs: 40 } },
    play: async ({ canvasElement, args }) => {
        const dialog = await openCalendarSync(canvasElement);
        await userEvent.click(within(dialog).getByRole('button', { name: 'Open In Apple' }));
        await expect(await within(dialog).findByText('Apple Calendar didn’t open')).toBeInTheDocument();
        await expect(args.calendarSync.copyText).toHaveBeenCalledTimes(1);
    },
};

/** Reopened, the Modal is subscribe-only again, whatever state it was left in. */
export const CalendarSyncReopens = {
    name: 'Test: Calendar Sync reopens subscribe only',
    tags: TEST,
    args: { calendarSync: calendarSyncWorks() },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const dialog = await openCalendarSync(canvasElement);
        await userEvent.click(within(dialog).getByRole('button', { name: 'Copy Link' }));
        await within(dialog).findByText('Link copied');
        await userEvent.click(within(dialog).getByRole('button', { name: 'Close' }));
        await waitFor(() => expect(canvas.getByRole('button', { name: 'Calendar Sync' })).toHaveFocus());
        const again = await openCalendarSync(canvasElement);
        await expect(within(again).queryByText('Link copied')).not.toBeInTheDocument();
    },
};

/** Apple did not open and the clipboard refused too: the alert asks for the link in the field, and claims no copy. */
export const CalendarSyncAppleNoClipboard = {
    name: 'Test: Apple did not open and nothing copied',
    tags: TEST,
    args: { calendarSync: { ...calendarSyncWorks(), openWebcal: fn(), handoffMs: 40, copyText: fn(() => Promise.reject(new Error('denied'))) } },
    play: async ({ canvasElement }) => {
        const dialog = await openCalendarSync(canvasElement);
        await userEvent.click(within(dialog).getByRole('button', { name: 'Open In Apple' }));
        await expect(await within(dialog).findByText('Apple Calendar didn’t open')).toBeInTheDocument();
        await expect(within(dialog).getByText(/Copy the link below, then add it in Apple Calendar/)).toBeInTheDocument();
        await expect(within(dialog).queryByText(/The link is copied/)).not.toBeInTheDocument();
        await expect(within(dialog).getByRole('textbox', { name: 'Calendar link' })).toBeInTheDocument();
    },
};

/** The alert waits while the pointer is on it, and leaves once it is gone. */
export const CalendarSyncAlertHolds = {
    name: 'Test: the alert waits while held',
    tags: TEST,
    args: { calendarSync: { ...calendarSyncWorks(), alertMs: 120 } },
    play: async ({ canvasElement }) => {
        const dialog = await openCalendarSync(canvasElement);
        await userEvent.click(within(dialog).getByRole('button', { name: 'Copy Link' }));
        const title = await within(dialog).findByText('Link copied');
        await userEvent.hover(title);
        await new Promise((resolve) => { setTimeout(resolve, 300); });
        await expect(within(dialog).getByText('Link copied')).toBeInTheDocument();
        await userEvent.unhover(title);
        await waitFor(() => expect(within(dialog).queryByText('Link copied')).not.toBeInTheDocument());
    },
};

/** Focus on the alert's link when it leaves goes to the Copy Link button, not to the page behind. */
export const CalendarSyncAlertFocus = {
    name: 'Test: focus stays in the Modal when the alert leaves',
    tags: TEST,
    args: { calendarSync: calendarSyncWorks() },
    play: async ({ canvasElement }) => {
        const dialog = await openCalendarSync(canvasElement);
        await userEvent.click(within(dialog).getByRole('button', { name: 'Copy Link' }));
        await within(dialog).findByText('Link copied');
        await userEvent.click(within(dialog).getByRole('button', { name: /dismiss|close message/i }));
        await waitFor(() => expect(within(dialog).queryByText('Link copied')).not.toBeInTheDocument());
        await waitFor(() => expect(within(dialog).getByRole('button', { name: 'Copy Link' })).toHaveFocus());
    },
};
