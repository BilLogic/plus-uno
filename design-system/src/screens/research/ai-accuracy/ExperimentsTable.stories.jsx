import React from 'react';
import { expect, fn } from 'storybook/test';

import { anatomyPartsAreWhole } from '@/storybook-docs/lib/anatomy-asserts.js';
import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import ExperimentsTable from '@/flows/research/ai-accuracy/ExperimentsTable.jsx';
import { staged } from './researchStage.jsx';
import * as stories from './ExperimentsTable.stories.jsx';

const Q = '[data-testid="experiments"]';

export const ANATOMY = [
    { label: 'Search', selector: `${Q} .plus-search-field`, component: 'SearchField, compact', description: 'Searches experiments by change, run number or area', side: 'start', at: 'middle' },
    { label: 'Filters', selector: `${Q} button:has(.plus-filter-btn__label)`, component: 'FilterButton, PopupSelect', description: 'Status: All, Draft, Running, Finished, Live or Not shipped', side: 'top', at: 'end' },
    { label: 'New experiment', selector: `${Q} [data-new-experiment]`, component: 'Button', description: 'Opens an empty form in the Panel', side: 'end', at: 'middle' },
    { label: 'Flags decided', selector: `${Q} tbody [role="meter"]`, component: 'ProgressBar', description: 'How far the run is from the 30 flags it stops at', side: 'top', at: 'middle' },
    { label: 'Change', selector: `${Q} tbody .plus-change-tag`, component: 'ChangeTag', description: 'The gap from Live, in points', side: 'end', at: 'middle' },
];

export const RULES = [
    'An experiment changes one thing and stops at 30 decided flags.',
    'Live is counted on the same areas and days as the run.',
    'A gap takes a color only on a finished run, and only when it is larger than chance would explain.',
    'A run in progress says Too early to call, whatever its rate.',
    'A draft can be edited or discarded. A run that started can’t.',
    'Making a run Live is not done here.',
];

/** The Part with the page's state behind it, which it reads from `research`. */
const Staged = staged(ExperimentsTable);

const DEFAULT_PROPS = { onOpenReport: fn(), onRetry: fn() };

const renderPage = () => (
    <PartPage
        figmaNode="16882:362879"
        part="ExperimentsTable"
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
    title: 'Screens/Research/AI accuracy/Experiments table',
    component: ExperimentsTable,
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
    name: 'Experiments table',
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

export const All = {
    tags: ['!dev'],
    name: 'All',
    render: (args) => <Staged {...args} />,
};

export const Running = {
    tags: ['!dev'],
    name: 'Running',
    args: { defaultStatus: 'running' },
    render: (args) => <Staged {...args} />,
};

export const NoneYet = {
    tags: ['!dev'],
    name: 'No experiments',
    args: { experiments: [] },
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
