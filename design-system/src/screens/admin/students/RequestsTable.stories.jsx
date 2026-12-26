import React from 'react';
import { expect, fn } from 'storybook/test';

import { anatomyPartsAreWhole } from '@/storybook-docs/lib/anatomy-asserts.js';
import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import RequestsTable from '@/flows/admin/students/RequestsTable.jsx';
import { NOW } from '@/flows/admin/sessions/scheduleFixtures.js';
import { BROKEN_UPDATE, BUSY_WEEK_MOVES, DECIDED, REQUESTS, STUDENTS, TWO_ID_DUPLICATE } from '@/flows/admin/students/studentFixtures.js';
import * as stories from './RequestsTable.stories.jsx';

const Q = '[data-testid="roster-requests"]';

export const ANATOMY = [
    { label: 'Search', selector: `${Q} .plus-search-field`, component: 'SearchField, compact', description: 'Searches requests by student, teacher or who asked', side: 'start', at: 'middle' },
    { label: 'Filters', selector: `${Q} button:has(.plus-filter-btn__label)`, component: 'FilterButton, PopupSelect', description: 'Type and School, right after Search', side: 'top', at: 'end' },
    { label: 'Header row', selector: `${Q} thead tr`, component: 'DynamicTable', description: 'Sortable columns, the longest waiting first', side: 'end', at: 'middle' },
    { label: 'Row link', selector: `${Q} tbody a`, component: 'DynamicTable row link', description: 'Who it is about, with their teacher and school; opens the Panel', side: 'start', at: 'middle' },
];

export const RULES = [
    'Every request shows what it changes before it is decided: the class now, the class after and the day it starts, or two records side by side, or who joins, moves and leaves.',
    'A decision saves at once. Its Flag has Undo, and Recently decided keeps Undo for 14 days.',
    'Undo stops when a later decision has changed the same student, and says which. It never overwrites the later one.',
    'Moves can be approved together: tick them, read one list of what each changes, then approve. A move to another school, or one that another request or a school update speaks against, is left out with why.',
    'If someone else decided first, or the student changed since it was sent, the Panel says so instead of deciding on old facts.',
    'Declining asks for a reason, which the person who asked reads. A half-written reason stays with its request.',
    'Two records that each have a school ID are not combined here. They go to the data team by email.',
    'A school update that takes off more than one in five students starts with everyone who leaves left out.',
    'A decision that did not save puts the request back in the list, with Try again.',
];

const DEFAULT_PROPS = {
    students: STUDENTS,
    requests: REQUESTS,
    decided: DECIDED,
    supervisor: 'Sam Rivera',
    now: NOW,
    onDecide: fn(),
    onUndo: fn(),
    onAskTeacher: fn(),
    onFindOrAdd: fn(),
    onRetry: fn(),
};

const renderPage = () => (
    <PartPage
        figmaNode="16881:197482"
        part="RequestsTable"
        statePicker
        flow="Admin"
        component={RequestsTable}
        stories={stories}
        partWidth="fill"
        defaultProps={DEFAULT_PROPS}
        anatomy={ANATOMY}
        rules={RULES}
    />
);

export default {
    title: 'Screens/Admin/Students/Requests table',
    component: RequestsTable,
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
    name: 'Requests table',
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

export const ToDecide = {
    tags: ['!dev'],
    name: 'To decide',
    render: (args) => <RequestsTable {...args} />,
};

export const Move = {
    tags: ['!dev'],
    name: 'Move to another class',
    args: { defaultSelectedId: 'move-jose' },
    render: (args) => <RequestsTable {...args} />,
};

export const Duplicate = {
    tags: ['!dev'],
    name: 'Possible duplicate',
    args: { defaultSelectedId: 'duplicate-luis' },
    render: (args) => <RequestsTable {...args} />,
};

export const TwoSchoolIds = {
    tags: ['!dev'],
    name: 'Two school IDs',
    args: { requests: [TWO_ID_DUPLICATE], defaultSelectedId: TWO_ID_DUPLICATE.id },
    render: (args) => <RequestsTable {...args} />,
};

export const SchoolUpdate = {
    tags: ['!dev'],
    name: 'School update',
    args: { defaultSelectedId: 'update-carver' },
    render: (args) => <RequestsTable {...args} />,
};

export const BrokenUpdate = {
    tags: ['!dev'],
    name: 'School update that looks broken',
    args: { requests: [BROKEN_UPDATE], defaultSelectedId: BROKEN_UPDATE.id },
    render: (args) => <RequestsTable {...args} />,
};

export const SeveralMoves = {
    tags: ['!dev'],
    name: 'Several moves picked',
    args: { requests: [...BUSY_WEEK_MOVES, ...REQUESTS], defaultPickedIds: ['move-dev', 'move-caleb', 'move-ruby', 'move-theo'] },
    render: (args) => <RequestsTable {...args} />,
};

export const NothingToDecide = {
    tags: ['!dev'],
    name: 'Nothing to decide',
    args: { requests: [] },
    render: (args) => <RequestsTable {...args} />,
};

export const NoMatch = {
    tags: ['!dev'],
    name: 'No match',
    args: { defaultSearch: 'Zebra' },
    render: (args) => <RequestsTable {...args} />,
};

export const Loading = {
    tags: ['!dev'],
    name: 'Loading',
    args: { status: 'loading' },
    render: (args) => <RequestsTable {...args} />,
};

export const CouldntLoad = {
    tags: ['!dev'],
    name: 'Couldn’t load',
    args: { status: 'error' },
    render: (args) => <RequestsTable {...args} />,
};
