import React from 'react';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import assertFlowPage from '@/storybook-docs/flow-parts/assertFlowPage.js';
import { TOOLKIT_SCREEN_LINKS, TOOLKIT_STATES_PREFIXES } from '@/storybook-docs/flow-parts/toolkitScreens.js';
import * as feedbackStates from '@/screens/toolkit/feedback/Feedback.stories.jsx';
import FeedbackPage from '@/flows/toolkit/feedback/FeedbackPage.jsx';
import { READ_MY_FEEDBACK } from './postSessionFlows.js';

/** Renders the Flow documentation page for reading tutor feedback. */
const renderFlowDocs = () => (
    <FlowPage
        flow={READ_MY_FEEDBACK}
        screenStories={{ Feedback: feedbackStates }}
        screenLinks={TOOLKIT_SCREEN_LINKS}
        statesPrefixes={TOOLKIT_STATES_PREFIXES}
        area="Post-session"
    />
);

export default {
    title: 'Flows/Post-session/Personalized Coaching/Read my feedback',
    component: FeedbackPage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

/** Flow page story walking through reading my feedback. */
export const ReadMyFeedback = {
    name: 'Read my feedback',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => assertFlowPage(canvasElement, READ_MY_FEEDBACK),
};
