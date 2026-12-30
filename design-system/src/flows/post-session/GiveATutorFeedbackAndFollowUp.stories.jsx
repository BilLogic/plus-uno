import React from 'react';
import { expect, within } from 'storybook/test';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import * as coachingStates from '@/screens/admin/coaching/Coaching.stories.jsx';
import { COACHING_DOCS_ID, COACHING_PART_LINKS, COACHING_STATES_PREFIX } from '@/screens/admin/coaching/coachingScreen.js';
import CoachingPage from '@/flows/admin/coaching/CoachingPage.jsx';
import { GIVE_A_TUTOR_FEEDBACK_AND_FOLLOW_UP } from './postSessionFlows.js';
import { doneWhenLine } from '@/storybook-docs/flow-parts/FlowPage.jsx';

const renderFlowDocs = () => (
    <FlowPage
        flow={GIVE_A_TUTOR_FEEDBACK_AND_FOLLOW_UP}
        screenStories={coachingStates}
        partLinks={COACHING_PART_LINKS}
        screenLinks={{ 'Admin/Coaching/Overview': COACHING_DOCS_ID }}
        statesPrefixes={{ 'Admin/Coaching/Overview': COACHING_STATES_PREFIX }}
        area="Post-session"
    />
);

export default {
    title: 'Flows/Post-session/Personalized Coaching/Give a tutor feedback and follow up',
    component: CoachingPage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

export const GiveATutorFeedbackAndFollowUp = {
    name: 'Give a tutor feedback and follow up',
    // The docs page is the entry a reader opens; this story is how the page is tested.
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByRole('heading', { level: 1, name: 'Give a tutor feedback and follow up' })).toBeInTheDocument();
        const shown = GIVE_A_TUTOR_FEEDBACK_AND_FOLLOW_UP.steps.map(({ number }) => canvas.getByTestId(`step-row-${number}`).querySelector('[data-scaled-screen-frame]')?.getAttribute('data-story-id'));
        await expect(shown).toEqual([
            'screens-admin-coaching-overview--feedback',
            'screens-admin-coaching-overview--feedback-suggestion',
            'screens-admin-coaching-overview--feedback-tutor',
            'screens-admin-coaching-overview--follow-ups',
            'screens-admin-coaching-overview--follow-up-lesson',
        ]);
        await expect(canvas.getByText(doneWhenLine(GIVE_A_TUTOR_FEEDBACK_AND_FOLLOW_UP.doneWhen))).toBeInTheDocument();
    },
};
