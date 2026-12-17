import React from 'react';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import assertFlowPage from '@/storybook-docs/flow-parts/assertFlowPage.js';
import { TOOLKIT_SCREEN_LINKS, TOOLKIT_STATES_PREFIXES } from '@/storybook-docs/flow-parts/toolkitScreens.js';
import * as sessionViewStates from '@/screens/toolkit/session-view/SessionView.stories.jsx';
import * as reflectionStates from '@/screens/toolkit/reflection/Reflection.stories.jsx';
import SessionFlow from '@/flows/toolkit/session/SessionFlow.jsx';
import { WRAP_UP_THE_SESSION_AND_GO_TO_REFLECT } from './inSessionFlows.js';

/** Renders the Flow documentation page for wrapping up the session and going to Reflect. */
const renderFlowDocs = () => (
    <FlowPage
        flow={WRAP_UP_THE_SESSION_AND_GO_TO_REFLECT}
        screenStories={{ 'Session view': sessionViewStates, Reflection: reflectionStates }}
        screenLinks={TOOLKIT_SCREEN_LINKS}
        statesPrefixes={TOOLKIT_STATES_PREFIXES}
        area="In-session"
    />
);

export default {
    title: 'Flows/In-session/Wrap-Up/Wrap up the session and go to Reflect',
    component: SessionFlow,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

/** Flow page story walking through wrapping up the session and going to Reflect. */
export const WrapUpTheSessionAndGoToReflect = {
    name: 'Wrap up the session and go to Reflect',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => assertFlowPage(canvasElement, WRAP_UP_THE_SESSION_AND_GO_TO_REFLECT),
};
