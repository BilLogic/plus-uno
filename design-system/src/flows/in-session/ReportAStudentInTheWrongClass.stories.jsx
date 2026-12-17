import React from 'react';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import assertFlowPage from '@/storybook-docs/flow-parts/assertFlowPage.js';
import { TOOLKIT_SCREEN_LINKS, TOOLKIT_STATES_PREFIXES } from '@/storybook-docs/flow-parts/toolkitScreens.js';
import * as sessionViewStates from '@/screens/toolkit/session-view/SessionView.stories.jsx';
import SessionFlow from '@/flows/toolkit/session/SessionFlow.jsx';
import { REPORT_A_STUDENT_IN_THE_WRONG_CLASS } from './inSessionFlows.js';

/** Renders the Flow documentation page for reporting a student in the wrong class. */
const renderFlowDocs = () => (
    <FlowPage
        flow={REPORT_A_STUDENT_IN_THE_WRONG_CLASS}
        screenStories={{ 'Session view': sessionViewStates }}
        screenLinks={TOOLKIT_SCREEN_LINKS}
        statesPrefixes={TOOLKIT_STATES_PREFIXES}
        area="In-session"
    />
);

export default {
    title: 'Flows/In-session/Roster Changes/Report a student in the wrong class',
    component: SessionFlow,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

/** Flow page story walking through reporting a student in the wrong class. */
export const ReportAStudentInTheWrongClass = {
    name: 'Report a student in the wrong class',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => assertFlowPage(canvasElement, REPORT_A_STUDENT_IN_THE_WRONG_CLASS),
};
