import React from 'react';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import assertFlowPage from '@/storybook-docs/flow-parts/assertFlowPage.js';
import { TOOLKIT_SCREEN_LINKS, TOOLKIT_STATES_PREFIXES } from '@/storybook-docs/flow-parts/toolkitScreens.js';
import * as sessionViewStates from '@/screens/toolkit/session-view/SessionView.stories.jsx';
import SessionFlow from '@/flows/toolkit/session/SessionFlow.jsx';
import { ASK_TO_REMATCH_A_STUDENT_WITH_ANOTHER_TUTOR } from './inSessionFlows.js';

/** Renders the Flow documentation page for asking to rematch a student with another tutor. */
const renderFlowDocs = () => (
    <FlowPage
        flow={ASK_TO_REMATCH_A_STUDENT_WITH_ANOTHER_TUTOR}
        screenStories={{ 'Session view': sessionViewStates }}
        screenLinks={TOOLKIT_SCREEN_LINKS}
        statesPrefixes={TOOLKIT_STATES_PREFIXES}
        area="In-session"
    />
);

export default {
    title: 'Flows/In-session/Help Request/Ask to rematch a student with another tutor',
    component: SessionFlow,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

/** Flow page story walking through asking to rematch a student with another tutor. */
export const AskToRematchAStudentWithAnotherTutor = {
    name: 'Ask to rematch a student with another tutor',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => assertFlowPage(canvasElement, ASK_TO_REMATCH_A_STUDENT_WITH_ANOTHER_TUTOR),
};
