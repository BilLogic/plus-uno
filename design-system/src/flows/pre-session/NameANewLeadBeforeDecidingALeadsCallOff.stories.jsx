import React from 'react';
import { expect, within } from 'storybook/test';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import * as sessionsStates from '@/screens/admin/sessions/Sessions.stories.jsx';
import { SESSIONS_PART_LINKS } from '@/screens/admin/sessions/sessionsScreen.js';
import SessionsPage from '@/flows/admin/sessions/SessionsPage.jsx';
import { ADMIN_SESSIONS_STATES_PREFIX, NAME_A_NEW_LEAD_BEFORE_DECIDING_A_LEADS_CALL_OFF } from './preSessionFlows.js';
import { doneWhenLine } from '@/storybook-docs/flow-parts/FlowPage.jsx';

const renderFlowDocs = () => (
    <FlowPage
        flow={NAME_A_NEW_LEAD_BEFORE_DECIDING_A_LEADS_CALL_OFF}
        screenStories={sessionsStates}
        partLinks={SESSIONS_PART_LINKS}
        screenLinks={{ 'Admin/Sessions/Overview': 'screens-admin-sessions-overview--docs' }}
        statesPrefixes={{ 'Admin/Sessions/Overview': ADMIN_SESSIONS_STATES_PREFIX }}
        area="Pre-session"
    />
);

export default {
    title: "Flows/Pre-session/Call-off Request/Name a new lead before deciding a lead's call-off",
    component: SessionsPage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

export const NameANewLeadBeforeDecidingALeadsCallOff = {
    name: "Name a new lead before deciding a lead's call-off",
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByRole('heading', { level: 1, name: "Name a new lead before deciding a lead's call-off" })).toBeInTheDocument();
        const shown = [1, 2].map((n) => canvas.getByTestId(`step-row-${n}`).querySelector('[data-scaled-screen-frame]')?.getAttribute('data-story-id'));
        await expect(shown).toEqual([
            'screens-admin-sessions-overview--call-offs-to-decide',
            'screens-admin-sessions-overview--decide-in-the-panel',
        ]);
        await expect(canvas.getByText(doneWhenLine(NAME_A_NEW_LEAD_BEFORE_DECIDING_A_LEADS_CALL_OFF.doneWhen))).toBeInTheDocument();
        await expect(canvas.getByRole('link', { name: 'Sessions' })).toHaveAttribute('href', './?path=/docs/screens-admin-sessions-overview--docs');
        await expect(canvas.getAllByRole('link', { name: 'Open the Sessions screen' })).toHaveLength(2);
    },
};
