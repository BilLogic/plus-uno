import React from 'react';
import { expect, fn } from 'storybook/test';

import { anatomyPartsAreWhole } from '@/storybook-docs/lib/anatomy-asserts.js';
import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import AgreementTable from '@/flows/research/ai-accuracy/AgreementTable.jsx';
import { staged } from './researchStage.jsx';
import * as stories from './AgreementTable.stories.jsx';

const Q = '[data-testid="agreement"]';

export const ANATOMY = [
    { label: 'Figures', selector: `${Q} [data-testid="figures"]`, component: 'Card, ChangeTag', description: 'The week in four figures', side: 'start', at: 'middle' },
    { label: 'Search', selector: `${Q} .plus-search-field`, component: 'SearchField, compact', description: 'Searches areas by name', side: 'start', at: 'middle' },
    { label: 'Filters', selector: `${Q} button:has(.plus-filter-btn__label)`, component: 'FilterButton, PopupSelect', description: 'Week, then Configuration', side: 'top', at: 'end' },
    { label: 'Spot-check', selector: `${Q} [data-spot-check]`, component: 'Button', description: 'Opens a random sample of last week’s flags to rate', side: 'end', at: 'middle' },
    { label: 'Agreement', selector: `${Q} tbody [role="meter"]`, component: 'ProgressBar, StatusTag', description: 'The share of decided flags supervisors called a violation', side: 'top', at: 'middle' },
    { label: 'Change', selector: `${Q} tbody .plus-change-tag`, component: 'ChangeTag', description: 'How the share moved over four weeks', side: 'end', at: 'middle' },
];

export const RULES = [
    'Agreement is the share of decided flags that a supervisor called a violation, excused or not.',
    'Low agreement shows under 50%, on 10 decided flags or more.',
    'Under 10 decided flags an area says Small sample and gets no verdict.',
    'A change takes a color only when it is larger than chance would explain.',
    'Only finished weeks are listed. This week’s flags are still being decided.',
    'A spot-check never names the tutor: the rating is of the AI.',
    'A spot-check needs a rating to save. A skipped flag comes back at the end.',
    'Live is whatever ran that week. When it changed, the line under the title says so.',
];

/** The Part with the page's state behind it, which it reads from `research`. */
const Staged = staged(AgreementTable);

const DEFAULT_PROPS = { onOpenReport: fn(), onOpenMoment: fn(), onRetry: fn() };

const renderPage = () => (
    <PartPage
        figmaNode="16882:362875"
        part="AgreementTable"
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
    title: 'Screens/Research/AI accuracy/Agreement table',
    component: AgreementTable,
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
    name: 'Agreement table',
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

export const LastWeek = {
    tags: ['!dev'],
    name: 'Last week',
    render: (args) => <Staged {...args} />,
};

export const AnExperiment = {
    tags: ['!dev'],
    name: 'An experiment',
    args: { defaultConfiguration: 'R-11' },
    render: (args) => <Staged {...args} />,
};

export const NothingDecided = {
    tags: ['!dev'],
    name: 'No flags decided',
    args: { defaultConfiguration: 'R-11', defaultWeek: '2026-11-02' },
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
