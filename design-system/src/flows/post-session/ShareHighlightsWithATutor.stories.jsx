import React from 'react';
import { expect, within } from 'storybook/test';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import * as coachingStates from '@/screens/admin/coaching/Coaching.stories.jsx';
import { COACHING_DOCS_ID, COACHING_PART_LINKS, COACHING_STATES_PREFIX } from '@/screens/admin/coaching/coachingScreen.js';
import CoachingPage from '@/flows/admin/coaching/CoachingPage.jsx';
import { SHARE_HIGHLIGHTS_WITH_A_TUTOR } from './postSessionFlows.js';
import { doneWhenLine } from '@/storybook-docs/flow-parts/FlowPage.jsx';

const renderFlowDocs = () => (
    <FlowPage
        flow={SHARE_HIGHLIGHTS_WITH_A_TUTOR}
        screenStories={coachingStates}
        partLinks={COACHING_PART_LINKS}
        screenLinks={{ 'Admin/Coaching/Overview': COACHING_DOCS_ID }}
        statesPrefixes={{ 'Admin/Coaching/Overview': COACHING_STATES_PREFIX }}
        area="Post-session"
    />
);

export default {
    title: 'Flows/Post-session/Personalized Coaching/Share highlights with a tutor',
    component: CoachingPage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

export const ShareHighlightsWithATutor = {
    name: 'Share highlights with a tutor',
    // The docs page is the entry a reader opens; this story is how the page is tested.
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByRole('heading', { level: 1, name: 'Share highlights with a tutor' })).toBeInTheDocument();
        const shown = SHARE_HIGHLIGHTS_WITH_A_TUTOR.steps.map(({ number }) => canvas.getByTestId(`step-row-${number}`).querySelector('[data-scaled-screen-frame]')?.getAttribute('data-story-id'));
        await expect(shown).toEqual([
            'screens-admin-coaching-overview--review-add-highlight',
            'screens-admin-coaching-overview--highlights',
            'screens-admin-coaching-overview--highlight-open',
            'screens-admin-coaching-overview--highlights-waiting',
        ]);
        await expect(canvas.getByText(doneWhenLine(SHARE_HIGHLIGHTS_WITH_A_TUTOR.doneWhen))).toBeInTheDocument();
    },
};
