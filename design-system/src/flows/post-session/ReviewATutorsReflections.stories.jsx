import React from 'react';
import { expect, within } from 'storybook/test';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import * as sessionsStates from '@/screens/admin/sessions/Sessions.stories.jsx';
import { SESSIONS_DOCS_ID, SESSIONS_PART_LINKS, SESSIONS_STATES_PREFIX } from '@/screens/admin/sessions/sessionsScreen.js';
import SessionsPage from '@/flows/admin/sessions/SessionsPage.jsx';
import { REVIEW_A_TUTORS_REFLECTIONS } from './postSessionFlows.js';
import { doneWhenLine } from '@/storybook-docs/flow-parts/FlowPage.jsx';

const renderFlowDocs = () => (
    <FlowPage
        flow={REVIEW_A_TUTORS_REFLECTIONS}
        screenStories={sessionsStates}
        partLinks={SESSIONS_PART_LINKS}
        screenLinks={{ 'Admin/Sessions/Overview': SESSIONS_DOCS_ID }}
        statesPrefixes={{ 'Admin/Sessions/Overview': SESSIONS_STATES_PREFIX }}
        area="Post-session"
    />
);

export default {
    title: "Flows/Post-session/Session Reflection/Review a tutor's reflections",
    component: SessionsPage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

export const ReviewATutorsReflections = {
    name: "Review a tutor's reflections",
    // The docs page is the entry a reader opens; this story is how the page is tested.
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByRole('heading', { level: 1, name: "Review a tutor's reflections" })).toBeInTheDocument();
        const shown = REVIEW_A_TUTORS_REFLECTIONS.steps.map(({ number }) => canvas.getByTestId(`step-row-${number}`).querySelector('[data-scaled-screen-frame]')?.getAttribute('data-story-id'));
        await expect(shown).toEqual([
            'screens-admin-sessions-overview--reflections',
            'screens-admin-sessions-overview--read-a-reflection',
        ]);
        await expect(canvas.getByText(doneWhenLine(REVIEW_A_TUTORS_REFLECTIONS.doneWhen))).toBeInTheDocument();
    },
};
