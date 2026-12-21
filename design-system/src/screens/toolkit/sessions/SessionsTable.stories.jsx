import React from 'react';
import { expect, fn } from 'storybook/test';

import { anatomyFigureIsSound } from '@/storybook-docs/lib/anatomy-asserts.js';
import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import SessionsTable from '@/flows/toolkit/sessions/SessionsTable.jsx';
import { SESSIONS_DEFAULT_NOW, SESSIONS_NOV_13_NOW, SESSIONS_PAGE } from '@/flows/toolkit/fixtures.js';
import * as stories from './SessionsTable.stories.jsx';

const OPEN = '[data-testid="sessions-open"]';
const SCHEDULE = '[data-testid="sessions-schedule"]';
const ROWS = `${OPEN} tbody`;

export const ANATOMY = [
    { label: 'Section heading', selector: `${OPEN} .plus-container-section-title`, component: 'Heading', description: '"Open to you"', side: 'top', at: 'start', holds: true },
    { label: 'Count', selector: `${OPEN} .plus-count`, component: 'CountTag', description: 'How many sessions are open', side: 'top', at: 'middle' },
    { label: 'Column heads', selector: `${OPEN} thead tr`, component: 'DynamicTable', description: 'Sortable Date, Time, School, Teacher, Tutors and Type, then Action', side: 'top', at: 'end' },
    { label: 'Date', selector: `${ROWS} td:nth-child(1)`, component: 'DynamicTable, tabular', description: 'Medium weight; weekly slots read "Tue from Dec 1"', side: 'start', at: 'middle' },
    { label: 'Time', selector: `${ROWS} td:nth-child(2)`, component: 'DynamicTable, tabular', description: 'Start and end', side: 'start', at: 'middle' },
    { label: 'School', selector: `${ROWS} td:nth-child(3)`, component: 'DynamicTable', description: 'The school in medium weight', side: 'start', at: 'middle' },
    { label: 'Teacher', selector: `${ROWS} td:nth-child(4)`, component: 'DynamicTable', description: 'Teacher and period, on one line', side: 'start', at: 'middle' },
    { label: 'Tutors', selector: `${ROWS} td:nth-child(5)`, component: 'DynamicTable, --ds-text-subtle, tabular', description: 'Tutors signed up of tutors needed, such as "2 of 3"', side: 'end', at: 'middle' },
    { label: 'Type', selector: `${ROWS} .plus-status`, component: 'StatusTag', description: '"Fill-in, one session" (info) or "Weekly · 22 sessions" (neutral)', side: 'end', at: 'middle' },
    { label: 'Action', selector: `${ROWS} button`, component: 'Button, default', description: 'One per row: "Take session" for a fill-in, "Sign up" for a weekly slot', side: 'end', at: 'middle' },
    { label: 'Pager', selector: `${OPEN} nav`, component: 'Pagination', description: 'Shows the range and pages through open sessions', side: 'end', at: 'end' },
    { label: 'Schedule filters', selector: `${SCHEDULE} .plus-section-row--views`, component: 'Tabs (pill) and SegmentedControl', description: 'Mine and All sessions, then Calendar and List', side: 'end', at: 'middle' },
    { label: 'Week grid', selector: `${SCHEDULE} [role="group"][aria-label^="Calendar"]`, component: 'Calendar, page-specific', description: 'Schedule, Calendar: Monday to Friday with an all-day row; an open fill-in is drawn dashed with a Take session button', side: 'start', at: 'middle' },
];

export const RULES = [
    'Open to you lists what fits the tutor’s week and says so when nothing does.',
    'The Schedule shows the same row as a list, or a week grid in Calendar; Mine and All sessions switch which sessions it lists.',
    'Mine shows a range under "Show:", narrows to a search with a count of the sessions listed, and lists earlier sessions under an Earlier band row whose count warns when one needs the tutor.',
];

const DEFAULT_PROPS = {
    open: SESSIONS_PAGE.open.open,
    mine: SESSIONS_PAGE.open.mine,
    earlier: SESSIONS_PAGE.open.earlier,
    all: SESSIONS_PAGE.open.all,
    now: SESSIONS_DEFAULT_NOW,
    view: 'mine',
    onViewChange: fn(),
    onRangeChange: fn(),
    onSearchChange: fn(),
    onFormatChange: fn(),
    onWeekChange: fn(),
    onTakeSession: fn(),
    onSignUp: fn(),
    onOpenSession: fn(),
    onStartReflection: fn(),
    onUpload: fn(),
    onOpenReflection: fn(),
};

const renderPage = () => (
    <PartPage
        figmaNode="16341:46204"
        statePicker
        part="SessionsTable"
        flow="Toolkit"
        component={SessionsTable}
        stories={stories}
        partWidth="fill"
        defaultProps={DEFAULT_PROPS}
        anatomy={ANATOMY}
        rules={RULES}
    />
);

export default {
    title: 'Screens/Toolkit/Sessions/Sessions table',
    component: SessionsTable,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderPage,
        },
    },
    excludeStories: ['ANATOMY', 'RULES'],
    args: DEFAULT_PROPS,
};

/** The full Part page with the six blocks. */
export const PartPageStory = {
    name: 'Sessions table',
    tags: ['!dev'],
    parameters: {
        redline: { gallery: true },
        a11y: {
            config: {
                // The Part page draws the list several times (the part, anatomy, states), so their pagers share one name, colliding under landmark-unique.
                rules: [{ id: 'landmark-unique', enabled: false }],
            },
        },
    },
    render: renderPage,
    play: async ({ canvasElement }) => {
        const livePart = canvasElement.querySelector(`section[aria-labelledby="heading-the-part"] ${OPEN}`);
        expect(livePart).not.toBeNull();
        expect(livePart.getBoundingClientRect().width).toBeGreaterThanOrEqual(100);

        const propsBlock = canvasElement.querySelector('[data-testid="part-properties"]');
        expect(propsBlock).not.toBeNull();
        const hasRow = propsBlock.querySelector('tbody tr, tr');
        const hasGapRow = propsBlock.querySelector('.plus-docs-gap-row');
        expect(hasRow || hasGapRow, 'Properties block has either a row or the gap row').toBeTruthy();

        await anatomyFigureIsSound(canvasElement, ANATOMY);
    },
};

/* ---------- Declared state stories for the Part ---------- */

const TEST = ['!dev'];

export const OpenToYou = {
    name: 'Open to you',
    tags: TEST,
    render: (args) => <SessionsTable {...args} />,
};

export const ScheduleMine = {
    name: 'Schedule, list: Mine',
    tags: TEST,
    args: { view: 'mine', defaultFormat: 'list' },
    render: (args) => <SessionsTable {...args} />,
};

export const ScheduleAllSessions = {
    name: 'Schedule, list: All sessions',
    tags: TEST,
    args: { view: 'all', defaultFormat: 'list' },
    render: (args) => <SessionsTable {...args} />,
};

/** Schedule, calendar: the week grid, Mine or All sessions; the pills switch between them here. */
export const ScheduleCalendar = {
    name: 'Schedule, calendar',
    tags: TEST,
    args: { view: undefined, defaultFormat: 'calendar' },
    render: (args) => <SessionsTable {...args} />,
};

export const NothingOpen = {
    name: 'Nothing open',
    tags: TEST,
    args: { open: SESSIONS_PAGE.nothingOpen.open },
    render: (args) => <SessionsTable {...args} />,
};

export const EarlierReflected = {
    name: 'Schedule, list: Earlier, reflected',
    tags: TEST,
    args: { earlier: SESSIONS_PAGE.open.earlier, defaultFormat: 'list' },
    render: (args) => <SessionsTable {...args} />,
};

export const EarlierOwed = {
    name: 'Schedule, list: Earlier, reflection owed',
    tags: TEST,
    args: { earlier: SESSIONS_PAGE.earlier.earlier, defaultFormat: 'list' },
    render: (args) => <SessionsTable {...args} />,
};

export const EarlierUploadStopped = {
    name: 'Schedule, list: Earlier, upload stopped',
    tags: TEST,
    args: {
        mine: SESSIONS_PAGE.uploadStopped.mine,
        earlier: SESSIONS_PAGE.uploadStopped.earlier,
        now: SESSIONS_NOV_13_NOW,
        defaultFormat: 'list',
    },
    render: (args) => <SessionsTable {...args} />,
};
