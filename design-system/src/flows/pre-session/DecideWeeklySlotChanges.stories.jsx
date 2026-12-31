import React from 'react';
import { expect, within } from 'storybook/test';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import * as sessionsStates from '@/screens/admin/sessions/Sessions.stories.jsx';
import { SESSIONS_PART_LINKS } from '@/screens/admin/sessions/sessionsScreen.js';
import SessionsPage from '@/flows/admin/sessions/SessionsPage.jsx';
import { ADMIN_SESSIONS_STATES_PREFIX, DECIDE_WEEKLY_SLOT_CHANGES } from './preSessionFlows.js';
import { doneWhenLine } from '@/storybook-docs/flow-parts/FlowPage.jsx';

const renderFlowDocs = () => (
    <FlowPage
        flow={DECIDE_WEEKLY_SLOT_CHANGES}
        screenStories={sessionsStates}
        partLinks={SESSIONS_PART_LINKS}
        screenLinks={{ 'Admin/Sessions/Overview': 'screens-admin-sessions-overview--docs' }}
        statesPrefixes={{ 'Admin/Sessions/Overview': ADMIN_SESSIONS_STATES_PREFIX }}
        area="Pre-session"
    />
);

export default {
    title: 'Flows/Pre-session/Call-off Request/Decide weekly slot changes',
    component: SessionsPage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

export const DecideWeeklySlotChanges = {
    name: 'Decide weekly slot changes',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByRole('heading', { level: 1, name: 'Decide weekly slot changes' })).toBeInTheDocument();
        const shown = [1, 2].map((n) => canvas.getByTestId(`step-row-${n}`).querySelector('[data-scaled-screen-frame]')?.getAttribute('data-story-id'));
        await expect(shown).toEqual([
            'screens-admin-sessions-overview--call-offs-to-decide',
            'screens-admin-sessions-overview--decide-a-weekly-change',
        ]);
        await expect(canvas.getByText(doneWhenLine(DECIDE_WEEKLY_SLOT_CHANGES.doneWhen))).toBeInTheDocument();
        await expect(canvas.getByRole('link', { name: 'Sessions' })).toHaveAttribute('href', './?path=/docs/screens-admin-sessions-overview--docs');
        await expect(canvas.getAllByRole('link', { name: 'Open the Sessions screen' })).toHaveLength(2);
    },
};
