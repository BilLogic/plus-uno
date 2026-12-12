import { expect, fn, userEvent, within } from 'storybook/test';

import { SESSIONS_DEFAULT_NOW } from '../fixtures.js';
import SessionsPage from './SessionsPage.jsx';

/**
 * Toolkit › Sessions: what is open to the tutor and their own schedule on one
 * page. Open to you lists the fill-ins and weekly slots that fit the tutor's
 * week, with a count, a pager and one action per row: Take session on a
 * fill-in, Sign up on a weekly slot. The Schedule lists the tutor's own
 * sessions this week (Mine), today's tagged Today with when its Zoom opens,
 * or every session a tutor could join (All sessions). Which row is today is
 * read from `now`, which the stories fix at Thu, Nov 19, 1:52 pm. A row's
 * action reports its row through `onTakeSession`, `onSignUp` or
 * `onOpenSession`; nothing opens yet. Data lives in memory and resets on
 * reload.
 *
 * One story per drawn board (1.1 open to you, 1.2 nothing open), each ending
 * on its board; walks beyond a board are `Test: …` stories, kept out of the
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
        onSignUp: fn(),
        onOpenSession: fn(),
        onViewChange: fn(),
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

/** The first cell of each row: the dates, top to bottom. */
const dates = (canvas, name) => bodyRows(canvas, name).map((row) => within(row).getAllByRole('cell')[0].textContent);

const pill = (canvas, name) => canvas.getByRole('tab', { name });

/** The tutor Sidebar with the Sessions row selected. */
const expectSessionsSelected = async (canvas) => {
    const nav = canvas.getByRole('navigation', { name: 'Main' });
    const sessions = within(nav).getAllByText('Sessions')[0].closest('a, button');
    await expect(sessions).toHaveAttribute('aria-current', 'page');
};

/** The Schedule as Mine draws it this week: today's session, then the one the school canceled. */
const expectMineThisWeek = async (canvas) => {
    await expect(canvas.getByRole('heading', { level: 2, name: 'Schedule' })).toBeInTheDocument();
    await expect(pill(canvas, 'Mine')).toHaveAttribute('aria-selected', 'true');
    await expect(dates(canvas, 'Your sessions')).toEqual(['Thu, Nov 19Today', 'Fri, Nov 20']);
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
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Sessions' });

        await userEvent.click(canvas.getByRole('button', { name: 'Take session, Lincoln Middle, Fri, Nov 20' }));
        await expect(args.onTakeSession).toHaveBeenLastCalledWith(expect.objectContaining({ school: 'Lincoln Middle', date: 'Fri, Nov 20' }));
        await userEvent.click(canvas.getByRole('button', { name: 'Sign up, Roosevelt Middle, Wed from Dec 2' }));
        await expect(args.onSignUp).toHaveBeenLastCalledWith(expect.objectContaining({ school: 'Roosevelt Middle', date: 'Wed from Dec 2' }));

        await userEvent.click(canvas.getByRole('button', { name: 'Open session, Lincoln Middle, Thu, Nov 19' }));
        await expect(args.onOpenSession).toHaveBeenLastCalledWith(expect.objectContaining({ school: 'Lincoln Middle', date: 'Thu, Nov 19' }));
        await userEvent.click(canvas.getByRole('button', { name: 'Lincoln Middle' }));
        await expect(args.onOpenSession).toHaveBeenCalledTimes(2);

        await userEvent.click(pill(canvas, 'All sessions'));
        const all = within(table(canvas, 'All sessions'));
        await userEvent.click(all.getByRole('button', { name: 'Take session, Roosevelt Middle, Wed, Nov 25' }));
        await expect(args.onTakeSession).toHaveBeenLastCalledWith(expect.objectContaining({ school: 'Roosevelt Middle', date: 'Wed, Nov 25' }));
        await userEvent.click(all.getByRole('button', { name: 'Sign up, Westview K-8, Tue from Dec 1' }));
        await expect(args.onSignUp).toHaveBeenLastCalledWith(expect.objectContaining({ school: 'Westview K-8', date: 'Tue from Dec 1' }));

        await expect(args.onTakeSession).toHaveBeenCalledTimes(2);
        await expect(args.onSignUp).toHaveBeenCalledTimes(2);
        await expect(canvas.queryByRole('dialog')).toBeNull();
    },
};
