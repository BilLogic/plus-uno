import React from 'react';
import { expect, fn } from 'storybook/test';

import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import ReflectionsTable from '@/flows/toolkit/reflections/ReflectionsTable.jsx';
import { REFLECTIONS_PAGE } from '@/flows/toolkit/fixtures.js';
import * as stories from './ReflectionsTable.stories.jsx';

export const ANATOMY = [
    { label: 'Section', selector: '[data-testid="reflections-table"]', component: 'Section', description: 'A span of the page under one heading', side: 'top', at: 'start', holds: true },
    { label: 'Heading', selector: '[data-testid="reflections-table"] .plus-container-section-title', component: 'Heading', description: '"All reflections"', side: 'start', at: 'middle' },
    { label: 'View pills', selector: '[data-testid="reflections-table"] .plus-tabs', component: 'Tabs, pill', description: 'All, To write, Submitted', side: 'start', at: 'end' },
    { label: 'Header row', selector: '[data-testid="reflections-table"] thead tr', component: 'Table', description: 'Column names: Date, Time, School, Teacher, Students, Status, and a hidden Action', side: 'top', at: 'middle' },
    { label: 'Row', selector: '[data-testid="reflections-table"] tbody tr:first-child', component: 'DynamicTable', description: 'One session: date, time, school, teacher, students, status, action. The row opens, and the date is its link; teacher and students in subtle text', side: 'start', at: 'middle', holds: true },
    { label: 'Status', selector: '[data-testid="reflections-table"] tbody .plus-status', component: 'StatusTag', description: 'Due in 5 h (warning), Overdue (danger), Submitted (success). One tag a row; a closed escalation is in this one\'s tooltip', side: 'end', at: 'middle' },
    { label: 'Action', selector: '[data-testid="reflections-table"] tbody .plus-row-action__word', component: 'RowAction', description: 'Write, Explain or Report on an owed row, nothing on a submitted one', side: 'end', at: 'middle' },
];

export const RULES = [
    "Each row has one tag. A closed escalation adds no second one: its Submitted tag takes focus, and its tooltip gives the supervisor's note.",
    'A reflection is due 24 hours after the session ends: the nearest shows how long is left, the rest read Overdue.',
    "Every row opens. An owed row also says what the tutor owes in one word: Write for a session that happened, Explain where the tutor was not marked present, Report where no attendance was recorded. A submitted row has no word: it opens to be read.",
    'Back from a form, the list has the view, the sort and the page the tutor left it on, with focus on the row they opened. The row opens on the same step with the same answers until they are sent.',
];

const renderPage = () => (
    <PartPage
        figmaNode="16379:17696"
        part="ReflectionsTable"
        flow="Toolkit"
        component={ReflectionsTable}
        stories={stories}
        partWidth="fill"
        defaultProps={{
            reflections: REFLECTIONS_PAGE.owed.reflections,
            onOpen: fn(),
            view: 'all',
            onViewChange: fn(),
        }}
        anatomy={ANATOMY}
        rules={RULES}
    />
);

export default {
    title: 'Screens/Toolkit/Reflections/Reflections table',
    component: ReflectionsTable,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderPage,
        },
    },
    excludeStories: ['ANATOMY', 'RULES'],
    args: {
        reflections: REFLECTIONS_PAGE.owed.reflections,
        onOpen: fn(),
        view: 'all',
        onViewChange: fn(),
    },
};

/** The full Part page with the six blocks. */
export const PartPageStory = {
    tags: ['!dev'],
    parameters: { redline: { gallery: true } },
    name: 'Reflections table',
    render: renderPage,
    play: async ({ canvasElement }) => {
        const livePart = canvasElement.querySelector('section[aria-labelledby="heading-the-part"] [data-testid="reflections-table"]');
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

export const WithReflectionsOwed = {
    tags: ['!dev'],
    name: 'With reflections owed',
    args: {
        reflections: REFLECTIONS_PAGE.owed.reflections,
        view: 'all',
    },
    render: (args) => <ReflectionsTable {...args} />,
};

export const CaughtUp = {
    tags: ['!dev'],
    name: 'Caught up',
    args: {
        reflections: REFLECTIONS_PAGE.caughtUp.reflections,
        view: 'all',
    },
    render: (args) => <ReflectionsTable {...args} />,
};

export const ToWriteEmpty = {
    tags: ['!dev'],
    name: 'To write (empty)',
    args: {
        reflections: REFLECTIONS_PAGE.caughtUp.reflections,
        view: 'to-write',
    },
    render: (args) => <ReflectionsTable {...args} />,
};
