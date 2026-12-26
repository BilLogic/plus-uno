import React from 'react';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import assertFlowPage from '@/storybook-docs/flow-parts/assertFlowPage.js';
import { TOOLKIT_SCREEN_LINKS, TOOLKIT_STATES_PREFIXES } from '@/storybook-docs/flow-parts/toolkitScreens.js';
import * as sessionViewStates from '@/screens/toolkit/session-view/SessionView.stories.jsx';
import SessionFlow from '@/flows/toolkit/session/SessionFlow.jsx';
import { RUN_THE_KICKOFF_INTERVIEW_WITH_A_NEW_STUDENT } from './inSessionFlows.js';

/** Renders the Flow documentation page for running the kickoff interview with a new student. */
const renderFlowDocs = () => (
    <FlowPage
        flow={RUN_THE_KICKOFF_INTERVIEW_WITH_A_NEW_STUDENT}
        screenStories={{ 'Session view': sessionViewStates }}
        screenLinks={TOOLKIT_SCREEN_LINKS}
        statesPrefixes={TOOLKIT_STATES_PREFIXES}
        area="In-session"
    />
);

export default {
    title: 'Flows/In-session/Student Just Joined/Run the kickoff interview with a new student',
    component: SessionFlow,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

/** Flow page story walking through running the kickoff interview with a new student. */
export const RunTheKickoffInterviewWithANewStudent = {
    name: 'Run the kickoff interview with a new student',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => assertFlowPage(canvasElement, RUN_THE_KICKOFF_INTERVIEW_WITH_A_NEW_STUDENT),
};
