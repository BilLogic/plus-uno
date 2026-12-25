import React from 'react';
import { expect, fn } from 'storybook/test';

import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import FlagsTable from '@/flows/admin/coaching/FlagsTable.jsx';
import {
    CAUGHT_UP_RECORDINGS,
    COACHING_TODAY,
    DECIDED_RECORDINGS,
    ME,
    OPEN_RECORDINGS,
    SCOPE_OPTIONS,
    SCOPES,
} from '@/flows/admin/coaching/fixtures.js';
import * as stories from './FlagsTable.stories.jsx';

const PART = '[data-testid="flags-table"]';
const FIRST_ROW = `${PART} tbody tr:first-child`;
const ROWS = `${PART} tbody`; // every body row: a part takes the first row whose marker fits, so cells of one row do not stack their markers


export const ANATOMY = [
    { label: 'Title', selector: `${PART} .plus-container-section-title`, component: 'Heading', description: '"Flagged recordings": shown because the Section has actions', side: 'top', at: 'start' },
    { label: 'More', selector: `${PART} button[aria-label="More actions"]`, component: 'IconButton, DropdownMenu', description: 'A menu: Export as CSV', side: 'top', at: 'middle' },
    { label: 'Start reviewing', selector: `${PART} .plus-btn--primary`, component: 'Button, primary', description: 'Opens the oldest High first', side: 'top', at: 'end' },
    { label: 'View', selector: `${PART} .plus-section-row__search .plus-filter-btn`, component: 'FilterButton, PopupSelect', description: 'The one view switch: To review or Decided', side: 'start', at: 'start' },
    { label: 'Search', selector: `${PART} input[type="search"]`, component: 'SearchField', description: '"Search tutor"', side: 'start', at: 'start' },
    { label: 'Filters', selector: `${PART} .plus-section-row__filters`, component: 'FilterButton, PopupSelect', description: 'Scope, Area and Severity, each a labeled quick filter with one choice', side: 'top', at: 'middle' },
    { label: 'Count and Reset filters', selector: `${PART} [role="status"]`, component: 'Button, subtle', description: '"14 of 70 recordings" and Reset filters, once filtered', side: 'end', at: 'start' },
    { label: 'Header row', selector: `${PART} thead tr`, component: 'DynamicTable', description: 'Tutor, First flagged moment, Area, Session; Supervisor too when Scope is All tutors', side: 'end', at: 'middle' },
    { label: 'Tutor', selector: `${ROWS} td:nth-child(1)`, component: 'Button, link', description: 'Opens the recording in the page’s Panel', side: 'start', at: 'middle' },
    { label: 'High and New tags', selector: `${ROWS} .plus-status`, component: 'StatusTag', description: 'Before the moment: danger on a High flag, discovery on a flag from today', side: 'start', at: 'middle' },
    { label: 'Moment', selector: `${ROWS} td:nth-child(2) .plus-btn--link`, component: 'Button, link', description: 'The first flagged moment on one line after the tags, ending in an ellipsis when long; opens the full review', side: 'end', at: 'middle' },
    { label: 'Session', selector: `${ROWS} td:last-child`, component: 'DynamicTable', description: 'The date of the session', side: 'end', at: 'middle' },
    { label: 'Pager', selector: `${PART} .plus-table-footer`, component: 'Pagination', description: '"1–14 of 14 recordings"; Previous and Next join it once there is more than one page', side: 'end', at: 'end' },
];

export const RULES = [
    'Each tutor belongs to one supervisor: an affiliation plus a surname range. Mine is that scope.',
    'One row per recording: its first flagged moment stands for the rest, and "+N more" says how many follow.',
    'To review lists High first, then the oldest session first; Start reviewing opens the oldest High.',
    'To review and Decided are views, switched by the View select; Scope, Area and Severity are quick filters after Search, and the count and Reset filters show once a search, Area or Severity narrows the list. The page starts in My tutors, which is not counted as a filter.',
    'Every count and the pager come from the rows in the current scope.',
];

const DEFAULT_PROPS = {
    recordings: OPEN_RECORDINGS,
    decided: DECIDED_RECORDINGS,
    supervisor: ME,
    scopes: SCOPES,
    scopeOptions: SCOPE_OPTIONS,
    today: COACHING_TODAY,
    status: 'ready',
    onFilterChange: fn(),
    onSearchChange: fn(),
    onOpenRecording: fn(),
    onReviewRecording: fn(),
    onStartReviewing: fn(),
    onExport: fn(),
    onRetry: fn(),
};

const renderPage = () => (
    <PartPage
        figmaNode="16388:10749"
        part="FlagsTable"
        statePicker
        flow="Admin"
        component={FlagsTable}
        stories={stories}
        partWidth="fill"
        defaultProps={DEFAULT_PROPS}
        anatomy={ANATOMY}
        rules={RULES}
    />
);

export default {
    title: 'Screens/Admin/Coaching/Flags table',
    component: FlagsTable,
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
    name: 'Flags table',
    tags: ['!dev'],
    parameters: {
        redline: { gallery: true },
        a11y: {
            config: {
                // The Part page draws the table several times (the part, anatomy, states), so their pagers share one name, colliding under landmark-unique.
                rules: [{ id: 'landmark-unique', enabled: false }],
            },
        },
    },
    render: renderPage,
    play: async ({ canvasElement }) => {
        const livePart = canvasElement.querySelector(`section[aria-labelledby="heading-the-part"] ${PART}`);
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

export const Mine = {
    tags: ['!dev'],
    name: 'My tutors',
    render: (args) => <FlagsTable {...args} />,
};

export const RecordingOpen = {
    tags: ['!dev'],
    name: 'Recording open',
    args: { openId: 'm1' },
    render: (args) => <FlagsTable {...args} />,
};

export const Decided = {
    tags: ['!dev'],
    name: 'Decided',
    args: { defaultFilters: { status: 'Decided', scope: 'All tutors' } },
    render: (args) => <FlagsTable {...args} />,
};

export const Loading = {
    tags: ['!dev'],
    name: 'Loading',
    args: { status: 'loading' },
    render: (args) => <FlagsTable {...args} />,
};

export const CouldntLoad = {
    tags: ['!dev'],
    name: 'Error',
    args: { status: 'error' },
    render: (args) => <FlagsTable {...args} />,
};

export const CaughtUp = {
    tags: ['!dev'],
    name: 'Caught up',
    args: { recordings: CAUGHT_UP_RECORDINGS },
    render: (args) => <FlagsTable {...args} />,
};
