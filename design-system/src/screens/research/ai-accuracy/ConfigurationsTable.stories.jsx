import React from 'react';
import { expect, fn } from 'storybook/test';

import { anatomyPartsAreWhole } from '@/storybook-docs/lib/anatomy-asserts.js';
import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import ConfigurationsTable from '@/flows/research/ai-accuracy/ConfigurationsTable.jsx';
import { staged } from './researchStage.jsx';
import * as stories from './ConfigurationsTable.stories.jsx';

const Q = '[data-testid="configurations"]';

export const ANATOMY = [
    { label: 'Header row', selector: `${Q} thead tr`, component: 'DynamicTable', description: 'What a run is made of', side: 'end', at: 'middle' },
    { label: 'Configuration link', selector: `${Q} tbody a`, component: 'DynamicTable row link', description: 'Opens the experiment', side: 'start', at: 'middle' },
    { label: 'Model', selector: `${Q} tbody code`, component: 'Code', description: 'The model’s own name', side: 'top', at: 'middle' },
    { label: 'Used', selector: `${Q} tbody .plus-status`, component: 'StatusTag', description: 'Live, Running, or when it ended', side: 'end', at: 'middle' },
];

export const RULES = [
    'Live comes first, then what runs now, then the newest.',
    'A configuration is read only. Its row opens the experiment it belongs to.',
    'A draft is not listed until the AI pipeline records a run.',
];

/** The Part with the page's state behind it, which it reads from `research`. */
const Staged = staged(ConfigurationsTable);

const DEFAULT_PROPS = { onOpenRun: fn(), onRetry: fn() };

const renderPage = () => (
    <PartPage
        figmaNode="16882:362883"
        part="ConfigurationsTable"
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
    title: 'Screens/Research/AI accuracy/Configurations table',
    component: ConfigurationsTable,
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
    name: 'Configurations table',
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

export const Recorded = {
    tags: ['!dev'],
    name: 'Recorded runs',
    render: (args) => <Staged {...args} />,
};

export const NoneYet = {
    tags: ['!dev'],
    name: 'No configurations',
    args: { experiments: [] },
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
