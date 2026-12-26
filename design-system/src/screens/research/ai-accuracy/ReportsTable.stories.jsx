import React from 'react';
import { expect, fn } from 'storybook/test';

import { anatomyPartsAreWhole } from '@/storybook-docs/lib/anatomy-asserts.js';
import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import ReportsTable from '@/flows/research/ai-accuracy/ReportsTable.jsx';
import { staged } from './researchStage.jsx';
import * as stories from './ReportsTable.stories.jsx';

const Q = '[data-testid="reports"]';

export const ANATOMY = [
    { label: 'Search', selector: `${Q} .plus-search-field`, component: 'SearchField, compact', description: 'Searches reports by title, area, supervisor or words in the quote', side: 'start', at: 'middle' },
    { label: 'Filters', selector: `${Q} button:has(.plus-filter-btn__label)`, component: 'FilterButton, PopupSelect', description: 'Status: Open or Closed', side: 'top', at: 'end' },
    { label: 'Header row', selector: `${Q} thead tr`, component: 'DynamicTable', description: 'Sortable columns. Unsorted, new reports come first', side: 'end', at: 'middle' },
    { label: 'Report link', selector: `${Q} tbody a`, component: 'DynamicTable row link', description: 'Opens the report in the Panel', side: 'start', at: 'middle' },
    { label: 'Status', selector: `${Q} tbody .plus-status`, component: 'StatusTag', description: 'New, Watching, or the experiment that tests it', side: 'end', at: 'middle' },
];

export const RULES = [
    'New reports come first, then the newest sent.',
    'Flags counts what the report is about: flags marked not a violation, or ones the AI missed.',
    'A report that led to an experiment names it in Status, and its Panel opens it. It can’t start a second one.',
    'Create experiment is filled in from the report. Edit changes it before it is created.',
    'Not an AI issue and Watch for now show at once, with Undo while their Flag stays.',
    'An experiment is saved before it shows, because the server gives it its number.',
];

/** The Part with the page's state behind it, which it reads from `research`. */
const Staged = staged(ReportsTable);

const DEFAULT_PROPS = { onOpenRun: fn(), onRetry: fn() };

const renderPage = () => (
    <PartPage
        figmaNode="16882:362871"
        part="ReportsTable"
        statePicker
        flow="Research"
        component={Staged}
        stories={stories}
        partWidth="fill"
        defaultProps={DEFAULT_PROPS}
        anatomy={ANATOMY}
        rules={RULES}
    />
);

export default {
    title: 'Screens/Research/AI accuracy/Reports table',
    component: ReportsTable,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderPage },
    },
    excludeStories: ['ANATOMY', 'RULES'],
    args: DEFAULT_PROPS,
};

/** The full Part page. */
export const PartPageStory = {
    name: 'Reports table',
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

export const Open = {
    tags: ['!dev'],
    name: 'Open',
    render: (args) => <Staged {...args} />,
};

export const Closed = {
    tags: ['!dev'],
    name: 'Closed',
    args: { defaultStatus: 'closed' },
    render: (args) => <Staged {...args} />,
};

export const NoneOpen = {
    tags: ['!dev'],
    name: 'No open reports',
    args: { reports: [] },
    render: (args) => <Staged {...args} />,
};

export const NoMatch = {
    tags: ['!dev'],
    name: 'No match',
    args: { defaultSearch: 'Zebra' },
    render: (args) => <Staged {...args} />,
};

export const Loading = {
    tags: ['!dev'],
    name: 'Loading',
    args: { status: 'loading' },
    render: (args) => <Staged {...args} />,
};

export const CouldntLoad = {
    tags: ['!dev'],
    name: 'Couldn’t load',
    args: { status: 'error' },
    render: (args) => <Staged {...args} />,
};
