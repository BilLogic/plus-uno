import React from 'react';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import assertFlowPage from '@/storybook-docs/flow-parts/assertFlowPage.js';
import { TOOLKIT_SCREEN_LINKS, TOOLKIT_STATES_PREFIXES } from '@/storybook-docs/flow-parts/toolkitScreens.js';
import * as feedbackStates from '@/screens/toolkit/feedback/Feedback.stories.jsx';
import FeedbackPage from '@/flows/toolkit/feedback/FeedbackPage.jsx';
import { RATE_AN_AI_FEEDBACK_ITEM } from './postSessionFlows.js';

/** Renders the Flow documentation page for rating an AI feedback item. */
const renderFlowDocs = () => (
    <FlowPage
        flow={RATE_AN_AI_FEEDBACK_ITEM}
        screenStories={{ Feedback: feedbackStates }}
        screenLinks={TOOLKIT_SCREEN_LINKS}
        statesPrefixes={TOOLKIT_STATES_PREFIXES}
        area="Post-session"
    />
);

export default {
    title: 'Flows/Post-session/Personalized Coaching/Rate an AI feedback item',
    component: FeedbackPage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

/** Flow page story walking through rating an AI feedback item. */
export const RateAnAiFeedbackItem = {
    name: 'Rate an AI feedback item',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => assertFlowPage(canvasElement, RATE_AN_AI_FEEDBACK_ITEM),
};
