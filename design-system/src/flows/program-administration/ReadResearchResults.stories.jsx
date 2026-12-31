import React from 'react';
import { expect, within } from 'storybook/test';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import * as aiAccuracyStates from '@/screens/research/ai-accuracy/AiAccuracy.stories.jsx';
import { AI_ACCURACY_DOCS_ID, AI_ACCURACY_PART_LINKS, AI_ACCURACY_STATES_PREFIX } from '@/screens/research/ai-accuracy/aiAccuracyScreen.js';
import AiAccuracyPage from '@/flows/research/ai-accuracy/AiAccuracyPage.jsx';
import { READ_RESEARCH_RESULTS } from './programAdministrationFlows.js';
import { doneWhenLine } from '@/storybook-docs/flow-parts/FlowPage.jsx';

const renderFlowDocs = () => (
    <FlowPage
        flow={READ_RESEARCH_RESULTS}
        screenStories={aiAccuracyStates}
        partLinks={AI_ACCURACY_PART_LINKS}
        screenLinks={{ 'Research/AI accuracy/Overview': AI_ACCURACY_DOCS_ID }}
        statesPrefixes={{ 'Research/AI accuracy/Overview': AI_ACCURACY_STATES_PREFIX }}
        area="Program Administration"
    />
);

export default {
    title: 'Flows/Program Administration/No blueprint scenario/Read research results',
    component: AiAccuracyPage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

export const ReadResearchResults = {
    name: 'Read research results',
    // The docs page is the entry a reader opens; this story is how the page is tested.
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByRole('heading', { level: 1, name: 'Read research results' })).toBeInTheDocument();
        const shown = READ_RESEARCH_RESULTS.steps.map(({ number }) => canvas.getByTestId(`step-row-${number}`).querySelector('[data-scaled-screen-frame]')?.getAttribute('data-story-id'));
        await expect(shown.every((id) => id?.startsWith(`${AI_ACCURACY_STATES_PREFIX}--`))).toBe(true);
        await expect(canvas.getByText(doneWhenLine(READ_RESEARCH_RESULTS.doneWhen))).toBeInTheDocument();
    },
};
