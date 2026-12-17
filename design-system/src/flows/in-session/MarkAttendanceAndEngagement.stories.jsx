import React from 'react';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import assertFlowPage from '@/storybook-docs/flow-parts/assertFlowPage.js';
import { TOOLKIT_SCREEN_LINKS, TOOLKIT_STATES_PREFIXES } from '@/storybook-docs/flow-parts/toolkitScreens.js';
import * as sessionViewStates from '@/screens/toolkit/session-view/SessionView.stories.jsx';
import SessionFlow from '@/flows/toolkit/session/SessionFlow.jsx';
import { MARK_ATTENDANCE_AND_ENGAGEMENT } from './inSessionFlows.js';

/** Renders the Flow documentation page for marking attendance and engagement. */
const renderFlowDocs = () => (
    <FlowPage
        flow={MARK_ATTENDANCE_AND_ENGAGEMENT}
        screenStories={{ 'Session view': sessionViewStates }}
        screenLinks={TOOLKIT_SCREEN_LINKS}
        statesPrefixes={TOOLKIT_STATES_PREFIXES}
        area="In-session"
    />
);

export default {
    title: 'Flows/In-session/Student Just Joined/Mark attendance and engagement',
    component: SessionFlow,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

/** Flow page story walking through marking attendance and engagement. */
export const MarkAttendanceAndEngagement = {
    name: 'Mark attendance and engagement',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => assertFlowPage(canvasElement, MARK_ATTENDANCE_AND_ENGAGEMENT),
};
