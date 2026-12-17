import React from 'react';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import assertFlowPage from '@/storybook-docs/flow-parts/assertFlowPage.js';
import { TOOLKIT_SCREEN_LINKS, TOOLKIT_STATES_PREFIXES } from '@/storybook-docs/flow-parts/toolkitScreens.js';
import * as sessionViewStates from '@/screens/toolkit/session-view/SessionView.stories.jsx';
import SessionFlow from '@/flows/toolkit/session/SessionFlow.jsx';
import { SWITCH_TO_ANOTHER_OF_TODAY_S_SESSIONS } from './inSessionFlows.js';

/** Renders the Flow documentation page for switching to another of today's sessions. */
const renderFlowDocs = () => (
    <FlowPage
        flow={SWITCH_TO_ANOTHER_OF_TODAY_S_SESSIONS}
        screenStories={{ 'Session view': sessionViewStates }}
        screenLinks={TOOLKIT_SCREEN_LINKS}
        statesPrefixes={TOOLKIT_STATES_PREFIXES}
        area="In-session"
    />
);

export default {
    title: "Flows/In-session/Before Students Join/Switch to another of today's sessions",
    component: SessionFlow,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

/** Flow page story walking through switching to another of today's sessions. */
export const SwitchToAnotherOfTodaysSessions = {
    name: "Switch to another of today's sessions",
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => assertFlowPage(canvasElement, SWITCH_TO_ANOTHER_OF_TODAY_S_SESSIONS),
};
