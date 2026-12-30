import React from 'react';
import { expect, within } from 'storybook/test';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import * as aiAccuracyStates from '@/screens/research/ai-accuracy/AiAccuracy.stories.jsx';
import { AI_ACCURACY_DOCS_ID, AI_ACCURACY_PART_LINKS, AI_ACCURACY_STATES_PREFIX } from '@/screens/research/ai-accuracy/aiAccuracyScreen.js';
import AiAccuracyPage from '@/flows/research/ai-accuracy/AiAccuracyPage.jsx';
import { TURN_A_REPORT_INTO_AN_EXPERIMENT } from './programAdministrationFlows.js';
import { doneWhenLine } from '@/storybook-docs/flow-parts/FlowPage.jsx';

const renderFlowDocs = () => (
    <FlowPage
        flow={TURN_A_REPORT_INTO_AN_EXPERIMENT}
        screenStories={aiAccuracyStates}
        partLinks={AI_ACCURACY_PART_LINKS}
        screenLinks={{ 'Research/AI accuracy/Overview': AI_ACCURACY_DOCS_ID }}
        statesPrefixes={{ 'Research/AI accuracy/Overview': AI_ACCURACY_STATES_PREFIX }}
        area="Program Administration"
    />
);

export default {
    title: 'Flows/Program Administration/No blueprint scenario/Turn a report into an experiment',
    component: AiAccuracyPage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

export const TurnAReportIntoAnExperiment = {
    name: 'Turn a report into an experiment',
    // The docs page is the entry a reader opens; this story is how the page is tested.
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByRole('heading', { level: 1, name: 'Turn a report into an experiment' })).toBeInTheDocument();
        const shown = TURN_A_REPORT_INTO_AN_EXPERIMENT.steps.map(({ number }) => canvas.getByTestId(`step-row-${number}`).querySelector('[data-scaled-screen-frame]')?.getAttribute('data-story-id'));
        await expect(shown.every((id) => id?.startsWith(`${AI_ACCURACY_STATES_PREFIX}--`))).toBe(true);
        await expect(canvas.getByText(doneWhenLine(TURN_A_REPORT_INTO_AN_EXPERIMENT.doneWhen))).toBeInTheDocument();
    },
};
