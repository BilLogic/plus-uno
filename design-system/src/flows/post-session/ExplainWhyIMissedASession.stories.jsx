import React from 'react';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import assertFlowPage from '@/storybook-docs/flow-parts/assertFlowPage.js';
import { TOOLKIT_SCREEN_LINKS, TOOLKIT_STATES_PREFIXES } from '@/storybook-docs/flow-parts/toolkitScreens.js';
import * as reflectionsStates from '@/screens/toolkit/reflections/Reflections.stories.jsx';
import * as noShowStates from '@/screens/toolkit/no-show/NoShow.stories.jsx';
import NoShowFlow from '@/flows/toolkit/no-show/NoShowFlow.jsx';
import { EXPLAIN_WHY_I_MISSED_A_SESSION } from './postSessionFlows.js';

/** Renders the Flow documentation page for explaining why a session was missed. */
const renderFlowDocs = () => (
    <FlowPage
        flow={EXPLAIN_WHY_I_MISSED_A_SESSION}
        screenStories={{ Reflections: reflectionsStates, 'No-show': noShowStates }}
        screenLinks={TOOLKIT_SCREEN_LINKS}
        statesPrefixes={TOOLKIT_STATES_PREFIXES}
        area="Post-session"
    />
);

export default {
    title: 'Flows/Post-session/Call-off Request/Explain why I missed a session',
    component: NoShowFlow,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

/** Flow page story walking through explaining why I missed a session. */
export const ExplainWhyIMissedASession = {
    name: 'Explain why I missed a session',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => assertFlowPage(canvasElement, EXPLAIN_WHY_I_MISSED_A_SESSION),
};
