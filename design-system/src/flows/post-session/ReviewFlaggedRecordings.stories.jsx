import React from 'react';
import { expect, within } from 'storybook/test';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import * as coachingStates from '@/screens/admin/coaching/Coaching.stories.jsx';
import { COACHING_PART_LINKS } from '@/screens/admin/coaching/coachingScreen.js';
import CoachingPage from '@/flows/admin/coaching/CoachingPage.jsx';
import { COACHING_STATES_PREFIX, REVIEW_FLAGGED_RECORDINGS } from './postSessionFlows.js';
import { doneWhenLine } from '@/storybook-docs/flow-parts/FlowPage.jsx';

const renderFlowDocs = () => (
    <FlowPage
        flow={REVIEW_FLAGGED_RECORDINGS}
        screenStories={coachingStates}
        partLinks={COACHING_PART_LINKS}
        screenLinks={{ Coaching: 'screens-admin-coaching-overview--docs' }}
        statesPrefixes={{ Coaching: COACHING_STATES_PREFIX }}
        area="Post-session"
    />
);

export default {
    title: 'Flows/Post-session/Supervisor Program Administration/Review flagged recordings',
    component: CoachingPage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

export const ReviewFlaggedRecordings = {
    name: 'Review flagged recordings',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByRole('heading', { level: 1, name: 'Review flagged recordings' })).toBeInTheDocument();
        const shown = [1, 2, 3, 4].map((n) => canvas.getByTestId(`step-row-${n}`).querySelector('[data-scaled-screen-frame]')?.getAttribute('data-story-id'));
        await expect(shown).toEqual([
            'screens-admin-coaching-overview--mine',
            'screens-admin-coaching-overview--recording-open',
            'screens-admin-coaching-overview--review',
            'screens-admin-coaching-overview--review-escalated',
        ]);
        await expect(canvas.getByText(doneWhenLine(REVIEW_FLAGGED_RECORDINGS.doneWhen))).toBeInTheDocument();
        await expect(canvas.getByRole('link', { name: 'Coaching' })).toHaveAttribute('href', './?path=/docs/screens-admin-coaching-overview--docs');
    },
};
