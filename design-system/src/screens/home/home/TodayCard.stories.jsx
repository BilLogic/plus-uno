import React from 'react';
import { expect, fn, userEvent } from 'storybook/test';

import { anatomyPartsAreWhole } from '@/storybook-docs/lib/anatomy-asserts.js';
import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import TodayCard from '@/flows/home/TodayCard.jsx';
import { homeSessionOf } from '@/flows/home/homeSession.js';
import { SESSIONS_PAGE } from '@/flows/toolkit/fixtures.js';
import { DAY_TILE_REDLINE_ACCEPT } from './dayTileRedline.js';
import * as stories from './TodayCard.stories.jsx';
import {
    DEFAULT_NOW,
    HOME_SESSION_DEFAULT,
    HOME_SESSION_FREE_DAY,
    HOME_SESSION_SEMESTER_OVER,
    HOME_SESSION_TODAY_CANCELED,
    HOME_SESSION_TWO_SESSIONS,
    NOW_ENDED,
    NOW_ENDING_SOON,
    NOW_LIVE,
    NOW_SEMESTER_OVER,
    NOW_STARTING_NOW,
    NOW_STARTS_SOON,
} from '@/flows/home/fixtures.js';

export const ANATOMY = [
    { label: 'Next session card', selector: '[data-testid="next-session-card"]', component: 'Card', description: 'Raised card; its label sits inside it', side: 'top', at: 'start', holds: true },
    { label: 'Label', selector: '[data-testid="next-session-card"] h2', component: 'Page-specific', description: '"Next session", "Live now", "Ending soon", or "Session ended"; "Next session · <date>" on a day without a session; "Today" over an ended session the tutor picked while another is left', side: 'start', at: 'middle' },
    { label: 'Countdown', selector: '[data-testid="countdown"]', component: 'Page-specific', description: 'Large type: "in 35 min", "Starting now", "34 min left", "Done for today", "Session ended", "tomorrow", "in 4 days", or "No session"', side: 'start', at: 'middle' },
    { label: 'Place and time', selector: '[data-testid="next-session-card"] span', component: 'Page-specific', description: 'School and teacher in medium weight, then the time range in subtle text', side: 'start', at: 'middle' },
    { label: 'Action', selector: '[data-testid="next-session-card"] .plus-btn--primary', component: 'Button, primary', description: 'Open session; Join Zoom and Back to the session take its place as the day goes on', side: 'end', at: 'middle' },
    { label: 'Day timeline', selector: '[data-testid="day-timeline"]', component: 'Page-specific', description: 'A track from 8 AM to 5 PM with hour labels under it; it carries the next marker and each session', side: 'start', at: 'middle', holds: true },
    { label: 'Now marker', selector: '[data-testid="now-marker"]', component: 'Page-specific', description: 'A label and a line at the current time', side: 'top', at: 'middle' },
    { label: 'Session bar', selector: '[data-testid="session-bar"]', component: 'Page-specific', description: 'One bar per session; the selected one is filled, a finished one is muted', side: 'start', at: 'middle' },
    { label: 'Next 5 days card', selector: '[data-testid="next-5-days"]', component: 'Card', description: 'Raised card with its title inside', side: 'top', at: 'end', holds: true },
    { label: 'Title', selector: '[data-testid="next-5-days"] h2', component: 'Heading', description: '"Next 5 days"', side: 'end', at: 'start' },
    { label: 'Day', selector: '[data-testid="day-tile-today"]', component: 'Page-specific', description: 'Day label over a tile: the time and teacher, or Free, Canceled, Called off or Break; today is marked', side: 'end', at: 'middle' },
];

export const RULES = [
    'The countdown reads in minutes, then Starting now, then minutes left while live, then Done for today once the last session is over.',
    'With several sessions today, the card opens on the one under way, else the next. When one ends, it moves on to the next. The ended one stays on the timeline and can be picked: it reads "Today" and "Session ended" while another is left.',
    'Today\'s tile counts only the sessions left: "1:40 PM +1" becomes "3:30 PM" once the first is over.',
    'One primary action at a time: Open session, then Join Zoom, then Back to the session (Common actions pattern).',
    'The day timeline shows on every session day from 8 AM to 5 PM, with hour labels centered on their ticks and no overlapping labels or lines.',
    'On a multi-session day, the timeline pills are selectable, name the teacher rather than the period number, and the whole card follows the selected pill: its text, its countdown or ended state, and the session its actions open.',
    'Next 5 days reads the same sessions as Sessions: one taken or signed up for shows its time and teacher, and one the tutor called off reads "Called off".',
    'On a day with no session today (free day or canceled), the label reads "Next session · <date>" so the countdown says what is coming up.',
    'The ended session bar uses a quiet gray fill (--ds-background-accent-gray-subtler) so it stays visible on the timeline in light and dark.',
    'While Next 5 days loads, each placeholder draws a day label and tile at the loaded height so nothing shifts when the data arrives.',
    'When sessions fail to load, the message stays until they have loaded. Try again shows nothing as loaded before then.',
];

const renderPage = () => (
    <PartPage
        figmaNode="16393:25152"
        part="TodayCard"
        statePicker
        flow="Home"
        component={TodayCard}
        stories={stories}
        defaultProps={{
            now: DEFAULT_NOW,
            session: HOME_SESSION_DEFAULT,
            onOpenSession: fn(),
            onJoinZoom: fn(),
            onBackToSession: fn(),
            onSelectSession: fn(),
        }}
        partWidth="fill"
        anatomy={ANATOMY}
        anatomyWidth={960}
        rules={RULES}
    />
);

/**
 * Flows › Home › Parts › Today card: the top row of tutor Home. Shows the next
 * session with its countdown and day timeline beside Next 5 days.
 */
export default {
    title: 'Screens/Home/Today card',
    component: TodayCard,
    excludeStories: ['ANATOMY', 'RULES'],
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderPage,
        },
    },
    args: {
        now: DEFAULT_NOW,
        session: HOME_SESSION_DEFAULT,
        onOpenSession: fn(),
        onJoinZoom: fn(),
        onBackToSession: fn(),
        onSelectSession: fn(),
    },
};

/** The full Part page with the six blocks. */
export const PartPageStory = {
    parameters: { redline: { gallery: true } },
    name: 'Today card',
    // The docs page is the entry a reader opens; this story is how the page is tested.
    tags: ['!dev'],
    render: renderPage,
    play: async ({ canvasElement }) => {
        const livePart = canvasElement.querySelector('section[aria-labelledby="heading-the-part"] [data-testid="today-card"]');
        expect(livePart).not.toBeNull();
        expect(livePart.getBoundingClientRect().width).toBeGreaterThanOrEqual(100);

        const propsBlock = canvasElement.querySelector('[data-testid="part-properties"]');
        expect(propsBlock).not.toBeNull();
        const hasRow = propsBlock.querySelector('tbody tr, tr');
        const hasGapRow = propsBlock.querySelector('.plus-docs-gap-row');
        expect(hasRow || hasGapRow, 'Properties block has either a row or the gap row').toBeTruthy();

        await anatomyPartsAreWhole(canvasElement, ANATOMY);
    },
};

/* ---------- Declared state stories for the Part ---------- */

export const BeforeTheSession = {
    tags: ['!dev'],
    name: 'Before the session',
    parameters: {
        redline: {
            accept: [DAY_TILE_REDLINE_ACCEPT],
        },
    },
    args: {
        now: DEFAULT_NOW,
        session: HOME_SESSION_DEFAULT,
    },
    render: (args) => <TodayCard {...args} />,
};

export const StartsSoon = {
    tags: ['!dev'],
    name: 'Starts soon',
    parameters: {
        redline: {
            accept: [DAY_TILE_REDLINE_ACCEPT],
        },
    },
    args: {
        now: NOW_STARTS_SOON,
        session: HOME_SESSION_DEFAULT,
    },
    render: (args) => <TodayCard {...args} />,
};

export const StartingNow = {
    tags: ['!dev'],
    name: 'Starting now',
    parameters: {
        redline: {
            accept: [DAY_TILE_REDLINE_ACCEPT],
        },
    },
    args: {
        now: NOW_STARTING_NOW,
        session: HOME_SESSION_DEFAULT,
    },
    render: (args) => <TodayCard {...args} />,
};

export const Live = {
    tags: ['!dev'],
    name: 'Live',
    parameters: {
        redline: {
            accept: [DAY_TILE_REDLINE_ACCEPT],
        },
    },
    args: {
        now: NOW_LIVE,
        session: HOME_SESSION_DEFAULT,
    },
    render: (args) => <TodayCard {...args} />,
};

export const EndingSoon = {
    tags: ['!dev'],
    name: 'Ending soon',
    parameters: {
        redline: {
            accept: [DAY_TILE_REDLINE_ACCEPT],
        },
    },
    args: {
        now: NOW_ENDING_SOON,
        session: HOME_SESSION_DEFAULT,
    },
    render: (args) => <TodayCard {...args} />,
};

export const Ended = {
    tags: ['!dev'],
    name: 'Ended',
    parameters: {
        redline: {
            accept: [DAY_TILE_REDLINE_ACCEPT],
        },
    },
    args: {
        now: NOW_ENDED,
        session: HOME_SESSION_DEFAULT,
    },
    render: (args) => <TodayCard {...args} />,
    play: async ({ canvas }) => {
        const bar = canvas.getByTestId('session-bar');
        await expect(bar.style.backgroundColor).toBe('var(--ds-background-accent-gray-subtler)');
    },
};

export const TwoSessionsToday = {
    tags: ['!dev'],
    name: 'Two sessions today',
    parameters: {
        redline: {
            accept: [DAY_TILE_REDLINE_ACCEPT],
        },
    },
    args: {
        now: DEFAULT_NOW,
        session: HOME_SESSION_TWO_SESSIONS,
    },
    render: (args) => <TodayCard {...args} />,
    play: async ({ canvas }) => {
        // Sessions can touch, so the focused pill is drawn over the next one and its whole ring shows.
        const pill = canvas.getByRole('button', { name: 'Alvarez' });
        pill.focus();
        await expect(pill).toHaveFocus();
        await expect(getComputedStyle(pill).zIndex, 'focused pill').toBe('1');
        await expect(getComputedStyle(canvas.getByRole('button', { name: 'Whitaker' })).zIndex, 'the other pill').toBe('auto');
    },
};

/** The earlier of two sessions, once it is over: the card has moved on to the later one, and the ended one can still be picked. */
export const TestEarlierSessionEnded = {
    ...TwoSessionsToday,
    tags: ['!dev'],
    name: 'Test: the earlier of two sessions has ended',
    play: async ({ canvas, args }) => {
        await expect(canvas.getByRole('heading', { level: 2, name: 'Next session' })).toBeInTheDocument();
        await expect(canvas.getByTestId('countdown')).toHaveTextContent(/^in 35 min$/);
        await userEvent.click(canvas.getByRole('button', { name: 'Open session' }));
        await expect(args.onOpenSession).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'lincoln-middle-whitaker-nov-19' }));

        await userEvent.click(canvas.getByRole('button', { name: 'Alvarez' }));
        await expect(canvas.getByRole('heading', { level: 2, name: 'Today' })).toBeInTheDocument();
        await expect(canvas.getByTestId('countdown')).toHaveTextContent(/^Session ended$/);
        await userEvent.click(canvas.getByRole('button', { name: 'Open session' }));
        await expect(args.onOpenSession).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'lincoln-middle-alvarez-nov-19' }));

        await userEvent.click(canvas.getByRole('button', { name: 'Whitaker' }));
        await expect(canvas.getByRole('heading', { level: 2, name: 'Next session' })).toBeInTheDocument();
        await expect(canvas.getByTestId('countdown')).toHaveTextContent(/^in 35 min$/);
    },
};

const TWO_TODAY_LIVE = '2026-11-19T14:00:00';

/** The earlier of two sessions, under way: it reads as a single live session does, and each action names it. */
export const TestEarlierSessionLive = {
    ...TwoSessionsToday,
    tags: ['!dev'],
    name: 'Test: the earlier of two sessions is live',
    args: {
        ...TwoSessionsToday.args,
        now: TWO_TODAY_LIVE,
        session: homeSessionOf(SESSIONS_PAGE.twoToday, TWO_TODAY_LIVE),
    },
    play: async ({ canvas, args }) => {
        await expect(canvas.getByRole('heading', { level: 2, name: 'Live now' })).toBeInTheDocument();
        await expect(canvas.getByTestId('countdown')).toHaveTextContent(/^40 min left$/);
        const alvarez = expect.objectContaining({ id: 'lincoln-middle-alvarez-nov-19' });
        await userEvent.click(canvas.getByRole('button', { name: 'Join Zoom' }));
        await expect(args.onJoinZoom).toHaveBeenLastCalledWith(alvarez);
        await userEvent.click(canvas.getByRole('button', { name: 'Back to the session' }));
        await expect(args.onBackToSession).toHaveBeenLastCalledWith(alvarez);
    },
};

const TWO_TODAY_OVER = '2026-11-19T16:45:00';

/** Two sessions, both over: only now is the card done for today. */
export const TestBothSessionsEnded = {
    ...TwoSessionsToday,
    tags: ['!dev'],
    name: 'Test: both of two sessions have ended',
    args: {
        ...TwoSessionsToday.args,
        now: TWO_TODAY_OVER,
        session: homeSessionOf(SESSIONS_PAGE.twoToday, TWO_TODAY_OVER),
    },
    play: async ({ canvas }) => {
        await expect(canvas.getByRole('button', { name: 'Whitaker' })).toHaveAttribute('aria-pressed', 'true');
        await expect(canvas.getByRole('heading', { level: 2, name: 'Session ended' })).toBeInTheDocument();
        await expect(canvas.getByTestId('countdown')).toHaveTextContent(/^Done for today$/);
    },
};

export const FreeDay = {
    tags: ['!dev'],
    name: 'Free day',
    parameters: {
        redline: {
            accept: [DAY_TILE_REDLINE_ACCEPT],
        },
    },
    args: {
        now: DEFAULT_NOW,
        session: HOME_SESSION_FREE_DAY,
    },
    render: (args) => <TodayCard {...args} />,
    play: async ({ canvas }) => {
        await expect(canvas.getByRole('heading', { level: 2, name: 'Next session · Monday, Nov 23' })).toBeInTheDocument();
    },
};

export const TodayCanceled = {
    tags: ['!dev'],
    name: 'Today canceled',
    parameters: {
        redline: {
            accept: [DAY_TILE_REDLINE_ACCEPT],
        },
    },
    args: {
        now: DEFAULT_NOW,
        session: HOME_SESSION_TODAY_CANCELED,
    },
    render: (args) => <TodayCard {...args} />,
    play: async ({ canvas }) => {
        await expect(canvas.getByRole('heading', { level: 2, name: 'Next session · Friday, Nov 20' })).toBeInTheDocument();
    },
};

export const SemesterOver = {
    tags: ['!dev'],
    name: 'Semester over',
    args: {
        now: NOW_SEMESTER_OVER,
        session: HOME_SESSION_SEMESTER_OVER,
    },
    render: (args) => <TodayCard {...args} />,
    play: async ({ canvas }) => {
        await expect(canvas.getByRole('heading', { level: 2, name: 'Friday, Dec 18 · Winter break' })).toBeInTheDocument();
        await expect(canvas.getByText('Spring sign-up shows here when it opens in January.')).toBeInTheDocument();
    },
};

export const Loading = {
    tags: ['!dev'],
    name: 'Loading',
    args: {
        status: 'loading',
    },
    render: (args) => <TodayCard {...args} />,
    play: async ({ canvas }) => {
        const firstDay = canvas.getByTestId('day-tile-skeleton-0');
        const skeletons = firstDay.querySelectorAll('.plus-skeleton');
        await expect(skeletons).toHaveLength(2);
        await expect(skeletons[1].style.getPropertyValue('--plus-skeleton-height')).toBe('var(--height-750)');
    },
};

export const SessionsDidntLoad = {
    tags: ['!dev'],
    name: "Sessions didn't load",
    parameters: {
        redline: {
            accept: [DAY_TILE_REDLINE_ACCEPT],
        },
    },
    args: {
        status: 'error',
        onRetry: fn(),
    },
    render: (args) => <TodayCard {...args} />,
};
