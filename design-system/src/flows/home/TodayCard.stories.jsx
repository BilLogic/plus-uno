import React from 'react';
import { expect, fn } from 'storybook/test';

import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import TodayCard from './TodayCard.jsx';
import * as stories from './TodayCard.stories.jsx';
import {
    DEFAULT_NOW,
    HOME_SESSION_ANOTHER_DAY,
    HOME_SESSION_DEFAULT,
    HOME_SESSION_FREE_DAY,
    HOME_SESSION_SEMESTER_OVER,
    HOME_SESSION_TODAY_CANCELED,
    HOME_SESSION_TWO_SESSIONS,
    NOW_ENDED,
    NOW_ENDING_SOON,
    NOW_LIVE,
    NOW_STARTING_NOW,
    NOW_STARTS_SOON,
} from './fixtures.js';

export const ANATOMY = [
    { label: 'Next session card', selector: '[data-testid="next-session-card"]', component: 'Card', description: 'Raised card; its label sits inside it', side: 'top', at: 'start', holds: true },
    { label: 'Label', selector: '[data-testid="next-session-card"] h2', component: 'Page-specific', description: '"Next session", "Live now", "Ending soon", "Session ended", or the day\'s name when another day is shown', side: 'start', at: 'middle' },
    { label: 'Countdown', selector: '[data-testid="countdown"]', component: 'Page-specific', description: 'Large type: "in 35 min", "Starting now", "34 min left", "Done for today", "tomorrow", "in 4 days", or "No session"', side: 'start', at: 'middle' },
    { label: 'Place and time', selector: '[data-testid="next-session-card"] span', component: 'Page-specific', description: 'School and teacher in medium weight, then the time range in subtle text', side: 'start', at: 'middle' },
    { label: 'Action', selector: '[data-testid="next-session-card"] .plus-btn--primary', component: 'Button, primary', description: 'Open session; Join Zoom and Back to the session take its place as the day goes on', side: 'end', at: 'middle' },
    { label: 'Day timeline', selector: '[data-testid="day-timeline"]', component: 'Page-specific', description: 'A track from 8 am to 5 pm with hour labels under it; it carries the next marker and each session', side: 'bottom', at: 'middle' },
    { label: 'Now marker', selector: '[data-testid="now-marker"]', component: 'Page-specific', description: 'A label and a line at the current time; absent on another day', side: 'top', at: 'middle' },
    { label: 'Session bar', selector: '[data-testid="session-bar"]', component: 'Page-specific', description: 'One bar per session; the selected one is filled, a finished one is muted', side: 'bottom', at: 'middle' },
    { label: 'Next 5 days card', selector: '[data-testid="next-5-days"]', component: 'Card', description: 'Raised card with its title inside', side: 'top', at: 'end', holds: true },
    { label: 'Title', selector: '[data-testid="next-5-days"] h2', component: 'Heading', description: '"Next 5 days"', side: 'start', at: 'top' },
    { label: 'Day', selector: '[data-testid="day-tile-today"]', component: 'Page-specific', description: 'Day label over a tile: the time and teacher, or Free, Canceled or Break; today is marked', side: 'bottom', at: 'middle' },
];

export const RULES = [
    'The countdown reads in minutes, then Starting now, then minutes left while live, then Done for today (Bill 16 Nov).',
    'One primary action at a time: Open session, then Join Zoom, then Back to the session (HM-Refs-1, Common actions pattern).',
    'A day picked in Next 5 days shows that day’s session, with Back to today. Opening a day never changes the day marked today (Home requirements).',
    'The day timeline shows on every session day from 8 am to 5 pm, with hour labels centered on their ticks and no overlapping labels or lines (Bill 16 Nov).',
    'On a multi-session day, the timeline pills are selectable, name the teacher rather than the period number, and the card text follows the selected pill (Bill 16 Nov).',
];

const renderPage = () => (
    <PartPage
        part="TodayCard"
        flow="Home"
        component={TodayCard}
        stories={stories}
        defaultProps={{
            now: DEFAULT_NOW,
            session: HOME_SESSION_DEFAULT,
            onOpenSession: fn(),
            onJoinZoom: fn(),
            onBackToSession: fn(),
            onBackToToday: fn(),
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
    title: 'Flows/Home/Parts/Today card',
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
        onBackToToday: fn(),
        onSelectSession: fn(),
    },
};

/** The full Part page with the six blocks. */
export const PartPageStory = {
    name: 'Today card',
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
    },
};

/* ---------- Declared state stories for the Part ---------- */

export const BeforeTheSession = {
    name: 'Before the session',
    args: {
        now: DEFAULT_NOW,
        session: HOME_SESSION_DEFAULT,
    },
    render: (args) => <TodayCard {...args} />,
};

export const StartsSoon = {
    name: 'Starts soon',
    args: {
        now: NOW_STARTS_SOON,
        session: HOME_SESSION_DEFAULT,
    },
    render: (args) => <TodayCard {...args} />,
};

export const StartingNow = {
    name: 'Starting now',
    args: {
        now: NOW_STARTING_NOW,
        session: HOME_SESSION_DEFAULT,
    },
    render: (args) => <TodayCard {...args} />,
};

export const Live = {
    name: 'Live',
    args: {
        now: NOW_LIVE,
        session: HOME_SESSION_DEFAULT,
    },
    render: (args) => <TodayCard {...args} />,
};

export const EndingSoon = {
    name: 'Ending soon',
    args: {
        now: NOW_ENDING_SOON,
        session: HOME_SESSION_DEFAULT,
    },
    render: (args) => <TodayCard {...args} />,
};

export const Ended = {
    name: 'Ended',
    args: {
        now: NOW_ENDED,
        session: HOME_SESSION_DEFAULT,
    },
    render: (args) => <TodayCard {...args} />,
};

export const TwoSessionsToday = {
    name: 'Two sessions today',
    args: {
        now: DEFAULT_NOW,
        session: HOME_SESSION_TWO_SESSIONS,
    },
    render: (args) => <TodayCard {...args} />,
};

export const FreeDay = {
    name: 'Free day',
    args: {
        now: DEFAULT_NOW,
        session: HOME_SESSION_FREE_DAY,
    },
    render: (args) => <TodayCard {...args} />,
};

export const TodayCanceled = {
    name: 'Today canceled',
    args: {
        now: DEFAULT_NOW,
        session: HOME_SESSION_TODAY_CANCELED,
    },
    render: (args) => <TodayCard {...args} />,
};

export const SemesterOver = {
    name: 'Semester over',
    args: {
        now: DEFAULT_NOW,
        session: HOME_SESSION_SEMESTER_OVER,
    },
    render: (args) => <TodayCard {...args} />,
};

export const AnotherDay = {
    name: 'Another day',
    args: {
        now: DEFAULT_NOW,
        session: HOME_SESSION_ANOTHER_DAY,
    },
    render: (args) => <TodayCard {...args} />,
};
