import React from 'react';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import assertFlowPage from '@/storybook-docs/flow-parts/assertFlowPage.js';
import { TOOLKIT_SCREEN_LINKS, TOOLKIT_STATES_PREFIXES } from '@/storybook-docs/flow-parts/toolkitScreens.js';
import * as sessionViewStates from '@/screens/toolkit/session-view/SessionView.stories.jsx';
import SessionFlow from '@/flows/toolkit/session/SessionFlow.jsx';
import { TRY_AGAIN_WHEN_MY_STUDENTS_DID_NOT_LOAD } from './inSessionFlows.js';

/** Renders the Flow documentation page for retrying when students failed to load. */
const renderFlowDocs = () => (
    <FlowPage
        flow={TRY_AGAIN_WHEN_MY_STUDENTS_DID_NOT_LOAD}
        screenStories={{ 'Session view': sessionViewStates }}
        screenLinks={TOOLKIT_SCREEN_LINKS}
        statesPrefixes={TOOLKIT_STATES_PREFIXES}
        area="In-session"
    />
);

export default {
    title: 'Flows/In-session/Student Just Joined/Try again when my students did not load',
    component: SessionFlow,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

/** Flow page story walking through trying again when students did not load. */
export const TryAgainWhenMyStudentsDidNotLoad = {
    name: 'Try again when my students did not load',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => assertFlowPage(canvasElement, TRY_AGAIN_WHEN_MY_STUDENTS_DID_NOT_LOAD),
};
