import React from 'react';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import assertFlowPage from '@/storybook-docs/flow-parts/assertFlowPage.js';
import { TOOLKIT_SCREEN_LINKS, TOOLKIT_STATES_PREFIXES } from '@/storybook-docs/flow-parts/toolkitScreens.js';
import * as leadSessionStates from '@/screens/toolkit/sessions-detail-lead/LeadSession.stories.jsx';
import SessionFlow from '@/flows/toolkit/session/SessionFlow.jsx';
import { REASSIGN_STUDENTS_WHEN_A_TUTOR_IS_MISSING } from './inSessionFlows.js';

/** Renders the Flow documentation page for reassigning students when a tutor is missing. */
const renderFlowDocs = () => (
    <FlowPage
        flow={REASSIGN_STUDENTS_WHEN_A_TUTOR_IS_MISSING}
        screenStories={{ 'Toolkit/Sessions/Detail (Lead tutor)': leadSessionStates }}
        screenLinks={TOOLKIT_SCREEN_LINKS}
        statesPrefixes={TOOLKIT_STATES_PREFIXES}
        area="In-session"
    />
);

export default {
    title: 'Flows/In-session/Before Students Join/Reassign students when a tutor is missing (Lead tutor)',
    component: SessionFlow,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

/** Flow page story walking through reassigning students when a tutor is missing. */
export const ReassignStudentsWhenATutorIsMissingLeadTutor = {
    name: 'Reassign students when a tutor is missing (Lead tutor)',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => assertFlowPage(canvasElement, REASSIGN_STUDENTS_WHEN_A_TUTOR_IS_MISSING),
};
