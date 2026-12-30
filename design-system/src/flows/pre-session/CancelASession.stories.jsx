import React from 'react';
import { expect, within } from 'storybook/test';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import * as sessionViewStates from '@/screens/admin/session-view/SessionView.stories.jsx';
import { SESSION_VIEW_DOCS_ID, SESSION_VIEW_PART_LINKS, SESSION_VIEW_STATES_PREFIX } from '@/screens/admin/session-view/sessionViewScreen.js';
import SessionsPage from '@/flows/admin/sessions/SessionsPage.jsx';
import { CANCEL_A_SESSION } from './preSessionFlows.js';
import { doneWhenLine } from '@/storybook-docs/flow-parts/FlowPage.jsx';

const renderFlowDocs = () => (
    <FlowPage
        flow={CANCEL_A_SESSION}
        screenStories={sessionViewStates}
        partLinks={SESSION_VIEW_PART_LINKS}
        screenLinks={{ 'Admin/Sessions/Detail': SESSION_VIEW_DOCS_ID }}
        statesPrefixes={{ 'Admin/Sessions/Detail': SESSION_VIEW_STATES_PREFIX }}
        area="Pre-session"
    />
);

export default {
    title: 'Flows/Pre-session/Supervisor Program Administration/Cancel a session',
    component: SessionsPage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

export const CancelASession = {
    name: 'Cancel a session',
    // The docs page is the entry a reader opens; this story is how the page is tested.
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByRole('heading', { level: 1, name: 'Cancel a session' })).toBeInTheDocument();
        const shown = CANCEL_A_SESSION.steps.map(({ number }) => canvas.getByTestId(`step-row-${number}`).querySelector('[data-scaled-screen-frame]')?.getAttribute('data-story-id'));
        await expect(shown).toEqual([
            'screens-admin-sessions-detail--before-it-starts',
            'screens-admin-sessions-detail--cancel-the-session',
            'screens-admin-sessions-detail--canceled-by-you',
        ]);
        await expect(canvas.getByText(doneWhenLine(CANCEL_A_SESSION.doneWhen))).toBeInTheDocument();
    },
};
