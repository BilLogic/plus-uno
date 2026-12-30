import React from 'react';
import { expect, within } from 'storybook/test';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import * as sessionsStates from '@/screens/admin/sessions/Sessions.stories.jsx';
import { SESSIONS_DOCS_ID, SESSIONS_PART_LINKS, SESSIONS_STATES_PREFIX } from '@/screens/admin/sessions/sessionsScreen.js';
import SessionsPage from '@/flows/admin/sessions/SessionsPage.jsx';
import { HANDLE_AN_ESCALATION } from './postSessionFlows.js';
import { doneWhenLine } from '@/storybook-docs/flow-parts/FlowPage.jsx';

const renderFlowDocs = () => (
    <FlowPage
        flow={HANDLE_AN_ESCALATION}
        screenStories={sessionsStates}
        partLinks={SESSIONS_PART_LINKS}
        screenLinks={{ 'Admin/Sessions/Overview': SESSIONS_DOCS_ID }}
        statesPrefixes={{ 'Admin/Sessions/Overview': SESSIONS_STATES_PREFIX }}
        area="Post-session"
    />
);

export default {
    title: 'Flows/Post-session/Reporting an Issue/Handle an escalation',
    component: SessionsPage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

export const HandleAnEscalation = {
    name: 'Handle an escalation',
    // The docs page is the entry a reader opens; this story is how the page is tested.
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByRole('heading', { level: 1, name: 'Handle an escalation' })).toBeInTheDocument();
        const shown = HANDLE_AN_ESCALATION.steps.map(({ number }) => canvas.getByTestId(`step-row-${number}`).querySelector('[data-scaled-screen-frame]')?.getAttribute('data-story-id'));
        await expect(shown).toEqual([
            'screens-admin-sessions-overview--escalations',
            'screens-admin-sessions-overview--handle-an-escalation',
            'screens-admin-sessions-overview--closed-escalations',
        ]);
        await expect(canvas.getByText(doneWhenLine(HANDLE_AN_ESCALATION.doneWhen))).toBeInTheDocument();
    },
};
