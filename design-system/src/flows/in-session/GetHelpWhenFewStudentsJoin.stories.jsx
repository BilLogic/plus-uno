import React from 'react';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import assertFlowPage from '@/storybook-docs/flow-parts/assertFlowPage.js';
import { TOOLKIT_SCREEN_LINKS, TOOLKIT_STATES_PREFIXES } from '@/storybook-docs/flow-parts/toolkitScreens.js';
import * as sessionViewStates from '@/screens/toolkit/session-view/SessionView.stories.jsx';
import SessionFlow from '@/flows/toolkit/session/SessionFlow.jsx';
import { GET_HELP_WHEN_FEW_STUDENTS_JOIN } from './inSessionFlows.js';

/** Renders the Flow documentation page for getting help when few students join. */
const renderFlowDocs = () => (
    <FlowPage
        flow={GET_HELP_WHEN_FEW_STUDENTS_JOIN}
        screenStories={{ 'Session view': sessionViewStates }}
        screenLinks={TOOLKIT_SCREEN_LINKS}
        statesPrefixes={TOOLKIT_STATES_PREFIXES}
        area="In-session"
    />
);

export default {
    title: 'Flows/In-session/Help Request/Get help when few students join (Lead tutor)',
    component: SessionFlow,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

/** Flow page story walking through getting help when few students join. */
export const GetHelpWhenFewStudentsJoin = {
    name: 'Get help when few students join (Lead tutor)',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => assertFlowPage(canvasElement, GET_HELP_WHEN_FEW_STUDENTS_JOIN),
};
