import React from 'react';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import assertFlowPage from '@/storybook-docs/flow-parts/assertFlowPage.js';
import { TOOLKIT_SCREEN_LINKS, TOOLKIT_STATES_PREFIXES } from '@/storybook-docs/flow-parts/toolkitScreens.js';
import * as sessionViewStates from '@/screens/toolkit/session-view/SessionView.stories.jsx';
import SessionFlow from '@/flows/toolkit/session/SessionFlow.jsx';
import { FIX_A_STUDENT_S_PREFERRED_NAME } from './inSessionFlows.js';

/** Renders the Flow documentation page for fixing a student's preferred name. */
const renderFlowDocs = () => (
    <FlowPage
        flow={FIX_A_STUDENT_S_PREFERRED_NAME}
        screenStories={{ 'Session view': sessionViewStates }}
        screenLinks={TOOLKIT_SCREEN_LINKS}
        statesPrefixes={TOOLKIT_STATES_PREFIXES}
        area="In-session"
    />
);

export default {
    title: "Flows/In-session/Roster Changes/Fix a student's preferred name",
    component: SessionFlow,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

/** Flow page story walking through fixing a student's preferred name. */
export const FixAStudentsPreferredName = {
    name: "Fix a student's preferred name",
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => assertFlowPage(canvasElement, FIX_A_STUDENT_S_PREFERRED_NAME),
};
