import React from 'react';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import assertFlowPage from '@/storybook-docs/flow-parts/assertFlowPage.js';
import { TOOLKIT_SCREEN_LINKS, TOOLKIT_STATES_PREFIXES } from '@/storybook-docs/flow-parts/toolkitScreens.js';
import * as leadSessionStates from '@/screens/toolkit/sessions-detail-lead/LeadSession.stories.jsx';
import SessionFlow from '@/flows/toolkit/session/SessionFlow.jsx';
import { ASSIGN_STUDENTS_TO_TUTORS } from './inSessionFlows.js';

/** Renders the Flow documentation page for assigning students to tutors. */
const renderFlowDocs = () => (
    <FlowPage
        flow={ASSIGN_STUDENTS_TO_TUTORS}
        screenStories={{ 'Toolkit/Sessions/Detail (Lead tutor)': leadSessionStates }}
        screenLinks={TOOLKIT_SCREEN_LINKS}
        statesPrefixes={TOOLKIT_STATES_PREFIXES}
        area="In-session"
    />
);

export default {
    title: 'Flows/In-session/Before Students Join/Assign students to tutors (Lead tutor)',
    component: SessionFlow,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

/** Flow page story walking through assigning students to tutors. */
export const AssignStudentsToTutorsLeadTutor = {
    name: 'Assign students to tutors (Lead tutor)',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => assertFlowPage(canvasElement, ASSIGN_STUDENTS_TO_TUTORS),
};
