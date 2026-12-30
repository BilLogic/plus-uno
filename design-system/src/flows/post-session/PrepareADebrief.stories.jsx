import React from 'react';
import { expect, within } from 'storybook/test';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import * as coachingStates from '@/screens/admin/coaching/Coaching.stories.jsx';
import { COACHING_DOCS_ID, COACHING_PART_LINKS, COACHING_STATES_PREFIX } from '@/screens/admin/coaching/coachingScreen.js';
import CoachingPage from '@/flows/admin/coaching/CoachingPage.jsx';
import { PREPARE_A_DEBRIEF } from './postSessionFlows.js';
import { doneWhenLine } from '@/storybook-docs/flow-parts/FlowPage.jsx';

const renderFlowDocs = () => (
    <FlowPage
        flow={PREPARE_A_DEBRIEF}
        screenStories={coachingStates}
        partLinks={COACHING_PART_LINKS}
        screenLinks={{ 'Admin/Coaching/Overview': COACHING_DOCS_ID }}
        statesPrefixes={{ 'Admin/Coaching/Overview': COACHING_STATES_PREFIX }}
        area="Post-session"
    />
);

export default {
    title: 'Flows/Post-session/Supervisor Program Administration/Prepare a debrief',
    component: CoachingPage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

export const PrepareADebrief = {
    name: 'Prepare a debrief',
    // The docs page is the entry a reader opens; this story is how the page is tested.
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByRole('heading', { level: 1, name: 'Prepare a debrief' })).toBeInTheDocument();
        const shown = PREPARE_A_DEBRIEF.steps.map(({ number }) => canvas.getByTestId(`step-row-${number}`).querySelector('[data-scaled-screen-frame]')?.getAttribute('data-story-id'));
        await expect(shown).toEqual([
            'screens-admin-coaching-overview--debrief',
            'screens-admin-coaching-overview--debrief-send',
            'screens-admin-coaching-overview--debrief-presenting',
        ]);
        await expect(canvas.getByText(doneWhenLine(PREPARE_A_DEBRIEF.doneWhen))).toBeInTheDocument();
    },
};
