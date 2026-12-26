import React from 'react';
import { expect, fn } from 'storybook/test';

import { anatomyPartsAreWhole } from '@/storybook-docs/lib/anatomy-asserts.js';
import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import RosterTable from '@/flows/admin/students/RosterTable.jsx';
import { NOW } from '@/flows/admin/sessions/scheduleFixtures.js';
import { REQUESTS, STUDENTS } from '@/flows/admin/students/studentFixtures.js';
import * as stories from './RosterTable.stories.jsx';

const Q = '[data-testid="students"]';

export const ANATOMY = [
    { label: 'Search', selector: `${Q} .plus-search-field`, component: 'SearchField, compact', description: 'Finds a student by name or school ID', side: 'start', at: 'middle' },
    { label: 'Filters', selector: `${Q} button:has(.plus-filter-btn__label)`, component: 'FilterButton, PopupSelect', description: 'Status, School, Teacher and Group, right after Search', side: 'top', at: 'end' },
    { label: 'Header row', selector: `${Q} thead tr`, component: 'DynamicTable', description: 'Sortable columns, by name at first', side: 'end', at: 'middle' },
    { label: 'Row link', selector: `${Q} tbody a`, component: 'DynamicTable row link, Avatar', description: 'The student, with a line when a request waits; opens the Panel', side: 'start', at: 'middle' },
];

export const RULES = [
    'Status opens on Active. A student who left or came off a roster keeps their record, and shows under Off the roster.',
    'With one teacher picked, a line says when that teacher last checked the roster and offers to email it to them.',
    'A student with an open request says so under their name, and the Panel links to it. Nothing about a student is changed from this table.',
    'A preferred name shows everywhere. The legal name shows in the Panel.',
    'The Panel steps through the rows in the order shown.',
];

const DEFAULT_PROPS = {
    students: STUDENTS,
    requests: REQUESTS,
    asked: {},
    now: NOW,
    onAskTeacher: fn(),
    onOpenRequest: fn(),
    onAddStudent: fn(),
    onRetry: fn(),
};

const renderPage = () => (
    <PartPage
        figmaNode="16881:197467"
        part="RosterTable"
        statePicker
        flow="Admin"
        component={RosterTable}
        stories={stories}
        partWidth="fill"
        defaultProps={DEFAULT_PROPS}
        anatomy={ANATOMY}
        rules={RULES}
    />
);

export default {
    title: 'Screens/Admin/Students/Roster table',
    component: RosterTable,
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
    name: 'Roster table',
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

export const Active = {
    tags: ['!dev'],
    name: 'Active',
    render: (args) => <RosterTable {...args} />,
};

export const OneRoster = {
    tags: ['!dev'],
    name: 'One teacher’s roster',
    args: { defaultFilters: { classId: 'whitaker-7' } },
    render: (args) => <RosterTable {...args} />,
};

export const EmailedRoster = {
    tags: ['!dev'],
    name: 'Roster emailed',
    args: { defaultFilters: { classId: 'whitaker-7' }, asked: { 'whitaker-7': NOW } },
    render: (args) => <RosterTable {...args} />,
};

export const OffTheRoster = {
    tags: ['!dev'],
    name: 'Off the roster',
    args: { defaultFilters: { status: 'off' } },
    render: (args) => <RosterTable {...args} />,
};

export const PanelOpen = {
    tags: ['!dev'],
    name: 'Student Panel',
    args: { defaultSelectedId: 'ava-brooks' },
    render: (args) => <RosterTable {...args} />,
};

export const Empty = {
    tags: ['!dev'],
    name: 'No students',
    args: { students: [], requests: [] },
    render: (args) => <RosterTable {...args} />,
};

export const NoMatch = {
    tags: ['!dev'],
    name: 'No match',
    args: { defaultSearch: 'Zebra' },
    render: (args) => <RosterTable {...args} />,
};

export const Loading = {
    tags: ['!dev'],
    name: 'Loading',
    args: { status: 'loading' },
    render: (args) => <RosterTable {...args} />,
};

export const CouldntLoad = {
    tags: ['!dev'],
    name: 'Couldn’t load',
    args: { status: 'error' },
    render: (args) => <RosterTable {...args} />,
};
