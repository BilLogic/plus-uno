import React from 'react';
import { expect, fn } from 'storybook/test';

import { anatomyPartsAreWhole } from '@/storybook-docs/lib/anatomy-asserts.js';
import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import ReflectionsTable from '@/flows/admin/sessions/ReflectionsTable.jsx';
import ReflectionPanel from '@/flows/admin/sessions/ReflectionPanel.jsx';
import { REFLECTIONS } from '@/flows/admin/sessions/reflectionFixtures.js';
import { NOW } from '@/flows/admin/sessions/scheduleFixtures.js';
import * as stories from './ReflectionsTable.stories.jsx';

const Q = '[data-testid="reflections"]';

export const ANATOMY = [
    { label: 'Search', selector: `${Q} .plus-search-field`, component: 'SearchField, compact', description: 'Searches reflections by tutor, school, student or words in the note', side: 'start', at: 'middle' },
    { label: 'Filters', selector: `${Q} button:has(.plus-filter-btn__label)`, component: 'FilterButton, PopupSelect', description: 'Scope, School and Week, right after Search', side: 'top', at: 'end' },
    { label: 'Header row', selector: `${Q} thead tr`, component: 'DynamicTable', description: 'Sortable columns, the newest submitted first', side: 'end', at: 'middle' },
    { label: 'Tutor link', selector: `${Q} tbody a`, component: 'DynamicTable row link, Avatar', description: 'Opens the reflection in the Panel', side: 'start', at: 'middle' },
    { label: 'Footer pager', selector: `${Q} .plus-table-footer`, component: 'DynamicTable, Pagination', description: 'Row range under the table, with page controls past one page', side: 'bottom', at: 'middle' },
];

export const RULES = [
    'Reflections are read only for a supervisor. There is nothing to approve or answer.',
    'Newest submitted first, one week at a time, for the supervisor’s own tutors.',
    'Students counts who needs support first, then who is on track, then who is ahead.',
    'A reflection that raised a concern says Escalated, and its Panel leads to the escalation.',
    'A tutor who edited a reflection after submitting shows both times in the Panel.',
    'A reflection not submitted yet is not listed. Tutors who owe one are on the Tutors screen.',
];

const DEFAULT_PROPS = {
    reflections: REFLECTIONS,
    now: NOW,
    onOpenEscalation: fn(),
    onPanelOpenChange: fn(),
    onRetry: fn(),
};

const renderPage = () => (
    <PartPage
        figmaNode="16878:196084"
        part="ReflectionsTable"
        statePicker
        flow="Admin"
        component={ReflectionsTable}
        stories={stories}
        partWidth="fill"
        defaultProps={DEFAULT_PROPS}
        anatomy={ANATOMY}
        rules={RULES}
    />
);

export default {
    title: 'Screens/Admin/Sessions/Reflections table',
    component: ReflectionsTable,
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
    name: 'Reflections table',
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

export const ThisWeek = {
    tags: ['!dev'],
    name: 'This week',
    render: (args) => <ReflectionsTable {...args} />,
};

export const AllTutors = {
    tags: ['!dev'],
    name: 'All tutors',
    args: { defaultFilters: { scope: 'all' } },
    render: (args) => <ReflectionsTable {...args} />,
};

export const ReflectionPanelOpen = {
    tags: ['!dev'],
    name: 'Reflection Panel',
    render: () => <ReflectionPanel reflection={REFLECTIONS.find((r) => r.editedAt)} onNext={fn()} onClose={fn()} />,
};

export const Escalated = {
    tags: ['!dev'],
    name: 'Escalated reflection',
    render: () => <ReflectionPanel reflection={REFLECTIONS.find((r) => r.escalationId)} onOpenEscalation={fn()} onNext={fn()} onClose={fn()} />,
};

export const NoneYet = {
    tags: ['!dev'],
    name: 'None submitted yet',
    args: { reflections: [] },
    render: (args) => <ReflectionsTable {...args} />,
};

export const NoMatch = {
    tags: ['!dev'],
    name: 'No match',
    args: { defaultSearch: 'Zebra' },
    render: (args) => <ReflectionsTable {...args} />,
};

export const Loading = {
    tags: ['!dev'],
    name: 'Loading',
    args: { status: 'loading' },
    render: (args) => <ReflectionsTable {...args} />,
};

export const CouldntLoad = {
    tags: ['!dev'],
    name: 'Couldn’t load',
    args: { status: 'error' },
    render: (args) => <ReflectionsTable {...args} />,
};
