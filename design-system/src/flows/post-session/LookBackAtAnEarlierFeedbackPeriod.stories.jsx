import React from 'react';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import assertFlowPage from '@/storybook-docs/flow-parts/assertFlowPage.js';
import { TOOLKIT_SCREEN_LINKS, TOOLKIT_STATES_PREFIXES } from '@/storybook-docs/flow-parts/toolkitScreens.js';
import * as feedbackStates from '@/screens/toolkit/feedback/Feedback.stories.jsx';
import FeedbackPage from '@/flows/toolkit/feedback/FeedbackPage.jsx';
import { LOOK_BACK_AT_AN_EARLIER_FEEDBACK_PERIOD } from './postSessionFlows.js';

/** Renders the Flow documentation page for looking back at an earlier feedback period. */
const renderFlowDocs = () => (
    <FlowPage
        flow={LOOK_BACK_AT_AN_EARLIER_FEEDBACK_PERIOD}
        screenStories={{ Feedback: feedbackStates }}
        screenLinks={TOOLKIT_SCREEN_LINKS}
        statesPrefixes={TOOLKIT_STATES_PREFIXES}
        area="Post-session"
    />
);

export default {
    title: 'Flows/Post-session/Personalized Coaching/Look back at an earlier feedback period',
    component: FeedbackPage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

/** Flow page story walking through looking back at an earlier feedback period. */
export const LookBackAtAnEarlierFeedbackPeriod = {
    name: 'Look back at an earlier feedback period',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => assertFlowPage(canvasElement, LOOK_BACK_AT_AN_EARLIER_FEEDBACK_PERIOD),
};
