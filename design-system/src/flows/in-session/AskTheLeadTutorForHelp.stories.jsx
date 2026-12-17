import React from 'react';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import assertFlowPage from '@/storybook-docs/flow-parts/assertFlowPage.js';
import { TOOLKIT_SCREEN_LINKS, TOOLKIT_STATES_PREFIXES } from '@/storybook-docs/flow-parts/toolkitScreens.js';
import * as sessionViewStates from '@/screens/toolkit/session-view/SessionView.stories.jsx';
import SessionFlow from '@/flows/toolkit/session/SessionFlow.jsx';
import { ASK_THE_LEAD_TUTOR_FOR_HELP } from './inSessionFlows.js';

/** Renders the Flow documentation page for asking the lead tutor for help. */
const renderFlowDocs = () => (
    <FlowPage
        flow={ASK_THE_LEAD_TUTOR_FOR_HELP}
        screenStories={{ 'Session view': sessionViewStates }}
        screenLinks={TOOLKIT_SCREEN_LINKS}
        statesPrefixes={TOOLKIT_STATES_PREFIXES}
        area="In-session"
    />
);

export default {
    title: 'Flows/In-session/Help Request/Ask the lead tutor for help',
    component: SessionFlow,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

/** Flow page story walking through asking the lead tutor for help. */
export const AskTheLeadTutorForHelp = {
    name: 'Ask the lead tutor for help',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => assertFlowPage(canvasElement, ASK_THE_LEAD_TUTOR_FOR_HELP),
};
