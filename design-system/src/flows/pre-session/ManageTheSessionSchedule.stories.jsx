import React from 'react';
import { expect, within } from 'storybook/test';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import * as sessionsStates from '@/screens/admin/sessions/Sessions.stories.jsx';
import { SESSIONS_DOCS_ID, SESSIONS_PART_LINKS, SESSIONS_STATES_PREFIX } from '@/screens/admin/sessions/sessionsScreen.js';
import SessionsPage from '@/flows/admin/sessions/SessionsPage.jsx';
import { MANAGE_THE_SESSION_SCHEDULE } from './preSessionFlows.js';
import { doneWhenLine } from '@/storybook-docs/flow-parts/FlowPage.jsx';

const renderFlowDocs = () => (
    <FlowPage
        flow={MANAGE_THE_SESSION_SCHEDULE}
        screenStories={sessionsStates}
        partLinks={SESSIONS_PART_LINKS}
        screenLinks={{ 'Admin/Sessions/Overview': SESSIONS_DOCS_ID }}
        statesPrefixes={{ 'Admin/Sessions/Overview': SESSIONS_STATES_PREFIX }}
        area="Pre-session"
    />
);

export default {
    title: 'Flows/Pre-session/Supervisor Program Administration/Manage the session schedule',
    component: SessionsPage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

export const ManageTheSessionSchedule = {
    name: 'Manage the session schedule',
    // The docs page is the entry a reader opens; this story is how the page is tested.
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByRole('heading', { level: 1, name: 'Manage the session schedule' })).toBeInTheDocument();
        const shown = MANAGE_THE_SESSION_SCHEDULE.steps.map(({ number }) => canvas.getByTestId(`step-row-${number}`).querySelector('[data-scaled-screen-frame]')?.getAttribute('data-story-id'));
        await expect(shown).toEqual([
            'screens-admin-sessions-overview--schedule-week',
            'screens-admin-sessions-overview--schedule-day',
            'screens-admin-sessions-overview--session-with-no-lead',
        ]);
        await expect(canvas.getByText(doneWhenLine(MANAGE_THE_SESSION_SCHEDULE.doneWhen))).toBeInTheDocument();
    },
};
