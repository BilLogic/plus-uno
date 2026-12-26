import React from 'react';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import assertFlowPage from '@/storybook-docs/flow-parts/assertFlowPage.js';
import { TOOLKIT_SCREEN_LINKS, TOOLKIT_STATES_PREFIXES } from '@/storybook-docs/flow-parts/toolkitScreens.js';
import * as sessionsStates from '@/screens/toolkit/sessions/Sessions.stories.jsx';
import SessionsPage from '@/flows/toolkit/sessions/SessionsPage.jsx';
import { LEAVE_A_WEEKLY_SLOT } from './preSessionFlows.js';

/** Renders the Flow documentation page for leaving a weekly slot. */
const renderFlowDocs = () => (
    <FlowPage
        flow={LEAVE_A_WEEKLY_SLOT}
        screenStories={{ Sessions: sessionsStates }}
        screenLinks={TOOLKIT_SCREEN_LINKS}
        statesPrefixes={TOOLKIT_STATES_PREFIXES}
        area="Pre-session"
    />
);

export default {
    title: 'Flows/Pre-session/Call-off Request/Leave a weekly slot',
    component: SessionsPage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

/** Flow page story walking through leaving a weekly slot. */
export const LeaveAWeeklySlot = {
    name: 'Leave a weekly slot',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => assertFlowPage(canvasElement, LEAVE_A_WEEKLY_SLOT),
};
