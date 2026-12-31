import React from 'react';
import { expect, within } from 'storybook/test';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import * as aiAccuracyStates from '@/screens/research/ai-accuracy/AiAccuracy.stories.jsx';
import { AI_ACCURACY_DOCS_ID, AI_ACCURACY_PART_LINKS, AI_ACCURACY_STATES_PREFIX } from '@/screens/research/ai-accuracy/aiAccuracyScreen.js';
import AiAccuracyPage from '@/flows/research/ai-accuracy/AiAccuracyPage.jsx';
import { SPOT_CHECK_DECIDED_FLAGS } from './programAdministrationFlows.js';
import { doneWhenLine } from '@/storybook-docs/flow-parts/FlowPage.jsx';

const renderFlowDocs = () => (
    <FlowPage
        flow={SPOT_CHECK_DECIDED_FLAGS}
        screenStories={aiAccuracyStates}
        partLinks={AI_ACCURACY_PART_LINKS}
        screenLinks={{ 'Research/AI accuracy/Overview': AI_ACCURACY_DOCS_ID }}
        statesPrefixes={{ 'Research/AI accuracy/Overview': AI_ACCURACY_STATES_PREFIX }}
        area="Program Administration"
    />
);

export default {
    title: 'Flows/Program Administration/No blueprint scenario/Spot-check decided flags',
    component: AiAccuracyPage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

export const SpotCheckDecidedFlags = {
    name: 'Spot-check decided flags',
    // The docs page is the entry a reader opens; this story is how the page is tested.
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByRole('heading', { level: 1, name: 'Spot-check decided flags' })).toBeInTheDocument();
        const shown = SPOT_CHECK_DECIDED_FLAGS.steps.map(({ number }) => canvas.getByTestId(`step-row-${number}`).querySelector('[data-scaled-screen-frame]')?.getAttribute('data-story-id'));
        await expect(shown.every((id) => id?.startsWith(`${AI_ACCURACY_STATES_PREFIX}--`))).toBe(true);
        await expect(canvas.getByText(doneWhenLine(SPOT_CHECK_DECIDED_FLAGS.doneWhen))).toBeInTheDocument();
    },
};
