import React from 'react';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import assertFlowPage from '@/storybook-docs/flow-parts/assertFlowPage.js';
import { TOOLKIT_SCREEN_LINKS, TOOLKIT_STATES_PREFIXES } from '@/storybook-docs/flow-parts/toolkitScreens.js';
import * as sessionViewStates from '@/screens/toolkit/session-view/SessionView.stories.jsx';
import SessionFlow from '@/flows/toolkit/session/SessionFlow.jsx';
import { GET_READY_FOR_A_SESSION } from './inSessionFlows.js';

/** Renders the Flow documentation page for getting ready for a session. */
const renderFlowDocs = () => (
    <FlowPage
        flow={GET_READY_FOR_A_SESSION}
        screenStories={{ 'Session view': sessionViewStates }}
        screenLinks={TOOLKIT_SCREEN_LINKS}
        statesPrefixes={TOOLKIT_STATES_PREFIXES}
        area="In-session"
    />
);

export default {
    title: 'Flows/In-session/Before Students Join/Get ready for a session',
    component: SessionFlow,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

/** Flow page story walking through getting ready for a session. */
export const GetReadyForASession = {
    name: 'Get ready for a session',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => assertFlowPage(canvasElement, GET_READY_FOR_A_SESSION),
};
