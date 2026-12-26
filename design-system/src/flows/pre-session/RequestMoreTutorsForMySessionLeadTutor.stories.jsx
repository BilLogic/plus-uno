import React from 'react';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import assertFlowPage from '@/storybook-docs/flow-parts/assertFlowPage.js';
import { TOOLKIT_SCREEN_LINKS, TOOLKIT_STATES_PREFIXES } from '@/storybook-docs/flow-parts/toolkitScreens.js';
import * as leadSessionStates from '@/screens/toolkit/sessions-detail-lead/LeadSession.stories.jsx';
import SessionFlow from '@/flows/toolkit/session/SessionFlow.jsx';
import { REQUEST_MORE_TUTORS_FOR_MY_SESSION } from './preSessionFlows.js';

/** Renders the Flow documentation page for requesting more tutors. */
const renderFlowDocs = () => (
    <FlowPage
        flow={REQUEST_MORE_TUTORS_FOR_MY_SESSION}
        screenStories={{ 'Toolkit/Sessions/Detail (Lead tutor)': leadSessionStates }}
        screenLinks={TOOLKIT_SCREEN_LINKS}
        statesPrefixes={TOOLKIT_STATES_PREFIXES}
        area="Pre-session"
    />
);

export default {
    title: 'Flows/Pre-session/Fill-in Request/Request more tutors for my session (Lead tutor)',
    component: SessionFlow,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

/** Flow page story walking through requesting more tutors. */
export const RequestMoreTutorsForMySessionLeadTutor = {
    name: 'Request more tutors for my session (Lead tutor)',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => assertFlowPage(canvasElement, REQUEST_MORE_TUTORS_FOR_MY_SESSION),
};
