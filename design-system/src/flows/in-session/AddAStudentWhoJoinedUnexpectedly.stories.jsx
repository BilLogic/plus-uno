import React from 'react';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import assertFlowPage from '@/storybook-docs/flow-parts/assertFlowPage.js';
import { TOOLKIT_SCREEN_LINKS, TOOLKIT_STATES_PREFIXES } from '@/storybook-docs/flow-parts/toolkitScreens.js';
import * as sessionViewStates from '@/screens/toolkit/session-view/SessionView.stories.jsx';
import SessionFlow from '@/flows/toolkit/session/SessionFlow.jsx';
import { ADD_A_STUDENT_WHO_JOINED_UNEXPECTEDLY } from './inSessionFlows.js';

/** Renders the Flow documentation page for adding a student who joined unexpectedly. */
const renderFlowDocs = () => (
    <FlowPage
        flow={ADD_A_STUDENT_WHO_JOINED_UNEXPECTEDLY}
        screenStories={{ 'Session view': sessionViewStates }}
        screenLinks={TOOLKIT_SCREEN_LINKS}
        statesPrefixes={TOOLKIT_STATES_PREFIXES}
        area="In-session"
    />
);

export default {
    title: 'Flows/In-session/Roster Changes/Add a student who joined unexpectedly',
    component: SessionFlow,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

/** Flow page story walking through adding a student who joined unexpectedly. */
export const AddAStudentWhoJoinedUnexpectedly = {
    name: 'Add a student who joined unexpectedly',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => assertFlowPage(canvasElement, ADD_A_STUDENT_WHO_JOINED_UNEXPECTEDLY),
};
