import React from 'react';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import assertFlowPage from '@/storybook-docs/flow-parts/assertFlowPage.js';
import { TOOLKIT_SCREEN_LINKS, TOOLKIT_STATES_PREFIXES } from '@/storybook-docs/flow-parts/toolkitScreens.js';
import * as sessionViewStates from '@/screens/toolkit/session-view/SessionView.stories.jsx';
import SessionFlow from '@/flows/toolkit/session/SessionFlow.jsx';
import { CATCH_UP_GOALS_FOR_A_STUDENT_WHO_MISSED_LAST_SESSION } from './inSessionFlows.js';

/** Renders the Flow documentation page for catching up goals for a student who missed last session. */
const renderFlowDocs = () => (
    <FlowPage
        flow={CATCH_UP_GOALS_FOR_A_STUDENT_WHO_MISSED_LAST_SESSION}
        screenStories={{ 'Session view': sessionViewStates }}
        screenLinks={TOOLKIT_SCREEN_LINKS}
        statesPrefixes={TOOLKIT_STATES_PREFIXES}
        area="In-session"
    />
);

export default {
    title: 'Flows/In-session/Goal Setting/Catch up goals for a student who missed last session',
    component: SessionFlow,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

/** Flow page story walking through catching up goals for a student who missed last session. */
export const CatchUpGoalsForAStudentWhoMissedLastSession = {
    name: 'Catch up goals for a student who missed last session',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => assertFlowPage(canvasElement, CATCH_UP_GOALS_FOR_A_STUDENT_WHO_MISSED_LAST_SESSION),
};
