import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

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
 * week), narrows to a search with a count of the sessions listed, and folds
 * the earlier sessions under one Earlier row whose count warns when one needs
 * the tutor. Which row is today is read from `now`, which the stories fix at
 * Thu, Nov 19, 1:52 pm. Take session goes straight through: the fill-in
 * leaves Open to you for Mine, tagged Fill-in, and its own Flag offers Undo
 * on a countdown (`onUndoTake` hears it); when another tutor took it first, a
 * warning Flag says so. A row's action reports its row through
 * `onTakeSession` (with the table it was pressed in), `onSignUp`, `onOpenSession`,
 * `onStartReflection`, `onUpload` or `onOpenReflection`; nothing opens yet. Data lives in memory
 * and resets on reload.
 *
 * One story per drawn board (1.1 open to you, 1.2 nothing open, 1.3 Earlier) and
 * per preset of taking a fill-in (taken, taken by someone else), each ending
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
        onTakeSession: fn(),
        onUndoTake: fn(),
        onSignUp: fn(),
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

/** The first cell of each row, a row header (a week's band, the Earlier toggle) or a cell: the dates, top to bottom. */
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

/** The Schedule as Mine draws it this week: the Earlier row, folded, then today's session and the one the school canceled. */
const expectMineThisWeek = async (canvas) => {
    await expect(canvas.getByRole('heading', { level: 2, name: 'Schedule' })).toBeInTheDocument();
    await expect(pill(canvas, 'Mine')).toHaveAttribute('aria-selected', 'true');
    await expect(canvas.getByRole('button', { name: /^Show: / })).toHaveTextContent('Show: This week');
    await expect(scheduleCount(canvas)).toHaveTextContent('2 sessions');
    await expect(dates(canvas, 'Your sessions')).toEqual(['Earlier this week 22 sessions', 'Thu, Nov 19Today', 'Fri, Nov 20']);
    await expect(canvas.getByRole('button', { name: /^Earlier this week/ })).toHaveAttribute('aria-expanded', 'false');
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
 * Board 1.3, Earlier: a reflection opens from its session. The Earlier row
 * holds the last two weeks, open: five reflected sessions, Iris's concern
 * from Nov 12 closed, and Tuesday's reflection owed, so its count warns
 * "1 need you". The owed row offers Start reflection; a reflected one opens
 * its reflection, read only. This week's two sessions follow.
 */
export const Earlier = {
    name: 'Earlier: a reflection opens from its session',
    args: { state: 'earlier' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const toggle = await canvas.findByRole('button', { name: /^Earlier/ });
        await expect(toggle).toHaveAttribute('aria-expanded', 'true');
        await expect(toggle).toHaveTextContent('Earlier · last 2 weeks 1 need you');
        await expect(dates(canvas, 'Your sessions')).toEqual([
            'Earlier · last 2 weeks 1 need you',
            'Mon, Nov 9', 'Tue, Nov 10', 'Thu, Nov 12', 'Fri, Nov 13', 'Mon, Nov 16', 'Tue, Nov 17',
            'Thu, Nov 19Today', 'Fri, Nov 20',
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
        await expect(dates(canvas, 'Your sessions')).toEqual(['Earlier this week 22 sessions', 'Thu, Nov 19Today', 'Fri, Nov 20', 'Fri, Nov 20']);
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
        await expect(flag).toHaveTextContent('Another tutor took Lincoln Middle, Fri Nov 20 first. Pick another one from Open to you.');
        await expect(within(flag).queryByRole('button', { name: 'Undo' })).toBeNull();

        await expect(canvas.getByRole('heading', { level: 2, name: /^Open to you/ })).toHaveTextContent('6');
        await expect(dates(canvas, 'Open to you')).toEqual(['Wed, Nov 25', 'Tue from Dec 1', 'Wed from Dec 2', 'Mon, Dec 7']);
        await waitFor(() => expect(canvas.getByRole('button', { name: 'Take session, Roosevelt Middle, Wed, Nov 25' })).toHaveFocus());
        await expectMineThisWeek(canvas);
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

/**
 * The seam test: each row action reports its row through its callback, and
 * nothing opens. Take session and Sign up in Open to you and All sessions,
 * Open session and the school's name on today's row.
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
        await userEvent.click(canvas.getByRole('button', { name: 'Sign up, Roosevelt Middle, Wed from Dec 2' }));
        await expect(args.onSignUp).toHaveBeenLastCalledWith(expect.objectContaining({ school: 'Roosevelt Middle', date: 'Wed from Dec 2' }));

        await userEvent.click(pill(canvas, 'All sessions'));
        const all = within(table(canvas, 'All sessions'));
        await userEvent.click(all.getByRole('button', { name: 'Take session, Roosevelt Middle, Wed, Nov 25' }));
        await expect(args.onTakeSession).toHaveBeenLastCalledWith(expect.objectContaining({ school: 'Roosevelt Middle', date: 'Wed, Nov 25' }), { from: 'all' });
        await userEvent.click(all.getByRole('button', { name: 'Sign up, Westview K-8, Tue from Dec 1' }));
        await expect(args.onSignUp).toHaveBeenLastCalledWith(expect.objectContaining({ school: 'Westview K-8', date: 'Tue from Dec 1' }));

        await expect(args.onTakeSession).toHaveBeenCalledTimes(2);
        await expect(args.onSignUp).toHaveBeenCalledTimes(2);
        await expect(canvas.queryByRole('dialog')).toBeNull();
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
            'Earlier this week 22 sessions',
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
            'Earlier this week 22 sessions', 'This week', 'Fri, Nov 20', 'Nov 23 to 27', 'Mon, Nov 23', 'Nov 30', 'Mon, Nov 30',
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
 * The Earlier row opens to this week's reflected sessions and closes again,
 * saying which it is each time; its count stays neutral, as nothing there
 * needs the tutor.
 */
export const OpenEarlier = {
    name: 'Test: open and close Earlier',
    tags: TEST,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const toggle = await canvas.findByRole('button', { name: /^Earlier this week/ });
        await userEvent.click(toggle);
        await expect(toggle).toHaveAttribute('aria-expanded', 'true');
        await expect(dates(canvas, 'Your sessions')).toEqual([
            'Earlier this week 22 sessions', 'Mon, Nov 16', 'Tue, Nov 17', 'Thu, Nov 19Today', 'Fri, Nov 20',
        ]);
        await expect(rowFor(canvas, 'Your sessions', 'Mon, Nov 16')).toHaveTextContent('Reflected');
        await userEvent.click(canvas.getByRole('button', { name: 'Open the Mon, Nov 16 reflection' }));
        await expect(args.onOpenReflection).toHaveBeenLastCalledWith(expect.objectContaining({ date: 'Mon, Nov 16' }));

        await userEvent.click(toggle);
        await expect(toggle).toHaveAttribute('aria-expanded', 'false');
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
        const toggle = await canvas.findByRole('button', { name: /^Earlier this week/ });
        await expect(toggle).toHaveTextContent('Earlier this week 2 need you');
        await expect(toggle).toHaveAccessibleDescription('Mon Nov 9 is owed; Thu Nov 12 needs its recording.');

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
