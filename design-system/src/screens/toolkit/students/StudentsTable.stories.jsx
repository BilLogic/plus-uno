import React from 'react';
import { expect, fn } from 'storybook/test';

import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import StudentsTable from '@/flows/toolkit/students/StudentsTable.jsx';
import { TUTOR_STUDENTS } from '@/flows/toolkit/students/fixtures.js';
import * as stories from './StudentsTable.stories.jsx';

const LIST = '[data-testid="students-list"]';
const FIRST_ROW = `${LIST} tbody tr:first-child`;
const ROWS = `${LIST} tbody`; // every body row: a part takes the first row whose marker fits, so cells of one row do not stack their markers


export const ANATOMY = [
    { label: 'Views', selector: `${LIST} [role="tablist"]`, component: 'Tabs, pill', description: 'All students, Needs support and Eligible for reward', side: 'top', at: 'start' },
    { label: 'Search', selector: `${LIST} input[type="search"]`, component: 'SearchField', description: '"Search students", by name', side: 'top', at: 'middle' },
    { label: 'Column heads', selector: `${LIST} thead tr`, component: 'DynamicTable', description: 'Sortable Student, This week and Last session; the actions column has no visible head', side: 'top', at: 'end' },
    { label: 'Student', selector: `${ROWS} td:nth-child(1)`, component: 'Avatar and Button, link', description: 'Initials on the student’s ground, then the full name, which opens the student', side: 'start', at: 'middle' },
    { label: 'This week', selector: `${ROWS} .plus-status`, component: 'StatusTag', description: '"Needs support" (warning), "Eligible for reward" (success) or "On track" in plain text', side: 'end', at: 'middle' },
    { label: 'Last session', selector: `${ROWS} td:nth-child(3)`, component: 'DynamicTable, tabular', description: 'The date of the student’s last session', side: 'end', at: 'middle' },
    { label: 'Actions', selector: `${ROWS} td:nth-child(4) button`, component: 'IconButton, subtle', description: '"Actions for" the student', side: 'end', at: 'middle' },
];

export const RULES = [
    'The list opens sorted by This week ascending: Needs support first, then On track, then Eligible for reward.',
    'The views and the search combine.',
    'The student count shows only once a view or the search narrows the list.',
    'A row, or the student’s name, opens the student.',
    'A search with no match says so and keeps the search field.',
    'The table sorts the whole list and pages it past 50 students.',
];

const DEFAULT_PROPS = {
    students: TUTOR_STUDENTS,
    onViewChange: fn(),
    onSearchChange: fn(),
    onPageChange: fn(),
    onOpenStudent: fn(),
    onStudentActions: fn(),
};

const renderPage = () => (
    <PartPage
        figmaNode="16379:29645"
        part="StudentsTable"
        flow="Toolkit"
        component={StudentsTable}
        stories={stories}
        partWidth="fill"
        defaultProps={DEFAULT_PROPS}
        anatomy={ANATOMY}
        rules={RULES}
    />
);

export default {
    title: 'Screens/Toolkit/Students/Students table',
    component: StudentsTable,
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
    tags: ['!dev'],
    parameters: { redline: { gallery: true } },
    name: 'Students table',
    render: renderPage,
    play: async ({ canvasElement }) => {
        const livePart = canvasElement.querySelector(`section[aria-labelledby="heading-the-part"] ${LIST}`);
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

export const AllStudents = {
    tags: ['!dev'],
    name: 'All students',
    render: (args) => <StudentsTable {...args} />,
};

export const NeedsSupport = {
    tags: ['!dev'],
    name: 'Needs support',
    args: { view: 'support' },
    render: (args) => <StudentsTable {...args} />,
};

export const EligibleForReward = {
    tags: ['!dev'],
    name: 'Eligible for reward',
    args: { view: 'reward' },
    render: (args) => <StudentsTable {...args} />,
};

export const Loading = {
    tags: ['!dev'],
    name: 'Loading',
    args: { isLoading: true },
    render: (args) => <StudentsTable {...args} />,
};

export const NoMatch = {
    tags: ['!dev'],
    name: 'No match',
    args: { search: 'Jaylen' },
    render: (args) => <StudentsTable {...args} />,
};
