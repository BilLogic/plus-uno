import React from 'react';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import assertFlowPage from '@/storybook-docs/flow-parts/assertFlowPage.js';
import { TOOLKIT_SCREEN_LINKS, TOOLKIT_STATES_PREFIXES } from '@/storybook-docs/flow-parts/toolkitScreens.js';
import * as sessionViewStates from '@/screens/toolkit/session-view/SessionView.stories.jsx';
import SessionFlow from '@/flows/toolkit/session/SessionFlow.jsx';
import { REPORT_GOAL_DATA_THAT_LOOKS_WRONG } from './inSessionFlows.js';

/** Renders the Flow documentation page for reporting goal data that looks wrong. */
const renderFlowDocs = () => (
    <FlowPage
        flow={REPORT_GOAL_DATA_THAT_LOOKS_WRONG}
        screenStories={{ 'Session view': sessionViewStates }}
        screenLinks={TOOLKIT_SCREEN_LINKS}
        statesPrefixes={TOOLKIT_STATES_PREFIXES}
        area="In-session"
    />
);

export default {
    title: 'Flows/In-session/Goal Setting/Report goal data that looks wrong',
    component: SessionFlow,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

/** Flow page story walking through reporting goal data that looks wrong. */
export const ReportGoalDataThatLooksWrong = {
    name: 'Report goal data that looks wrong',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => assertFlowPage(canvasElement, REPORT_GOAL_DATA_THAT_LOOKS_WRONG),
};
