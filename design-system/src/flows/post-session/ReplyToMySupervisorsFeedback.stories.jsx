import React from 'react';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import assertFlowPage from '@/storybook-docs/flow-parts/assertFlowPage.js';
import { TOOLKIT_SCREEN_LINKS, TOOLKIT_STATES_PREFIXES } from '@/storybook-docs/flow-parts/toolkitScreens.js';
import * as feedbackStates from '@/screens/toolkit/feedback/Feedback.stories.jsx';
import FeedbackPage from '@/flows/toolkit/feedback/FeedbackPage.jsx';
import { REPLY_TO_MY_SUPERVISOR_S_FEEDBACK } from './postSessionFlows.js';

/** Renders the Flow documentation page for replying to a supervisor's feedback. */
const renderFlowDocs = () => (
    <FlowPage
        flow={REPLY_TO_MY_SUPERVISOR_S_FEEDBACK}
        screenStories={{ Feedback: feedbackStates }}
        screenLinks={TOOLKIT_SCREEN_LINKS}
        statesPrefixes={TOOLKIT_STATES_PREFIXES}
        area="Post-session"
    />
);

export default {
    title: "Flows/Post-session/Personalized Coaching/Reply to my supervisor's feedback",
    component: FeedbackPage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

/** Flow page story walking through replying to my supervisor's feedback. */
export const ReplyToMySupervisorsFeedback = {
    name: "Reply to my supervisor's feedback",
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => assertFlowPage(canvasElement, REPLY_TO_MY_SUPERVISOR_S_FEEDBACK),
};
