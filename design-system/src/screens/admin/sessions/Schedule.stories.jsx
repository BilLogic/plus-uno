import React from 'react';
import { expect, fn } from 'storybook/test';

import { anatomyPartsAreWhole } from '@/storybook-docs/lib/anatomy-asserts.js';
import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import Schedule from '@/flows/admin/sessions/Schedule.jsx';
import SessionPanel from '@/flows/admin/sessions/SessionPanel.jsx';
import { CALL_OFFS } from '@/flows/admin/sessions/fixtures.js';
import { NOW, SESSIONS } from '@/flows/admin/sessions/scheduleFixtures.js';
import * as stories from './Schedule.stories.jsx';

const session = (id) => SESSIONS.find((s) => s.id === id);
const Q = '[data-testid="schedule"]';

export const ANATOMY = [
    { label: 'Range', selector: `${Q} .plus-container-section-title`, component: 'Section, Heading', description: 'The week or day it shows', side: 'top', at: 'start' },
    { label: 'Summary', selector: `${Q} .plus-container-section-description`, component: 'Page-specific', description: 'Sessions, schools, the most at once and how many are canceled', side: 'start', at: 'middle' },
    { label: 'Move', selector: `${Q} .plus-container-section-actions`, component: 'Button, IconButton', description: 'Today, then the week or day before and after', side: 'top', at: 'end' },
    { label: 'Search', selector: `${Q} .plus-search-field`, component: 'SearchField, compact', description: 'Searches sessions by school, teacher or tutor', side: 'start', at: 'middle' },
    { label: 'Filters', selector: `${Q} button:has(.plus-filter-btn__label)`, component: 'FilterButton, PopupSelect', description: 'View (Week, Day, Table), Tutors, School and Show, right after Search', side: 'bottom', at: 'start' },
    { label: 'Day', selector: `${Q} thead th[data-today]`, component: 'Page-specific', description: 'A school day and how many sessions it has; today says so', side: 'top', at: 'middle' },
    { label: 'Hour', selector: `${Q} .plus-schedule-week__hour`, component: 'Button', description: 'How many sessions start that hour, with a bar against the busiest hour; opens the day', side: 'end', at: 'middle' },
    { label: 'Needs you', selector: `${Q} .plus-schedule-named[data-needs]`, component: 'Button', description: 'A session with no lead or a call-off to decide, by name; opens its Panel', side: 'end', at: 'middle' },
];

export const RULES = [
    'The week counts sessions by the hour they start and names only the ones that need the supervisor, or were canceled. It names three in an hour, then says how many more.',
    'A session needs the supervisor when it has no lead or its call-off waits for a decision. One that has ended needs nothing.',
    'An hour opens its day, with focus on the first session of that hour.',
    'The Day view puts what needs the supervisor first, then every session by the clock. A line marks now.',
    'What a session needs follows the decisions made in Approvals. A decision there shows here at once.',
    'Tutors opens on My tutors. Search, School and Show narrow every view the same way, and Reset filters keeps Tutors as it is.',
    'Make lead saves at once. One that does not save goes back, and a Flag says so with Try again.',
    'There is no messaging in the app: a supervisor writes to a tutor by email or in Slack. Extend schedule and Edit session are left out until what they open is designed.',
];

const DEFAULT_PROPS = {
    sessions: SESSIONS,
    callOffs: CALL_OFFS,
    now: NOW,
    onDecideCallOff: fn(),
    onPanelOpenChange: fn(),
    onRetry: fn(),
};

const renderPage = () => (
    <PartPage
        figmaNode="16878:191015"
        part="Schedule"
        statePicker
        flow="Admin"
        component={Schedule}
        stories={stories}
        partWidth="fill"
        defaultProps={DEFAULT_PROPS}
        anatomy={ANATOMY}
        rules={RULES}
    />
);

export default {
    title: 'Screens/Admin/Sessions/Schedule',
    component: Schedule,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderPage },
    },
    excludeStories: ['ANATOMY', 'RULES'],
    args: DEFAULT_PROPS,
};

/** The full Part page with the six blocks. */
export const PartPageStory = {
    name: 'Schedule',
    tags: ['!dev'],
    parameters: {
        redline: { gallery: true },
        a11y: {
            config: {
                // The Part page draws the part several times (the part, anatomy, states), so its landmarks share one name.
                rules: [{ id: 'landmark-unique', enabled: false }],
            },
        },
    },
    render: renderPage,
    play: async ({ canvasElement }) => {
        const livePart = canvasElement.querySelector(`section[aria-labelledby="heading-the-part"] ${Q}`);
        expect(livePart).not.toBeNull();
        expect(livePart.getBoundingClientRect().width).toBeGreaterThanOrEqual(100);
        expect(canvasElement.querySelector('[data-testid="part-properties"]')).not.toBeNull();
        await anatomyPartsAreWhole(canvasElement, ANATOMY);
    },
};

/* ---------- Declared state stories for the Part ---------- */

export const Week = {
    tags: ['!dev'],
    name: 'Week',
    render: (args) => <Schedule {...args} />,
};

export const Day = {
    tags: ['!dev'],
    name: 'Day',
    args: { defaultView: 'day' },
    render: (args) => <Schedule {...args} />,
};

export const TableView = {
    tags: ['!dev'],
    name: 'Table',
    args: { defaultView: 'table' },
    render: (args) => <Schedule {...args} />,
};

export const SessionWithNoLead = {
    tags: ['!dev'],
    name: 'Session with no lead',
    render: () => <SessionPanel session={session('2026-11-19-1410-garfield')} request={CALL_OFFS.find((c) => c.id === 'amelia-blue')} isWaiting now={NOW} onMakeLead={fn()} onDecideCallOff={fn()} onNext={fn()} onClose={fn()} />,
};

export const CanceledSession = {
    tags: ['!dev'],
    name: 'Canceled session',
    render: () => <SessionPanel session={SESSIONS.find((s) => s.canceled)} now={NOW} onPrevious={fn()} onClose={fn()} />,
};

export const NothingNeedsYou = {
    tags: ['!dev'],
    name: 'Nothing needs you',
    args: { callOffs: [], sessions: SESSIONS.filter((s) => s.school !== 'Garfield Middle'), defaultFilters: { show: 'needs-you' } },
    render: (args) => <Schedule {...args} />,
};

export const NoMatch = {
    tags: ['!dev'],
    name: 'No match',
    args: { defaultSearch: 'Zebra' },
    render: (args) => <Schedule {...args} />,
};

export const NoSessions = {
    tags: ['!dev'],
    name: 'No sessions',
    args: { sessions: [] },
    render: (args) => <Schedule {...args} />,
};

export const Loading = {
    tags: ['!dev'],
    name: 'Loading',
    args: { status: 'loading' },
    render: (args) => <Schedule {...args} />,
};

export const CouldntLoad = {
    tags: ['!dev'],
    name: 'Couldn’t load',
    args: { status: 'error' },
    render: (args) => <Schedule {...args} />,
};
