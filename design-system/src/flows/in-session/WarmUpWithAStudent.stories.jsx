import React from 'react';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import assertFlowPage from '@/storybook-docs/flow-parts/assertFlowPage.js';
import { TOOLKIT_SCREEN_LINKS, TOOLKIT_STATES_PREFIXES } from '@/storybook-docs/flow-parts/toolkitScreens.js';
import * as sessionViewStates from '@/screens/toolkit/session-view/SessionView.stories.jsx';
import SessionFlow from '@/flows/toolkit/session/SessionFlow.jsx';
import { WARM_UP_WITH_A_STUDENT } from './inSessionFlows.js';

/** Renders the Flow documentation page for warming up with a student. */
const renderFlowDocs = () => (
    <FlowPage
        flow={WARM_UP_WITH_A_STUDENT}
        screenStories={{ 'Session view': sessionViewStates }}
        screenLinks={TOOLKIT_SCREEN_LINKS}
        statesPrefixes={TOOLKIT_STATES_PREFIXES}
        area="In-session"
    />
);

export default {
    title: 'Flows/In-session/Student Just Joined/Warm up with a student',
    component: SessionFlow,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

/** Flow page story walking through warming up with a student. */
export const WarmUpWithAStudent = {
    name: 'Warm up with a student',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => assertFlowPage(canvasElement, WARM_UP_WITH_A_STUDENT),
};
