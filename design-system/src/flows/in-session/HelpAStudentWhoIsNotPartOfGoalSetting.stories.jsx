import React from 'react';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import assertFlowPage from '@/storybook-docs/flow-parts/assertFlowPage.js';
import { TOOLKIT_SCREEN_LINKS, TOOLKIT_STATES_PREFIXES } from '@/storybook-docs/flow-parts/toolkitScreens.js';
import * as sessionViewStates from '@/screens/toolkit/session-view/SessionView.stories.jsx';
import SessionFlow from '@/flows/toolkit/session/SessionFlow.jsx';
import { HELP_A_STUDENT_WHO_IS_NOT_PART_OF_GOAL_SETTING } from './inSessionFlows.js';

/** Renders the Flow documentation page for helping a student who is not part of goal setting. */
const renderFlowDocs = () => (
    <FlowPage
        flow={HELP_A_STUDENT_WHO_IS_NOT_PART_OF_GOAL_SETTING}
        screenStories={{ 'Session view': sessionViewStates }}
        screenLinks={TOOLKIT_SCREEN_LINKS}
        statesPrefixes={TOOLKIT_STATES_PREFIXES}
        area="In-session"
    />
);

export default {
    title: 'Flows/In-session/Goal Setting/Help a student who is not part of goal setting',
    component: SessionFlow,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

/** Flow page story walking through helping a student who is not part of goal setting. */
export const HelpAStudentWhoIsNotPartOfGoalSetting = {
    name: 'Help a student who is not part of goal setting',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => assertFlowPage(canvasElement, HELP_A_STUDENT_WHO_IS_NOT_PART_OF_GOAL_SETTING),
};
