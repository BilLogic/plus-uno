import React from 'react';
import { expect, within } from 'storybook/test';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import * as sessionViewStates from '@/screens/admin/session-view/SessionView.stories.jsx';
import { SESSION_VIEW_DOCS_ID, SESSION_VIEW_PART_LINKS, SESSION_VIEW_STATES_PREFIX } from '@/screens/admin/session-view/sessionViewScreen.js';
import SessionsPage from '@/flows/admin/sessions/SessionsPage.jsx';
import { WATCH_A_SESSION_AS_IT_RUNS } from './inSessionFlows.js';
import { doneWhenLine } from '@/storybook-docs/flow-parts/FlowPage.jsx';

const renderFlowDocs = () => (
    <FlowPage
        flow={WATCH_A_SESSION_AS_IT_RUNS}
        screenStories={sessionViewStates}
        partLinks={SESSION_VIEW_PART_LINKS}
        screenLinks={{ 'Admin/Sessions/Detail': SESSION_VIEW_DOCS_ID }}
        statesPrefixes={{ 'Admin/Sessions/Detail': SESSION_VIEW_STATES_PREFIX }}
        area="In-session"
    />
);

export default {
    title: 'Flows/In-session/Supervisor Program Administration/Watch a session as it runs',
    component: SessionsPage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

export const WatchASessionAsItRuns = {
    name: 'Watch a session as it runs',
    // The docs page is the entry a reader opens; this story is how the page is tested.
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByRole('heading', { level: 1, name: 'Watch a session as it runs' })).toBeInTheDocument();
        const shown = WATCH_A_SESSION_AS_IT_RUNS.steps.map(({ number }) => canvas.getByTestId(`step-row-${number}`).querySelector('[data-scaled-screen-frame]')?.getAttribute('data-story-id'));
        await expect(shown).toEqual([
            'screens-admin-sessions-detail--default',
            'screens-admin-sessions-detail--tutors-students',
            'screens-admin-sessions-detail--roster-running',
            'screens-admin-sessions-detail--assignments',
            'screens-admin-sessions-detail--reflect',
        ]);
        await expect(canvas.getByText(doneWhenLine(WATCH_A_SESSION_AS_IT_RUNS.doneWhen))).toBeInTheDocument();
    },
};
