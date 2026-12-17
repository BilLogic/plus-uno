import React from 'react';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import assertFlowPage from '@/storybook-docs/flow-parts/assertFlowPage.js';
import { TOOLKIT_SCREEN_LINKS, TOOLKIT_STATES_PREFIXES } from '@/storybook-docs/flow-parts/toolkitScreens.js';
import * as reflectionStates from '@/screens/toolkit/reflection/Reflection.stories.jsx';
import ReflectionFlow from '@/flows/toolkit/reflection/ReflectionFlow.jsx';
import { SAY_I_DID_NOT_RECORD_THE_SESSION } from './postSessionFlows.js';

/** Renders the Flow documentation page for reporting that a session was not recorded. */
const renderFlowDocs = () => (
    <FlowPage
        flow={SAY_I_DID_NOT_RECORD_THE_SESSION}
        screenStories={{ Reflection: reflectionStates }}
        screenLinks={TOOLKIT_SCREEN_LINKS}
        statesPrefixes={TOOLKIT_STATES_PREFIXES}
        area="Post-session"
    />
);

export default {
    title: 'Flows/Post-session/Session Reflection/Say I did not record the session',
    component: ReflectionFlow,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

/** Flow page story walking through saying I did not record the session. */
export const SayIDidNotRecordTheSession = {
    name: 'Say I did not record the session',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => assertFlowPage(canvasElement, SAY_I_DID_NOT_RECORD_THE_SESSION),
};
